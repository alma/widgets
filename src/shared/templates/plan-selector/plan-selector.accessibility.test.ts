import { fireEvent, screen } from '@testing-library/dom'
import { render } from 'lit'
import { axe } from 'vitest-axe'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  type PlanSelectorChange,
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

type Overrides = Partial<Omit<PlanSelectorParams, 'onChange'>>

// Plays the host: each change renders the template again, synchronously by default.
const renderSelector = (
  overrides: Overrides = {},
  rerender: (doRender: () => void) => void | Promise<unknown> = (doRender) => doRender(),
) => {
  const container = document.createElement('div')
  document.body.append(container)
  const onChange = vi.fn()
  const renderAt = (current: number): void => {
    onChange.mockImplementation(({ selected }: PlanSelectorChange) =>
      rerender(() => renderAt(selected)),
    )
    render(
      planSelectorTemplate(
        {
          plans: mockDisplayPlansAllEligible,
          variant: 'modal',
          label: LABEL,
          getAriaLabel: (_plan, shortName) => `Plan ${shortName}`,
          describedBy: 'payment-info',
          ...overrides,
          current,
          onChange,
        },
        intl,
      ),
      container,
    )
  }
  renderAt(overrides.current ?? 0)
  return { container, onChange }
}

// The buttons of either variant.
const plans = () => Array.from(document.querySelectorAll<HTMLButtonElement>('button.plan'))

const selection = (index: number) => ({ selected: index, shown: index, clicked: false })

