import { html } from 'lit'
import noScroll from 'no-scroll'

import { ShadowDomElement } from '@/shared/custom-elements/shadow-dom-element'
import {
  closeModalOf,
  ModalPortalController,
} from '@/widgets/eligibility-modal/controllers/modal-portal.controller'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import { deepActiveElement } from '@/widgets/eligibility-modal/utils/active-element'

class ModalPortalHost extends ShadowDomElement {
  readonly modal = new ModalPortalController(this)
}
customElements.define('test-modal-portal-host', ModalPortalHost)

const DIALOG =
  '<dialog class="root modal" tabindex="-1" aria-labelledby="modal-title" aria-describedby="modal-subtitle" open="">' +
  '<div class="frame"></div>' +
  '</dialog>'

const frames = new Map<number, FrameRequestCallback>()
let lastFrameId = 0

const runFrames = (): void => {
  const callbacks = [...frames.values()]
  frames.clear()
  callbacks.forEach((callback) => callback(0))
}

const appendHost = (): ModalPortalHost => {
  const host = document.createElement('test-modal-portal-host') as ModalPortalHost
  document.body.append(host)
  return host
}

const appendButton = (): HTMLButtonElement => {
  const button = document.createElement('button')
  button.type = 'button'
  document.body.append(button)
  return button
}

