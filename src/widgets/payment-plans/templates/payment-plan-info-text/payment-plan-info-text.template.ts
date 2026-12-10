import { type CSSResult, html, nothing, type TemplateResult, unsafeCSS } from 'lit'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { isCredit, isP1X, requiresLegalDisclosure } from '@/domain/utils/plan-kind'
import { shouldNotifyCustomerOfNoFees } from '@/domain/utils/regulatory-figures'
import { secondsToMilliseconds } from '@/lib/date'
import { priceFromCents } from '@/lib/price'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import { formatRichText, type RichText } from '@/shared/i18n/rich-text'
import paymentPlanInfoTextCss from '@/widgets/payment-plans/templates/payment-plan-info-text/payment-plan-info-text.css?inline'
import { paymentPlanInfoTextMessages } from '@/widgets/payment-plans/templates/payment-plan-info-text/payment-plan-info-text.messages'

export const paymentPlanInfoTextStyles: CSSResult = unsafeCSS(paymentPlanInfoTextCss)

// Euros whatever the locale. A template, so the amount gets its own text node.
const eurosTemplate = (intl: IntlShape, cents: number) =>
  html`${intl.formatNumber(priceFromCents(cents), { style: 'currency', currency: 'EUR' })}`

const dueDateTemplate = (intl: IntlShape, dueDate: number) =>
  html`${intl.formatDate(secondsToMilliseconds(dueDate), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`

// A space and the message: two text nodes.
const noFeeTemplate = (plan: EligibilityPlanToDisplay, intl: IntlShape) =>
  shouldNotifyCustomerOfNoFees(plan)
    ? html`${' '}${intl.formatMessage(paymentPlanInfoTextMessages.noFee)}`
    : nothing

const lineTemplate = (text: RichText, noFee: TemplateResult | typeof nothing = nothing) =>
  html`<p>${text}${noFee}</p>`

// No check of `eligible`, which always holds here: ineligible plans return before.
const knowMoreTemplate = (plan: EligibilityPlanToDisplay, intl: IntlShape) => {
  if (!requiresLegalDisclosure(plan)) return nothing

  const text = intl.formatMessage(paymentPlanInfoTextMessages.credit)
  return html`<p class="open-modal-info">${text}</p>`
}

// Not one literal with both <p>: Prettier would put a newline between them, which adds a text node.
const withKnowMoreTemplate = (
  line: TemplateResult,
  plan: EligibilityPlanToDisplay,
  intl: IntlShape,
) => html`${line}${knowMoreTemplate(plan, intl)}`

export interface PaymentPlanInfoTextParams {
  plan: EligibilityPlanToDisplay
  intl: IntlShape
}

export const paymentPlanInfoTextTemplate = ({
  plan,
  intl,
}: PaymentPlanInfoTextParams): TemplateResult => {
  const {
    deferred_days: deferredDays,
    deferred_months: deferredMonths,
    installments_count: installmentsCount,
    eligible,
    purchase_amount: purchaseAmount,
    minAmount = 0,
    maxAmount = 0,
    payment_plan: paymentPlan,
  } = plan
  const deferredDaysCount = deferredDays + deferredMonths * 30

  if (!eligible) {
    const text =
      purchaseAmount > maxAmount
        ? formatRichText(intl, paymentPlanInfoTextMessages.ineligibleGreaterThanMax, {
            maxAmount: eurosTemplate(intl, maxAmount),
          })
        : formatRichText(intl, paymentPlanInfoTextMessages.ineligibleLowerThanMin, {
            minAmount: eurosTemplate(intl, minAmount),
          })
    return lineTemplate(text)
  }
  if (!paymentPlan) {
    // Never happens: the API sends payment_plan with every eligible plan.
    throw Error(
      `No payment plan provided for payment in ${installmentsCount} installments. Please contact us if you see this error.`,
    )
  }

  const noFee = noFeeTemplate(plan, intl)

  if (deferredDaysCount !== 0 && installmentsCount === 1) {
    const text = formatRichText(intl, paymentPlanInfoTextMessages.deferred, {
      totalAmount: eurosTemplate(intl, paymentPlan[0].total_amount),
      dueDate: dueDateTemplate(intl, paymentPlan[0].due_date),
    })
    return withKnowMoreTemplate(lineTemplate(text, noFee), plan, intl)
  }

  if (isP1X(plan)) {
    const text = formatRichText(intl, paymentPlanInfoTextMessages.payNow, {
      totalAmount: eurosTemplate(intl, paymentPlan[0].total_amount),
    })
    return lineTemplate(text, noFee)
  }

  if (isCredit(plan)) {
    return html`${knowMoreTemplate(plan, intl)}`
  }

  const areInstallmentsOfSameAmount = paymentPlan.every(
    (installment, index) => index === 0 || installment.total_amount === paymentPlan[0].total_amount,
  )

  const text = areInstallmentsOfSameAmount
    ? formatRichText(intl, paymentPlanInfoTextMessages.multipleInstallmentsSameAmount, {
        totalAmount: eurosTemplate(intl, paymentPlan[0].total_amount),
        installmentsCount,
      })
    : formatRichText(intl, paymentPlanInfoTextMessages.multipleInstallments, {
        firstInstallmentAmount: eurosTemplate(intl, paymentPlan[0].total_amount),
        numberOfRemainingInstallments: installmentsCount - 1,
        othersInstallmentAmount: eurosTemplate(intl, paymentPlan[1].total_amount),
      })
  return withKnowMoreTemplate(lineTemplate(text, noFee), plan, intl)
}
