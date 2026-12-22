import { screen } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'

import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { renderTemplate } from '@/test/utils/render-template'
import { modalContentMessages } from '@/widgets/eligibility-modal/templates/modal-content.messages'
import {
  type SkipLinksParams,
  skipLinksTemplate,
} from '@/widgets/eligibility-modal/templates/skip-links/skip-links.template'

const intl = createIntl(Locale.fr)

const mockSkipLinks = [
  { href: '#payment-plans', label: intl.formatMessage(modalContentMessages.skipToPaymentPlans) },
  {
    href: '#payment-schedule',
    label: intl.formatMessage(modalContentMessages.skipToPaymentSchedule),
  },
]

const renderSkipLinks = (params: Partial<SkipLinksParams> = {}) =>
  renderTemplate(skipLinksTemplate({ skipLinks: mockSkipLinks, intl, ...params }))

describe('SkipLinks', () => {
  it('should point each skip link at its section', () => {
    renderSkipLinks()

    expect(screen.getByRole('link', { name: 'Aller aux options de paiement' })).toHaveAttribute(
      'href',
      '#payment-plans',
    )
    expect(screen.getByRole('link', { name: 'Aller au calendrier de paiement' })).toHaveAttribute(
      'href',
      '#payment-schedule',
    )
  })

  it("should leave the URL of the merchant's page as it is", async () => {
    const { href } = window.location
    onTestFinished(() => window.history.replaceState(null, '', href))
    renderSkipLinks()

    await userEvent.click(screen.getByRole('link', { name: 'Aller au calendrier de paiement' }))

    expect(window.location.href).toBe(href)
  })
})
