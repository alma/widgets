import { priceFromCents } from '@/lib/price'
import type { IntlShape } from '@/shared/i18n/i18n.types'

// Euros in every locale, as the badge's mockups write them: cents only when needed, and no space by
// the sign, wherever the locale puts it.
export const formatEuros = (intl: IntlShape, cents: number): string =>
  intl
    .formatNumber(priceFromCents(cents), {
      style: 'currency',
      currency: 'EUR',
      // Not trailingZeroDisplay, which is newer than the ES2019 that the bundle sticks to.
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    })
    .replace(/\s*€\s*/u, '€')