describe('ModalPortalController', () => {
  const hosts: ModalPortalHost[] = []

  const openModal = (): ModalPortalHost => {
    const host = appendHost()
    hosts.push(host)
    host.modal.open()
    return host
  }

  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      lastFrameId += 1
      frames.set(lastFrameId, callback)
      return lastFrameId
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      frames.delete(id)
    })
  })

  afterEach(() => {
    hosts.splice(0).forEach((host) => host.modal.close())
    frames.clear()
  })

  describe('open', () => {
    it('should render the dialog in the shadow root of the host and open it as a modal', () => {
      const button = appendButton()
      const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')
      const host = openModal()
      runFrames()

      expect([...document.body.children]).toEqual([button, host])
      expect(host.modal.dialog.parentNode).toBe(host.shadowRoot)
      expect(host.modal.dialog.outerHTML).toBe(DIALOG)
      expect(host.modal.content.parentElement).toBe(host.modal.dialog)
      expect(showModal).toHaveBeenCalledTimes(1)
      expect(noScroll.on).toHaveBeenCalledTimes(1)
    })

    it('should open before the frame, without the scroll lock', () => {
      const host = openModal()

      expect(host.modal.isOpen).toBe(true)
      expect(host.modal.dialog.open).toBe(true)
      expect(noScroll.on).not.toHaveBeenCalled()
    })

    it('should focus the dialog itself, not its first control', () => {
      const host = appendHost()
      const control = document.createElement('button')
      host.modal.content.append(control)
      vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function showModal(
        this: HTMLDialogElement,
      ) {
        this.setAttribute('open', '')
        control.focus()
      })
      const focus = vi.spyOn(host.modal.dialog, 'focus')
      hosts.push(host)

      host.modal.open()

      expect(focus).toHaveBeenCalledWith({ preventScroll: true })
      expect(deepActiveElement()).toBe(host.modal.dialog)
    })

    it('should do nothing when the modal is already open', () => {
      const host = openModal()
      const before = [...document.body.children]

      host.modal.open()

      expect([...document.body.children]).toEqual(before)
      expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1)
    })

    it('should warn and stay closed when the browser has no showModal()', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const host = appendHost()
      Object.defineProperty(host.modal.dialog, 'showModal', { value: undefined })

      expect(() => host.modal.open()).not.toThrow()

      expect(host.modal.isOpen).toBe(false)
      expect(host.modal.dialog.isConnected).toBe(false)
      expect(window.requestAnimationFrame).not.toHaveBeenCalled()
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('[Alma widgets]'))
    })

    it('should warn and stay closed when the dialog has no box, as in a hidden container', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const onClose = vi.fn()
      const button = appendButton()
      button.focus()
      const host = appendHost()
      const modal = new ModalPortalController(host, undefined, onClose)
      vi.spyOn(modal.dialog, 'getClientRects').mockReturnValue([] as unknown as DOMRectList)

      modal.open()
      runFrames()

      expect(modal.isOpen).toBe(false)
      expect(modal.dialog.open).toBe(false)
      expect(modal.dialog.isConnected).toBe(false)
      expect(document.activeElement).toBe(button)
      expect(window.requestAnimationFrame).not.toHaveBeenCalled()
      expect(noScroll.on).not.toHaveBeenCalled()
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('its container is hidden'))
      expect(onClose).not.toHaveBeenCalled()
    })

    it('should open once the box is back', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      const host = appendHost()
      hosts.push(host)
      const getClientRects = vi.spyOn(host.modal.dialog, 'getClientRects')
      getClientRects.mockReturnValueOnce([] as unknown as DOMRectList)
      host.modal.open()

      host.modal.open()

      expect(host.modal.isOpen).toBe(true)
      expect(host.modal.dialog.open).toBe(true)
    })

    it('should do nothing when the host is out of the page', () => {
      const host = document.createElement('test-modal-portal-host') as ModalPortalHost

      host.modal.open()

      expect(host.modal.isOpen).toBe(false)
      expect(document.body.children).toHaveLength(0)
      expect(host.modal.dialog.isConnected).toBe(false)
      expect(window.requestAnimationFrame).not.toHaveBeenCalled()
    })
  })

  describe('close', () => {
    it('should restore the body', () => {
      document.body.classList.add('merchant-class')
      const button = appendButton()
      const host = appendHost()
      button.focus()
      const classesBefore = [...document.body.classList]
      const childrenBefore = [...document.body.children]

      host.modal.open()
      runFrames()
      host.modal.close()

      expect(host.modal.isOpen).toBe(false)
      expect([...document.body.classList]).toEqual(classesBefore)
      expect([...document.body.children]).toEqual(childrenBefore)
      expect(noScroll.off).toHaveBeenCalledTimes(1)
    })

    it('should close the dialog and never lock the scroll when it runs before the frame', () => {
      const host = openModal()

      host.modal.close()
      runFrames()

      expect(window.cancelAnimationFrame).toHaveBeenCalledTimes(1)
      expect(host.modal.dialog.open).toBe(false)
      expect(noScroll.on).not.toHaveBeenCalled()
    })

    it('should open again after a close, so the next open waits for a frame again', () => {
      const host = openModal()
      runFrames()
      host.modal.close()

      host.modal.open()

      expect(host.modal.dialog.open).toBe(true)
      expect(host.modal.dialog.isConnected).toBe(true)
      expect(noScroll.on).toHaveBeenCalledTimes(1)
    })

    it('should do nothing when the modal is closed', () => {
      const host = appendHost()

      host.modal.close()

      expect(noScroll.off).not.toHaveBeenCalled()
      expect([...document.body.children]).toEqual([host])
    })
  })

  describe('when the browser closes the dialog', () => {
    it('should close the modal, then ask the host to close once, with the close event', async () => {
      const host = appendHost()
      hosts.push(host)
      const onRequestClose = vi.fn()
      const onClose = vi.fn()
      const modal = new ModalPortalController(host, onRequestClose, onClose)
      modal.open()

      modal.dialog.close()
      await Promise.resolve()

      expect(modal.isOpen).toBe(false)
      expect(modal.dialog.isConnected).toBe(false)
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onRequestClose).toHaveBeenCalledOnce()
      expect(onRequestClose.mock.calls[0][0]).toHaveProperty('type', 'close')
      expect(onClose).toHaveBeenCalledBefore(onRequestClose)
      expect(noScroll.off).toHaveBeenCalledTimes(1)
    })

    it('should keep the modal open when a close that it requested arrives after it opened again', async () => {
      const host = openModal()

      host.modal.close()
      host.modal.open()
      await Promise.resolve()

      expect(host.modal.isOpen).toBe(true)
      expect(host.modal.dialog.open).toBe(true)
    })
  })

  describe('when the host leaves the page', () => {
    it('should close the modal after a microtask', async () => {
      const host = openModal()

      host.remove()
      expect(host.modal.isOpen).toBe(true)

      await Promise.resolve()
      expect(host.modal.isOpen).toBe(false)
      expect(host.modal.dialog.isConnected).toBe(false)
    })

    it('should close the modal at once through closeModalOf()', () => {
      const host = openModal()

      host.remove()
      closeModalOf(host)

      expect(host.modal.isOpen).toBe(false)
      expect(host.modal.dialog.isConnected).toBe(false)
    })

    it('should close at once through closeModalOf() the modal of a modal element in its shadow root', () => {
      // Under the real tag, which closeModalOf() looks for.
      class ChildModalHost extends ModalPortalHost {}
      customElements.define(ELIGIBILITY_MODAL_TAG, ChildModalHost)
      class ParentHost extends ShadowDomElement {
        protected override render() {
          return html`<alma-eligibility-modal></alma-eligibility-modal>`
        }
      }
      customElements.define('test-modal-parent-host', ParentHost)
      const parent = document.createElement('test-modal-parent-host')
      document.body.append(parent)
      const child = parent.shadowRoot!.querySelector(
        ELIGIBILITY_MODAL_TAG,
      ) as unknown as ChildModalHost
      child.modal.open()

      parent.remove()
      closeModalOf(parent)

      expect(child.modal.isOpen).toBe(false)
    })

    it('should keep the modal open when the host comes back in the same task', async () => {
      const host = openModal()

      host.remove()
      document.body.prepend(host)
      await Promise.resolve()

      expect(host.modal.isOpen).toBe(true)
      expect(host.modal.dialog.parentNode).toBe(host.shadowRoot)
    })

    it('should open the dialog as a modal again, because moving the host closes it', async () => {
      const host = openModal()
      const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal')

      host.remove()
      document.body.prepend(host)
      await Promise.resolve()

      expect(showModal).toHaveBeenCalledTimes(1)
      expect(host.modal.dialog.open).toBe(true)
    })

    it('should close the modal when the host moves where the dialog has no box', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const onClose = vi.fn()
      const button = appendButton()
      button.focus()
      const host = appendHost()
      const modal = new ModalPortalController(host, undefined, onClose)
      modal.open()
      runFrames()
      vi.spyOn(modal.dialog, 'getClientRects').mockReturnValue([] as unknown as DOMRectList)

      host.remove()
      document.body.prepend(host)

      expect(modal.isOpen).toBe(false)
      expect(modal.dialog.open).toBe(false)
      expect(modal.dialog.isConnected).toBe(false)
      expect(document.activeElement).toBe(button)
      expect(noScroll.off).toHaveBeenCalledTimes(1)
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('its container is hidden'))
    })

    it('should open again once the host is back', async () => {
      const host = openModal()
      host.remove()
      await Promise.resolve()
      host.modal.open()
      expect(host.modal.isOpen).toBe(false)

      document.body.append(host)
      host.modal.open()

      expect(host.modal.isOpen).toBe(true)
      expect(host.modal.dialog.parentNode).toBe(host.shadowRoot)
    })
  })

  // A merchant's product card that is a link: it opens unless the click's default is prevented,
  // even when its propagation stops.
  describe('clicks in the dialog', () => {
    const openInLink = () => {
      const link = document.createElement('a')
      link.href = 'https://merchant.example/product'
      const onLinkClick = vi.fn()
      link.addEventListener('click', onLinkClick)
      document.body.append(link)
      const host = document.createElement('test-modal-portal-host') as ModalPortalHost
      link.append(host)
      hosts.push(host)
      host.modal.open()
      return { host, link, onLinkClick }
    }

    const click = (target: Element) => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true })
      target.dispatchEvent(event)
      return event
    }

    it.each([
      ['the content', (host: ModalPortalHost) => host.modal.content],
      ['the backdrop', (host: ModalPortalHost) => host.modal.dialog],
    ])('should keep a click on %s from reaching the page and opening the link', (_name, target) => {
      const { host, onLinkClick } = openInLink()

      expect(click(target(host)).defaultPrevented).toBe(true)
      expect(onLinkClick).not.toHaveBeenCalled()
    })

    it('should keep a click that closes the modal from reaching the page', () => {
      const { host, onLinkClick } = openInLink()
      const closeButton = document.createElement('button')
      closeButton.addEventListener('click', () => host.modal.close())
      host.modal.content.append(closeButton)

      const event = click(closeButton)

      expect(host.modal.isOpen).toBe(false)
      expect(event.defaultPrevented).toBe(true)
      expect(onLinkClick).not.toHaveBeenCalled()
    })

    it('should let a link of the dialog open, without reaching the page', () => {
      const { host, onLinkClick } = openInLink()
      const ownLink = document.createElement('a')
      ownLink.href = '#legal-text'
      host.modal.content.append(ownLink)

      const event = click(ownLink)
      history.replaceState(null, '', window.location.pathname)

      expect(event.defaultPrevented).toBe(false)
      expect(onLinkClick).not.toHaveBeenCalled()
    })

    it('should keep the clicks when the host comes back in the same task', async () => {
      const { host, link, onLinkClick } = openInLink()

      host.remove()
      link.append(host)
      await Promise.resolve()

      expect(click(host.modal.content).defaultPrevented).toBe(true)
      expect(onLinkClick).not.toHaveBeenCalled()
    })

    it('should stop listening when the host leaves the page', () => {
      const { host } = openInLink()
      const removeEventListener = vi.spyOn(host.shadowRoot!, 'removeEventListener')

      host.remove()

      expect(removeEventListener).toHaveBeenCalledWith('click', expect.any(Function))
    })
  })
})
