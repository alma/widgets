import { type CSSResultGroup, html, nothing, type TemplateResult, unsafeCSS } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { requiresLegalDisclosure } from '@/domain/utils/plan-kind'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import {
  installmentStyles,
  installmentTemplate,
} from '@/widgets/eligibility-modal/templates/schedule/installment/installment.template'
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
  totalBlockStyles,
  warningMessageStyles,
  unsafeCSS(scheduleCss),
]

export interface ScheduleParams {
  currentPlan: EligibilityPlanToDisplay
  id?: string
  intl: IntlShape
}

export const scheduleTemplate = ({ currentPlan, id, intl }: ScheduleParams): TemplateResult => {
  const installments = (currentPlan?.payment_plan || []).map(
    (installment, index) =>
      html`<li class="schedule-item">${installmentTemplate({ installment, index, intl })}</li>`,
  )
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
