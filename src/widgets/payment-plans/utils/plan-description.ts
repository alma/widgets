import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { getDeferredDays, isP1X, isPayLater } from '@/domain/utils/plan-kind'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import { planDescriptionMessages } from '@/widgets/payment-plans/utils/plan-description.messages'

export const getPlanDescription = (plan: EligibilityPlanToDisplay, intl: IntlShape): string => {
  if (isP1X(plan)) {
    return intl.formatMessage(planDescriptionMessages.payNow)
  }
  if (isPayLater(plan)) {
    return intl.formatMessage(planDescriptionMessages.payDeferred, {
      deferredTime: intl.formatMessage(planDescriptionMessages.deferredDays, {
        days: getDeferredDays(plan),
      }),
    })
  }

  return `${plan.installments_count}x`
}
