import { type CSSResultGroup, html, nothing, type TemplateResult, unsafeCSS } from 'lit'

import { StatusResponse } from '@/domain/api/eligibility.const'
import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { requiresLegalDisclosure } from '@/domain/utils/plan-kind'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import {
  planSelectorStyles,
  planSelectorTemplate,
} from '@/shared/templates/plan-selector/plan-selector.template'
import {
  legalFooterStyles,
  legalFooterTemplate,
} from '@/widgets/eligibility-modal/templates/legal-footer/legal-footer.template'
import modalContentCss from '@/widgets/eligibility-modal/templates/modal-content.css?inline'
import { modalContentMessages } from '@/widgets/eligibility-modal/templates/modal-content.messages'
import type { Card } from '@/widgets/eligibility-modal/templates/modal-header/cards/cards.types'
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
  // In cents: the smallest minimum above the cart, when no plan is eligible.
  minAmount?: number
  cards?: Card[]
  onClose: (event: MouseEvent) => void
  intl: IntlShape
}

type PlanCardParams = Pick<ModalContentParams, 'eligiblePlans' | 'setCurrentPlanIndex' | 'intl'> & {
  currentPlan: EligibilityPlanToDisplay
  planIndex: number
}

const skipLinksOf = (intl: IntlShape): SkipLink[] =>
  [
    { href: '#payment-plans', message: modalContentMessages.skipToPaymentPlans },
    { href: '#payment-schedule', message: modalContentMessages.skipToPaymentSchedule },
  ].map(({ href, message }) => ({
    href,
    labelId: message.id,
    defaultMessage: intl.formatMessage(message),
  }))

const planCardTemplate = ({
  eligiblePlans,
  currentPlan,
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
      id: 'payment-plans',
      onChange: (index) => setCurrentPlanIndex(index),
    },
    intl,
  )
  return html`<div class="plan-card">
    <div class="plans" role="region" aria-labelledby="payment-plans-title">
      <div id="payment-plans-title" class="sr-only" role="heading" aria-level="2">
        ${plansTitle}
      </div>
      ${planSelector}
    </div>
    ${scheduleTemplate({ id: 'payment-schedule', currentPlan, intl })}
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
  // An index out of range falls back to the first plan: the schedule would read a missing plan.
  const planIndex = currentPlanIndex < eligiblePlans.length ? currentPlanIndex : 0
  const currentPlan = eligiblePlans[planIndex] as EligibilityPlanToDisplay | undefined
  const isLoaded = status === StatusResponse.SUCCESS

  let statusContent: unknown = nothing
  if (status === StatusResponse.PENDING) {
    statusContent = modalSkeletonTemplate()
  } else if (status === StatusResponse.FAILED) {
    statusContent = noEligiblePlanTemplate({ failed: true, intl })
  } else if (isLoaded && !currentPlan) {
    statusContent = noEligiblePlanTemplate({ minAmount, intl })
  } else if (isLoaded && currentPlan) {
    statusContent = planCardTemplate({
      eligiblePlans,
      currentPlan,
      planIndex,
      setCurrentPlanIndex,
      intl,
    })
  }

  // The skip links lead to the plans and the schedule, so they only come with them.
  const skipLinks =
    isLoaded && currentPlan ? skipLinksTemplate({ skipLinks: skipLinksOf(intl), intl }) : nothing

  // P1X has no legal text, so no footer.
  const footer =
    isLoaded && currentPlan && requiresLegalDisclosure(currentPlan)
      ? legalFooterTemplate({ currentPlan, intl })
      : nothing

  return modalShellTemplate({
    onClose,
    children: html`${skipLinks} ${modalHeaderTemplate({ cards, intl })} ${statusContent}`,
    footer,
    intl,
  })
}
