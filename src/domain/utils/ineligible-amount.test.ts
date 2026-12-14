import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { getIneligibleAmount } from '@/domain/utils/ineligible-amount'
import { ineligiblePlanBuilder } from '@/test/fixtures/plan-builders'

const plan = (
  installmentsCount: number,
  minAmount?: number,
  maxAmount?: number,
  overrides: Partial<EligibilityPlanToDisplay> = {},
): EligibilityPlanToDisplay => ({
  ...ineligiblePlanBuilder().withPurchaseAmount(70000).withInstallmentsCount(installmentsCount),
  minAmount,
  maxAmount,
  ...overrides,
})

// 3x up to 500 €, 10x from 1,000 €.
const p3x = plan(3, 5000, 50000)
const p10x = plan(10, 100000, 300000)

describe('getIneligibleAmount', () => {
  it('should give the largest maximum when the cart is above every plan', () => {
    expect(getIneligibleAmount([p3x, p10x], 400000)).toEqual({
      kind: 'greaterThanMax',
      amount: 300000,
    })
  })

  it('should give the smallest minimum when the cart is below every plan', () => {
    expect(getIneligibleAmount([p10x, plan(4, 20000, 200000)], 1000)).toEqual({
      kind: 'lowerThanMin',
      amount: 20000,
    })
  })

  it('should give the minimum of the next plan when the cart sits between two plans', () => {
    expect(getIneligibleAmount([p3x, p10x], 70000)).toEqual({
      kind: 'lowerThanMin',
      amount: 100000,
    })
  })

  it('should not count P1X and pay later plans', () => {
    const p1x = plan(1, 100, 1000000)
    const payLater = plan(1, 100, 1000000, { deferred_months: 1 })

    expect(getIneligibleAmount([p1x, payLater, p3x], 70000)).toEqual({
      kind: 'greaterThanMax',
      amount: 50000,
    })
  })

  it('should count a cart at the maximum as within it', () => {
    expect(getIneligibleAmount([p3x, p10x], 50000)).toEqual({
      kind: 'lowerThanMin',
      amount: 100000,
    })
  })

  it.each([
    ['no plan', []],
    ['only P1X', [plan(1, 100, 1000)]],
    ['plans without amounts', [plan(3), plan(4)]],
  ])('should give nothing with %s', (_case, plans) => {
    expect(getIneligibleAmount(plans, 70000)).toBeUndefined()
  })
})
