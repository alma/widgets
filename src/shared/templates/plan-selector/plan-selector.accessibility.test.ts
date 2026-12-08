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
import { mockDisplayPlansAllEligible, mockDisplayPlansOneEligible } from '@/test/fixtures/plans'

const intl = createIntl(Locale.fr)

const LABEL = 'Options de paiement disponibles'

const SHORT_NAMES = ['P1X', 'M+1', '2x', '3x', '4x', '10x']

// 3x is out of reach. The keys stop on it all the same.
const plansWithOneIneligible: EligibilityPlanToDisplay[] = mockDisplayPlansAllEligible.map(
  (plan, index) => (index === 3 ? { ...plan, eligible: false } : plan),
)

type Overrides = Partial<Omit<PlanSelectorParams, 'onSelect'>>

// Plays the parent: each selection renders the template again. Without onSelect, as the modal.
const renderSelector = (overrides: Overrides = {}, { withOnSelect = true } = {}) => {
  const container = document.createElement('div')
  document.body.append(container)
  const onSelect = vi.fn()
  const renderAt = (current: number): void => {
    onSelect.mockImplementation(renderAt)
    render(
      planSelectorTemplate(
        {
          plans: mockDisplayPlansAllEligible,
          label: LABEL,
          getAriaLabel: (_plan, shortName) => `Plan ${shortName}`,
          describedBy: 'payment-info',
          onClick: vi.fn(),
          ...overrides,
          current,
          onSelect: withOnSelect ? onSelect : undefined,
        },
        intl,
      ),
      container,
    )
  }
  renderAt(overrides.current ?? 0)
  return { container, onSelect }
}

const options = () => screen.getAllByRole('option')

describe('planSelectorTemplate', () => {
  it.each([
    ['some ineligible plans', mockDisplayPlansOneEligible],
    ['only eligible plans', mockDisplayPlansAllEligible],
  ])('should have no accessibility violations with %s', async (_kind, plans) => {
    const { container } = renderSelector({ plans })

    expect(await axe(container)).toHaveNoViolations()
  })

  it('should render a named listbox of options described by the info line', () => {
    renderSelector({ current: 2 })

    expect(screen.getByRole('listbox', { name: LABEL })).toBeInTheDocument()
    options().forEach((option, index) => {
      expect(option).toHaveAccessibleName(`Plan ${SHORT_NAMES[index]}`)
      expect(option).toHaveAttribute('aria-selected', String(index === 2))
      expect(option).toHaveAttribute('aria-describedby', 'payment-info')
    })
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })

  it('should leave out aria-describedby without describedBy', () => {
    renderSelector({ describedBy: undefined })

    options().forEach((option) => expect(option).not.toHaveAttribute('aria-describedby'))
  })

  it('should hide the indicator from screen readers', () => {
    const { container } = renderSelector()

    expect(container.querySelector('.indicator')).toHaveAttribute('aria-hidden', 'true')
  })

  // An ineligible plan stays in the Tab order, so the keyboard reaches its limits.
  it.each([
    ['an eligible plan', 0, 'false', 'false'],
    ['an ineligible plan', 1, 'true', 'true'],
  ])(
    'should mark %s as disabled or not, and keep it in the Tab order',
    (_kind, index, ariaDisabled, ariaSelected) => {
      renderSelector({ plans: mockDisplayPlansOneEligible, current: 1 })

      const option = options()[index]
      expect(option).toHaveAttribute('aria-disabled', ariaDisabled)
      expect(option).toHaveAttribute('aria-selected', ariaSelected)
      expect(option).toHaveAttribute('tabindex', '0')
    },
  )

  it.each([
    ['an eligible plan', 0],
    ['an ineligible plan', 1],
  ])('should select %s that takes the focus', (_kind, index) => {
    const { onSelect } = renderSelector({ plans: mockDisplayPlansOneEligible, current: 2 })

    fireEvent.focus(options()[index])

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(index)
  })

  describe('keyboard', () => {
    it.each([
      ['ArrowRight', 2, 3],
      ['ArrowRight', 3, 4],
      ['ArrowLeft', 4, 3],
      ['Home', 4, 0],
      ['End', 2, 5],
    ])(
      'should focus and select the plan that %s targets from %i, ineligible plans included',
      (key, from, to) => {
        const { onSelect } = renderSelector({ plans: plansWithOneIneligible, current: from })
        options()[from].focus()
        onSelect.mockClear()

        const notPrevented = fireEvent.keyDown(options()[from], { key })

        expect(notPrevented).toBe(false)
        expect(options()[to]).toHaveFocus()
        expect(onSelect).toHaveBeenCalledExactlyOnceWith(to)
        expect(options()[to]).toHaveAttribute('aria-selected', 'true')
      },
    )

    it.each([
      ['ArrowLeft', 0],
      ['ArrowRight', 5],
    ])('should not wrap on %s at the edge', (key, edge) => {
      const { onSelect } = renderSelector({ current: edge })
      options()[edge].focus()
      onSelect.mockClear()

      const notPrevented = fireEvent.keyDown(options()[edge], { key })

      expect(notPrevented).toBe(false)
      expect(options()[edge]).toHaveFocus()
      expect(onSelect).not.toHaveBeenCalled()
    })

    // As in the modal, where only a click or Enter selects.
    it('should only move the focus without onSelect', () => {
      renderSelector({ current: 2 }, { withOnSelect: false })
      options()[2].focus()

      fireEvent.keyDown(options()[2], { key: 'ArrowRight' })

      expect(options()[3]).toHaveFocus()
      expect(options()[2]).toHaveAttribute('aria-selected', 'true')
    })

    it('should keep the default action of other keys', () => {
      const { onSelect } = renderSelector()

      const notPrevented = fireEvent.keyDown(options()[0], { key: 'Enter' })

      expect(notPrevented).toBe(true)
      expect(onSelect).not.toHaveBeenCalled()
    })
  })
})
