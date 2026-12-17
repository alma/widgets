import { delay, http, HttpResponse } from 'msw'

import { ELIGIBILITY_PATH } from '@/domain/api/eligibility.const'
import type { EligibilityPlan } from '@/domain/plans.types'

// MSW handlers for stories: `parameters: { msw: { handlers: [eligibilityPlans(plans)] } }`
export const ELIGIBILITY_ENDPOINT = `*${ELIGIBILITY_PATH}`

export const eligibilityPlans = (plans: EligibilityPlan[]) =>
  http.post(ELIGIBILITY_ENDPOINT, () => HttpResponse.json(plans))

// Like a network failure
export const eligibilityError = () => http.post(ELIGIBILITY_ENDPOINT, () => HttpResponse.error())

// Never answers, so the widget keeps loading
export const eligibilityPending = () =>
  http.post(ELIGIBILITY_ENDPOINT, async () => {
    await delay('infinite')
  })
