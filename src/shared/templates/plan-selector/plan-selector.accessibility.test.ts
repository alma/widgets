import { fireEvent, screen } from '@testing-library/dom'
import { render } from 'lit'
import { axe } from 'vitest-axe'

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
  mockPayLater30DaysEligiblePlan,
} from '@/test/fixtures/plans'

const LABEL = 'Options de paiement disponibles'

const NAMES = [
  'Option de paiement P1X, Payer maintenant',
  'Option de paiement J+30, payer en différé : 30 jours',
  'Option de paiement 2x',
  'Option de paiement 3x',
  'Option de paiement 4x',
  'Option de paiement 10x',
]

// 3x is out of reach. The keys stop on it all the same.
const plansWithOneIneligible: EligibilityPlanToDisplay[] = mockDisplayPlansAllEligible.map(
  (plan, index) => (index === 3 ? { ...plan, eligible: false } : plan),
)

type Overrides = Partial<Omit<PlanSelectorParams, 'onChange'>>

// Plays the parent, which selects the plan of each change and renders the template again.
const renderSelector = (overrides: Overrides = {}, locale: string = Locale.fr) => {
  const container = document.createElement('div')
  document.body.append(container)
  const onChange = vi.fn()
  const renderAt = (current: number): void => {
    onChange.mockImplementation(renderAt)
    render(
      planSelectorTemplate(
        {
          plans: mockDisplayPlansAllEligible,
          label: LABEL,
          describedBy: 'payment-info',
          ...overrides,
          current,
          onChange,
        },
        createIntl(locale),
      ),
      container,
    )
  }
  renderAt(overrides.current ?? 0)
  return { container, onChange }
}

const renderListbox = (overrides: Overrides = {}) =>
  renderSelector({ ...overrides, selectionFollowsFocus: true })

const options = () => screen.getAllByRole('option')

const buttons = () => screen.getAllByRole('button')

