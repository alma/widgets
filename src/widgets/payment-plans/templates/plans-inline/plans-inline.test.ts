import { fireEvent, screen } from '@testing-library/dom'
import { render } from 'lit'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import {
  mockP10XEligiblePlan,
  mockP1XEligiblePlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockPayLater30DaysEligiblePlanWithFees,
  mockPayLaterOneMonthEligiblePlan,
} from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type PlansInlineParams,
  plansInlineLoadingTemplate,
  plansInlineTemplate,
} from '@/widgets/payment-plans/templates/plans-inline/plans-inline.template'

const p1x = mockP1XEligiblePlan as EligibilityPlanToDisplay
const p2x = mockP2XEligiblePlan as EligibilityPlanToDisplay
const p3x = mockP3XEligiblePlanWithFees as EligibilityPlanToDisplay
const p10x = mockP10XEligiblePlan as EligibilityPlanToDisplay
const payLater = mockPayLaterOneMonthEligiblePlan as EligibilityPlanToDisplay
const payLaterWithFees = mockPayLater30DaysEligiblePlanWithFees as EligibilityPlanToDisplay
const payLaterInBelgium = mockPayLaterOneMonthEligiblePlan.withCountry(
  'BE',
) as EligibilityPlanToDisplay
const p2xInBelgium = mockP2XEligiblePlan.withCountry('BE') as EligibilityPlanToDisplay

const params = (overrides: Partial<PlansInlineParams> = {}): PlansInlineParams => ({
  plans: [p2x, p3x],
  current: 0,
  announceText: '',
  onOpenModal: () => {},
  onLineEnter: () => {},
  onPlanChange: () => {},
  ...overrides,
})

const renderInline = (overrides: Partial<PlansInlineParams> = {}) =>
  renderTemplate(plansInlineTemplate(params(overrides), createIntl('fr')))

const line = (container: HTMLElement) => container.querySelector('.plans-inline') as HTMLElement

const shownSentence = (container: HTMLElement) =>
  container.querySelector('.sentence:not(.ghost)') as HTMLElement

const ghosts = (container: HTMLElement) => [...container.querySelectorAll('.sentence.ghost')]

const planButton = (container: HTMLElement) =>
  container.querySelector('button.inline-plan') as HTMLButtonElement

