import { type CSSResultGroup, html, nothing, type TemplateResult, unsafeCSS } from 'lit'

import { StatusResponse } from '@/domain/api/eligibility.const'
import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { isP1X } from '@/domain/utils/plan-kind'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import {
  loadingIndicatorStyles,
  loadingIndicatorTemplate,
} from '@/widgets/eligibility-modal/templates/loading-indicator/loading-indicator.template'
import modalContentCss from '@/widgets/eligibility-modal/templates/modal-content.css?inline'
import { modalContentMessages } from '@/widgets/eligibility-modal/templates/modal-content.messages'
import type { Card } from '@/widgets/eligibility-modal/templates/modal-layout/cards/cards.types'
import {
  modalLayoutStyles,
  modalLayoutTemplate,
} from '@/widgets/eligibility-modal/templates/modal-layout/modal-layout.template'
import {
  modalShellStyles,
  modalShellTemplate,
} from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.template'
import {
  type PlanTabsParams,
  planTabsStyles,
  planTabsTemplate,
} from '@/widgets/eligibility-modal/templates/plan-tabs/plan-tabs.template'
import {
  scheduleStyles,
  scheduleTemplate,
} from '@/widgets/eligibility-modal/templates/schedule/schedule.template'
import {
  type SkipLink,
  skipLinksStyles,
  skipLinksTemplate,
} from '@/widgets/eligibility-modal/templates/skip-links/skip-links.template'

export const modalContentStyles: CSSResultGroup = [
  modalShellStyles,
  skipLinksStyles,
  planTabsStyles,
  loadingIndicatorStyles,
  modalLayoutStyles,
  scheduleStyles,
  unsafeCSS(modalContentCss),
]

export interface ModalContentParams {
  eligiblePlans: EligibilityPlanToDisplay[]
  // Over every plan the modal received, eligible or not.
  isSomePlanDeferred: boolean
  status: StatusResponse
  // Among the eligible plans.
  currentPlanIndex: number
  setCurrentPlanIndex: PlanTabsParams['setCurrentPlanIndex']
  // Whether desktopMediaQuery matches.
  isBigScreen: boolean
  cards?: Card[]
  onClose: (event: MouseEvent) => void
  intl: IntlShape
}

type StatusContentParams = Pick<
  ModalContentParams,
  'status' | 'eligiblePlans' | 'currentPlanIndex' | 'setCurrentPlanIndex' | 'intl'
>

const skipLinksOf = (intl: IntlShape): SkipLink[] =>
  [
    { href: '#payment-plans', message: modalContentMessages.skipToPaymentPlans },
    { href: '#payment-info', message: modalContentMessages.skipToPaymentInfo },
    { href: '#payment-schedule', message: modalContentMessages.skipToPaymentSchedule },
  ].map(({ href, message }) => ({
    href,
    labelId: message.id,
    defaultMessage: intl.formatMessage(message),
  }))

const statusContentTemplate = ({
  status,
  eligiblePlans,
  currentPlanIndex,
  setCurrentPlanIndex,
  intl,
}: StatusContentParams) => {
  if (status === StatusResponse.PENDING) {
    return html`<div class="loader" role="status" aria-live="polite">
      ${loadingIndicatorTemplate()}
    </div>`
  }
  if (status !== StatusResponse.SUCCESS) {
    return nothing
  }
  if (eligiblePlans.length === 0) {
    const text = intl.formatMessage(modalContentMessages.noEligibility)
    return html`<div class="no-eligibility" role="alert">${text}</div>`
  }
  return html`<div role="region" aria-labelledby="payment-plans-title">
      ${planTabsTemplate({
        id: 'payment-plans',
        eligibilityPlans: eligiblePlans,
        currentPlanIndex,
        setCurrentPlanIndex,
        intl,
      })}
    </div>
    <div class="schedule-area">
      <div class="vertical-line"></div>
      ${scheduleTemplate({ id: 'payment-schedule', currentPlan: eligiblePlans[currentPlanIndex], intl })}
    </div>`
}

export const modalContentTemplate = ({
  eligiblePlans,
  isSomePlanDeferred,
  status,
  currentPlanIndex,
  setCurrentPlanIndex,
  isBigScreen,
  cards,
  onClose,
  intl,
}: ModalContentParams): TemplateResult => {
  // An index out of range falls back to the first plan: the schedule would read a missing plan.
  const planIndex = currentPlanIndex < eligiblePlans.length ? currentPlanIndex : 0
  const currentPlan = eligiblePlans[planIndex] as EligibilityPlanToDisplay | undefined
  const layout = modalLayoutTemplate({
    isBigScreen,
    isSomePlanDeferred,
    cards,
    isCurrentPlanP1X: currentPlan ? isP1X(currentPlan) : false,
    children: statusContentTemplate({
      status,
      eligiblePlans,
      currentPlanIndex: planIndex,
      setCurrentPlanIndex,
      intl,
    }),
    intl,
  })
  return modalShellTemplate({
    onClose,
    scrollable: true,
    children: html`${skipLinksTemplate({ skipLinks: skipLinksOf(intl), intl })}${layout}`,
    intl,
  })
}
