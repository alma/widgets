import { fireEvent, waitFor } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'

import type { EligibilityPlan } from '@/domain/plans.types'
import type { PaymentPlanWidgetOptions } from '@/public-api/public-api.types'
import { createIntl } from '@/shared/i18n/create-intl'
import {
  mockButtonPlans,
  mockP10XEligiblePlan,
  mockP10XIneligiblePlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
  mockP4XIneligiblePlan,
  mockPayLaterOneMonthEligiblePlan,
} from '@/test/fixtures/plans'
import { eligibilityPending, eligibilityPlans } from '@/test/msw/eligibility-handlers'
import { server } from '@/test/msw/msw-server'
import { mountWidget, TEST_CONTAINER } from '@/test/utils/mount-widget'
import { allShadowScreens, shadowRootOf, shadowScreen } from '@/test/utils/shadow-screen'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import { deepActiveElement } from '@/widgets/eligibility-modal/utils/active-element'
import { AnnounceController } from '@/widgets/payment-plans/controllers/announce.controller'
import { PAYMENT_PLANS_TAG } from '@/widgets/payment-plans/payment-plans.const'
import type { AlmaPaymentPlans } from '@/widgets/payment-plans/payment-plans.element'
import { paymentPlansMessages } from '@/widgets/payment-plans/payment-plans.messages'
import { getPlanDescription } from '@/widgets/payment-plans/utils/plan-description'

const widget = () => shadowScreen(PAYMENT_PLANS_TAG)

const widgetContainers = () =>
  allShadowScreens(PAYMENT_PLANS_TAG).flatMap((root) => root.queryAllByTestId('widget-container'))

type Options = Omit<PaymentPlanWidgetOptions, 'container'>

const KNOW_MORE_NAME = 'En savoir plus'

const NESTED_INTERACTIVE_ON = { rules: { 'nested-interactive': { enabled: true } } }

// Sorted as 2x, 4x, 10x: the ineligible plan sits between two eligible ones.
const PLANS_WITH_INELIGIBLE_IN_THE_MIDDLE = [
  mockP2XEligiblePlan,
  mockP4XIneligiblePlan,
  mockP10XEligiblePlan,
]

// 2x, 3x and 4x, then 10x not eligible.
const PLANS_WITH_INELIGIBLE_LAST = [
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
  mockP10XIneligiblePlan,
]

// Both out of the purchase amount range, so both show grayed out.
const NO_ELIGIBLE_PLAN = [mockP4XIneligiblePlan, mockP10XIneligiblePlan]

const PAY_LATER_3X_4X = [
  mockPayLaterOneMonthEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
]

const render = async (options: Partial<Options> = {}) => {
  const mounted = await mountWidget('PaymentPlans', { purchaseAmount: 40000, ...options })
  await widget().findByTestId('widget-container')
  return mounted
}

const renderWithPlans = async (plans: EligibilityPlan[], options: Partial<Options> = {}) => {
  server.use(eligibilityPlans(plans))
  return render(options)
}

const mount = (plans: EligibilityPlan[] = PLANS_WITH_INELIGIBLE_LAST) =>
  renderWithPlans(plans, { purchaseAmount: 45000, transitionDelay: -1 })

const getContainer = () => document.querySelector(TEST_CONTAINER)!

const mountInline = async (
  plans: EligibilityPlan[] = PLANS_WITH_INELIGIBLE_LAST,
  options: Partial<Options> = {},
) => {
  server.use(eligibilityPlans(plans))
  const { host } = await mountWidget('PaymentPlans', {
    purchaseAmount: 45000,
    transitionDelay: -1,
    inline: true,
    ...options,
  })
  // The inline has no badge container to wait for.
  await widget().findByRole('region')
  return host as AlmaPaymentPlans
}

const keyDown = (element: Element, key: string) => fireEvent.keyDown(element, { key })

const infoLine = () =>
  shadowRootOf(PAYMENT_PLANS_TAG).getElementById('payment-info-text') as HTMLElement

