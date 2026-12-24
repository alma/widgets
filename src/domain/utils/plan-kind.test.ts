import {
  getDeferredDays,
  isCredit,
  isDeferred,
  isP1X,
  isPayLater,
  isPNX,
  requiresLegalDisclosure,
} from '@/domain/utils/plan-kind'
import { mockP1XEligiblePlan } from '@/test/fixtures/plans'

const predicates = {
  isP1X,
  isDeferred,
  isPayLater,
  isPNX,
  isCredit,
  requiresLegalDisclosure,
}

const buildPlan = (installmentsCount: number, deferredMonths = 0, deferredDays = 0) => ({
  ...mockP1XEligiblePlan,
  installments_count: installmentsCount,
  deferred_months: deferredMonths,
  deferred_days: deferredDays,
})

describe('planKind', () => {
  // The predicates that return true for each plan.
  it.each([
    ['P1X', buildPlan(1), 'isP1X'],
    ['Pay Later by months', buildPlan(1, 1), 'isDeferred isPayLater requiresLegalDisclosure'],
    ['Pay Later by days', buildPlan(1, 0, 30), 'isDeferred isPayLater requiresLegalDisclosure'],
    ['2x', buildPlan(2), 'isPNX requiresLegalDisclosure'],
    ['4x', buildPlan(4), 'isPNX requiresLegalDisclosure'],
    ['deferred 2x', buildPlan(2, 1), 'isDeferred isPNX requiresLegalDisclosure'],
    ['5x', buildPlan(5), 'isCredit requiresLegalDisclosure'],
    // The API sends no such plans. Neither gets a legal disclosure.
    ['a negative deferral', buildPlan(1, 0, -30), ''],
    ['no installments count', buildPlan(0), ''],
  ])('should classify the %s plan', (_, plan, kinds) => {
    const matching = Object.entries(predicates)
      .filter(([, predicate]) => predicate(plan))
      .map(([name]) => name)

    expect(matching.join(' ')).toBe(kinds)
  })

  it.each([
    ['days', buildPlan(1, 0, 15), 15],
    ['months', buildPlan(1, 3), 90],
    ['days and months', buildPlan(1, 1, 15), 45],
  ])('should count the deferred days of a plan with %s', (_, plan, days) => {
    expect(getDeferredDays(plan)).toBe(days)
  })
})
