import { screen } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { html } from 'lit'
import { axe } from 'vitest-axe'

import { ShadowDomElement } from '@/shared/custom-elements/shadow-dom-element'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { renderTemplate } from '@/test/utils/render-template'
import { shadowScreen } from '@/test/utils/shadow-screen'
import { modalContentMessages } from '@/widgets/eligibility-modal/templates/modal-content.messages'
import { skipLinksMessages } from '@/widgets/eligibility-modal/templates/skip-links/skip-links.messages'
import {
  type SkipLinksParams,
  skipLinksTemplate,
} from '@/widgets/eligibility-modal/templates/skip-links/skip-links.template'

const intl = createIntl(Locale.fr)

const renderSkipLinks = (params: Pick<SkipLinksParams, 'skipLinks' | 'className'>) =>
  renderTemplate(skipLinksTemplate({ ...params, intl }))

const mockSkipLinks = [
  {
    href: '#payment-plans',
    labelId: modalContentMessages.skipToPaymentPlans.id,
    defaultMessage: modalContentMessages.skipToPaymentPlans.defaultMessage,
  },
  {
    href: '#payment-info',
    labelId: modalContentMessages.skipToPaymentInfo.id,
    defaultMessage: modalContentMessages.skipToPaymentInfo.defaultMessage,
  },
  {
    href: '#payment-schedule',
    labelId: modalContentMessages.skipToPaymentSchedule.id,
    defaultMessage: modalContentMessages.skipToPaymentSchedule.defaultMessage,
  },
]

describe('SkipLinks Accessibility Tests', () => {
  const skipLinksData = [
    {
      href: '#main-content',
      labelId: modalContentMessages.skipToPaymentInfo.id,
      defaultMessage: modalContentMessages.skipToPaymentInfo.defaultMessage,
    },
    {
      href: '#navigation',
      labelId: skipLinksMessages.navigationAriaLabel.id,
      defaultMessage: skipLinksMessages.navigationAriaLabel.defaultMessage,
    },
  ]

  it('should not have any accessibility violations', async () => {
    const container = renderSkipLinks({ skipLinks: skipLinksData })

    const results = await axe(container)
    expect(results).toHaveNoViolations()
  })

  it('should render a named navigation with a link to each section', () => {
    renderSkipLinks({ skipLinks: mockSkipLinks })

    expect(screen.getByRole('navigation', { name: 'Navigation rapide' })).toBeInTheDocument()

    expect(screen.getByRole('link', { name: 'Aller aux options de paiement' })).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Aller aux informations de paiement' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Aller au calendrier de paiement' }),
    ).toBeInTheDocument()
  })

  it('should focus target element when skip link is clicked', async () => {
    const user = userEvent.setup()

    const targetElement = document.createElement('div')
    targetElement.id = 'payment-schedule'
    targetElement.tabIndex = -1
    document.body.appendChild(targetElement)

    renderSkipLinks({ skipLinks: mockSkipLinks })

    await user.click(screen.getByRole('link', { name: 'Aller au calendrier de paiement' }))

    await vi.waitFor(() => expect(targetElement).toHaveFocus())
  })

  describe('inside a shadow root', () => {
    class SkipLinksHost extends ShadowDomElement {
      protected override render() {
        return html`${skipLinksTemplate({ skipLinks: mockSkipLinks, intl })}
          <div id="payment-schedule" tabindex="-1"></div>`
      }
    }
    customElements.define('test-skip-links-host', SkipLinksHost)

    it('should focus a target in the same shadow root as the skip link', async () => {
      const user = userEvent.setup()
      const host = document.createElement('test-skip-links-host')
      document.body.append(host)
      const targetElement = host.shadowRoot!.getElementById('payment-schedule')

      await user.click(
        shadowScreen(host).getByRole('link', { name: 'Aller au calendrier de paiement' }),
      )

      await vi.waitFor(() => expect(host.shadowRoot!.activeElement).toBe(targetElement))
    })
  })
})
