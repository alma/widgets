import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import { ifDefined } from 'lit/directives/if-defined.js'

import type { PaymentPlan } from '@/domain/plans.types'
import { isToday, secondsToMilliseconds } from '@/lib/date'
import { priceFromCents } from '@/lib/price'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import installmentCss from '@/widgets/eligibility-modal/templates/schedule/installment/installment.css?inline'
import { installmentMessages } from '@/widgets/eligibility-modal/templates/schedule/installment/installment.messages'

export const installmentStyles: CSSResult = unsafeCSS(installmentCss)

export interface InstallmentParams {
  installment: PaymentPlan
  index: number
  intl: IntlShape
}

export const installmentTemplate = ({
  installment,
  index,
  intl,
}: InstallmentParams): TemplateResult => {
  const dueDate = secondsToMilliseconds(installment.due_date)
  const date = isToday(dueDate)
    ? html`<strong>${intl.formatMessage(installmentMessages.today)}</strong>`
    : intl.formatDate(dueDate, { day: 'numeric', month: 'long', year: 'numeric' })
  const amount = intl.formatNumber(priceFromCents(installment.total_amount), {
    style: 'currency',
    currency: 'EUR',
  })
  const dotClasses = classMap({ dot: true, 'is-current': index === 0 })
  // No class attribute at all on the other rows.
  const amountClass = index === 0 ? 'bold' : undefined
  // No whitespace between the tags, which Prettier would add:
  // the textContent has none, such as "Aujourd'hui151,35 €".
  // prettier-ignore
  const dateBlock = html`<div class="date"><div class=${dotClasses}></div>${date}</div>`
  const amountBlock = html`<div class=${ifDefined(amountClass)}>${amount}</div>`
  // prettier-ignore
  return html`<div class="installment" data-testid="installment-${index}">${dateBlock}${amountBlock}</div>`
}
