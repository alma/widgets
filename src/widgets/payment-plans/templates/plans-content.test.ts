import { fireEvent, screen } from '@testing-library/dom'
import { html, nothing, render } from 'lit'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { mockP2XEligiblePlan, mockP3XEligiblePlanWithFees } from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type PlansContentParams,
  plansContentTemplate,
  plansLoadingTemplate,
} from '@/widgets/payment-plans/templates/plans-content.template'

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

const knowMore = () => document.querySelector<HTMLButtonElement>('.know-more')

const options = () => screen.getAllByRole('option')

describe('plansLoadingTemplate', () => {
  // The width must not change when the plans load.
  it.each([
    [true, true],
    [false, false],
    [undefined, false],
  ])('should mark the loader full width when fullWidth is %s: %s', (fullWidth, marked) => {
    const container = renderTemplate(plansLoadingTemplate({ fullWidth }))

    const frame = container.querySelector('.widget-container.pending')
    expect(frame?.classList.contains('full-width')).toBe(marked)
  })
})

describe('plansContentTemplate', () => {
  describe('structure', () => {
    it('should render the main container and the sr-only titles', () => {
      renderContent()

      const widgetContainer = screen.getByTestId('widget-container')
      expect(widgetContainer.tagName).toBe('DIV')

      for (const id of ['payment-plans-title', 'payment-info-title']) {
        const title = document.getElementById(id)
        expect(title).toHaveClass('sr-only')
      }
    })

    it('should not render semantic HTML elements that could interfere with host pages', () => {
      const container = renderContent()

      expect(
        container.querySelector('section, aside, article, main, header, footer, nav'),
      ).not.toBeInTheDocument()
      expect(container.querySelector('h1, h2, h3, h4, h5, h6')).not.toBeInTheDocument()
    })

    it('should hide the border with hideBorder: true', () => {
      renderContent({ hideBorder: true })

      expect(screen.getByTestId('widget-container')).toHaveClass('hide-border')
    })

    it('should keep the border with hideBorder: false', () => {
      renderContent({ hideBorder: false })

      expect(screen.getByTestId('widget-container')).not.toHaveClass('hide-border')
    })

    it.each([
      [true, true],
      [false, false],
      [undefined, false],
    ])('should mark the badge full width when fullWidth is %s: %s', (fullWidth, marked) => {
      renderContent({ fullWidth })

      expect(screen.getByTestId('widget-container').classList.contains('full-width')).toBe(marked)
    })

    it('should render the announcement next to the widget, with its text', () => {
      renderContent({ announceText: 'Plan sélectionné : 3x' })

      const alertRegion = screen.getByRole('alert')
      expect(alertRegion).toHaveTextContent('Plan sélectionné : 3x')
      expect(screen.getByTestId('widget-container').contains(alertRegion)).toBe(false)
    })
  })

  describe('logo', () => {
    it('should render the badge-sized pill, which keeps the Alma-Logo test ID', () => {
      renderContent()

      const logo = screen.getByTestId('Alma-Logo')
      expect(logo.tagName.toLowerCase()).toBe('svg')
      expect(logo).toHaveAttribute('width', '60')
      expect(logo).toHaveAttribute('height', '30')
    })

    it.each([
      [true, 'var(--alma-surface-black)'],
      [false, 'var(--alma-icon-alma)'],
      [undefined, 'var(--alma-icon-alma)'],
    ])('should fill the pill with %s monochrome as %s', (monochrome, fill) => {
      renderContent({ monochrome })

      expect(screen.getByTestId('Alma-Logo').querySelector('rect')).toHaveAttribute('fill', fill)
    })
  })

  describe('plans', () => {
    it('should render the plan selector with the class that the badge styles', () => {
      const container = renderContent()

      expect(container.querySelector('.plan-selector')).toHaveClass('badge')
    })

    it('should slide by default and fade at the end of the round', () => {
      const container = renderContent()
      expect(container.querySelector('.plan-selector')).not.toHaveClass('fade')

      render(
        plansContentTemplate(params([p2x, p3x], { transition: 'fade' }), createIntl('fr')),
        container,
      )
      expect(container.querySelector('.plan-selector')).toHaveClass('fade')
    })

    it('should call onPlanChange with the plan of a mouse hover', () => {
      const onPlanChange = vi.fn()
      renderContent({ onPlanChange })

      fireEvent.pointerEnter(options()[1], { pointerType: 'mouse' })

      expect(onPlanChange).toHaveBeenCalledExactlyOnceWith(1, 'hover', expect.any(PointerEvent))
    })
  })

  // The round stops even on the current plan, for which the selector sends nothing.
  describe('round stop', () => {
    it('should call onPlansEnter when the mouse enters the badge, but not a touch', () => {
      const onPlansEnter = vi.fn()
      renderContent({ onPlansEnter })
      const badge = screen.getByTestId('widget-container')

      fireEvent.pointerEnter(badge, { pointerType: 'touch' })
      expect(onPlansEnter).not.toHaveBeenCalled()

      fireEvent.pointerEnter(badge, { pointerType: 'mouse' })
      expect(onPlansEnter).toHaveBeenCalledOnce()
    })
  })

  describe('info line', () => {
    it('should render the info of the current plan', () => {
      renderContent({ info: html`<p>3 x 150€ (sans frais)</p>` })

      expect(document.getElementById('payment-info-text')).toHaveTextContent(
        '3 x 150€ (sans frais)',
      )
    })

    // The CSS spaces the link only after a line that isn't :empty. A whitespace text node would break it.
    it('should leave the info line empty without info, as for a credit plan', () => {
      renderContent({ info: nothing })

      expect(document.getElementById('payment-info-text')?.matches(':empty')).toBe(true)
    })
  })

  describe('know-more link', () => {
    it('should call onOpenModal on a click', () => {
      const onOpenModal = vi.fn()
      renderContent({ onOpenModal })

      fireEvent.click(knowMore() as HTMLButtonElement)

      expect(onOpenModal).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent))
    })

    it('should not render when the modal has nothing to show', () => {
      renderContent({ canOpenModal: false })

      expect(knowMore()).toBeNull()
    })

    // The CSS keeps a monochrome link neutral on hover and keyboard focus.
    it.each([
      [true, true],
      [false, false],
    ])('should mark the link monochrome when monochrome is %s', (monochrome, marked) => {
      renderContent({ monochrome })

      expect(knowMore()?.classList.contains('monochrome')).toBe(marked)
    })
  })
})
