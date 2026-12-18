import { fireEvent, screen } from '@testing-library/dom'
import { render } from 'lit'
import { axe } from 'vitest-axe'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import {
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
  mockPayLaterOneMonthEligiblePlan,
} from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'
import {
  type PlansInlineParams,
  plansInlineLoadingTemplate,
  plansInlineTemplate,
} from '@/widgets/payment-plans/templates/plans-inline/plans-inline.template'

const p2x = mockP2XEligiblePlan as EligibilityPlanToDisplay
const p3x = mockP3XEligiblePlanWithFees as EligibilityPlanToDisplay
const p4x = mockP4XEligiblePlanWithFees as EligibilityPlanToDisplay
const payLater = mockPayLaterOneMonthEligiblePlan as EligibilityPlanToDisplay

const params = (overrides: Partial<PlansInlineParams> = {}): PlansInlineParams => ({
  plans: [p2x, p3x, p4x],
  current: 0,
  announceText: '',
  onOpenModal: () => {},
  onLineEnter: () => {},
  onPlanChange: () => {},
  ...overrides,
})

const renderInline = (overrides: Partial<PlansInlineParams> = {}) =>
  renderTemplate(plansInlineTemplate(params(overrides), createIntl('fr')))

const region = () => screen.getByRole('region', { name: 'Options de paiement disponibles' })

const planButton = () => screen.getByRole('button', { name: /^Option de paiement/ })

describe('plansInlineTemplate', () => {
  describe('axe', () => {
    it.each<[string, Partial<PlansInlineParams>]>([
      ['a plan', {}],
      ['a pay later plan', { plans: [payLater] }],
      ['black pills', { monochrome: true }],
      ['no eligible plan', { plans: [], ineligibleAmount: { minAmount: 50000 } }],
    ])('should not have any accessibility violations with %s', async (_state, overrides) => {
      expect(await axe(renderInline(overrides))).toHaveNoViolations()
    })

    it('should not have any accessibility violations while loading', async () => {
      expect(await axe(renderTemplate(plansInlineLoadingTemplate()))).toHaveNoViolations()
    })
  })

  describe('structure', () => {
    it('should render one region, labelled by its heading', () => {
      renderInline()

      expect(screen.getAllByRole('region')).toHaveLength(1)
      expect(region()).toHaveAttribute('aria-labelledby', 'payment-plans-title')
      expect(screen.getByRole('heading', { level: 2 })).toHaveAttribute('id', 'payment-plans-title')
    })

    it('should hide the stacked sentences from screen readers', () => {
      const container = renderInline()

      const ghosts = [...container.querySelectorAll('.ghost')]
      expect(ghosts).toHaveLength(3)
      expect(ghosts.every((ghost) => ghost.getAttribute('aria-hidden') === 'true')).toBe(true)
      expect(screen.getAllByRole('img', { name: 'Alma Logo' })).toHaveLength(1)
    })

    it('should render an assertive alert region for the announcements', () => {
      renderInline()

      expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive')
    })
  })

  describe('plan button', () => {
    it('should be the only plan button, named as the badge names the plan', () => {
      renderInline()

      expect(screen.getAllByRole('button')).toHaveLength(2)
      expect(planButton()).toHaveAccessibleName('Option de paiement 2x')
      expect(planButton()).toHaveAttribute('type', 'button')
    })

    it('should keep its visible name in its accessible name, for voice control', () => {
      renderInline({ plans: [payLater] })

      expect(planButton().getAttribute('aria-label')).toContain(planButton().textContent)
    })

    it('should open a dialog', () => {
      renderInline()

      expect(planButton()).toHaveAttribute('aria-haspopup', 'dialog')
    })

    it('should call onLineEnter when the focus enters the line', () => {
      const onLineEnter = vi.fn()
      renderInline({ onLineEnter })

      fireEvent.focusIn(planButton())

      expect(onLineEnter).toHaveBeenCalledOnce()
    })
  })

  // A screen reader resting on the line keeps its place, and a focus keeps its plan.
  describe('rotation step', () => {
    const rerender = (container: HTMLElement, overrides: Partial<PlansInlineParams>) =>
      render(plansInlineTemplate(params(overrides), createIntl('fr')), container)

    const shownSentence = (container: HTMLElement) =>
      container.querySelector('.sentence:not(.ghost)') as HTMLElement

    // The words after the plan, which change from one plan to the next.
    const textAfterPlan = (sentence: HTMLElement) =>
      [...sentence.childNodes].find((node) => node.textContent?.includes('avec'))

    it('should keep the sentence, its text and the plan button across steps', () => {
      const container = renderInline({ plans: [p2x, p3x], current: 1, previous: 0, step: 1 })
      const sentence = shownSentence(container)
      const text = textAfterPlan(sentence)
      const button = planButton()

      rerender(container, { plans: [p2x, p3x], current: 0, previous: 1, step: 2 })

      expect(shownSentence(container)).toBe(sentence)
      expect(textAfterPlan(sentence)).toBe(text)
      expect(text?.textContent).toBe(' sans frais avec ')
      expect(planButton()).toBe(button)
    })

    it('should keep the plan button when the fade stops', () => {
      const container = renderInline({ plans: [p2x, p3x], current: 1, previous: 0, step: 1 })
      const button = planButton()

      rerender(container, { plans: [p2x, p3x], current: 1, step: 1 })

      expect(planButton()).toBe(button)
    })
  })

  describe('keys', () => {
    it.each([
      ['ArrowRight', 0, 1],
      ['ArrowDown', 0, 1],
      ['ArrowLeft', 1, 0],
      ['ArrowUp', 1, 0],
      ['ArrowRight', 2, 0],
      ['ArrowDown', 2, 0],
      ['ArrowLeft', 0, 2],
      ['ArrowUp', 0, 2],
      ['Home', 2, 0],
      ['End', 0, 2],
    ])('should move with %s from plan %i to plan %i, and wrap', (key, current, target) => {
      const onPlanChange = vi.fn()
      renderInline({ current, onPlanChange })

      const notPrevented = fireEvent.keyDown(planButton(), { key })

      expect(notPrevented).toBe(false)
      expect(onPlanChange).toHaveBeenCalledExactlyOnceWith(target, 'key', expect.any(KeyboardEvent))
    })

    it.each([
      ['Home', 0],
      ['End', 2],
    ])('should send nothing with %s on plan %i, already there', (key, current) => {
      const onPlanChange = vi.fn()
      renderInline({ current, onPlanChange })

      fireEvent.keyDown(planButton(), { key })

      expect(onPlanChange).not.toHaveBeenCalled()
    })

    it('should send nothing with one plan', () => {
      const onPlanChange = vi.fn()
      renderInline({ plans: [p2x], onPlanChange })

      fireEvent.keyDown(planButton(), { key: 'ArrowRight' })

      expect(onPlanChange).not.toHaveBeenCalled()
    })

    it('should ignore other keys and let the browser have them', () => {
      const onPlanChange = vi.fn()
      renderInline({ onPlanChange })

      const notPrevented = fireEvent.keyDown(planButton(), { key: 'Tab' })

      expect(notPrevented).toBe(true)
      expect(onPlanChange).not.toHaveBeenCalled()
    })
  })

  describe('know-more link', () => {
    it('should sit in the region, with no description', () => {
      renderInline()

      const link = screen.getByRole('button', { name: 'En savoir plus' })
      expect(region()).toContainElement(link)
      expect(link).not.toHaveAttribute('aria-describedby')
    })
  })
})
