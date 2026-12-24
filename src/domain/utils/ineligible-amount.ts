import type { EligibilityPlanToDisplay } from '@/domain/plans.types'

// The name of the amount picks the sentence, so a minimum can't end up in the "jusqu'à" one.
export type IneligibleAmount = { minAmount: number } | { maxAmount: number }

const amountsOf = (plans: EligibilityPlanToDisplay[], key: 'minAmount' | 'maxAmount'): number[] =>
  plans.flatMap((plan) => (plan[key] === undefined ? [] : [plan[key]]))

// When no plan is eligible: up to the largest maximum when the cart is above every plan, otherwise
// from the smallest minimum above the cart. Only plans in several installments count (spec §5.4).
export const getIneligibleAmount = (
  plans: EligibilityPlanToDisplay[],
  purchaseAmount: number,
): IneligibleAmount | undefined => {
  const counted = plans.filter((plan) => plan.installments_count > 1)
  const maximums = amountsOf(counted, 'maxAmount')
  if (maximums.length > 0 && purchaseAmount > Math.max(...maximums)) {
    return { maxAmount: Math.max(...maximums) }
  }
  const minimumsAbove = amountsOf(counted, 'minAmount').filter((min) => min > purchaseAmount)
  if (minimumsAbove.length > 0) {
    return { minAmount: Math.min(...minimumsAbove) }
  }
  return undefined
}
