import { createIntl } from '@/shared/i18n/create-intl'
import { formatEuros } from '@/widgets/payment-plans/utils/format-euros'

describe('formatEuros', () => {
  it.each([
    ['fr', 150_00, '150€'],
    ['fr', 224_75, '224,75€'],
    ['fr', 224_50, '224,50€'],
    ['fr', 1234_50, '1 234,50€'],
    ['de', 1234_50, '1.234,50€'],
    ['en', 150_00, '€150'],
    ['en', 224_75, '€224.75'],
    ['nl', 150_00, '€150'],
    ['fr', 0, '0€'],
  ])('should format %s %i cents as %s', (locale, cents, expected) => {
    // Whether Intl puts U+202F, U+00A0 or a space between thousands depends on the ICU version.
    expect(formatEuros(createIntl(locale), cents).replace(/[\u202f\u00a0]/g, ' ')).toBe(expected)
  })

  it('should keep euros in a locale whose currency is another', () => {
    expect(formatEuros(createIntl('en-GB'), 150_00)).toBe('€150')
  })
})
