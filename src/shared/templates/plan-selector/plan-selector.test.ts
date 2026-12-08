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
        variant: 'modal',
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

const planButtons = () => screen.getAllByRole('button')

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

      expect(planButtons().map((button) => button.textContent)).toEqual([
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

      expect(screen.getByRole('button').textContent).toBe('J+30')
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

        expect(screen.getByRole('button').textContent).toBe(fixtureText(locale, id, values))
      })
    })
  })

  describe('classes', () => {
    it.each([
      ['badge', 'listbox'],
      ['modal', 'group'],
    ] as const)('should give the %s track its variant and position', (variant, role) => {
      renderSelector({ variant, current: 2 })

      expect(screen.getByRole(role)).toHaveClass('plan-selector', variant, 'count-6', 'at-2', {
        exact: true,
      })
    })

    it('should add the fade class for a fade', () => {
      renderSelector({ transition: 'fade' })

      expect(screen.getByRole('group')).toHaveClass('fade')
    })

    it('should place the indicator for 12 plans', () => {
      const container = renderSelector({ plans: plansOf(12), current: 11 })

      expect(screen.getByRole('group')).toHaveClass('plan-selector', 'modal', 'count-12', 'at-11', {
        exact: true,
      })
      expect(container.querySelectorAll('.indicator')).toHaveLength(1)
    })

    // The CSS has no count-13 class to place it.
    it('should render no indicator past 12 plans', () => {
      const container = renderSelector({ plans: plansOf(13), current: 12, transition: 'fade' })

      expect(screen.getByRole('group')).toHaveClass('plan-selector', 'modal', 'many-plans', {
        exact: true,
      })
      expect(container.querySelector('.indicator')).not.toBeInTheDocument()
    })

    it('should give each plan the classes of its state', () => {
      renderSelector({ plans: mockDisplayPlansOneEligible, variant: 'badge', current: 1 })

      const [eligible, ineligibleSelected, ineligible] = screen.getAllByRole('option')
      expect(eligible).toHaveClass('plan selectable', { exact: true })
      expect(ineligibleSelected).toHaveClass('plan selected not-eligible', { exact: true })
      expect(ineligible).toHaveClass('plan not-eligible', { exact: true })
    })
  })

  it('should render buttons of type button after one indicator', () => {
    const container = renderSelector()

    const indicators = container.querySelectorAll('.indicator')
    expect(indicators).toHaveLength(1)
    expect(indicators[0].nextElementSibling).toBe(planButtons()[0])
    planButtons().forEach((button) => expect(button).toHaveAttribute('type', 'button'))
  })

  it.each(['badge', 'modal'] as const)('should give the %s track its ID', (variant) => {
    const container = renderSelector({ variant, id: 'payment-plans' })

    expect(container.querySelector('.plan-selector')).toHaveAttribute('id', 'payment-plans')
  })

  describe('events', () => {
    it('should pass every click to the host, an ineligible plan included', () => {
      const onClick = vi.fn()
      renderSelector({ plans: mockDisplayPlansOneEligible, variant: 'badge', onClick })

      fireEvent.click(screen.getAllByRole('option')[2])

      expect(onClick).toHaveBeenCalledExactlyOnceWith(expect.any(MouseEvent), 2)
    })

    it.each(['mouseEnter', 'touchStart'] as const)('should call onHover on %s', (eventName) => {
      const onHover = vi.fn()
      renderSelector({ variant: 'badge', onHover })

      fireEvent[eventName](screen.getAllByRole('option')[3])

      expect(onHover).toHaveBeenCalledExactlyOnceWith(3)
    })

    it.each(['mouseEnter', 'touchStart'] as const)(
      'should call onHover on %s of an ineligible plan',
      (eventName) => {
        const onHover = vi.fn()
        renderSelector({ variant: 'badge', plans: mockDisplayPlansOneEligible, onHover })

        fireEvent[eventName](screen.getAllByRole('option')[1])

        expect(onHover).toHaveBeenCalledExactlyOnceWith(1)
      },
    )

    it.each(['mouseLeave', 'touchEnd'] as const)('should call onLeave on %s', (eventName) => {
      const onLeave = vi.fn()
      renderSelector({ variant: 'badge', onLeave })

      fireEvent[eventName](screen.getAllByRole('option')[3])

      expect(onLeave).toHaveBeenCalledOnce()
    })
  })
})