describe('planSelectorTemplate', () => {
  describe.each([
    ['a listbox', true],
    ['toggle buttons', false],
  ])('as %s', (_kind, selectionFollowsFocus) => {
    it.each([
      ['some ineligible plans', mockDisplayPlansOneEligible],
      ['only eligible plans', mockDisplayPlansAllEligible],
    ])('should have no accessibility violations with %s', async (_plans, plans) => {
      const { container } = renderSelector({ plans, selectionFollowsFocus })

      expect(await axe(container)).toHaveNoViolations()
    })

    it('should leave out aria-describedby without describedBy', () => {
      const { container } = renderSelector({ describedBy: undefined, selectionFollowsFocus })

      container
        .querySelectorAll('button')
        .forEach((button) => expect(button).not.toHaveAttribute('aria-describedby'))
    })

    // An unavailable plan keeps its look, and the info line says why.
    it('should not mark an ineligible plan as disabled', () => {
      const { container } = renderSelector({
        plans: mockDisplayPlansOneEligible,
        selectionFollowsFocus,
      })

      container
        .querySelectorAll('button')
        .forEach((button) => expect(button).not.toHaveAttribute('aria-disabled'))
    })

    it.each([
      ['ArrowLeft', 0],
      ['ArrowRight', 5],
    ])('should not wrap on %s at the edge', (key, edge) => {
      const { container, onChange } = renderSelector({ current: edge, selectionFollowsFocus })
      const plan = container.querySelectorAll('button')[edge]
      plan.focus()

      const notPrevented = fireEvent.keyDown(plan, { key })

      expect(notPrevented).toBe(false)
      expect(plan).toHaveFocus()
      expect(onChange).not.toHaveBeenCalled()
    })

    it('should keep the default action of other keys', () => {
      const { container, onChange } = renderSelector({ selectionFollowsFocus })

      const notPrevented = fireEvent.keyDown(container.querySelectorAll('button')[0], {
        key: 'Enter',
      })

      expect(notPrevented).toBe(true)
      expect(onChange).not.toHaveBeenCalled()
    })
  })

  it('should hide the indicator from screen readers', () => {
    const { container } = renderSelector()

    expect(container.querySelector('.indicator')).toHaveAttribute('aria-hidden', 'true')
  })

  describe('names', () => {
    it('should name each plan after its short name, with the delay of a deferred plan', () => {
      renderSelector({ plans: [...mockDisplayPlansAllEligible, mockPayLater30DaysEligiblePlan] })

      expect(buttons().map((button) => button.getAttribute('aria-label'))).toEqual([
        ...NAMES,
        'Option de paiement J+30, payer en différé : 30 jours',
      ])
    })

    // Voice control users say what they see.
    it.each(Object.values(Locale))('should keep the visible name in the name in %s', (locale) => {
      renderSelector(
        { plans: [...mockDisplayPlansAllEligible, mockPayLater30DaysEligiblePlan] },
        locale,
      )

      buttons().forEach((button) => {
        expect(button.getAttribute('aria-label')).toContain(button.textContent)
      })
    })
  })

  describe('as a listbox', () => {
    it('should render a horizontal listbox of options described by the info line', () => {
      renderListbox({ current: 2 })

      const listbox = screen.getByRole('listbox', { name: LABEL })
      expect(listbox).toHaveAttribute('aria-orientation', 'horizontal')
      options().forEach((option, index) => {
        expect(option).toHaveAccessibleName(NAMES[index])
        expect(option).toHaveAttribute('aria-selected', String(index === 2))
        expect(option).not.toHaveAttribute('aria-pressed')
        expect(option).toHaveAttribute('aria-describedby', 'payment-info')
      })
    })

    // Tab past the badge must not select each plan on the way.
    it('should keep only the selected plan in the Tab order, ineligible or not', () => {
      renderListbox({ plans: mockDisplayPlansOneEligible, current: 1 })

      expect(options().map((option) => option.getAttribute('tabindex'))).toEqual(['-1', '0', '-1'])
    })

    it.each([
      ['an eligible plan', 0],
      ['an ineligible plan', 1],
    ])('should pass %s that takes the focus to onChange', (_kind, index) => {
      const { onChange } = renderListbox({ plans: mockDisplayPlansOneEligible, current: 2 })

      fireEvent.focus(options()[index])

      expect(onChange).toHaveBeenCalledExactlyOnceWith(index, 'focus', expect.any(FocusEvent))
    })

    it('should ignore the focus coming back to the current plan', () => {
      const { onChange } = renderListbox({ current: 2 })

      fireEvent.focus(options()[2])

      expect(onChange).not.toHaveBeenCalled()
    })

    it.each([
      ['ArrowRight', 2, 3],
      ['ArrowRight', 3, 4],
      ['ArrowLeft', 4, 3],
      ['Home', 4, 0],
      ['End', 2, 5],
    ])(
      'should focus, and so select, the plan that %s targets from %i, ineligible plans included',
      (key, from, to) => {
        const { onChange } = renderListbox({ plans: plansWithOneIneligible, current: from })
        options()[from].focus()

        const notPrevented = fireEvent.keyDown(options()[from], { key })

        expect(notPrevented).toBe(false)
        expect(options()[to]).toHaveFocus()
        expect(onChange).toHaveBeenCalledExactlyOnceWith(to, 'focus', expect.any(FocusEvent))
        expect(options()[to]).toHaveAttribute('aria-selected', 'true')
        expect(options()[to]).toHaveAttribute('tabindex', '0')
      },
    )
  })

  describe('as toggle buttons', () => {
    it('should render a group of toggle buttons described by the info line', () => {
      renderSelector({ current: 2 })

      const group = screen.getByRole('group', { name: LABEL })
      expect(group).not.toHaveAttribute('aria-orientation')
      expect(screen.queryByRole('option')).not.toBeInTheDocument()
      buttons().forEach((button, index) => {
        expect(button).toHaveAccessibleName(NAMES[index])
        expect(button).toHaveAttribute('aria-pressed', String(index === 2))
        expect(button).not.toHaveAttribute('aria-selected')
        expect(button).toHaveAttribute('aria-describedby', 'payment-info')
      })
    })

    // Each button is a Tab stop of its own, as in today's modal.
    it('should leave the Tab order to the buttons', () => {
      renderSelector({ plans: mockDisplayPlansOneEligible })

      buttons().forEach((button) => expect(button).not.toHaveAttribute('tabindex'))
    })

    // Only a click or Enter selects.
    it('should ignore hover and focus', () => {
      const { onChange } = renderSelector()

      fireEvent.pointerEnter(buttons()[3], { pointerType: 'mouse' })
      fireEvent.focus(buttons()[3])

      expect(onChange).not.toHaveBeenCalled()
      expect(buttons()[0]).toHaveAttribute('aria-pressed', 'true')
    })

    it.each([
      ['ArrowRight', 2, 3],
      ['ArrowLeft', 4, 3],
      ['Home', 4, 0],
      ['End', 2, 5],
    ])(
      'should only move the focus to the plan that %s targets from %i, ineligible plans included',
      (key, from, to) => {
        const { onChange } = renderSelector({ plans: plansWithOneIneligible, current: from })
        buttons()[from].focus()

        const notPrevented = fireEvent.keyDown(buttons()[from], { key })

        expect(notPrevented).toBe(false)
        expect(buttons()[to]).toHaveFocus()
        expect(onChange).not.toHaveBeenCalled()
        expect(buttons()[from]).toHaveAttribute('aria-pressed', 'true')
      },
    )
  })
})
