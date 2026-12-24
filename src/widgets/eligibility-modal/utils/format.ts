import { secondsToMilliseconds } from '@/lib/date'
import { priceFromCents } from '@/lib/price'
import type { IntlShape } from '@/shared/i18n/i18n.types'

// The API gives every amount in euro cents.
export const formatPrice = (
  intl: IntlShape,
  cents: number,
  options?: Intl.NumberFormatOptions,
): string =>
  intl.formatNumber(priceFromCents(cents), { ...options, style: 'currency', currency: 'EUR' })

// The API gives due dates in seconds.
export const formatDueDate = (intl: IntlShape, seconds: number): string =>
  intl.formatDate(secondsToMilliseconds(seconds), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
