import { type CSSResultGroup, html, type TemplateResult, unsafeCSS } from 'lit'

import { StatusResponse } from '@/domain/api/eligibility.const'
import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { requiresLegalDisclosure } from '@/domain/utils/plan-kind'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import {
  planSelectorStyles,
  planSelectorTemplate,
} from '@/shared/templates/plan-selector/plan-selector.template'
import type { Card } from '@/widgets/eligibility-modal/eligibility-modal.types'
import {
  legalFooterStyles,
  legalFooterTemplate,
} from '@/widgets/eligibility-modal/templates/legal-footer/legal-footer.template'
import modalContentCss from '@/widgets/eligibility-modal/templates/modal-content.css?inline'
import { modalContentMessages } from '@/widgets/eligibility-modal/templates/modal-content.messages'
import {
  modalHeaderStyles,
  modalHeaderTemplate,
} from '@/widgets/eligibility-modal/templates/modal-header/modal-header.template'
import {
  modalShellStyles,
  modalShellTemplate,
} from '@/widgets/eligibility-modal/templates/modal-shell/modal-shell.template'
import {
  modalSkeletonStyles,
  modalSkeletonTemplate,
} from '@/widgets/eligibility-modal/templates/modal-skeleton/modal-skeleton.template'
import {
  noEligiblePlanStyles,
  noEligiblePlanTemplate,
} from '@/widgets/eligibility-modal/templates/no-eligible-plan/no-eligible-plan.template'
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
  modalHeaderStyles,
  planSelectorStyles,
  modalSkeletonStyles,
  noEligiblePlanStyles,
  scheduleStyles,
  legalFooterStyles,
  unsafeCSS(modalContentCss),
]

export interface ModalContentParams {
  eligiblePlans: EligibilityPlanToDisplay[]
  status: StatusResponse
  // Among the eligible plans.
  currentPlanIndex: number
  setCurrentPlanIndex: (index: number) => void
  minAmount?: number
  cards?: Card[]
  onClose: (event: MouseEvent) => void
  intl: IntlShape
}

type PlanCardParams = Pick<ModalContentParams, 'eligiblePlans' | 'setCurrentPlanIndex' | 'intl'> & {
  planIndex: number
}

const skipLinksOf = (intl: IntlShape): SkipLink[] => [
  { href: '#payment-plans', label: intl.formatMessage(modalContentMessages.skipToPaymentPlans) },
  {
    href: '#payment-schedule',
    label: intl.formatMessage(modalContentMessages.skipToPaymentSchedule),
  },
]

const planCardTemplate = ({
  eligiblePlans,
  planIndex,
  setCurrentPlanIndex,
  intl,
}: PlanCardParams) => {
  const plansTitle = intl.formatMessage(modalContentMessages.plansSectionTitle)
  const planSelector = planSelectorTemplate(
    {
      plans: eligiblePlans,
      current: planIndex,
      label: plansTitle,
      onChange: (index) => setCurrentPlanIndex(index),
    },
    intl,
  )
  return html`<div class="plan-card">
    <div
      id="payment-plans"
      class="plans"
      role="region"
      aria-labelledby="payment-plans-title"
      tabindex="-1"
    >
      <div id="payment-plans-title" class="sr-only" role="heading" aria-level="2">
        ${plansTitle}
      </div>
      ${planSelector}
    </div>
    ${scheduleTemplate({ currentPlan: eligiblePlans[planIndex], intl })}
  </div>`
}

export const modalContentTemplate = ({
  eligiblePlans,
  status,
  currentPlanIndex,
  setCurrentPlanIndex,
  minAmount,
  cards,
  onClose,
  intl,
}: ModalContentParams): TemplateResult => {
  const header = modalHeaderTemplate({ cards, intl })
  const shell = (content: TemplateResult, skipLinks?: TemplateResult, footer?: TemplateResult) =>
    modalShellTemplate({
      onClose,
      children: html`${skipLinks} ${header} ${content}`,
      footer,
      intl,
    })

  if (status === StatusResponse.PENDING) return shell(modalSkeletonTemplate())
  if (status === StatusResponse.FAILED)
    return shell(noEligiblePlanTemplate({ reason: { failed: true }, intl }))
  if (eligiblePlans.length === 0)
    return shell(noEligiblePlanTemplate({ reason: { minAmount }, intl }))

  // An index out of range falls back to the first plan: the schedule would read a missing plan.
  const planIndex = currentPlanIndex < eligiblePlans.length ? currentPlanIndex : 0
  const currentPlan = eligiblePlans[planIndex]
  return shell(
    planCardTemplate({ eligiblePlans, planIndex, setCurrentPlanIndex, intl }),
    // They lead to the plans and the schedule, so they only come with them.
    skipLinksTemplate({ skipLinks: skipLinksOf(intl), intl }),
    // P1X has no legal text, so no footer.
    requiresLegalDisclosure(currentPlan) ? legalFooterTemplate({ currentPlan, intl }) : undefined,
  )
}
