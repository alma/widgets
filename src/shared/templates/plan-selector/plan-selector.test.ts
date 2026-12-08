import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { fireEvent, screen } from '@testing-library/dom'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  type PlanSelectorParams,
  planSelectorTemplate,
} from '@/shared/templates/plan-selector/plan-selector.template'
import {
  mockDisplayPlansAllEligible,
  mockDisplayPlansOneEligible,
  mockP1XEligiblePlan,
  mockPayLater30DaysEligiblePlan,
  mockPayLaterOneMonthEligiblePlan,
} from '@/test/fixtures/plans'
import { renderTemplate } from '@/test/utils/render-template'

type MessageFixture = {
  locales: Record<string, { messages: Record<string, string | Record<string, string>> }>
}

const { locales }: MessageFixture = JSON.parse(
  readFileSync(resolve(__dirname, '../../../test/fixtures/messages.output.json'), 'utf8'),
)

// fr_FR holds only a RangeError.
const LOCALES = Object.keys(locales).filter((locale) => locale !== 'fr_FR')

// The fixture's text for a message, with each [placeholder] replaced by its value.
const fixtureText = (locale: string, id: string, values: Record<string, string> = {}) =>
  Object.entries(values).reduce(
    (result, [name, value]) => result.replace(`[${name}]`, value),
    locales[locale].messages[id] as string,
  )

const renderSelector = (overrides: Partial<PlanSelectorParams> = {}, locale: string = Locale.fr) =>
  renderTemplate(
    planSelectorTemplate(
      {
        plans: mockDisplayPlansAllEligible,
        current: 0,
        label: 'Options de paiement disponibles',
        getAriaLabel: (_plan, shortName) => shortName,
        describedBy: 'payment-info',
        onSelect: vi.fn(),
        onClick: vi.fn(),
        ...overrides,
      },
      createIntl(locale),
    ),
  )

const renderPlan = (plan: EligibilityPlanToDisplay, locale: string = Locale.fr) =>
  renderSelector({ plans: [plan] }, locale)

const options = () => screen.getAllByRole('option')

const track = () => screen.getByRole('listbox')

// 2x, 3x and so on.
const plansOf = (count: number): EligibilityPlanToDisplay[] =>
  Array.from({ length: count }, (_, index) => ({
    ...mockDisplayPlansAllEligible[2],
    installments_count: index + 2,
  }))

