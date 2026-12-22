import type { ConfigPlan, EligibilityPlanToDisplay } from '@/domain/plans.types'
import filterEligibility, { filterEligiblePlans } from '@/domain/utils/filter-plans'
import {
  configPlans,
  mockEligibilityPaymentPlanWithIneligiblePlan,
  mockEligibilityWithGrayedOutPlan,
  mockEligibilityWithHiddenPlan,
  mockP10XEligiblePlan,
  mockP1XEligiblePlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
  mockP4XIneligiblePlan,
  mockPayLater30DaysEligiblePlan,
  mockPayLaterOneMonthEligiblePlan,
  mockPlansAllEligible,
} from '@/test/fixtures/plans'

const planConfig = (overrides: Partial<ConfigPlan> = {}): ConfigPlan => ({
  installmentsCount: 2,
  minAmount: 9000,
  maxAmount: 335000,
  ...overrides,
})

const findByInstallments = (plans: EligibilityPlanToDisplay[], installmentsCount: number) =>
  plans.find((plan) => plan.installments_count === installmentsCount)

describe('filterEligibility', () => {
  describe('without configuration plans', () => {
    it('should remove the P1X plan and keep the other ones untouched', () => {
      const result = filterEligibility(mockPlansAllEligible)

      expect(result).toEqual([
        mockPayLaterOneMonthEligiblePlan,
        mockP2XEligiblePlan,
        mockP3XEligiblePlanWithFees,
        mockP4XEligiblePlanWithFees,
        mockP10XEligiblePlan,
      ])
    })

    it('should keep the Pay Later plans, which are not P1X', () => {
      const result = filterEligibility([
        mockP1XEligiblePlan,
        mockPayLaterOneMonthEligiblePlan,
        mockPayLater30DaysEligiblePlan,
      ])

      expect(result).toEqual([mockPayLaterOneMonthEligiblePlan, mockPayLater30DaysEligiblePlan])
    })

    it('should return an empty list when there is no plan', () => {
      expect(filterEligibility([])).toEqual([])
    })

    it('should take the amounts of an ineligible plan from the constraints of the API', () => {
      const [plan] = filterEligibility([mockP4XIneligiblePlan])

      expect(plan).toMatchObject({ eligible: false, minAmount: 9000, maxAmount: 20000 })
    })

    it('should remove an ineligible plan without constraints', () => {
      const result = filterEligibility(mockEligibilityWithHiddenPlan)

      expect(findByInstallments(result, 4)).toBeUndefined()
    })

    it('should not add amounts to an eligible plan', () => {
      const [plan] = filterEligibility([mockP2XEligiblePlan])

      expect(plan).not.toHaveProperty('minAmount')
      expect(plan).not.toHaveProperty('maxAmount')
    })
  })

  describe('with configuration plans', () => {
    it('should flag every plan eligible when the purchase amount is in the range of its config', () => {
      const result = filterEligibility(mockPlansAllEligible, configPlans)

      expect(result).toHaveLength(mockPlansAllEligible.length)
      result.forEach((plan) => {
        expect(plan).toMatchObject({
          eligible: true,
          minAmount: 9000,
          maxAmount: 335000,
        })
      })
    })

    it('should keep the fields of the eligibility plan', () => {
      const [plan] = filterEligibility([mockP2XEligiblePlan], [planConfig()])

      expect(plan).toMatchObject({
        installments_count: 2,
        purchase_amount: 45000,
        payment_plan: mockP2XEligiblePlan.payment_plan,
        transaction_country: 'FR',
      })
    })

    it('should not copy the other fields of the configuration plan', () => {
      const [plan] = filterEligibility([mockP2XEligiblePlan], [planConfig({ deferredDays: 0 })])

      expect(plan).not.toHaveProperty('installmentsCount')
      expect(plan).not.toHaveProperty('deferredDays')
    })

    it('should keep the order of the eligibility plans', () => {
      const result = filterEligibility(mockPlansAllEligible, configPlans)

      expect(result.map((plan) => plan.installments_count)).toEqual(
        mockPlansAllEligible.map((plan) => plan.installments_count),
      )
    })

    describe('purchase amount range', () => {
      it('should flag an eligible plan as not eligible when the purchase amount is below the minimum', () => {
        const [plan] = filterEligibility([mockP2XEligiblePlan], [planConfig({ minAmount: 45001 })])

        expect(plan).toMatchObject({ eligible: false, minAmount: 45001 })
      })

      it('should flag an eligible plan as not eligible when the purchase amount is above the maximum', () => {
        const [plan] = filterEligibility([mockP2XEligiblePlan], [planConfig({ maxAmount: 44999 })])

        expect(plan).toMatchObject({ eligible: false, maxAmount: 44999 })
      })

      it('should include the bounds of the range', () => {
        const [atMinimum] = filterEligibility(
          [mockP2XEligiblePlan],
          [planConfig({ minAmount: 45000 })],
        )
        const [atMaximum] = filterEligibility(
          [mockP2XEligiblePlan],
          [planConfig({ maxAmount: 45000 })],
        )

        expect(atMinimum.eligible).toBe(true)
        expect(atMaximum.eligible).toBe(true)
      })
    })

    describe('matching the configuration plan', () => {
      it('should remove the plans that have no configuration plan', () => {
        const result = filterEligibility(mockPlansAllEligible, [planConfig()])

        expect(result).toHaveLength(1)
        expect(result[0]).toMatchObject({ installments_count: 2, eligible: true })
      })

      it('should remove every plan when the list of configuration plans is empty', () => {
        expect(filterEligibility(mockPlansAllEligible, [])).toEqual([])
      })

      it('should match a plan deferred by one month with a config deferred by 30 days', () => {
        const [plan] = filterEligibility(
          [mockPayLaterOneMonthEligiblePlan],
          [planConfig({ installmentsCount: 1, deferredDays: 30 })],
        )

        expect(plan).toMatchObject({ eligible: true })
      })

      it('should match a plan deferred by 30 days with a config deferred by one month', () => {
        const [plan] = filterEligibility(
          [mockPayLater30DaysEligiblePlan],
          [planConfig({ installmentsCount: 1, deferredMonths: 1 })],
        )

        expect(plan).toMatchObject({ eligible: true })
      })

      it('should not match a Pay Later plan with the P1X config', () => {
        const result = filterEligibility(
          [mockPayLaterOneMonthEligiblePlan],
          [planConfig({ installmentsCount: 1 })],
        )

        expect(result).toEqual([])
      })

      it('should not match a P1X plan with a Pay Later config', () => {
        const result = filterEligibility(
          [mockP1XEligiblePlan],
          [planConfig({ installmentsCount: 1, deferredDays: 15 })],
        )

        expect(result).toEqual([])
      })
    })

    describe('ineligible plans', () => {
      it('should gray out an ineligible plan that has purchase amount constraints', () => {
        const result = filterEligibility(mockEligibilityPaymentPlanWithIneligiblePlan, configPlans)

        expect(findByInstallments(result, 4)).toMatchObject({ eligible: false })
        expect(findByInstallments(result, 10)).toMatchObject({ eligible: false })
      })

      it('should narrow the range of the config to the constraints of the API', () => {
        const result = filterEligibility(mockEligibilityPaymentPlanWithIneligiblePlan, configPlans)

        // Constraints 90000 - 135000 are inside the config range 9000 - 335000
        expect(findByInstallments(result, 10)).toMatchObject({
          minAmount: 90000,
          maxAmount: 135000,
        })
      })

      it('should keep the minimum of the config when it is above the one of the API', () => {
        const result = filterEligibility(mockEligibilityWithGrayedOutPlan, configPlans)

        // Constraints 5000 - 15000, config 9000 - 335000
        expect(findByInstallments(result, 4)).toMatchObject({
          eligible: false,
          minAmount: 9000,
          maxAmount: 15000,
        })
      })

      it('should keep the maximum of the config when it is under the one of the API', () => {
        const result = filterEligibility(mockEligibilityWithGrayedOutPlan, [
          planConfig({ installmentsCount: 4, minAmount: 1000, maxAmount: 12000 }),
        ])

        // Constraints 5000 - 15000, config 1000 - 12000
        expect(findByInstallments(result, 4)).toMatchObject({
          minAmount: 5000,
          maxAmount: 12000,
        })
      })

      it('should remove an ineligible plan that has no purchase amount constraints', () => {
        const result = filterEligibility(mockEligibilityWithHiddenPlan, configPlans)

        expect(findByInstallments(result, 4)).toBeUndefined()
      })

      it('should keep the eligible plans eligible next to the ineligible ones', () => {
        const result = filterEligibility(mockEligibilityWithHiddenPlan, configPlans)

        expect(findByInstallments(result, 2)).toMatchObject({ eligible: true })
        expect(result.find((plan) => plan.deferred_days === 30)).toMatchObject({ eligible: true })
      })

      it('should remove an ineligible plan that has no configuration plan', () => {
        const result = filterEligibility(mockEligibilityWithGrayedOutPlan, [
          planConfig({ installmentsCount: 2 }),
        ])

        expect(findByInstallments(result, 4)).toBeUndefined()
      })
    })
  })
})

describe('filterEligiblePlans', () => {
  it('should keep the eligible plans in their order', () => {
    const plans = filterEligibility(mockEligibilityPaymentPlanWithIneligiblePlan, configPlans)

    expect(filterEligiblePlans(plans)).toEqual([plans[0], plans[1]])
  })
})
