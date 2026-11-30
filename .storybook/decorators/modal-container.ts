import type { Decorator } from '@storybook/web-components-vite'
import { html } from 'lit'
import { ref } from 'lit/directives/ref.js'
import { action } from 'storybook/actions'

import { createIntl } from '@/shared/i18n/create-intl'
import styles from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.module.css'
import { modalShellTemplate } from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.template'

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

// main.css scopes some rules, .sr-only among them, to the open modal's container.
// 'frame' renders the shell in a modal <dialog> with the modal's classes,
// which place and size the shell and the layouts.
// 'shell' also wraps the story in the shell, whose header and content div the layouts' CSS relies on.
export const withModalContainer: Decorator = (story, { parameters, globals }) => {
  const { modalContainer } = parameters
  if (!modalContainer) return story()
  if (modalContainer === true) {
    return html`<div id="alma-widget-modal-main-container">${story()}</div>`
  }
  const content =
    modalContainer === 'shell'
      ? modalShellTemplate({
          onClose: action('onClose'),
          scrollable: true,
          children: story(),
          intl: createIntl(globals.locale),
        })
      : story()
  return fullViewportTemplate(
    html`<dialog id="alma-widget-modal-main-container" class=${styles.modal} ${ref(openAsModal)}>
      <div class=${styles.frame}>${content}</div>
    </dialog>`,
  )
}
