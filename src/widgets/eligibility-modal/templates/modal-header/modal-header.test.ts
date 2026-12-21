import { screen } from '@testing-library/dom'

import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { mockCards } from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import type { Card } from '@/widgets/eligibility-modal/templates/modal-header/cards/cards.types'
import { modalHeaderTemplate } from '@/widgets/eligibility-modal/templates/modal-header/modal-header.template'

const renderHeader = (cards?: Card[]) =>
  renderTemplate(modalHeaderTemplate({ cards, intl: createIntl(Locale.fr) }))

describe('modalHeaderTemplate', () => {
  it('should render the title with "rythme" in an em', () => {
    renderHeader()

    const title = screen.getByTestId('modal-title-element')
    expect(title).toHaveTextContent('Payez à votre rythme avec Alma', {
      normalizeWhitespace: false,
    })
    const accent = title.querySelector('em')
    expect(accent).toHaveTextContent('rythme')
    expect(accent).toHaveClass('title-accent', { exact: true })
  })

  it('should render the subtitle', () => {
    renderHeader()

    expect(document.getElementById('modal-subtitle')).toHaveTextContent(
      "Au moment de payer, optez pour Alma et profitez d'un paiement rapide et d'échéances flexibles.",
      { normalizeWhitespace: false },
    )
  })

  it('should render the large orange logo pill first', () => {
    const container = renderHeader()

    const logo = screen.getByRole('img', { name: 'Alma Logo' })
    expect(container.querySelector('.modal-header')?.firstElementChild).toBe(logo)
    expect(logo).toHaveAttribute('width', '68')
    expect(logo.querySelector('rect')).toHaveAttribute('fill', 'var(--alma-icon-alma)')
  })

  it('should render the card logos last', () => {
    const container = renderHeader(mockCards)

    expect(container.querySelector('.modal-header')?.lastElementChild).toBe(
      screen.getByTestId('card-logos'),
    )
  })

  it.each([
    ['no cards', undefined],
    ['an empty list', []],
  ])('should render no card logos for %s', (_, cards) => {
    renderHeader(cards)

    expect(screen.queryByTestId('card-logos')).not.toBeInTheDocument()
  })
})
