import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { fireEvent, screen } from '@testing-library/dom'
import { render } from 'lit'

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
        describedBy: 'payment-info',
        onChange: vi.fn(),
        ...overrides,
      },
      createIntl(locale),
    ),
  )

const renderPlan = (plan: EligibilityPlanToDisplay, locale: string = Locale.fr) =>
  renderSelector({ plans: [plan] }, locale)

// Toggle buttons, as the modal, unless a test sets selectionFollowsFocus.
const buttons = () => screen.getAllByRole('button')

const track = () => screen.getByRole('group')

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

      expect(buttons().map((button) => button.textContent)).toEqual([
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

      const [eligible, ineligibleSelected, ineligible] = buttons()
      expect(eligible).toHaveClass('plan selectable', { exact: true })
      expect(ineligibleSelected).toHaveClass('plan selected not-eligible', { exact: true })
      expect(ineligible).toHaveClass('plan not-eligible', { exact: true })
    })
  })

  it('should render buttons of type button after one indicator', () => {
    const container = renderSelector()

    const indicators = container.querySelectorAll('.indicator')
    expect(indicators).toHaveLength(1)
    expect(indicators[0].nextElementSibling).toBe(buttons()[0])
    buttons().forEach((button) => expect(button).toHaveAttribute('type', 'button'))
  })

  it('should give the track its ID', () => {
    renderSelector({ id: 'payment-plans' })

    expect(track()).toHaveAttribute('id', 'payment-plans')
  })

  it('should keep each button with its plan when the plans change', () => {
    const [p1x, m1] = mockDisplayPlansAllEligible
    const container = renderSelector({ plans: [p1x, m1] })
    const [p1xButton, m1Button] = buttons()

    render(
      planSelectorTemplate(
        {
          plans: [m1, p1x],
          current: 0,
          label: 'Options de paiement disponibles',
          onChange: vi.fn(),
        },
        createIntl(Locale.fr),
      ),
      container,
    )

    expect(buttons()[0]).toBe(m1Button)
    expect(buttons()[1]).toBe(p1xButton)
  })

  describe('events', () => {
    it.each([
      ['an eligible plan', 0],
      ['an ineligible plan', 2],
      ['the current plan', 1],
    ])('should pass a click on %s to onChange as an activation', (_kind, index) => {
      const onChange = vi.fn()
      renderSelector({ plans: mockDisplayPlansOneEligible, current: 1, onChange })

      fireEvent.click(buttons()[index])

      expect(onChange).toHaveBeenCalledExactlyOnceWith(index, 'activate', expect.any(MouseEvent))
    })

    it.each([
      ['an eligible plan', 0],
      ['an ineligible plan', 1],
    ])('should pass %s that the mouse enters to onChange', (_kind, index) => {
      const onChange = vi.fn()
      renderSelector({
        plans: mockDisplayPlansOneEligible,
        current: 2,
        selectionFollowsFocus: true,
        onChange,
      })

      fireEvent.pointerEnter(screen.getAllByRole('option')[index], { pointerType: 'mouse' })

      expect(onChange).toHaveBeenCalledExactlyOnceWith(index, 'hover', expect.any(PointerEvent))
    })

    it('should ignore the mouse entering the current plan', () => {
      const onChange = vi.fn()
      renderSelector({ current: 3, selectionFollowsFocus: true, onChange })

      fireEvent.pointerEnter(screen.getAllByRole('option')[3], { pointerType: 'mouse' })

      expect(onChange).not.toHaveBeenCalled()
    })

    // A tap selects through the click.
    it('should ignore a touch entering a plan', () => {
      const onChange = vi.fn()
      renderSelector({ selectionFollowsFocus: true, onChange })

      fireEvent.pointerEnter(screen.getAllByRole('option')[3], { pointerType: 'touch' })

      expect(onChange).not.toHaveBeenCalled()
    })
  })
})
