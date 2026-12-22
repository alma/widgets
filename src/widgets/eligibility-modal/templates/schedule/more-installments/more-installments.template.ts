import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'

import type { PaymentPlan } from '@/domain/plans.types'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import { formatRichText, type RichText } from '@/shared/i18n/rich-text'
import moreInstallmentsCss from '@/widgets/eligibility-modal/templates/schedule/more-installments/more-installments.css?inline'
import { moreInstallmentsMessages } from '@/widgets/eligibility-modal/templates/schedule/more-installments/more-installments.messages'
import { formatPrice } from '@/widgets/eligibility-modal/utils/format'

export const moreInstallmentsStyles: CSSResult = unsafeCSS(moreInstallmentsCss)

export interface MoreInstallmentsParams {
  // The installments that the row stands for: at least two.
  installments: PaymentPlan[]
  intl: IntlShape
}

const strong = (chunks: RichText) => html`<strong>${chunks}</strong>`

export const moreInstallmentsTemplate = ({
  installments,
  intl,
}: MoreInstallmentsParams): TemplateResult => {
  const [{ total_amount: amount }] = installments
  const count = installments.length
  const text = installments.every((installment) => installment.total_amount === amount)
    ? formatRichText(intl, moreInstallmentsMessages.withAmount, {
        count,
        amount: formatPrice(intl, amount),
        strong,
      })
    : formatRichText(intl, moreInstallmentsMessages.withoutAmount, { count, strong })
  // The span keeps the space after </strong>, which a flex item would drop.
  return html`<div class="more-installments" data-testid="more-installments">
    <span>${text}</span>
  </div>`
}
