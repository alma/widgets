import { type CSSResult, html, nothing, type TemplateResult, unsafeCSS } from 'lit'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import { crossTemplate } from '@/shared/templates/icons/cross.template'
import modalShellCss from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.css?inline'
import { modalShellMessages } from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.messages'

export const modalShellStyles: CSSResult = unsafeCSS(modalShellCss)

export interface ModalShellParams {
  children?: unknown
  // Stays put below the content, which scrolls.
  footer?: unknown
  onClose: (event: MouseEvent) => void
  intl: IntlShape
}

export const modalShellTemplate = ({
  children,
  footer,
  onClose,
  intl,
}: ModalShellParams): TemplateResult => {
  const closeLabel = intl.formatMessage(modalShellMessages.closeButtonAriaLabel)
  return html`<button
      type="button"
      @click=${onClose}
      class="close-button"
      data-testid="modal-close-button"
      aria-label=${closeLabel}
    >
      ${crossTemplate()}
    </button>
    <div class="content">${children}</div>
    ${footer ?? nothing}`
}