describe('plansInlineTemplate', () => {
  describe('sentence', () => {
    it.each([
      ['no fees', p2x, 'Payez en 2x sans frais avec'],
      ['fees', p3x, 'Payez en 3x avec'],
      ['credit', p10x, 'Payez en 10x avec'],
      ['pay later with no fees', payLater, 'Payez dans J+30 sans frais avec'],
      ['pay later with fees', payLaterWithFees, 'Payez dans J+30 avec'],
      ['P1X', p1x, 'Payez en P1X sans frais avec'],
      ['no fees in Belgium', p2xInBelgium, 'Payez en 2x avec'],
      ['pay later with no fees in Belgium', payLaterInBelgium, 'Payez dans J+30 avec'],
    ])('should say the sentence of a plan with %s', (_kind, plan, sentence) => {
      const container = renderInline({ plans: [plan] })

      expect(shownSentence(container).textContent?.trim()).toBe(sentence)
    })

    it('should show the sentence of the current plan', () => {
      const container = renderInline({ plans: [p2x, p3x], current: 1 })

      expect(shownSentence(container).textContent?.trim()).toBe('Payez en 3x avec')
      expect(planButton(container).textContent).toBe('3x')
    })

    // Stacked in one cell: the line keeps the height of the longest sentence.
    it('should keep the sentence of every plan, hidden', () => {
      const container = renderInline({ plans: [p2x, p3x, payLater] })

      expect(ghosts(container).map((ghost) => ghost.textContent?.trim())).toEqual([
        'Payez en 2x sans frais avec',
        'Payez en 3x avec',
        'Payez dans J+30 sans frais avec',
      ])
      expect(container.querySelectorAll('.ghost button')).toHaveLength(0)
    })
  })

  describe('fade', () => {
    const rerender = (container: HTMLElement, overrides: Partial<PlansInlineParams>) =>
      render(plansInlineTemplate(params(overrides), createIntl('fr')), container)

    it('should fade nothing without a previous plan', () => {
      const container = renderInline({ plans: [p2x, p3x], current: 1 })

      expect(shownSentence(container)).not.toHaveClass('entering')
      expect(container.querySelectorAll('.leaving')).toHaveLength(0)
    })

    it('should fade the previous plan out and the current one in', () => {
      const container = renderInline({ plans: [p2x, p3x, payLater], current: 1, previous: 0 })

      expect(shownSentence(container)).toHaveClass('entering')
      expect(ghosts(container).map((ghost) => ghost.classList.contains('leaving'))).toEqual([
        true,
        false,
        false,
      ])
    })

    // Another animation name restarts the fade on the same line.
    it('should switch the keyframes of the fade on each step', () => {
      const container = renderInline({ plans: [p2x, p3x], current: 1, previous: 0, step: 1 })
      expect(shownSentence(container)).toHaveClass('entering', 'odd-step')

      rerender(container, { plans: [p2x, p3x], current: 0, previous: 1, step: 2 })
      expect(shownSentence(container)).toHaveClass('entering')
      expect(shownSentence(container)).not.toHaveClass('odd-step')
    })

    // A hover or a focus stops the fade where it is.
    it('should end the fade when the previous plan goes', () => {
      const container = renderInline({ plans: [p2x, p3x], current: 1, previous: 0, step: 1 })

      rerender(container, { plans: [p2x, p3x], current: 1, step: 1 })

      expect(shownSentence(container)).not.toHaveClass('entering')
      expect(shownSentence(container)).not.toHaveClass('odd-step')
      expect(container.querySelectorAll('.leaving')).toHaveLength(0)
    })
  })

  describe('logo and plan', () => {
    it('should render the small logo pill in each sentence', () => {
      const container = renderInline({ plans: [p2x] })

      const logo = shownSentence(container).querySelector('svg')
      expect(logo).toHaveAttribute('width', '44')
      expect(logo).toHaveAttribute('height', '22')
    })

    it.each([
      [true, 'var(--alma-surface-black)', true],
      [false, 'var(--alma-icon-alma)', false],
      [undefined, 'var(--alma-icon-alma)', false],
    ])('should colour both pills with monochrome %s', (monochrome, logoFill, isBlack) => {
      const container = renderInline({ monochrome })

      expect(shownSentence(container).querySelector('rect')).toHaveAttribute('fill', logoFill)
      expect(planButton(container).classList.contains('monochrome')).toBe(isBlack)
      expect(screen.getByText('En savoir plus').classList.contains('monochrome')).toBe(isBlack)
    })

    it.each([
      ['the plan', planButton],
      ['the sentence', shownSentence],
    ])('should call onPlanChange once with the current plan on a click on %s', (_, target) => {
      const onPlanChange = vi.fn()
      const container = renderInline({ current: 1, onPlanChange })

      fireEvent.click(target(container))

      expect(onPlanChange).toHaveBeenCalledExactlyOnceWith(1, 'activate', expect.any(MouseEvent))
    })
  })

  describe('line', () => {
    it('should keep the border with hideBorder: false, and hide it with hideBorder: true', () => {
      expect(line(renderInline({ hideBorder: false }))).not.toHaveClass('hide-border')
      expect(line(renderInline({ hideBorder: true }))).toHaveClass('hide-border')
    })

    it.each([
      [true, true],
      [false, false],
      [undefined, false],
    ])('should mark the line full width when fullWidth is %s: %s', (fullWidth, marked) => {
      const container = renderInline({ fullWidth })

      expect(line(container).classList.contains('full-width')).toBe(marked)
    })

    it('should call onLineEnter when the mouse enters the line, but not a touch', () => {
      const onLineEnter = vi.fn()
      const container = renderInline({ onLineEnter })

      fireEvent.pointerEnter(line(container), { pointerType: 'touch' })
      expect(onLineEnter).not.toHaveBeenCalled()

      fireEvent.pointerEnter(line(container), { pointerType: 'mouse' })
      expect(onLineEnter).toHaveBeenCalledOnce()
    })

    it('should call onOpenModal on a click on the link', () => {
      const onOpenModal = vi.fn()
      renderInline({ onOpenModal })

      fireEvent.click(screen.getByText('En savoir plus'))

      expect(onOpenModal).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent))
    })

    it('should render the announcement next to the line, with its text', () => {
      const container = renderInline({ announceText: 'Plan sélectionné : 3x' })

      const alertRegion = screen.getByRole('alert')
      expect(alertRegion).toHaveTextContent('Plan sélectionné : 3x')
      expect(line(container).contains(alertRegion)).toBe(false)
    })
  })

  describe('no eligible plan', () => {
    it.each([
      ['minimum', { minAmount: 50000 }, 'Payez avec à partir de 500€'],
      ['maximum', { maxAmount: 50000 }, "Payez avec jusqu'à 500€"],
    ])('should say the %s amount, with no plan and no link', (_, amount, sentence) => {
      const container = renderInline({ plans: [], ineligibleAmount: amount })

      expect(shownSentence(container)).toHaveTextContent(sentence)
      expect(shownSentence(container).querySelector('svg')).toHaveAttribute('width', '44')
      expect(container.querySelectorAll('button')).toHaveLength(0)
      expect(shownSentence(container)).not.toHaveClass('clickable')
      expect(ghosts(container)).toHaveLength(0)
    })

    it('should render no sentence without an amount', () => {
      const container = renderInline({ plans: [] })

      expect(container.querySelector('.sentence')).toBeNull()
    })
  })
})

describe('plansInlineLoadingTemplate', () => {
  it('should render the loader on one line, in the frame of the line', () => {
    const container = renderTemplate(plansInlineLoadingTemplate())

    expect(line(container)).toHaveClass('root', 'pending')
    expect(line(container).querySelectorAll('.skeleton-line')).toHaveLength(1)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  // The width must not change when the plans load.
  it.each([
    [true, true],
    [false, false],
    [undefined, false],
  ])('should mark the loader full width when fullWidth is %s: %s', (fullWidth, marked) => {
    const container = renderTemplate(plansInlineLoadingTemplate({ fullWidth }))

    expect(line(container).classList.contains('full-width')).toBe(marked)
  })
})
