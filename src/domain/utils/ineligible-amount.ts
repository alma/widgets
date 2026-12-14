import type { EligibilityPlanToDisplay } from '@/domain/plans.types'

export type IneligibleAmount = {
  kind: 'lowerThanMin' | 'greaterThanMax'
  amount: number
}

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
    return { kind: 'greaterThanMax', amount: Math.max(...maximums) }
  }
  const minimumsAbove = amountsOf(counted, 'minAmount').filter((min) => min > purchaseAmount)
  if (minimumsAbove.length > 0) {
    return { kind: 'lowerThanMin', amount: Math.min(...minimumsAbove) }
  }
  return undefined
}
