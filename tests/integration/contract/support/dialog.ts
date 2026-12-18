// jsdom has no showModal() and no close(), and the modal needs showModal() to open. The stubs only
// toggle `open`, which is what the tests read. They fire no `close` event. jsdom has no layout
// either, and the modal reads a box from an open dialog, so an open one gets a box.
export const stubDialogMethods = (dialogPrototype: object): void => {
  Object.defineProperties(dialogPrototype, {
    getClientRects: {
      configurable: true,
      writable: true,
      value(this: Element) {
        return this.hasAttribute('open') ? [{}] : []
      },
    },
    showModal: {
      configurable: true,
      writable: true,
      value(this: Element) {
        this.setAttribute('open', '')
      },
    },
    close: {
      configurable: true,
      writable: true,
      value(this: Element) {
        this.removeAttribute('open')
      },
    },
  })
}
