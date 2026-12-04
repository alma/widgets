import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { isP1X } from '@/domain/utils/plan-kind'
import {
  getAnnualPercentageRate,
  getTotalCreditCost,
  getTotalPurchaseAmount,
} from '@/domain/utils/regulatory-figures'
import { priceFromCents } from '@/lib/price'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import totalBlockCss from '@/widgets/eligibility-modal/templates/schedule/total-block/total-block.css?inline'
import { totalBlockMessages } from '@/widgets/eligibility-modal/templates/schedule/total-block/total-block.messages'

export const totalBlockStyles: CSSResult = unsafeCSS(totalBlockCss)

export interface TotalBlockParams {
  currentPlan: EligibilityPlanToDisplay
  intl: IntlShape
}

const EUR: Intl.NumberFormatOptions = { style: 'currency', currency: 'EUR' }

const p1xFeesTemplate = (label: string, cost: string) =>
  html`<span>${label}</span><span class="credit-cost">${cost}</span>`

// Unlike the P1X label, the credit label is a bare text node, with no <span>.
const creditFeesTemplate = (label: string, cost: string) =>
  html`${label}<span class="credit-cost">${cost}</span>`

export const totalBlockTemplate = ({ currentPlan, intl }: TotalBlockParams): TemplateResult => {
  const total = priceFromCents(getTotalPurchaseAmount(currentPlan))
  const creditCost = intl.formatNumber(priceFromCents(getTotalCreditCost(currentPlan)), EUR)

  const fees = isP1X(currentPlan)
    ? p1xFeesTemplate(intl.formatMessage(totalBlockMessages.totalFees), creditCost)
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
      )

  const totalLabel = intl.formatMessage(totalBlockMessages.totalAmount)
  const totalAmount = intl.formatNumber(total || 0, EUR)
  const totalLine = html`<p class="total"><span>${totalLabel}</span>${totalAmount}</p>`
  const feesLine = html`<p class="fees">${fees}</p>`
  // No whitespace between the lines, which Prettier would add: the textContent has none.
  // prettier-ignore
  return html`<div class="total-block" data-testid="modal-summary">${totalLine}${feesLine}</div>`
}
