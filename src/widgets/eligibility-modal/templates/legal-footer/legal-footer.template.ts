import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { isCredit, isPayLater } from '@/domain/utils/plan-kind'
import {
  getCreditDurationInMonths,
  getCustomerFees,
  getCustomerLendingRate,
  getFinancedAmount,
  getInitialDeposit,
  getTotalCreditCost,
  getTotalPurchaseAmount,
} from '@/domain/utils/regulatory-figures'
import { secondsToMilliseconds } from '@/lib/date'
import { priceFromCents } from '@/lib/price'
import type { IntlShape, MessageDescriptor } from '@/shared/i18n/i18n.types'
import { formatRichText, type RichText } from '@/shared/i18n/rich-text'
import legalFooterCss from '@/widgets/eligibility-modal/templates/legal-footer/legal-footer.css?inline'
import { legalFooterMessages } from '@/widgets/eligibility-modal/templates/legal-footer/legal-footer.messages'

export const legalFooterStyles: CSSResult = unsafeCSS(legalFooterCss)

export interface LegalFooterParams {
  currentPlan: EligibilityPlanToDisplay
  intl: IntlShape
}

interface LegalMention {
  message: MessageDescriptor
  values: Record<string, string | number | RichText>
}

const link = (chunks: RichText) =>
  html`<a
    href="https://almapay.com"
    target="_blank"
    rel="noopener noreferrer"
    class="disclaimer-link"
    >${chunks}</a
  >`

const mail = (chunks: RichText) =>
  html`<a href="mailto:support@almapay.com" class="disclaimer-link">${chunks}</a>`

const disclaimer = (currentPlan: EligibilityPlanToDisplay, intl: IntlShape): RichText => {
  const isFrenchTransaction = currentPlan.transaction_country?.toUpperCase() === 'FR'
  const almaDisclaimer = formatRichText(intl, legalFooterMessages.disclaimer, {
    // Alma is a financing company in France and a payment institution everywhere else.
    status: intl.formatMessage(
      isFrenchTransaction
        ? legalFooterMessages.financingCompany
        : legalFooterMessages.paymentInstitution,
    ),
    link,
    mail,
  })

  // In France, a plan that costs the customer nothing must say the merchant pays for the credit.
  if (!isFrenchTransaction || getTotalCreditCost(currentPlan) !== 0) {
    return almaDisclaimer
  }
  return [intl.formatMessage(legalFooterMessages.creditCostBorneByMerchant), ' ', almaDisclaimer]
}

const legalMention = (currentPlan: EligibilityPlanToDisplay, intl: IntlShape): LegalMention => {
  const formatPrice = (cents: number, options?: Intl.NumberFormatOptions) =>
    intl.formatNumber(priceFromCents(cents), { ...options, style: 'currency', currency: 'EUR' })

  const values = {
    financedAmount: formatPrice(getFinancedAmount(currentPlan)),
    customerLendingRate: intl.formatNumber(getCustomerLendingRate(currentPlan), {
      style: 'percent',
      maximumFractionDigits: 2,
    }),
    purchaseAmount: formatPrice(currentPlan.purchase_amount),
    disclaimer: disclaimer(currentPlan, intl),
  }
  const pnxValues = {
    ...values,
    creditDurationInMonths: getCreditDurationInMonths(currentPlan),
    initialDeposit: formatPrice(getInitialDeposit(currentPlan)),
  }

  if (isCredit(currentPlan)) {
    return { message: legalFooterMessages.creditOrPnxWithoutFees, values: pnxValues }
  }

  const fees = getCustomerFees(currentPlan)
  const hasFees = fees > 0

  if (isPayLater(currentPlan)) {
    const { deferred_days: deferredDays, deferred_months: deferredMonths } = currentPlan
    const deferredDuration =
      deferredMonths > 0
        ? intl.formatMessage(legalFooterMessages.deferredMonths, { months: deferredMonths })
        : intl.formatMessage(legalFooterMessages.deferredDays, { days: deferredDays })
    const payLaterValues = {
      ...values,
      deferredDuration,
      totalDue: formatPrice(getTotalPurchaseAmount(currentPlan), {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      dueDate: intl.formatDate(
        secondsToMilliseconds(currentPlan.payment_plan?.[0]?.due_date ?? 0),
        { day: 'numeric', month: 'long', year: 'numeric' },
      ),
    }
    return hasFees
      ? {
          message: legalFooterMessages.payLaterWithFees,
          values: { ...payLaterValues, fees: formatPrice(fees) },
        }
      : { message: legalFooterMessages.payLaterWithoutFees, values: payLaterValues }
  }

  return hasFees
    ? {
        message: legalFooterMessages.pnxWithFees,
        values: { ...pnxValues, fees: formatPrice(fees) },
      }
    : { message: legalFooterMessages.creditOrPnxWithoutFees, values: pnxValues }
}

// Stays at the bottom of the modal while the content above it scrolls.
export const legalFooterTemplate = ({ currentPlan, intl }: LegalFooterParams): TemplateResult => {
  const { message, values } = legalMention(currentPlan, intl)
  const text = formatRichText(intl, message, values)
  return html`<div class="legal-footer">
    <p class="legal-mentions" data-testid="legal-mentions">${text}</p>
  </div>`
}
