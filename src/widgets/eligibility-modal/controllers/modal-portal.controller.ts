import {
  type CSSResult,
  type ReactiveController,
  type ReactiveControllerHost,
  unsafeCSS,
} from 'lit'
import noScroll from 'no-scroll'

import { warnOnce } from '@/lib/errors'
import modalPortalCss from '@/widgets/eligibility-modal/controllers/modal-portal.css?inline'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import { deepActiveElement } from '@/widgets/eligibility-modal/utils/active-element'

export const modalPortalStyles: CSSResult = unsafeCSS(modalPortalCss)

export type ModalPortalHost = ReactiveControllerHost &
  HTMLElement & { readonly renderRoot: HTMLElement | DocumentFragment }

export type RequestClose = (event: Event) => void

const modalsByHost = new WeakMap<Element, ModalPortalController>()

// Also reads the deprecated keyCode, as 4.x does.
const isEscKey = (event: KeyboardEvent): boolean => event.code === 'Escape' || event.keyCode === 27

// Renders the modal <dialog> in the host's render root. The top layer
// escapes the page's overflow and z-index, but not a `display: none` ancestor.
export class ModalPortalController implements ReactiveController {
  readonly dialog: HTMLDialogElement

  // Fills the dialog, so a click whose target is the dialog is a backdrop click.
  readonly content: HTMLDivElement

  private readonly host: ModalPortalHost

  private readonly onRequestClose?: RequestClose

  private readonly onClose?: () => void

  private opened = false

  private returnFocusTo: HTMLElement | null = null

  private afterOpenFrame: number | null = null

  // Null until hostConnected, which the element skips while its locale is invalid.
  private clickRoot: HTMLElement | DocumentFragment | null = null

  // False after a press, release or click in the content; each backdrop click resets it. So only a
  // press and a release that are both on the backdrop close.
  private shouldClose: boolean | null = null

  // Kept for the controller's life: pass a function that reads the host's current state,
  // because a host built in a field initializer gets its properties only after construction.
  constructor(host: ModalPortalHost, onRequestClose?: RequestClose, onClose?: () => void) {
    this.host = host
    this.onRequestClose = onRequestClose
    this.onClose = onClose
    this.dialog = document.createElement('dialog')
    this.content = document.createElement('div')
    // The top of the host's shadow root, so it takes the reset and the custom properties.
    this.dialog.className = 'root modal'
    this.content.className = 'frame'
    this.dialog.setAttribute('tabindex', '-1')
    this.dialog.setAttribute('aria-labelledby', 'modal-title')
    this.dialog.setAttribute('aria-describedby', 'modal-subtitle')
    this.dialog.append(this.content)
    modalsByHost.set(host, this)
    host.addController(this)
  }

  get isOpen(): boolean {
    return this.opened
  }

  // Moving the host takes its open dialog out of the top layer,
  // even when it is back in the same task and keeps its modal open.
  hostConnected(): void {
    this.clickRoot = this.host.renderRoot
    this.clickRoot.addEventListener('click', this.keepClickInside)
    if (!this.opened) return
    this.dialog.close()
    if (!this.showAsModal()) {
      this.close()
      return
    }
    this.dialog.focus({ preventScroll: true })
  }

  hostDisconnected(): void {
    this.clickRoot?.removeEventListener('click', this.keepClickInside)
    this.clickRoot = null
    // A host moved in the same task is connected again by then, and keeps its modal open.
    queueMicrotask(() => {
      if (!this.host.isConnected) {
        this.close()
      }
    })
  }

  // A host out of the page won't disconnect again, so nothing would close its modal.
  open(): void {
    if (this.opened || !this.host.isConnected) return
    // Safari before 15.4 has no showModal().
    if (typeof this.dialog.showModal !== 'function') {
      warnOnce("The modal doesn't open: this browser has no <dialog> support.")
      return
    }
    // Not the shadow host, which can't take the focus back.
    const previousFocus = deepActiveElement() as HTMLElement | null
    this.host.renderRoot.append(this.dialog)
    if (!this.showAsModal()) {
      this.dialog.remove()
      return
    }
    this.opened = true
    this.returnFocusTo = previousFocus
    this.shouldClose = null
    this.toggleListeners(true)
    // showModal() focuses the close button, and the dialog took the focus before.
    this.dialog.focus({ preventScroll: true })
    // The page behind a modal can still scroll.
    this.afterOpenFrame = requestAnimationFrame(() => {
      this.afterOpenFrame = null
      noScroll.on()
    })
  }

