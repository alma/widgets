import { fireEvent, screen } from '@testing-library/dom'
import { html } from 'lit'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { mockP2XEligiblePlan, mockP3XEligiblePlanWithFees } from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import { plansContentMessages } from '@/widgets/payment-plans/templates/plans-content.messages'
import {
  type PlansContentParams,
  plansContentTemplate,
  plansLoadingTemplate,
} from '@/widgets/payment-plans/templates/plans-content.template'

const KNOW_MORE_NAME = 'En savoir plus'

const p2x = mockP2XEligiblePlan as EligibilityPlanToDisplay
const p3x = mockP3XEligiblePlanWithFees as EligibilityPlanToDisplay

const params = (
  plans: EligibilityPlanToDisplay[],
  overrides: Partial<PlansContentParams> = {},
): PlansContentParams => ({
  plans,
  current: 0,
  info: html``,
  announceText: '',
  canOpenModal: true,
  onOpenModal: () => {},
  onPlansEnter: () => {},
  onPlanChange: () => {},
  ...overrides,
})

const renderContent = (overrides: Partial<PlansContentParams> = {}) =>
  renderTemplate(plansContentTemplate(params([p2x, p3x], overrides), createIntl('fr')))

const knowMore = () => screen.getByRole('button', { name: KNOW_MORE_NAME })

describe('plansContentTemplate', () => {
  describe('structure', () => {
    it('should render two regions, each labelled by its heading', () => {
      renderContent()

      expect(screen.getAllByRole('region')).toHaveLength(2)
      const paymentPlansRegion = screen.getByRole('region', {
        name: 'Options de paiement disponibles',
      })
      expect(paymentPlansRegion).toHaveAttribute('aria-labelledby', 'payment-plans-title')
      const paymentInfoRegion = screen.getByRole('region', {
        name: /Informations sur le plan de paiement/,
      })
      expect(paymentInfoRegion).toHaveAttribute('aria-labelledby', 'payment-info-title')
      expect(paymentPlansRegion.contains(paymentInfoRegion)).toBe(false)
      expect(paymentInfoRegion.contains(paymentPlansRegion)).toBe(false)

      for (const id of ['payment-plans-title', 'payment-info-title']) {
        const title = document.getElementById(id)
        expect(title).toHaveAttribute('role', 'heading')
        expect(title).toHaveAttribute('aria-level', '2')
      }
    })

    it('should render only two regions and two headings', () => {
      renderContent()

      expect(screen.getAllByRole('region')).toHaveLength(2)
      expect(screen.getAllByRole('heading')).toHaveLength(2)
    })

    it('should render an assertive alert region for the announcements', () => {
      renderContent()

      const alertRegion = screen.getByRole('alert')
      expect(alertRegion).toHaveAttribute('aria-live', 'assertive')
    })
  })

  describe('logo', () => {
    it('should be an image named Alma Logo in the region of the plans', () => {
      renderContent()

      const region = screen.getByRole('region', { name: 'Options de paiement disponibles' })
      expect(screen.getByRole('img', { name: 'Alma Logo' })).toBe(screen.getByTestId('Alma-Logo'))
      expect(region).toContainElement(screen.getByTestId('Alma-Logo'))
    })
  })

  describe('plans', () => {
    it('should label the listbox of the plans', () => {
      renderContent()

      expect(screen.getByRole('listbox')).toHaveAttribute(
        'aria-label',
        'Options de paiement disponibles',
      )
    })

    it('should describe each plan by the info line', () => {
      renderContent({ info: html`<p>2 x 225€ (sans frais)</p>` })

      expect(screen.getAllByRole('option')[0]).toHaveAccessibleDescription('2 x 225€ (sans frais)')
    })

    // Tab lands on the current plan, for which the selector sends nothing.
    it.each([
      ['the current plan', () => screen.getAllByRole('option')[1]],
      ['the know-more link', knowMore],
    ])('should call onPlansEnter when the focus enters %s', (_name, target) => {
      const onPlansEnter = vi.fn()
      renderContent({ current: 1, onPlansEnter })

      fireEvent.focusIn(target())

      expect(onPlansEnter).toHaveBeenCalledOnce()
    })
  })

  describe('know-more link', () => {
    it('should be a button, which the keyboard reaches and opens, in the region of the info', () => {
      renderContent()

      const region = screen.getByRole('region', { name: /Informations sur le plan de paiement/ })
      expect(knowMore().tagName).toBe('BUTTON')
      expect(knowMore()).toHaveAttribute('type', 'button')
      expect(region).toContainElement(knowMore())
    })

    // Voice control users say what they see. An aria-label translated on its own drifted from the
    // visible text in en, de, es and pt.
    it.each(Object.values(Locale))('should be named by its visible text alone in %s', (locale) => {
      const intl = createIntl(locale)
      renderTemplate(plansContentTemplate(params([p2x, p3x]), intl))

      const link = screen.getByRole('button', {
        name: intl.formatMessage(plansContentMessages.knowMore),
      })
      expect(link).not.toHaveAttribute('aria-label')
    })

    it('should open a dialog and be described by the info line', () => {
      renderContent({ info: html`<p>Payer 450€ maintenant</p>` })

      expect(knowMore()).toHaveAttribute('aria-haspopup', 'dialog')
      expect(knowMore()).toHaveAccessibleDescription('Payer 450€ maintenant')
    })
  })
})

describe('plansLoadingTemplate', () => {
  it('should render no alert region', () => {
    renderTemplate(plansLoadingTemplate())

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
