import type { ConfigPlan, EligibilityPlan, EligibilityPlanToDisplay } from '@/domain/plans.types'
import { isP1X } from '@/domain/utils/plan-kind'

type AmountRange = { minAmount?: number; maxAmount?: number }

const isInAmountRange = (
  amount: number,
  { minAmount = -Infinity, maxAmount = Infinity }: AmountRange,
) => amount >= minAmount && amount <= maxAmount

const intersectAmountRanges = (first: AmountRange, second: AmountRange = {}): AmountRange => {
  const minimums = [first.minAmount, second.minAmount].filter((amount) => amount !== undefined)
  const maximums = [first.maxAmount, second.maxAmount].filter((amount) => amount !== undefined)
  return {
    ...(minimums.length > 0 && { minAmount: Math.max(...minimums) }),
    ...(maximums.length > 0 && { maxAmount: Math.min(...maximums) }),
  }
}

// The API sends purchase_amount only when the amount is the reason. Without it there is no
// "À partir de" or "Jusqu'à" to show.
const getConstraintsAmountRange = (plan: EligibilityPlan): AmountRange | undefined => {
  const constraints = plan.eligible ? undefined : plan.constraints?.purchase_amount
  if (!constraints) return undefined
  return { minAmount: constraints.minimum, maxAmount: constraints.maximum }
}

const deferredDaysOf = (months = 0, days = 0) => months * 30 + days

const findConfigPlan = (plan: EligibilityPlan, configPlans: ConfigPlan[]) =>
  configPlans.find(
    (configPlan) =>
      plan.installments_count === configPlan.installmentsCount &&
      deferredDaysOf(plan.deferred_months, plan.deferred_days) ===
        deferredDaysOf(configPlan.deferredMonths, configPlan.deferredDays),
  )

const getConfigAmountRange = (
  plan: EligibilityPlan,
  configPlans?: ConfigPlan[],
): AmountRange | undefined => (configPlans ? findConfigPlan(plan, configPlans) : {})

const isDisplayable = (plan: EligibilityPlan) =>
  plan.eligible || getConstraintsAmountRange(plan) !== undefined

const toDisplayPlan = (
  plan: EligibilityPlan,
  configRange: AmountRange,
): EligibilityPlanToDisplay => {
  const amountRange = intersectAmountRanges(configRange, getConstraintsAmountRange(plan))
  return {
    ...plan,
    ...amountRange,
    eligible: plan.eligible && isInAmountRange(plan.purchase_amount, amountRange),
  }
}

const filterEligibility = (
  eligibilities: EligibilityPlan[],
  configPlans?: ConfigPlan[],
): EligibilityPlanToDisplay[] => {
  // Without the merchant's config plans, the widget offers every plan but P1X.
  const candidatePlans = configPlans ? eligibilities : eligibilities.filter((plan) => !isP1X(plan))
  return candidatePlans.filter(isDisplayable).flatMap((plan) => {
    const configRange = getConfigAmountRange(plan, configPlans)
    return configRange ? [toDisplayPlan(plan, configRange)] : []
  })
}

export const filterEligiblePlans = (
  plans: EligibilityPlanToDisplay[],
): EligibilityPlanToDisplay[] => plans.filter((plan) => plan.eligible)

export default filterEligibility