  close(): void {
    if (!this.opened) return
    this.opened = false
    if (this.afterOpenFrame !== null) {
      cancelAnimationFrame(this.afterOpenFrame)
      this.afterOpenFrame = null
    }
    this.toggleListeners(false)
    this.dialog.close()
    this.dialog.remove()
    this.returnFocusTo?.focus()
    this.returnFocusTo = null
    noScroll.off()
    this.onClose?.()
  }

  // A `display: none` ancestor leaves the dialog without a box, but the page behind it is inert.
  // So it closes the dialog again and returns false.
  private showAsModal(): boolean {
    this.dialog.showModal()
    if (this.dialog.getClientRects().length > 0) return true
    this.dialog.close()
    warnOnce("The modal doesn't show: its container is hidden.")
    return false
  }

  focusDialog(): void {
    if (!this.dialog.contains(document.activeElement)) {
      this.dialog.focus({ preventScroll: true })
    }
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (isEscKey(event)) {
      // Else the dialog closes itself and onRequestClose gets no KeyboardEvent.
      event.preventDefault()
      event.stopPropagation()
      this.onRequestClose?.(event)
    }
  }

  // The browser closed the dialog itself, such as Android's back gesture.
  private readonly handleNativeClose = (event: Event): void => {
    // Ignores the event of an earlier close() when the modal has opened again since.
    if (this.dialog.open) return
    // First, so the page gets its scroll and focus back even if the merchant's callback throws.
    this.close()
    this.onRequestClose?.(event)
  }

  private readonly keepOpen = (): void => {
    this.shouldClose = false
  }

  // Content clicks bubble here too, with shouldClose already false.
  private readonly handleBackdropClick = (event: MouseEvent): void => {
    const shouldClose = this.shouldClose ?? true
    this.shouldClose = null
    if (!shouldClose) return
    if (this.onRequestClose) {
      this.onRequestClose(event)
      return
    }
    this.focusDialog()
  }

  // The host can sit in a merchant's product card or link, so the dialog's clicks end here and only
  // its own links open. On the render root, because a close removes the dialog's listeners mid-click.
  private readonly keepClickInside = (event: Event): void => {
    event.stopPropagation()
    const isOwnLink = event
      .composedPath()
      .some((node) => node instanceof HTMLAnchorElement && this.dialog.contains(node))
    if (!isOwnLink) event.preventDefault()
  }

  // One list for both directions, so a listener can't be added without being removed.
  private toggleListeners(listen: boolean): void {
    const listeners: [HTMLElement, string, EventListener][] = [
      [this.dialog, 'keydown', this.handleKeyDown as EventListener],
      [this.dialog, 'close', this.handleNativeClose],
      [this.content, 'mousedown', this.keepOpen],
      [this.content, 'mouseup', this.keepOpen],
      [this.content, 'click', this.keepOpen],
      [this.dialog, 'click', this.handleBackdropClick as EventListener],
    ]
    listeners.forEach(([target, type, listener]) => {
      if (listen) {
        target.addEventListener(type, listener)
        return
      }
      target.removeEventListener(type, listener)
    })
  }
}

// Closes the modal at once when add() replaces it or close() is called, including the modal that
// a payment-plans host renders in its shadow root. A host removed any other way closes its modal a
// microtask later, so a host put back in the same task keeps it.
export const closeModalOf = (host: Element): void => {
  modalsByHost.get(host)?.close()
  host.shadowRoot?.querySelectorAll(ELIGIBILITY_MODAL_TAG).forEach((modal) => {
    modalsByHost.get(modal)?.close()
  })
}
