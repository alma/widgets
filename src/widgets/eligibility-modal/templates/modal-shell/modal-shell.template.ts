import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import { crossTemplate } from '@/shared/templates/icons/cross.template'
import { withClassName } from '@/shared/utils/class-name'
import STATIC_CUSTOMISATION_CLASSES from '@/widgets/eligibility-modal/eligibility-modal.const'
import modalShellCss from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.css?inline'
import { modalShellMessages } from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.messages'

export const modalShellStyles: CSSResult = unsafeCSS(modalShellCss)

export interface ModalShellParams {
  children?: unknown
  onClose: (event: MouseEvent) => void
  contentClassName?: string
  scrollable?: boolean
  intl: IntlShape
}

export const modalShellTemplate = ({
  children,
  onClose,
  contentClassName,
  scrollable = false,
  intl,
}: ModalShellParams): TemplateResult => {
  const closeButtonClasses = classMap({
    'close-button': true,
    [STATIC_CUSTOMISATION_CLASSES.closeButton]: true,
  })
  const contentClasses = classMap({
    ...withClassName('content', contentClassName),
    'content-scrollable': scrollable,
  })
  const closeLabel = intl.formatMessage(modalShellMessages.closeButtonAriaLabel)
  return html`<div class="header">
      <button
        type="button"
        @click=${onClose}
        class=${closeButtonClasses}
        data-testid="modal-close-button"
        aria-label=${closeLabel}
      >
        ${crossTemplate()}
      </button>
    </div>
    <div class=${contentClasses}>${children}</div>`
}
