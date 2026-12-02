import { BUILD_VERSION } from '@/config/build-version.const'
import { CACHE_TTL_MS } from '@/domain/api/eligibility.const'
import type { EligibilityInput } from '@/domain/api/eligibility.types'
import type { EligibilityPlan } from '@/domain/plans.types'
import { hashStringForStorage } from '@/lib/hash'

const isMoreThanOneHourAgo = (date: number): boolean => Date.now() - date >= CACHE_TTL_MS

// A missing value prints as `undefined`, and the build version invalidates the entries of older
// releases. Expects `purchaseAmount` to be set.
export const createKey = ({
  purchaseAmount,
  configPlans,
  customerBillingCountry,
  customerShippingCountry,
  merchantCoversAllFees,
  domain,
  merchantId,
}: EligibilityInput): string => {
  const stringAmount = purchaseAmount.toString()
  const stringPlans = JSON.stringify(configPlans)
  return hashStringForStorage(
    `${domain}${merchantId}${stringAmount}${stringPlans}${customerBillingCountry}${customerShippingCountry}${merchantCoversAllFees}${BUILD_VERSION}`,
  )
}

// Any JSON value, unchecked, or null when there is no entry.
const getCache = (key: string): unknown => {
  const stringData = sessionStorage.getItem(key)
  return stringData ? JSON.parse(stringData) : null
}

const readEntryField = (entry: unknown, field: 'value' | 'timestamp'): unknown =>
  entry !== null && typeof entry === 'object'
    ? (entry as Record<string, unknown>)[field]
    : undefined

export const setCache = (key: string, value: EligibilityPlan[]): void => {
  sessionStorage.setItem(key, JSON.stringify({ value, timestamp: Date.now() }))
}

const deleteCache = (key: string): void => {
  sessionStorage.removeItem(key)
}

// Deletes that entry only: the rest of sessionStorage is the merchant's.
const discardEntry = (key: string): null => {
  deleteCache(key)
  return null
}

// The cached plans, or null when the request must go out. An expired or corrupt entry is deleted,
// so the request replaces it. Throws a storage error, which getEligibility() catches.
export const readCache = (key: string): EligibilityPlan[] | null => {
  let entry: unknown
  try {
    entry = getCache(key)
  } catch (error) {
    // Only unparseable JSON is a corrupt entry. A storage error stays a failure.
    if (error instanceof SyntaxError) {
      return discardEntry(key)
    }
    throw error
  }
  const value = readEntryField(entry, 'value')
  const timestamp = readEntryField(entry, 'timestamp')
  // An entry without a timestamp never expires.
  if (timestamp && isMoreThanOneHourAgo(timestamp as number)) {
    return discardEntry(key)
  }
  if (!value) {
    return null
  }
  return Array.isArray(value) ? value : discardEntry(key)
}
