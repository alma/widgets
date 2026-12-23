import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { getDeferredDays } from '@/domain/utils/plan-kind'

// Sort by installments count, then by deferred days, as the names show them (P1X, J+15, J+30, 2x…)
const sortEligibility = (plans: EligibilityPlanToDisplay[]): EligibilityPlanToDisplay[] =>
  [...plans].sort(
    (a, b) =>
      a.installments_count - b.installments_count ||
      getDeferredDays(a) - getDeferredDays(b) ||
      a.deferred_months - b.deferred_months,
  )

export default sortEligibility
