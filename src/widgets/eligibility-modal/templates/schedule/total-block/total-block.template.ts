import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { isP1X } from '@/domain/utils/plan-kind'
import {
  getAnnualPercentageRate,
  getTotalCreditCost,
  getTotalPurchaseAmount,
} from '@/domain/utils/regulatory-figures'
import { priceFromCents } from '@/lib/price'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import STATIC_CUSTOMISATION_CLASSES from '@/widgets/eligibility-modal/eligibility-modal.const'
import totalBlockCss from '@/widgets/eligibility-modal/templates/schedule/total-block/total-block.css?inline'
import { totalBlockMessages } from '@/widgets/eligibility-modal/templates/schedule/total-block/total-block.messages'

export const totalBlockStyles: CSSResult = unsafeCSS(totalBlockCss)

export interface TotalBlockParams {
  currentPlan: EligibilityPlanToDisplay
  intl: IntlShape
}

const EUR: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR' }

type ClassInfo = ReturnType<typeof classMap>

const p1xFeesTemplate = (label: string, cost: string, costClasses: ClassInfo) =>
  html`<span>${label}</span><span class=${costClasses}>${cost}</span>`

// Unlike the P1X label, the credit label is a bare text node, with no <span>.
const creditFeesTemplate = (label: string, cost: string, costClasses: ClassInfo) =>
  html`${label}<span class=${costClasses}>${cost}</span>`

export const totalBlockTemplate = ({ currentPlan, intl }: TotalBlockParams): TemplateResult => {
  const total = priceFromCents(getTotalPurchaseAmount(currentPlan))
  const creditCost = intl.formatNumber(priceFromCents(getTotalCreditCost(currentPlan)), EUR)
  const creditCostClasses = 'credit-cost'

  const fees = isP1X(currentPlan)
    ? p1xFeesTemplate(
        intl.formatMessage(totalBlockMessages.totalFees),
        creditCost,
        creditCostClasses,
      )
    : creditFeesTemplate(
        intl.formatMessage(totalBlockMessages.totalCreditCost),
        intl.formatMessage(totalBlockMessages.creditCostDisplay, {
          creditCost,
          annualPercentageRate: intl.formatNumber(getAnnualPercentageRate(currentPlan), {
            style: 'percent',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
        }),
        creditCostClasses,
      )

  const containerClasses = classMap({
    'total-block': true,
    [STATIC_CUSTOMISATION_CLASSES.summary]: true,
  })
  const totalClasses = classMap({
    total: true,
    [STATIC_CUSTOMISATION_CLASSES.scheduleTotal]: true,
  })
  const feesClasses = classMap({
    fees: true,
    [STATIC_CUSTOMISATION_CLASSES.scheduleCredit]: true,
  })
  const totalLabel = intl.formatMessage(totalBlockMessages.totalAmount)
  const totalAmount = intl.formatNumber(total || 0, EUR)
  const totalLine = html`<p class=${totalClasses}><span>${totalLabel}</span>${totalAmount}</p>`
  const feesLine = html`<p class=${feesClasses}>${fees}</p>`
  // No whitespace between the lines, which Prettier would add: the textContent has none.
  // prettier-ignore
  return html`<div class=${containerClasses} data-testid="modal-summary">${totalLine}${feesLine}</div>`
}
