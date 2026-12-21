import type { Decorator } from '@storybook/web-components-vite'
import { html } from 'lit'
import { ref } from 'lit/directives/ref.js'

import { fullViewportTemplate } from './full-viewport'

// Opens the story's dialog as a modal, as the widget does, so it gets the backdrop and the top layer.
// Lit sets a ref before it adds the element to the document, and showModal() needs it there.
const openAsModal = (element?: Element): void => {
  if (!(element instanceof HTMLDialogElement)) return
  queueMicrotask(() => {
    if (!element.isConnected || element.open) return
    element.showModal()
    // showModal() focuses the close button, and no story starts with a focus ring.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
}

// Runs inside withShadowRoot: see the order in preview.ts.
// true wraps the story in the .root that holds the reset and the custom properties.
// 'frame' renders the story in a modal <dialog> with the modal's classes, which place and size it.
export const withModalContainer: Decorator = (story, { parameters }) => {
  const { modalContainer } = parameters
  if (!modalContainer) return story()
  if (modalContainer === true) {
    return html`<div class="root">${story()}</div>`
  }
  return fullViewportTemplate(
    html`<dialog class="root modal" ${ref(openAsModal)}>
      <div class="frame">${story()}</div>
    </dialog>`,
  )
}
