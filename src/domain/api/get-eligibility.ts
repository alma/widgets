import { createKey, readCache, setCache } from '@/domain/api/eligibility-cache'
import { buildEligibilityRequest } from '@/domain/api/eligibility-request-builder'
import { StatusResponse } from '@/domain/api/eligibility.const'
import type { EligibilityInput, EligibilityResult } from '@/domain/api/eligibility.types'
import type { EligibilityPlan } from '@/domain/plans.types'
import { warnOnce } from '@/lib/errors'
import { fetchFromApi } from '@/lib/http'

const FAILED: EligibilityResult = { status: StatusResponse.FAILED, plans: [] }

const fail = (message: string, error?: unknown): EligibilityResult => {
  warnOnce(message, error)
  return FAILED
}

const requestEligibility = async (input: EligibilityInput): Promise<EligibilityResult> => {
  let request
  try {
    request = buildEligibilityRequest(input)
  } catch (error) {
    return fail('The eligibility request could not be built.', error)
  }
  let response: unknown
  try {
    response = await fetchFromApi<unknown>(request)
  } catch {
    // Network error or non-JSON body: fails quietly.
    return FAILED
  }
  // An API error, null or another primitive fails quietly too.
  if (
    response === null ||
    typeof response !== 'object' ||
    'error_code' in response ||
    'errors' in response
  ) {
    return FAILED
  }
  if (!Array.isArray(response)) {
    return fail('The eligibility API returned an unexpected response.')
  }
  return { status: StatusResponse.SUCCESS, plans: response }
}

// Cache first. Never rejects. A sent request always finishes and tries to write the cache.
export const getEligibility = async (input: EligibilityInput): Promise<EligibilityResult> => {
  const { purchaseAmount, configPlans } = input
  // The merchant's options arrive unchecked.
  if (purchaseAmount === undefined || purchaseAmount === null) {
    return fail('The purchaseAmount option is missing.')
  }
  if (configPlans !== undefined && configPlans !== null && !Array.isArray(configPlans)) {
    return fail('The plans option must be an array.')
  }

  let key: string
  try {
    key = createKey(input)
  } catch (error) {
    return fail('The eligibility cache key could not be built.', error)
  }

  // The cache only saves a request: a storage error never hides the plans.
  let cached: EligibilityPlan[] | null = null
  try {
    cached = readCache(key)
  } catch (error) {
    warnOnce('The eligibility cache could not be read or cleaned.', error)
  }
  if (cached) {
    return { status: StatusResponse.SUCCESS, plans: cached }
  }

  const result = await requestEligibility(input)
  if (result.status !== StatusResponse.SUCCESS) {
    return result
  }

  try {
    setCache(key, result.plans)
  } catch (error) {
    warnOnce('The eligibility response could not be cached.', error)
  }

  return result
}
