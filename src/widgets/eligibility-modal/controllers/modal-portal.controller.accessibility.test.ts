import { html } from 'lit'

import { ShadowDomElement } from '@/shared/custom-elements/shadow-dom-element'
import { ModalPortalController } from '@/widgets/eligibility-modal/controllers/modal-portal.controller'
import { deepActiveElement } from '@/widgets/eligibility-modal/utils/active-element'

class ModalPortalHost extends ShadowDomElement {
  readonly modal = new ModalPortalController(this)
}
customElements.define('test-modal-portal-host', ModalPortalHost)

class ShadowButtonHost extends ShadowDomElement {
  protected override render() {
    return html`<button type="button">Know more</button>`
  }
}
customElements.define('test-shadow-button-host', ShadowButtonHost)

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
    it('should focus the dialog before the frame', () => {
      const host = openModal()

      expect(deepActiveElement()).toBe(host.modal.dialog)
    })

    it('should focus the dialog without scrolling the page', () => {
      const focus = vi.spyOn(HTMLElement.prototype, 'focus')
      const host = openModal()

      expect(focus).toHaveBeenCalledTimes(1)
      expect(focus.mock.contexts[0]).toBe(host.modal.dialog)
      expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    })

    it('should name the dialog from the modal title', () => {
      const host = openModal()

      expect(host.modal.dialog).toHaveAttribute('aria-labelledby', 'modal-title')
    })

    it('should hide nothing outside the dialog', () => {
      appendButton()
      const host = openModal()
      runFrames()

      const hidden = [...document.querySelectorAll('[inert], [aria-hidden]')].filter(
        (element) => !host.modal.dialog.contains(element),
      )
      expect(hidden).toEqual([])
    })
  })

  describe('close', () => {
    it('should give the focus back to the element that had it', () => {
      const button = appendButton()
      const host = appendHost()
      button.focus()

      host.modal.open()
      runFrames()
      host.modal.close()

      expect(document.activeElement).toBe(button)
    })

    it('should give the focus back to an element inside a shadow root', () => {
      const shadowHost = document.createElement('test-shadow-button-host')
      document.body.append(shadowHost)
      const shadowRoot = shadowHost.shadowRoot!
      const button = shadowRoot.querySelector('button')!
      const host = appendHost()
      button.focus()

      host.modal.open()
      runFrames()
      host.modal.close()

      expect(shadowRoot.activeElement).toBe(button)
    })
  })
})
