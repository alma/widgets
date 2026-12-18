import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import { ifDefined } from 'lit/directives/if-defined.js'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import knowMoreCss from '@/widgets/payment-plans/templates/know-more/know-more.css?inline'
import { knowMoreMessages } from '@/widgets/payment-plans/templates/know-more/know-more.messages'

export const knowMoreStyles: CSSResult = unsafeCSS(knowMoreCss)

export interface KnowMoreParams {
  // The badge's line that says what the current plan costs. The inline has none.
  describedBy?: string
  monochrome?: boolean
  onOpenModal: (event: MouseEvent) => void
}

// A button with the look of the Design System's link, since it opens the modal. No aria-label:
// voice control users say the visible text, in every locale.
export const knowMoreTemplate = (
  { describedBy, monochrome, onOpenModal }: KnowMoreParams,
  intl: IntlShape,
): TemplateResult =>
  // No whitespace around the text, which Prettier would add.
  // prettier-ignore
  html`<button
    type="button"
    class=${classMap({ 'know-more': true, monochrome: !!monochrome })}
    aria-haspopup="dialog"
    aria-describedby=${ifDefined(describedBy)}
    @click=${onOpenModal}
  >${intl.formatMessage(knowMoreMessages.knowMore)}</button>`
