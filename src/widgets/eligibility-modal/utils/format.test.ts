import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { formatDueDate, formatPrice } from '@/widgets/eligibility-modal/utils/format'

const intl = createIntl(Locale.fr)

// Whether Intl puts U+202F, U+00A0 or a space depends on the ICU version.
const normalize = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ')

describe('formatPrice', () => {
  it('should format cents as euros', () => {
    expect(normalize(formatPrice(intl, 1234567))).toBe('12 345,67 €')
  })

  it('should keep the currency whatever the options', () => {
    const options = { currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }

    expect(normalize(formatPrice(intl, 15000, options))).toBe('150 €')
  })
})

describe('formatDueDate', () => {
  it('should format seconds as a day, a month in words and a year', () => {
    expect(formatDueDate(intl, 1640995200)).toBe('1 janvier 2022')
  })
})
