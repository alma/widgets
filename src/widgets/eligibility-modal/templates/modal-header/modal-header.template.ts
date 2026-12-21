import { type CSSResultGroup, html, nothing, type TemplateResult, unsafeCSS } from 'lit'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import { formatRichText, type RichText } from '@/shared/i18n/rich-text'
import { almaLogoPillTemplate } from '@/shared/templates/alma-logo-pill/alma-logo-pill.template'
import {
  cardsStyles,
  cardsTemplate,
} from '@/widgets/eligibility-modal/templates/modal-header/cards/cards.template'
import type { Card } from '@/widgets/eligibility-modal/templates/modal-header/cards/cards.types'
import modalHeaderCss from '@/widgets/eligibility-modal/templates/modal-header/modal-header.css?inline'
import { modalHeaderMessages } from '@/widgets/eligibility-modal/templates/modal-header/modal-header.messages'

export const modalHeaderStyles: CSSResultGroup = [cardsStyles, unsafeCSS(modalHeaderCss)]

export interface ModalHeaderParams {
  cards?: Card[]
  intl: IntlShape
}

const em = (chunks: RichText) => html`<em class="title-accent">${chunks}</em>`

// The dialog takes its name from the title and its description from the subtitle.
export const modalHeaderTemplate = ({ cards, intl }: ModalHeaderParams): TemplateResult => {
  const title = formatRichText(intl, modalHeaderMessages.title, { em })
  const subtitle = intl.formatMessage(modalHeaderMessages.subtitle)
  // Prettier would wrap the texts in whitespace, which changes their textContent.
  // prettier-ignore
  return html`<div class="modal-header">
    ${almaLogoPillTemplate({ monochrome: false, size: 'lg' })}
    <div class="heading">
      <div
        id="modal-title"
        class="title"
        data-testid="modal-title-element"
        role="heading"
        aria-level="1"
      >${title}</div>
      <p id="modal-subtitle" class="subtitle">${subtitle}</p>
    </div>
    ${cards?.length ? cardsTemplate({ cards, intl }) : nothing}
  </div>`
}
