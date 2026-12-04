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

// 3x is out of reach, so the arrows skip it.
const plansWithOneIneligible: EligibilityPlanToDisplay[] = mockDisplayPlansAllEligible.map(
  (plan, index) => (index === 3 ? { ...plan, eligible: false } : plan),
)

type Overrides = Partial<Omit<PlanSelectorParams, 'onSelect'>>

// Plays the host: each selection renders the template again, synchronously by default.
const renderSelector = (
  overrides: Overrides = {},
  rerender: (doRender: () => void) => void | Promise<unknown> = (doRender) => doRender(),
) => {
  const container = document.createElement('div')
  document.body.append(container)
  const onSelect = vi.fn()
  const renderAt = (current: number): void => {
    onSelect.mockImplementation((index: number) => rerender(() => renderAt(index)))
    render(
      planSelectorTemplate(
        {
          plans: mockDisplayPlansAllEligible,
          variant: 'modal',
          label: LABEL,
          getAriaLabel: (_plan, shortName) => `Plan ${shortName}`,
          describedBy: 'payment-info',
          onClick: vi.fn(),
          ...overrides,
          current,
          onSelect,
        },
        intl,
      ),
      container,
    )
  }
  renderAt(overrides.current ?? 0)
  return { container, onSelect }
}

// The buttons of either variant.
const plans = () => Array.from(document.querySelectorAll<HTMLButtonElement>('button.plan'))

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
    it('should call onHover when an eligible plan takes the focus', () => {
      const onHover = vi.fn()
      renderSelector({ variant: 'badge', onHover })

      fireEvent.focus(plans()[3])

      expect(onHover).toHaveBeenCalledExactlyOnceWith(3)
    })

    it('should not call onHover when an ineligible plan takes the focus', () => {
      const onHover = vi.fn()
      renderSelector({ variant: 'badge', plans: mockDisplayPlansOneEligible, onHover })

      fireEvent.focus(plans()[1])

      expect(onHover).not.toHaveBeenCalled()
    })

    it('should call onLeave when a plan loses the focus', () => {
      const onLeave = vi.fn()
      renderSelector({ variant: 'badge', onLeave })

      fireEvent.blur(plans()[3])

      expect(onLeave).toHaveBeenCalledOnce()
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

    it.each([
      ['an eligible plan', 0, 'false', '0'],
      ['an ineligible plan', 1, 'true', '-1'],
    ])('should set aria-disabled and tabindex for %s', (_kind, index, ariaDisabled, tabindex) => {
      // When no plan is eligible, the current plan is an ineligible one.
      renderSelector({ variant: 'badge', plans: mockDisplayPlansOneEligible, current: 1 })

      const option = screen.getAllByRole('option')[index]
      expect(option).toHaveAttribute('aria-disabled', ariaDisabled)
      expect(option).toHaveAttribute('tabindex', tabindex)
    })

    // A hovered plan becomes current while the focus stays on another one.
    it('should focus the target even when it is already the current plan', async () => {
      renderSelector({ variant: 'badge', current: 3 })
      plans()[2].focus()

      fireEvent.keyDown(plans()[2], { key: 'ArrowRight' })

      await vi.waitFor(() => expect(plans()[3]).toHaveFocus())
    })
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

    it('should disable an ineligible plan', () => {
      renderSelector({ plans: plansWithOneIneligible })

      expect(plans()[3]).toHaveAttribute('aria-disabled', 'true')
      expect(plans()[3]).toHaveAttribute('tabindex', '-1')
    })

    it('should not move focus when the key targets the plan already selected', async () => {
      const { onSelect } = renderSelector({ current: 0 })
      plans()[2].focus()

      fireEvent.keyDown(plans()[2], { key: 'Home' })
      await new Promise((resolve) => {
        setTimeout(resolve, 0)
      })

      expect(onSelect).toHaveBeenCalledWith(0)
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
      ['ArrowRight', 2, 4],
      ['ArrowLeft', 4, 2],
      ['Home', 4, 0],
      ['End', 2, 5],
    ])(
      'should select and focus the plan that %s targets, past ineligible plans',
      async (key, from, to) => {
        const { onSelect } = renderSelector({
          variant,
          plans: plansWithOneIneligible,
          current: from,
        })
        plans()[from].focus()

        const notPrevented = fireEvent.keyDown(plans()[from], { key })

        expect(notPrevented).toBe(false)
        expect(onSelect).toHaveBeenCalledExactlyOnceWith(to)
        await vi.waitFor(() => expect(plans()[to]).toHaveFocus())
      },
    )

    it.each([
      ['ArrowLeft', 0],
      ['ArrowRight', 5],
    ])('should not wrap on %s at the edge', (key, edge) => {
      const { onSelect } = renderSelector({ variant, current: edge })

      const notPrevented = fireEvent.keyDown(plans()[edge], { key })

      expect(notPrevented).toBe(false)
      expect(onSelect).not.toHaveBeenCalled()
    })

    it('should keep the default action of other keys', () => {
      const { onSelect } = renderSelector({ variant })

      const notPrevented = fireEvent.keyDown(plans()[0], { key: 'Enter' })

      expect(notPrevented).toBe(true)
      expect(onSelect).not.toHaveBeenCalled()
    })

    it('should ignore the keys of an ineligible plan', () => {
      const { onSelect } = renderSelector({ variant, plans: plansWithOneIneligible })

      const notPrevented = fireEvent.keyDown(plans()[3], { key: 'ArrowRight' })

      expect(notPrevented).toBe(true)
      expect(onSelect).not.toHaveBeenCalled()
    })
  })
})
