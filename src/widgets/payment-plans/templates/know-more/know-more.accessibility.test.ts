import { screen } from '@testing-library/dom'
import { html } from 'lit'
import { axe } from 'vitest-axe'

import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import { renderTemplate } from '@/test/utils/render-template'
import { knowMoreMessages } from '@/widgets/payment-plans/templates/know-more/know-more.messages'
import { knowMoreTemplate } from '@/widgets/payment-plans/templates/know-more/know-more.template'

// The link's description sits next to it, as in the badge.
const renderWithInfo = (intl: IntlShape = createIntl('fr')) =>
  renderTemplate(
    html`<p id="info">Payer 450€ maintenant</p>
      ${knowMoreTemplate({ describedBy: 'info', onOpenModal: () => {} }, intl)}`,
  )

describe('knowMoreTemplate', () => {
  it('should not have any accessibility violations', async () => {
    expect(await axe(renderWithInfo())).toHaveNoViolations()
  })

  it('should be a button, which the keyboard reaches and opens', () => {
    renderWithInfo()

    const link = screen.getByRole('button', { name: 'En savoir plus' })
    expect(link.tagName).toBe('BUTTON')
    expect(link).toHaveAttribute('type', 'button')
  })

  // Voice control users say what they see. An aria-label translated on its own drifted from the
  // visible text in en, de, es and pt.
  it.each(Object.values(Locale))('should be named by its visible text alone in %s', (locale) => {
    const intl = createIntl(locale)
    renderWithInfo(intl)

    const link = screen.getByRole('button', {
      name: intl.formatMessage(knowMoreMessages.knowMore),
    })
    expect(link).not.toHaveAttribute('aria-label')
  })

  it('should open a dialog and be described by the line it is given', () => {
    renderWithInfo()

    const link = screen.getByRole('button', { name: 'En savoir plus' })
    expect(link).toHaveAttribute('aria-haspopup', 'dialog')
    expect(link).toHaveAccessibleDescription('Payer 450€ maintenant')
  })
})
