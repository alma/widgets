import { type CSSResultGroup, html, nothing, type TemplateResult, unsafeCSS } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'

import type { EligibilityPlanToDisplay, PaymentPlan } from '@/domain/plans.types'
import { requiresLegalDisclosure } from '@/domain/utils/plan-kind'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import {
  installmentStyles,
  installmentTemplate,
} from '@/widgets/eligibility-modal/templates/schedule/installment/installment.template'
import {
  moreInstallmentsStyles,
  moreInstallmentsTemplate,
} from '@/widgets/eligibility-modal/templates/schedule/more-installments/more-installments.template'
import scheduleCss from '@/widgets/eligibility-modal/templates/schedule/schedule.css?inline'
import { scheduleMessages } from '@/widgets/eligibility-modal/templates/schedule/schedule.messages'
import {
  totalBlockStyles,
  totalBlockTemplate,
} from '@/widgets/eligibility-modal/templates/schedule/total-block/total-block.template'
import {
  warningMessageStyles,
  warningMessageTemplate,
} from '@/widgets/eligibility-modal/templates/schedule/warning-message/warning-message.template'

export const scheduleStyles: CSSResultGroup = [
  installmentStyles,
  moreInstallmentsStyles,
  totalBlockStyles,
  warningMessageStyles,
  unsafeCSS(scheduleCss),
]

export interface ScheduleParams {
  currentPlan: EligibilityPlanToDisplay
  id?: string
  intl: IntlShape
}

// Above this, the schedule shows the first two installments, one row for the others, then the last.
const MAX_LISTED_INSTALLMENTS = 4
const LISTED_FIRST = 2

const scheduleRows = (installments: PaymentPlan[], intl: IntlShape): TemplateResult[] => {
  const row = (installment: PaymentPlan, index: number) =>
    html`<li class="schedule-item">${installmentTemplate({ installment, index, intl })}</li>`
  if (installments.length <= MAX_LISTED_INSTALLMENTS) return installments.map(row)
  const lastIndex = installments.length - 1
  const hidden = installments.slice(LISTED_FIRST, lastIndex)
  return [
    ...installments.slice(0, LISTED_FIRST).map(row),
    html`<li class="schedule-item">
      ${moreInstallmentsTemplate({ installments: hidden, intl })}
    </li>`,
    row(installments[lastIndex], lastIndex),
  ]
}

export const scheduleTemplate = ({ currentPlan, id, intl }: ScheduleParams): TemplateResult => {
  const installments = scheduleRows(currentPlan?.payment_plan || [], intl)
  // P1X has no warning. The legal mentions sit in the modal's footer.
  const warning = requiresLegalDisclosure(currentPlan)
    ? warningMessageTemplate({ currentPlan, intl })
    : nothing
  const title = intl.formatMessage(scheduleMessages.scheduleTitle)
  return html`<div
    id=${ifDefined(id)}
    class="schedule-container"
    role="region"
    aria-labelledby="payment-schedule-title"
    aria-describedby="payment-schedule-description"
    tabindex="-1"
  >
    <div id="payment-schedule-title" class="sr-only" role="heading" aria-level="2">${title}</div>
    <div id="payment-schedule-description">
      <ul class="schedule" data-testid="modal-installments-element">
        ${installments}
      </ul>
      <div class="summary">${totalBlockTemplate({ currentPlan, intl })} ${warning}</div>
    </div>
  </div>`
}