describe('planSelectorTemplate', () => {
  describe('short name', () => {
    it('should name each plan', () => {
      renderSelector()

      expect(options().map((option) => option.textContent)).toEqual([
        'P1X',
        'M+1',
        '2x',
        '3x',
        '4x',
        '10x',
      ])
    })

    // The deferred days win over the months.
    it('should name a plan with deferred days and months after its days', () => {
      renderPlan({ ...mockP1XEligiblePlan, deferred_days: 30, deferred_months: 1 })

      expect(screen.getByRole('option').textContent).toBe('J+30')
    })

    it('should pass the short name to getAriaLabel', () => {
      const getAriaLabel = vi.fn(() => 'Plan')
      renderSelector({ plans: [mockPayLater30DaysEligiblePlan], getAriaLabel })

      expect(getAriaLabel).toHaveBeenCalledWith(mockPayLater30DaysEligiblePlan, 'J+30')
    })

    describe.each(LOCALES)('in %s', (locale) => {
      it.each([
        [
          'deferred days',
          mockPayLater30DaysEligiblePlan,
          'payment-plan-strings.day-abbreviation',
          { deferredDays: '+30' },
        ],
        [
          'deferred months',
          mockPayLaterOneMonthEligiblePlan,
          'payment-plan-strings.month-abbreviation',
          { deferredMonths: '+1' },
        ],
      ])('should name a %s plan as the message fixture does', (_kind, plan, id, values) => {
        renderPlan(plan, locale)

        expect(screen.getByRole('option').textContent).toBe(fixtureText(locale, id, values))
      })
    })
  })

  describe('classes', () => {
    it('should give the track its position', () => {
      renderSelector({ current: 2 })

      expect(track()).toHaveClass('plan-selector', 'count-6', 'at-2', { exact: true })
    })

    it("should add the parent's class to the track", () => {
      renderSelector({ className: 'badge' })

      expect(track()).toHaveClass('plan-selector', 'badge', 'count-6', 'at-0', { exact: true })
    })

    it('should add the fade class for a fade', () => {
      renderSelector({ transition: 'fade' })

      expect(track()).toHaveClass('fade')
    })

    it('should place the indicator for 12 plans', () => {
      const container = renderSelector({ plans: plansOf(12), current: 11 })

      expect(track()).toHaveClass('plan-selector', 'count-12', 'at-11', { exact: true })
      expect(container.querySelectorAll('.indicator')).toHaveLength(1)
    })

    // The CSS has no count-13 class to place it.
    it('should render no indicator past 12 plans', () => {
      const container = renderSelector({ plans: plansOf(13), current: 12, transition: 'fade' })

      expect(track()).toHaveClass('plan-selector', 'many-plans', { exact: true })
      expect(container.querySelector('.indicator')).not.toBeInTheDocument()
    })

    it('should give each plan the classes of its state', () => {
      renderSelector({ plans: mockDisplayPlansOneEligible, current: 1 })

      const [eligible, ineligibleSelected, ineligible] = options()
      expect(eligible).toHaveClass('plan selectable', { exact: true })
      expect(ineligibleSelected).toHaveClass('plan selected not-eligible', { exact: true })
      expect(ineligible).toHaveClass('plan not-eligible', { exact: true })
    })
  })

  it('should render buttons of type button after one indicator', () => {
    const container = renderSelector()

    const indicators = container.querySelectorAll('.indicator')
    expect(indicators).toHaveLength(1)
    expect(indicators[0].nextElementSibling).toBe(options()[0])
    options().forEach((option) => expect(option).toHaveAttribute('type', 'button'))
  })

  it('should give the track its ID', () => {
    renderSelector({ id: 'payment-plans' })

    expect(track()).toHaveAttribute('id', 'payment-plans')
  })

  describe('events', () => {
    it.each([
      ['an eligible plan', 0],
      ['an ineligible plan', 2],
    ])('should pass a click on %s to onClick', (_kind, index) => {
      const onClick = vi.fn()
      const onSelect = vi.fn()
      renderSelector({ plans: mockDisplayPlansOneEligible, onClick, onSelect })

      fireEvent.click(options()[index])

      expect(onClick).toHaveBeenCalledExactlyOnceWith(index)
      expect(onSelect).not.toHaveBeenCalled()
    })

    it.each([
      ['an eligible plan', 0],
      ['an ineligible plan', 1],
    ])('should select %s that the mouse enters', (_kind, index) => {
      const onSelect = vi.fn()
      renderSelector({ plans: mockDisplayPlansOneEligible, current: 2, onSelect })

      fireEvent.pointerEnter(options()[index], { pointerType: 'mouse' })

      expect(onSelect).toHaveBeenCalledExactlyOnceWith(index)
    })

    // As in the modal, where only a click or Enter selects.
    it('should ignore hover and focus without onSelect', () => {
      const onClick = vi.fn()
      renderSelector({ onSelect: undefined, onClick })

      fireEvent.pointerEnter(options()[3], { pointerType: 'mouse' })
      fireEvent.focus(options()[3])

      expect(onClick).not.toHaveBeenCalled()
      expect(options()[0]).toHaveAttribute('aria-selected', 'true')
    })

    // A tap selects through the click.
    it('should ignore a touch entering a plan', () => {
      const onSelect = vi.fn()
      renderSelector({ onSelect })

      fireEvent.pointerEnter(options()[3], { pointerType: 'touch' })

      expect(onSelect).not.toHaveBeenCalled()
    })
  })
})
