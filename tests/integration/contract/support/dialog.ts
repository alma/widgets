// jsdom has no showModal() and no close(), and the modal needs showModal() to open. The stubs only
// toggle `open`, which is what the tests read. They fire no `close` event.
export const stubDialogMethods = (dialogPrototype: object): void => {
  Object.defineProperties(dialogPrototype, {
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