describe('PaymentPlan Accessibility Tests', () => {
  beforeEach(() => {
    server.use(eligibilityPlans(mockButtonPlans))
  })

  // The modal's own markup is checked in the eligibility-modal tests. This checks the widget
  // that stays on the page, so axe scans the widget container, not the modal in the host next to it.
  // The next test turns nested-interactive back on.
  it('should not have accessibility violations in the widget while the modal is open', async () => {
    await render()

    widget().getByRole('button', { name: KNOW_MORE_NAME }).click()
    await vi.waitFor(() => shadowScreen(ELIGIBILITY_MODAL_TAG).getByTestId('modal-close-button'))

    expect(
      await axe(widget().getByTestId('widget-container'), {
        rules: { 'nested-interactive': { enabled: false } },
      }),
    ).toHaveNoViolations()
  })

  describe('axe on each state', () => {
    it.each<[string, () => Promise<unknown>]>([
      [
        'loading',
        async () => {
          server.use(eligibilityPending())
          await mountWidget('PaymentPlans', { purchaseAmount: 40000 })
          expect(widget().getByTestId('loader')).toBeInTheDocument()
        },
      ],
      ['several plans', () => renderWithPlans(mockButtonPlans)],
      ['an ineligible plan after the eligible ones', () => mount()],
      ['one plan', () => renderWithPlans([mockP3XEligiblePlanWithFees])],
      ['no eligible plan', () => renderWithPlans(NO_ELIGIBLE_PLAN)],
      ['monochrome: false', () => renderWithPlans(mockButtonPlans, { monochrome: false })],
      ['hideBorder: true', () => renderWithPlans(mockButtonPlans, { hideBorder: true })],
      [
        'a credit plan, which shows the link only',
        async () => {
          await renderWithPlans(mockButtonPlans, { suggestedPaymentPlan: 10 })
          expect(infoLine()).toBeEmptyDOMElement()
        },
      ],
      ['the inline format', () => mountInline(mockButtonPlans)],
      ['the inline format without an eligible plan', () => mountInline(NO_ELIGIBLE_PLAN)],
      [
        'the inline format while loading',
        async () => {
          server.use(eligibilityPending())
          await mountWidget('PaymentPlans', { purchaseAmount: 40000, inline: true })
          expect(widget().getByTestId('loader')).toBeInTheDocument()
        },
      ],
      [
        'a selected plan that is not eligible',
        async () => {
          const { host } = await mount()
          fireEvent.click(widget().getAllByRole('option')[3])
          await (host as AlmaPaymentPlans).updateComplete
          expect(widget().getAllByRole('option')[3]).toHaveAttribute('aria-selected', 'true')
        },
      ],
    ])('has no violation with %s', async (_state, setup) => {
      await setup()

      expect(await axe(getContainer(), NESTED_INTERACTIVE_ON)).toHaveNoViolations()
    })
  })

  describe('AnnounceText functionality', () => {
    it('should announce plan changes when hovering over different plans', async () => {
      await renderWithPlans(PAY_LATER_3X_4X, { purchaseAmount: 100000 })
      const alertRegion = widget().getByRole('alert')

      await userEvent.hover(widget().getByRole('option', { name: /3x/i }))
      await waitFor(() => expect(alertRegion).toHaveTextContent('Plan sélectionné : 3x'))

      await userEvent.hover(widget().getByRole('option', { name: /4x/i }))
      await waitFor(() => expect(alertRegion).toHaveTextContent('Plan sélectionné : 4x'))
    })
  })

  describe('keyboard navigation', () => {
    describe('Tab order', () => {
      it('lists the selected plan, then the link, as tab stops', async () => {
        await renderWithPlans(PLANS_WITH_INELIGIBLE_IN_THE_MIDDLE, { purchaseAmount: 45000 })
        // userEvent.tab() doesn't enter shadow roots in jsdom. The browser test presses Tab for real.
        const tabStops = [
          ...shadowRootOf(PAYMENT_PLANS_TAG).querySelectorAll<HTMLElement>('button, [tabindex]'),
        ].filter((element) => element.tabIndex >= 0)

        expect(tabStops).toEqual([
          widget().getByRole('option', { selected: true }),
          widget().getByRole('button', { name: KNOW_MORE_NAME }),
        ])
      })
    })

    describe('arrow, Home and End keys', () => {
      it('stops the cycling after a keyboard move', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        try {
          const { host } = await renderWithPlans(mockButtonPlans, { transitionDelay: 1000 })
          const options = widget().getAllByRole('option')

          // No focus before the key, which would stop the cycle on its own.
          fireEvent.keyDown(options[0], { key: 'ArrowRight' })
          await (host as AlmaPaymentPlans).updateComplete
          expect(options[1]).toHaveAttribute('aria-selected', 'true')

          // Nothing starts the round again, a blur included.
          options[1].blur()
          vi.advanceTimersByTime(5000)
          await (host as AlmaPaymentPlans).updateComplete

          expect(options[1]).toHaveAttribute('aria-selected', 'true')
        } finally {
          vi.useRealTimers()
        }
      })

      // Lit renders between two real key presses, so the test waits for it too.
      it('should move the focus and the selection to the adjacent plans, greyed ones included, without wrapping', async () => {
        const { host } = await mount(PLANS_WITH_INELIGIBLE_IN_THE_MIDDLE)
        const [first, middle, last] = widget().getAllByRole('option')
        first.focus()

        expect(keyDown(first, 'ArrowLeft')).toBe(false)
        expect(deepActiveElement()).toBe(first)
        expect(keyDown(first, 'ArrowRight')).toBe(false)
        expect(deepActiveElement()).toBe(middle)
        await (host as AlmaPaymentPlans).updateComplete
        expect(middle).toHaveAttribute('aria-selected', 'true')
        keyDown(middle, 'ArrowRight')
        await (host as AlmaPaymentPlans).updateComplete
        expect(keyDown(last, 'ArrowRight')).toBe(false)
        expect(deepActiveElement()).toBe(last)
        keyDown(last, 'ArrowLeft')
        expect(deepActiveElement()).toBe(middle)
        await (host as AlmaPaymentPlans).updateComplete
        expect(middle).toHaveAttribute('aria-selected', 'true')
      })

      // Tab lands on the selected plan, for which the selector sends nothing.
      it('stops the cycling when the focus lands on the selected plan', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        try {
          const { host } = await renderWithPlans(mockButtonPlans, { transitionDelay: 1000 })
          const selected = widget().getByRole('option', { selected: true })

          selected.focus()
          vi.advanceTimersByTime(5000)
          await (host as AlmaPaymentPlans).updateComplete

          expect(selected).toHaveAttribute('aria-selected', 'true')
        } finally {
          vi.useRealTimers()
        }
      })

      it('should move the focus to the first and last plans with Home and End', async () => {
        await mount()
        const options = widget().getAllByRole('option')

        expect(keyDown(options[1], 'End')).toBe(false)
        expect(deepActiveElement()).toBe(options[3])
        expect(keyDown(options[3], 'Home')).toBe(false)
        expect(deepActiveElement()).toBe(options[0])
      })

      it('should ignore other keys', async () => {
        await mount()

        expect(keyDown(widget().getAllByRole('option')[0], 'a')).toBe(true)
      })
    })
  })

  describe('inline keys', () => {
    const announcement = (plan: EligibilityPlan) => {
      const intl = createIntl('fr')
      return intl.formatMessage(paymentPlansMessages.planSelectionChanged, {
        planDescription: getPlanDescription(plan, intl),
      })
    }

    const planButton = () => widget().getByRole('button', { name: /^Option de paiement/ })

    it('should go through the eligible plans and wrap, keeping the focus and announcing each', async () => {
      const host = await mountInline()
      planButton().focus()

      keyDown(planButton(), 'ArrowLeft')
      await host.updateComplete

      expect(planButton()).toHaveAccessibleName('Option de paiement 4x')
      expect(deepActiveElement()).toBe(planButton())
      await vi.waitFor(() =>
        expect(widget().getByRole('alert')).toHaveTextContent(
          announcement(mockP4XEligiblePlanWithFees),
        ),
      )

      keyDown(planButton(), 'ArrowDown')
      await host.updateComplete

      expect(planButton()).toHaveAccessibleName('Option de paiement 2x')
      expect(deepActiveElement()).toBe(planButton())
    })

    // The fade stops on the focus, which must not rebuild the button.
    it('should keep the focus on the plan when it lands there during a fade', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      try {
        const host = await mountInline(PLANS_WITH_INELIGIBLE_LAST, { transitionDelay: 1000 })
        vi.advanceTimersByTime(1000)
        await host.updateComplete
        const button = planButton()

        button.focus()
        await host.updateComplete

        expect(planButton()).toBe(button)
        expect(deepActiveElement()).toBe(button)
      } finally {
        vi.useRealTimers()
      }
    })

    // A page can't tell whether a screen reader runs, so this applies to everyone.
    it('should announce the automatic changes of the first round only, then the choices', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      try {
        const host = await mountInline(PLANS_WITH_INELIGIBLE_LAST, { transitionDelay: 1000 })
        const announce = vi.spyOn(AnnounceController.prototype, 'announce')
        const step = async () => {
          vi.advanceTimersByTime(1000)
          await host.updateComplete
        }

        // 3x, 4x, back to 2x, then 3x and 4x again in silence.
        for (let index = 0; index < 5; index += 1) await step()
        keyDown(planButton(), 'ArrowRight')
        await host.updateComplete

        // The instructions have their own announcer.
        const planAnnouncements = announce.mock.calls
          .map(([text]) => text)
          .filter((text) => !text.includes('Animation automatique'))
        expect(planAnnouncements).toEqual([
          announcement(mockP3XEligiblePlanWithFees),
          announcement(mockP4XEligiblePlanWithFees),
          announcement(mockP2XEligiblePlan),
          announcement(mockP2XEligiblePlan),
        ])
      } finally {
        vi.useRealTimers()
      }
    })

    it('should list the plan, then the link, as tab stops', async () => {
      await mountInline()

      const tabStops = [...shadowRootOf(PAYMENT_PLANS_TAG).querySelectorAll('button')]
      expect(tabStops).toEqual([
        planButton(),
        widget().getByRole('button', { name: KNOW_MORE_NAME }),
      ])
    })
  })

  describe('several widgets on one page', () => {
    const addContainer = (id: string) => {
      const container = document.createElement('div')
      container.id = id
      document.body.append(container)
      return `#${id}`
    }

    it('should render the regions and headings of each widget', async () => {
      await mountWidget('PaymentPlans', {
        purchaseAmount: 40000,
        container: addContainer('alma-widget-first'),
      })
      await mountWidget('PaymentPlans', {
        purchaseAmount: 50000,
        container: addContainer('alma-widget-second'),
      })

      // findAll resolves on the first widget, before the second one's response
      await waitFor(() => expect(widgetContainers()).toHaveLength(2))

      expect(
        allShadowScreens(PAYMENT_PLANS_TAG).flatMap((root) => root.getAllByRole('region')).length,
      ).toBeGreaterThanOrEqual(4)
      expect(
        allShadowScreens(PAYMENT_PLANS_TAG).flatMap((root) => root.getAllByRole('heading')).length,
      ).toBeGreaterThanOrEqual(4)
    })
  })

  describe('Animation Control Tests', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    // The instructions have their own announcer, which no element renders.
    const spyOnAnnounce = () => vi.spyOn(AnnounceController.prototype, 'announce')

    const instructionsCalls = (announce: ReturnType<typeof spyOnAnnounce>) =>
      announce.mock.calls.filter(([text]) => text.includes('Animation automatique'))

    it('should send the animation control instructions to the announcer when animation is active', async () => {
      const announce = spyOnAnnounce()
      await render({ transitionDelay: 5000 })

      vi.advanceTimersByTime(2000)

      expect(instructionsCalls(announce)).toEqual([[expect.any(String), 2000]])
    })
  })
})
