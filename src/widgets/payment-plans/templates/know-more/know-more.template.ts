import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import knowMoreCss from '@/widgets/payment-plans/templates/know-more/know-more.css?inline'
import { knowMoreMessages } from '@/widgets/payment-plans/templates/know-more/know-more.messages'

export const knowMoreStyles: CSSResult = unsafeCSS(knowMoreCss)

export interface KnowMoreParams {
  // The badge's line that says what the current plan costs. The inline has none.
  describedBy?: string
  onOpenModal: (event: MouseEvent) => void
}

// A button with the look of the Design System's link, since it opens the modal. No aria-label:
// voice control users say the visible text, in every locale.
export const knowMoreTemplate = (
  { describedBy, onOpenModal }: KnowMoreParams,
  intl: IntlShape,
): TemplateResult =>
  // No whitespace around the text, which Prettier would add.
  // prettier-ignore
  html`<button
    type="button"
    class="know-more"
    aria-haspopup="dialog"
    aria-describedby=${ifDefined(describedBy)}
    @click=${onOpenModal}
  >${intl.formatMessage(knowMoreMessages.knowMore)}</button>`
