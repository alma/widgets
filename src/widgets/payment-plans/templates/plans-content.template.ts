import { type CSSResultGroup, html, nothing, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import { almaLogoPillTemplate } from '@/shared/templates/alma-logo-pill/alma-logo-pill.template'
import {
  type PlanSelectorParams,
  planSelectorStyles,
  planSelectorTemplate,
  type PlanSelectorTransition,
} from '@/shared/templates/plan-selector/plan-selector.template'
import {
  loaderStyles,
  loaderTemplate,
} from '@/widgets/payment-plans/templates/loader/loader.template'
import paymentPlansCss from '@/widgets/payment-plans/templates/payment-plans.css?inline'
import { plansContentMessages } from '@/widgets/payment-plans/templates/plans-content.messages'

export const plansContentStyles: CSSResultGroup = [
  planSelectorStyles,
  loaderStyles,
  unsafeCSS(paymentPlansCss),
]

const INFO_ID = 'payment-info-text'

// No ID, no alma-* class, no hideBorder and no alert region.
export const plansLoadingTemplate = (): TemplateResult =>
  html`<div class="root widget-container pending">${loaderTemplate()}</div>`

export interface PlansContentParams {
  plans: EligibilityPlanToDisplay[]
  current: number
  monochrome?: boolean
  hideBorder?: boolean
  // The end of the automatic round fades.
  transition?: PlanSelectorTransition
  info: TemplateResult | typeof nothing
  announceText: string
  // Without an eligible plan, the modal has nothing to show, so the link goes away.
  canOpenModal: boolean
  onOpenModal: (event: MouseEvent) => void
  // The mouse or the focus enters the badge, on the current plan too.
  onPlansEnter: () => void
  // Ineligible plans included.
  onPlanChange: PlanSelectorParams['onChange']
}

const plansTemplate = (
  { plans, current, transition, onPlanChange }: PlansContentParams,
  intl: IntlShape,
): TemplateResult =>
  planSelectorTemplate(
    {
      plans,
      current,
      transition,
      label: intl.formatMessage(plansContentMessages.listboxAriaLabel),
      describedBy: INFO_ID,
      className: 'badge',
      selectionFollowsFocus: true,
      onChange: onPlanChange,
    },
    intl,
  )

// A button with the look of the Design System's link, since it opens the modal. No aria-label:
// voice control users say the visible text, in every locale.
const knowMoreTemplate = (
  { monochrome, onOpenModal }: PlansContentParams,
  intl: IntlShape,
): TemplateResult =>
  // No whitespace around the text, which Prettier would add.
  // prettier-ignore
  html`<button
    type="button"
    class=${classMap({ 'know-more': true, monochrome: !!monochrome })}
    aria-haspopup="dialog"
    aria-describedby=${INFO_ID}
    @click=${onOpenModal}
  >${intl.formatMessage(plansContentMessages.knowMore)}</button>`

const infoTemplate = (params: PlansContentParams, intl: IntlShape): TemplateResult => {
  const { info, canOpenModal } = params
  const title = intl.formatMessage(plansContentMessages.paymentInfoSectionTitle)
  // No whitespace around the info, which Prettier would add: its textContent has none.
  // prettier-ignore
  const infoLine = html`<div class="info" id=${INFO_ID}>${info}</div>`
  return html`<div role="region" aria-labelledby="payment-info-title" class="info-container">
    <div id="payment-info-title" class="sr-only" role="heading" aria-level="2">${title}</div>
    ${infoLine}${canOpenModal ? knowMoreTemplate(params, intl) : nothing}
  </div>`
}

// On one line, so the region holds no whitespace between announcements.
const announcementTemplate = (text: string) =>
  html`<div role="alert" aria-live="assertive" class="root announce-text">${text}</div>`

export const plansContentTemplate = (
  params: PlansContentParams,
  intl: IntlShape,
): TemplateResult => {
  const { monochrome, hideBorder, announceText, onPlansEnter } = params
  const rootClasses = classMap({
    root: true,
    'widget-container': true,
    'hide-border': !!hideBorder,
  })
  const title = intl.formatMessage(plansContentMessages.sectionTitle)
  const logo = almaLogoPillTemplate({ monochrome: !!monochrome, size: 'md', testId: 'Alma-Logo' })
  // The whole badge stops the round: the link moves with the width of the info, and would slide
  // from under the mouse.
  const widget = html`<div
    class=${rootClasses}
    data-testid="widget-container"
    @focusin=${onPlansEnter}
    @pointerenter=${(event: PointerEvent) => event.pointerType === 'mouse' && onPlansEnter()}
  >
    <div role="region" aria-labelledby="payment-plans-title" class="primary-container">
      <div id="payment-plans-title" class="sr-only" role="heading" aria-level="2">${title}</div>
      ${logo}${plansTemplate(params, intl)}
    </div>
    ${infoTemplate(params, intl)}
  </div>`
  // One literal for both would put a text node between them.
  return html`${widget}${announcementTemplate(announceText)}`
}