describe('planSelectorTemplate', () => {
  it.each([
    ['badge', mockDisplayPlansOneEligible],
    ['modal', mockDisplayPlansAllEligible],
  ] as const)('should have no accessibility violations in the %s', async (variant, planList) => {
    const { container } = renderSelector({ variant, plans: planList })

    expect(await axe(container)).toHaveNoViolations()
  })

  it('should leave out aria-describedby without describedBy', () => {
    renderSelector({ describedBy: undefined })

    plans().forEach((button) => expect(button).not.toHaveAttribute('aria-describedby'))
  })

  it('should hide the indicator from screen readers', () => {
    const { container } = renderSelector()

    expect(container.querySelector('.indicator')).toHaveAttribute('aria-hidden', 'true')
  })

  describe('focus', () => {
    it.each([
      ['an eligible plan', 0],
      ['an ineligible plan', 1],
    ])('should select %s that takes the focus in the badge', (_kind, index) => {
      const { onChange } = renderSelector({ variant: 'badge', plans: mockDisplayPlansOneEligible })

      fireEvent.focus(plans()[index])

      expect(onChange).toHaveBeenCalledExactlyOnceWith(selection(index))
    })

    it('should not select a plan that takes the focus in the modal', () => {
      const { onChange } = renderSelector()

      fireEvent.focus(plans()[3])

      expect(onChange).not.toHaveBeenCalled()
    })
  })

  describe('badge', () => {
    it('should render a named listbox of options described by the info line', () => {
      renderSelector({ variant: 'badge', current: 2, describedBy: 'payment-info-text' })

      expect(screen.getByRole('listbox', { name: LABEL })).toBeInTheDocument()
      screen.getAllByRole('option').forEach((option, index) => {
        expect(option).toHaveAccessibleName(`Plan ${SHORT_NAMES[index]}`)
        expect(option).toHaveAttribute('aria-selected', String(index === 2))
        expect(option).toHaveAttribute('aria-describedby', 'payment-info-text')
      })
      expect(screen.queryByRole('heading')).not.toBeInTheDocument()
    })

    // An ineligible plan stays in the Tab order, so the keyboard reaches its limits.
    it.each([
      ['an eligible plan', 0, 'false', 'false'],
      ['an ineligible plan', 1, 'true', 'true'],
    ])(
      'should mark %s as disabled or not, and keep it in the Tab order',
      (_kind, index, ariaDisabled, ariaSelected) => {
        renderSelector({ variant: 'badge', plans: mockDisplayPlansOneEligible, current: 1 })

        const option = screen.getAllByRole('option')[index]
        expect(option).toHaveAttribute('aria-disabled', ariaDisabled)
        expect(option).toHaveAttribute('aria-selected', ariaSelected)
        expect(option).toHaveAttribute('tabindex', '0')
      },
    )
  })

  describe('modal', () => {
    it('should render a group labelled by a hidden heading', () => {
      renderSelector()

      const title = screen.getByRole('heading', { level: 2, name: LABEL })
      expect(title).toHaveAttribute('id', 'payment-plans-title')
      expect(title).toHaveClass('sr-only', { exact: true })
      expect(screen.getByRole('group', { name: LABEL })).toBeInTheDocument()
    })

    it('should name each plan button and describe it by the info region', () => {
      renderSelector()

      plans().forEach((button, index) => {
        expect(button).toHaveAccessibleName(`Plan ${SHORT_NAMES[index]}`)
        expect(button).toHaveAttribute('aria-describedby', 'payment-info')
        expect(button).not.toHaveAttribute('role')
        expect(button).not.toHaveAttribute('aria-disabled')
        expect(button).not.toHaveAttribute('tabindex')
      })
    })

    it('should mark only the selected button as pressed and current', () => {
      renderSelector({ current: 2 })

      plans().forEach((button, index) => {
        expect(button).toHaveAttribute('aria-pressed', String(index === 2))
        if (index === 2) {
          expect(button).toHaveAttribute('aria-current', 'true')
        } else {
          expect(button).not.toHaveAttribute('aria-current')
        }
      })
    })

    it('should mark an ineligible plan as disabled', () => {
      renderSelector({ plans: plansWithOneIneligible })

      expect(plans()[3]).toHaveAttribute('aria-disabled', 'true')
    })

    it('should not move focus when the key targets the plan already selected', async () => {
      const { onChange } = renderSelector({ current: 0 })
      plans()[2].focus()

      fireEvent.keyDown(plans()[2], { key: 'Home' })
      await new Promise((resolve) => {
        setTimeout(resolve, 0)
      })

      expect(onChange).toHaveBeenCalledWith(selection(0))
      expect(plans()[2]).toHaveFocus()
    })

    it('should focus the new button only once an asynchronous host has rendered', async () => {
      renderSelector(
        {},
        (doRender) =>
          new Promise<void>((resolve) => {
            setTimeout(() => {
              doRender()
              resolve()
            }, 0)
          }),
      )
      plans()[0].focus()

      fireEvent.keyDown(plans()[0], { key: 'ArrowRight' })

      expect(plans()[0]).toHaveFocus()
      await vi.waitFor(() => expect(plans()[1]).toHaveFocus())
      expect(plans()[1]).toHaveAttribute('aria-pressed', 'true')
    })
  })

  describe.each(['badge', 'modal'] as const)('keyboard in the %s', (variant) => {
    it.each([
      ['ArrowRight', 2, 3],
      ['ArrowRight', 3, 4],
      ['ArrowLeft', 4, 3],
      ['Home', 4, 0],
      ['End', 2, 5],
    ])(
      'should select and focus the plan that %s targets from %i, ineligible plans included',
      async (key, from, to) => {
        const { onChange } = renderSelector({
          variant,
          plans: plansWithOneIneligible,
          current: from,
        })
        plans()[from].focus()
        onChange.mockClear()

        const notPrevented = fireEvent.keyDown(plans()[from], { key })

        expect(notPrevented).toBe(false)
        expect(onChange).toHaveBeenCalledExactlyOnceWith(selection(to))
        await vi.waitFor(() => expect(plans()[to]).toHaveFocus())
      },
    )

    it.each([
      ['ArrowLeft', 0],
      ['ArrowRight', 5],
    ])('should not wrap on %s at the edge', (key, edge) => {
      const { onChange } = renderSelector({ variant, current: edge })

      const notPrevented = fireEvent.keyDown(plans()[edge], { key })

      expect(notPrevented).toBe(false)
      expect(onChange).not.toHaveBeenCalled()
    })

    it('should keep the default action of other keys', () => {
      const { onChange } = renderSelector({ variant })

      const notPrevented = fireEvent.keyDown(plans()[0], { key: 'Enter' })

      expect(notPrevented).toBe(true)
      expect(onChange).not.toHaveBeenCalled()
    })
  })
})
