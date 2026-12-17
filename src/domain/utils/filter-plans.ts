import type { ConfigPlan, EligibilityPlan, EligibilityPlanToDisplay } from '@/domain/plans.types'
import { isP1X } from '@/domain/utils/plan-kind'

const isPlanEligible = (plan: EligibilityPlan, configPlan?: ConfigPlan) => {
  if (!plan.eligible) {
    return false
  }
  return configPlan
    ? plan.purchase_amount >= configPlan?.minAmount && plan.purchase_amount <= configPlan?.maxAmount
    : false
}

const getPaymentPlanBoundaries = (plan: EligibilityPlan, configPlan?: ConfigPlan) => {
  // When the plan is not eligible, the purchase amount constraints is given from the merchant config
  const purchaseAmountConstraints = plan.eligible ? undefined : plan.constraints?.purchase_amount
  if (purchaseAmountConstraints && configPlan) {
    return {
      minAmount: Math.max(configPlan.minAmount, purchaseAmountConstraints?.minimum),
      maxAmount: Math.min(configPlan.maxAmount, purchaseAmountConstraints?.maximum),
    }
  }
  return configPlan ?? {}
}

// Without the merchant's plans, the API's limits are the only amounts an ineligible plan can show.
// Without them, it would show "Jusqu'à 0 €", so it's hidden, as with the merchant's plans.
const withApiAmounts = (plan: EligibilityPlan): EligibilityPlanToDisplay => {
  if (plan.eligible) return plan
  const constraints = plan.constraints?.purchase_amount
  if (!constraints) return { ...plan, hidden: true }
  return { ...plan, minAmount: constraints.minimum, maxAmount: constraints.maximum }
}

const filterEligibility = (
  eligibilities: EligibilityPlan[],
  configPlans?: ConfigPlan[],
): EligibilityPlanToDisplay[] => {
  // Remove P1X if no configuration is provided
  if (!configPlans) {
    return eligibilities.filter((plan) => !isP1X(plan)).map(withApiAmounts)
  }

  // Else check if the plan is eligible regarding the related configPlan
  return eligibilities.map((plan) => {
    const eligibilityDeferredDays =
      (plan.deferred_months ? plan.deferred_months : 0) * 30 +
      (plan.deferred_days ? plan.deferred_days : 0)

    // find the related configPlan
    const relatedConfigPlan = configPlans.find((configPlan) => {
      const configPlanDeferredDays =
        (configPlan.deferredMonths ? configPlan.deferredMonths : 0) * 30 +
        (configPlan.deferredDays ? configPlan.deferredDays : 0)
      return (
        plan.installments_count === configPlan.installmentsCount &&
        eligibilityDeferredDays === configPlanDeferredDays
      )
    })

    // Hide when there is no matching merchant config plan (installment count not available),
    // or when the plan is ineligible and has no purchase_amount constraints from the API.
    // The presence of constraints.purchase_amount means the plan is ineligible only due to
    // price range — the widget can still show a meaningful "À partir de X€" condition.
    // Without those constraints, there is nothing useful to display grayed out.
    const hidden = !relatedConfigPlan || (!plan.eligible && !plan.constraints?.purchase_amount)

    return {
      ...plan,
      eligible: isPlanEligible(plan, relatedConfigPlan),
      ...getPaymentPlanBoundaries(plan, relatedConfigPlan),
      hidden,
    }
  })
}

export const filterEligiblePlans = (
  plans: EligibilityPlanToDisplay[],
): EligibilityPlanToDisplay[] => plans.filter((plan) => plan.eligible)

export default filterEligibility
