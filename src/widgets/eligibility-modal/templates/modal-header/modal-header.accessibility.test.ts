import { screen } from '@testing-library/dom'
import { axe } from 'vitest-axe'

import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { mockCards } from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import { modalHeaderTemplate } from '@/widgets/eligibility-modal/templates/modal-header/modal-header.template'

const intl = createIntl(Locale.fr)

describe('modalHeaderTemplate', () => {
  it.each([
    ['with', mockCards],
    ['without', undefined],
  ])('should have no axe violation %s cards', async (_, cards) => {
    const container = renderTemplate(modalHeaderTemplate({ cards, intl }))

    expect(await axe(container)).toHaveNoViolations()
  })

  it('should give the level 1 heading the ID that names the dialog', () => {
    renderTemplate(modalHeaderTemplate({ intl }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'Payez à votre rythme avec Alma' }),
    ).toHaveAttribute('id', 'modal-title')
  })

  it('should give the subtitle the ID that describes the dialog', () => {
    renderTemplate(modalHeaderTemplate({ intl }))

    expect(screen.getByText(/^Au moment de payer/)).toHaveAttribute('id', 'modal-subtitle')
  })

  it('should name each card logo', () => {
    renderTemplate(modalHeaderTemplate({ cards: ['cb', 'visa'], intl }))

    expect(screen.getAllByRole('img').map((image) => image.getAttribute('aria-label'))).toEqual([
      'Alma Logo',
      'Carte Bancaire CB acceptée',
      'Carte Visa acceptée',
    ])
  })
})
