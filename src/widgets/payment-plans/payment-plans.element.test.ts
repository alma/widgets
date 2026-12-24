import { fireEvent, waitFor } from '@testing-library/dom'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'

import type { EligibilityPlan } from '@/domain/plans.types'
import type { PaymentPlanWidgetOptions } from '@/public-api/public-api.types'
import { createIntl } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  mockButtonPlans,
  mockEligibilityWithHiddenPlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
  mockP4XIneligiblePlan,
  mockP10XIneligiblePlan,
} from '@/test/fixtures/plans'
import {
  ELIGIBILITY_ENDPOINT,
  eligibilityError,
  eligibilityPending,
  eligibilityPlans,
} from '@/test/msw/eligibility-handlers'
import { server } from '@/test/msw/msw-server'
import { useFakeMatchMedia } from '@/test/utils/match-media'
import { mountWidget } from '@/test/utils/mount-widget'
import {
  allShadowScreens,
  renderedChildren,
  shadowRootOf,
  shadowScreen,
} from '@/test/utils/shadow-screen'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import { PAYMENT_PLANS_TAG } from '@/widgets/payment-plans/payment-plans.const'
import { AlmaPaymentPlans } from '@/widgets/payment-plans/payment-plans.element'
import { paymentPlansMessages } from '@/widgets/payment-plans/payment-plans.messages'
import { getPlanDescription } from '@/widgets/payment-plans/utils/plan-description'

// The first widget of the page.
const widget = () => shadowScreen(PAYMENT_PLANS_TAG)

const KNOW_MORE_NAME = 'En savoir plus'

// The modal of the first widget, in the widget's shadow root.
const modal = () => shadowScreen(ELIGIBILITY_MODAL_TAG)

const modalHosts = () =>
  [...document.querySelectorAll(PAYMENT_PLANS_TAG)].flatMap((widgetHost) => [
    ...(widgetHost.shadowRoot?.querySelectorAll(ELIGIBILITY_MODAL_TAG) ?? []),
  ])

const portals = () =>
  modalHosts().flatMap((host) => [...(host.shadowRoot?.querySelectorAll('dialog') ?? [])])

const widgetContainers = () =>
  allShadowScreens(PAYMENT_PLANS_TAG).flatMap((root) => root.queryAllByTestId('widget-container'))

const FROZEN =
  'Frozen: another bundle of the widget on the same page may have defined the element, and this bundle sets these properties on it. Never remove, rename or retype one. A new one needs a default, so the element still works when a bundle that does not know it sets the others.'

// Internal @state() fields are in elementProperties too.
const publicProperties = () =>
  [...AlmaPaymentPlans.elementProperties].filter(([, options]) => !options.state)

describe('AlmaPaymentPlans', () => {
  it('should keep the frozen properties', () => {
    expect(
      publicProperties()
        .map(([name]) => name)
        .sort(),
      FROZEN,
    ).toEqual([
      'apiData',
      'cards',
      'configPlans',
      'customerBillingCountry',
      'customerShippingCountry',
      'fullWidth',
      'hideBorder',
      'hideIfNotEligible',
      'inline',
      'locale',
      'merchantCoversAllFees',
      'monochrome',
      'onModalClose',
      'purchaseAmount',
      'suggestedPaymentPlan',
      'transitionDelay',
    ])
  })

  it('should take every property without an attribute', () => {
    const options = publicProperties().map(([, propertyOptions]) => propertyOptions)

    expect(
      options.every(({ attribute }) => attribute === false),
      FROZEN,
    ).toBe(true)
  })

  it('should render in an open shadow root', async () => {
    server.use(eligibilityPlans(mockButtonPlans))

    const { host } = await mountWidget('PaymentPlans', { purchaseAmount: 40000 })

    expect(host?.shadowRoot?.mode).toBe('open')
  })

  it('should keep the defaults', () => {
    const element = new AlmaPaymentPlans()

    expect({
      fullWidth: element.fullWidth,
      hideBorder: element.hideBorder,
      inline: element.inline,
      locale: element.locale,
    }).toEqual({
      fullWidth: false,
      hideBorder: false,
      inline: false,
      locale: 'en',
    })
  })
})

describe('AlmaPaymentPlans behaviour', () => {
  // 2x, 3x and 4x, then 10x not eligible.
  const plansWithIneligibleLast = [
    mockP2XEligiblePlan,
    mockP3XEligiblePlanWithFees,
    mockP4XEligiblePlanWithFees,
    mockP10XIneligiblePlan,
  ]

  const mount = async (
    plans: EligibilityPlan[] = plansWithIneligibleLast,
    options: Partial<PaymentPlanWidgetOptions> = {},
  ) => {
    server.use(eligibilityPlans(plans))
    const mounted = await mountWidget('PaymentPlans', {
      purchaseAmount: 45000,
      transitionDelay: -1,
      ...options,
    })
    await widget().findByTestId('widget-container')
    return mounted
  }

  describe('invalid options', () => {
    it.each(['fr_FR', null])(
      'should render nothing and warn once for the locale %s',
      async (locale) => {
        server.use(eligibilityPlans(plansWithIneligibleLast))
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

        const { host } = await mountWidget('PaymentPlans', {
          purchaseAmount: 45000,
          locale: locale as unknown as Locale,
        })
        await vi.waitFor(() => expect(sessionStorage.length).toBe(1))
        await (host as AlmaPaymentPlans).updateComplete

        expect(renderedChildren(host!)).toHaveLength(0)
        expect(warn).toHaveBeenCalledOnce()
        expect(warn.mock.calls[0][0]).toMatch(/^\[Alma widgets\] /)
      },
    )

    it('should render an empty info line and warn once for an eligible plan without payment_plan', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

      await mount([
        { ...mockP3XEligiblePlanWithFees, payment_plan: undefined } as unknown as EligibilityPlan,
      ])

      expect(
        shadowRootOf(PAYMENT_PLANS_TAG).getElementById('payment-info-text'),
      ).toBeEmptyDOMElement()
      expect(warn).toHaveBeenCalledOnce()
      expect(warn.mock.calls[0][0]).toMatch(/^\[Alma widgets\] /)
    })
  })

  describe('options', () => {
    it('should render in the locale it is given', async () => {
      await mount(mockButtonPlans, { locale: Locale.de })

      expect(widget().getByText('T+30')).toBeInTheDocument()
      expect(widget().getByText(/zu zahlen am/)).toBeInTheDocument()
      expect(widget().getByText(/\(0% Finanzierung\)/)).toBeInTheDocument()
    })

    it('should render the logo in black with monochrome: true', async () => {
      await mount(undefined, { monochrome: true })

      expect(widget().getByTestId('Alma-Logo').querySelector('rect')).toHaveAttribute(
        'fill',
        'var(--alma-surface-black)',
      )
    })

    it('should render without border with hideBorder: true', async () => {
      await mount(mockButtonPlans, { hideBorder: true })

      expect(widget().getByTestId('widget-container')).toHaveClass('hide-border')
    })

    it.each([
      ['badge', false, '.widget-container'],
      ['inline format', true, '.plans-inline'],
    ])(
      'should make the %s full width with fullWidth: true, from the loader on',
      async (_format, inline, frame) => {
        server.use(eligibilityPlans(mockButtonPlans))

        await mountWidget('PaymentPlans', { purchaseAmount: 45000, inline, fullWidth: true })

        const root = shadowRootOf(PAYMENT_PLANS_TAG)
        expect(root.querySelector(frame)).toHaveClass('pending', 'full-width')
        await vi.waitFor(() =>
          expect(root.querySelector(`${frame}:not(.pending)`)).toHaveClass('full-width'),
        )
      },
    )

    it('should show only the link when a credit plan is hovered', async () => {
      await mount(mockButtonPlans, { purchaseAmount: 40000 })

      await userEvent.hover(widget().getByText('10x'))

      expect(
        shadowRootOf(PAYMENT_PLANS_TAG).getElementById('payment-info-text'),
      ).toBeEmptyDOMElement()
      expect(widget().getByText('En savoir plus')).toBeInTheDocument()
    })

    it('should show the maximum of the API on a plan that is not eligible, without the plans option', async () => {
      await mount([mockP2XEligiblePlan, mockP4XIneligiblePlan])

      await userEvent.hover(widget().getByText('4x'))

      expect(shadowRootOf(PAYMENT_PLANS_TAG).getElementById('payment-info-text')).toHaveTextContent(
        "Jusqu'à 200€",
      )
    })

    it('should render the plans with hideIfNotEligible when a plan is eligible', async () => {
      await mount([mockP2XEligiblePlan, mockP3XEligiblePlanWithFees, mockP4XEligiblePlanWithFees], {
        hideIfNotEligible: true,
      })

      expect(widget().getAllByRole('option')).toHaveLength(3)
    })

    it.each([false, null])(
      'should render the plans that are not eligible with hideIfNotEligible: %s',
      async (hideIfNotEligible) => {
        await mount([mockP4XIneligiblePlan, mockP10XIneligiblePlan], {
          hideIfNotEligible: hideIfNotEligible as boolean,
        })

        expect(widget().getAllByRole('option')).toHaveLength(2)
      },
    )
  })

  describe('hidden states', () => {
    // The loader must show first, so an empty widget means the request finished and not that it has not rendered yet.
    const waitForLoaderToFinish = async (host: HTMLElement | null | undefined) => {
      await widget().findByTestId('loader')
      await vi.waitFor(() => expect(widget().queryByTestId('loader')).toBeNull())
      await (host as AlmaPaymentPlans).updateComplete
    }

    it('should render nothing when the request fails', async () => {
      server.use(eligibilityError())

      const { host } = await mountWidget('PaymentPlans', { purchaseAmount: 45000 })
      await waitForLoaderToFinish(host)

      expect(renderedChildren(host!)).toHaveLength(0)
    })

    it('should render nothing, cache the response and warn nothing for an empty response', async () => {
      server.use(eligibilityPlans([]))
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

      const { host } = await mountWidget('PaymentPlans', { purchaseAmount: 45000 })
      await vi.waitFor(() => expect(sessionStorage.length).toBe(1))
      await (host as AlmaPaymentPlans).updateComplete

      expect(renderedChildren(host!)).toHaveLength(0)
      expect(warn).not.toHaveBeenCalled()
    })

    it('should render nothing with hideIfNotEligible and no eligible plan', async () => {
      server.use(eligibilityPlans([mockP4XIneligiblePlan, mockP10XIneligiblePlan]))

      const { host } = await mountWidget('PaymentPlans', {
        purchaseAmount: 45000,
        hideIfNotEligible: true,
      })
      await waitForLoaderToFinish(host)

      expect(renderedChildren(host!)).toHaveLength(0)
    })

    it('should render nothing when no plan is left to show', async () => {
      server.use(eligibilityPlans(mockButtonPlans))

      const { host } = await mountWidget('PaymentPlans', { purchaseAmount: 40000, plans: [] })
      await waitForLoaderToFinish(host)

      expect(renderedChildren(host!)).toHaveLength(0)
    })
  })

  describe('Ineligible plan due to non-purchase_amount reason is hidden', () => {
    const configPlans = [
      {
        installmentsCount: 1,
        deferredDays: 30,
        minAmount: 5000,
        maxAmount: 70000,
      },
      {
        installmentsCount: 2,
        minAmount: 5000,
        maxAmount: 50000,
      },
      {
        installmentsCount: 4,
        minAmount: 5000,
        maxAmount: 15000,
      },
    ]

    const renderWidget = async (plans: EligibilityPlan[]) => {
      server.use(eligibilityPlans(plans))
      await mountWidget('PaymentPlans', { purchaseAmount: 45000, plans: configPlans })
      await widget().findByTestId('widget-container')
    }

    it('hides the plan ineligible due to installments_count reason', async () => {
      await renderWidget(mockEligibilityWithHiddenPlan)

      expect(widget().getByText('J+30')).toBeInTheDocument()
      expect(widget().getByText('2x')).toBeInTheDocument()
      expect(widget().queryByText('4x')).not.toBeInTheDocument()
    })
  })

  describe('clicks', () => {
    it('should highlight a clicked eligible plan and open the modal', async () => {
      await mount()
      const third = widget().getAllByRole('option')[2]

      await userEvent.click(third)

      expect(third).toHaveAttribute('aria-selected', 'true')
      await vi.waitFor(() => expect(modal().getByTestId('modal-title-element')).toBeInTheDocument())
    })

    it('should select a clicked plan that is not eligible, without opening the modal', async () => {
      // Hovering a plan selects it, so the click skips the hover.
      const user = userEvent.setup({ skipHover: true })
      const { host } = await mount()

      await user.click(widget().getAllByRole('option')[3])
      await (host as AlmaPaymentPlans).updateComplete

      expect(widget().getAllByRole('option')[3]).toHaveAttribute('aria-selected', 'true')
      expect(portals()).toHaveLength(0)
    })

    // A merchant's product card that opens the product page on a click.
    describe('inside a clickable card', () => {
      const mountInCard = async () => {
        const { host } = await mount()
        const onCardClick = vi.fn()
        host?.parentElement?.addEventListener('click', onCardClick)
        return onCardClick
      }

      it('should keep a click on a plan from reaching the card', async () => {
        const onCardClick = await mountInCard()

        await userEvent.click(widget().getAllByRole('option')[1])

        expect(onCardClick).not.toHaveBeenCalled()
      })

      it('should keep a click on the know-more link from reaching the card', async () => {
        const onCardClick = await mountInCard()

        await userEvent.click(widget().getByRole('button', { name: KNOW_MORE_NAME }))

        expect(onCardClick).not.toHaveBeenCalled()
      })

      it('should let a click that the badge does not act on reach the card', async () => {
        const onCardClick = await mountInCard()

        await userEvent.click(widget().getByTestId('Alma-Logo'))

        expect(onCardClick).toHaveBeenCalledOnce()
      })
    })

    // A merchant's product card that is a link to the product page. A link opens unless the
    // click's default is prevented, even when its propagation stops.
    describe('inside a link', () => {
      const click = (target: HTMLElement) => {
        const event = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true })
        target.dispatchEvent(event)
        return event
      }

      it.each([
        ['an eligible plan', () => widget().getAllByRole('option')[1]],
        ['a greyed plan', () => widget().getAllByRole('option')[3]],
        ['the know-more link', () => widget().getByRole('button', { name: KNOW_MORE_NAME })],
      ])('should keep a click on %s from opening the link', async (_name, target) => {
        await mount()

        expect(click(target()).defaultPrevented).toBe(true)
      })

      it('should let a click that the badge does not act on open the link', async () => {
        await mount()

        expect(click(widget().getByTestId('Alma-Logo')).defaultPrevented).toBe(false)
      })

      // The modal renders in the badge's shadow root, so inside the link too.
      it('should keep a click in the modal from opening the link', async () => {
        await mount()
        widget().getByRole('button', { name: KNOW_MORE_NAME }).click()
        const closeButton = await vi.waitFor(() => modal().getByTestId('modal-close-button'))

        expect(click(closeButton).defaultPrevented).toBe(true)
      })
    })
  })

  describe('suggested plan', () => {
    const announcement = (plan: EligibilityPlan) => {
      const intl = createIntl('fr')
      return intl.formatMessage(paymentPlansMessages.planSelectionChanged, {
        planDescription: getPlanDescription(plan, intl),
      })
    }

    it('should announce the first plan, then the suggested one', async () => {
      // Held until the observer watches the shadow root, which exists once add() returns.
      let respond = () => {}
      const responded = new Promise<void>((resolve) => {
        respond = resolve
      })
      server.use(
        http.post(ELIGIBILITY_ENDPOINT, async () => {
          await responded
          return HttpResponse.json(plansWithIneligibleLast)
        }),
      )
      const { host } = await mountWidget('PaymentPlans', {
        purchaseAmount: 45000,
        transitionDelay: -1,
        suggestedPaymentPlan: 4,
      })
      const root = shadowRootOf(host!)
      const texts: string[] = []
      const observer = new MutationObserver(() => {
        const text = root.querySelector('[role="alert"]')?.textContent ?? ''
        if (text && texts.at(-1) !== text) texts.push(text)
      })
      observer.observe(root, { subtree: true, childList: true, characterData: true })

      respond()
      await vi.waitFor(() => expect(texts).toHaveLength(2))
      observer.disconnect()

      expect(texts).toEqual([
        announcement(mockP2XEligiblePlan),
        announcement(mockP4XEligiblePlanWithFees),
      ])
      expect(widget().getAllByRole('option')[2]).toHaveAttribute('aria-selected', 'true')
    })
  })

  describe('PaymentPlan has suggestedPaymentPlan', () => {
    let host: HTMLElement & { updateComplete?: Promise<boolean> }

    const renderWidget = async (options: Omit<PaymentPlanWidgetOptions, 'container'>) => {
      const mounted = await mountWidget('PaymentPlans', options)
      host = mounted.host!
      await vi.waitFor(() => widget().getByTestId('widget-container'))
    }

    const advance = async (ms: number) => {
      vi.advanceTimersByTime(ms)
      await host.updateComplete
    }

    const activePlan = () =>
      shadowRootOf(PAYMENT_PLANS_TAG).querySelector('[aria-selected="true"]')?.textContent ?? null

    // Checks every second, since a full cycle ends on the plan it started from.
    const expectNoCycling = async (plan: string | null) => {
      for (let elapsed = 0; elapsed < 30000; elapsed += 1000) {
        await advance(1000)
        expect(activePlan()).toBe(plan)
      }
    }

    beforeEach(() => {
      server.use(eligibilityPlans(mockButtonPlans))
      // msw answers through promises, so only the timers are fake.
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    describe('as an array', () => {
      it('should not rotate the active installment', async () => {
        await renderWidget({ purchaseAmount: 40000, suggestedPaymentPlan: [3, 2] })

        expect(activePlan()).toBe('3x')

        await expectNoCycling('3x')
      })
    })

    describe('with a different transitionDelay', () => {
      it('displays the message corresponding to the payment plan hovered', async () => {
        await renderWidget({
          purchaseAmount: 40000,
          transitionDelay: 1000,
          suggestedPaymentPlan: [2],
        })

        expect(widget().getByText(/2 x 225€/)).toBeInTheDocument()
        expect(activePlan()).toBe('2x')
        await advance(1000)
        expect(activePlan()).toBe('3x')
      })

      it('should fade from the last plan to the first only, wherever the round starts', async () => {
        await renderWidget({
          purchaseAmount: 40000,
          transitionDelay: 1000,
          suggestedPaymentPlan: 4,
        })
        const selector = shadowRootOf(PAYMENT_PLANS_TAG).querySelector('.plan-selector')

        expect(activePlan()).toBe('4x')
        await advance(1000)
        expect(activePlan()).toBe('10x')
        expect(selector).not.toHaveClass('fade')

        await advance(1000)
        expect(activePlan()).toBe('J+30')
        expect(selector).toHaveClass('fade')

        await advance(1000)
        expect(activePlan()).toBe('2x')
        expect(selector).not.toHaveClass('fade')
      })

      // The selector sends nothing for the current plan, so the badge stops the round.
      it('should stop cycling when the mouse enters the badge, on the current plan too', async () => {
        await renderWidget({ purchaseAmount: 40000, transitionDelay: 1000 })
        const current = activePlan()

        fireEvent.pointerEnter(widget().getByTestId('widget-container'), { pointerType: 'mouse' })

        await expectNoCycling(current)
      })

      // A tap fires no pointerenter or focusin on its way to the link, unlike the mouse.
      it('should stop cycling when a tap on the link opens the modal', async () => {
        await renderWidget({ purchaseAmount: 40000, transitionDelay: 1000 })
        const current = activePlan()

        widget().getByRole('button', { name: KNOW_MORE_NAME }).click()

        await expectNoCycling(current)
      })

      it.each([0, null])(
        'should keep the suggested plan and not cycle with a transitionDelay of %s',
        async (transitionDelay) => {
          await renderWidget({
            purchaseAmount: 40000,
            suggestedPaymentPlan: 4,
            transitionDelay: transitionDelay as number,
          })
          await host.updateComplete

          expect(activePlan()).toBe('4x')
          await expectNoCycling('4x')
        },
      )
    })

    describe('as null', () => {
      it('should keep the first plan and not cycle', async () => {
        await renderWidget({
          purchaseAmount: 40000,
          suggestedPaymentPlan: null as unknown as number,
        })
        await host.updateComplete
        const firstPlan = widget().getAllByRole('option')[0].textContent

        expect(activePlan()).toBe(firstPlan)
        await expectNoCycling(firstPlan)
      })
    })
  })

  describe('timers', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('should leave no timer once removed, and cycle again once put back', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const { host } = await mount(plansWithIneligibleLast, { transitionDelay: 1000 })
      const container = host?.parentElement as HTMLElement

      host?.remove()

      expect(vi.getTimerCount()).toBe(0)

      container.append(host as HTMLElement)
      vi.advanceTimersByTime(1000)
      await (host as AlmaPaymentPlans).updateComplete

      expect(widget().getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true')
    })

    it('should announce nothing while removed, and announce once put back', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      let respond = () => {}
      const responded = new Promise<void>((resolve) => {
        respond = resolve
      })
      server.use(
        http.post(ELIGIBILITY_ENDPOINT, async () => {
          await responded
          return HttpResponse.json(plansWithIneligibleLast)
        }),
      )
      const { host } = await mountWidget('PaymentPlans', { purchaseAmount: 45000 })
      const element = host as AlmaPaymentPlans
      const container = element.parentElement as HTMLElement

      element.remove()
      respond()
      await vi.waitFor(() => expect(sessionStorage.length).toBe(1))
      await element.updateComplete

      expect(vi.getTimerCount()).toBe(0)

      container.append(element)

      await vi.waitFor(() =>
        expect(widget().getByRole('alert')).toHaveTextContent('Plan sélectionné'),
      )
    })

    // Announcements render during the countdown: the instructions come at 1500 ms and clear at
    // 3500 ms, and each plan's announcement clears 1000 ms after its move.
    it.each([
      [undefined, 5500],
      [null, 5500],
      [1500, 1500],
      [4000, 4000],
    ])(
      'should move the highlight on time despite the announcements (transitionDelay = %s, %s ms)',
      async (transitionDelay, delay) => {
        const step = 100
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        // findByTestId in mount() doesn't advance the fake timers, unlike vi.waitFor.
        const { host } = await mount(plansWithIneligibleLast, {
          transitionDelay: transitionDelay as unknown as number,
        })
        const selectedIndex = () =>
          widget()
            .getAllByRole('option')
            .findIndex((plan) => plan.getAttribute('aria-selected') === 'true')
        const moves: number[] = []
        let selected = selectedIndex()

        for (let time = step; time <= 22000; time += step) {
          vi.advanceTimersByTime(step)
          // Each step needs the render of the one before.
          await (host as AlmaPaymentPlans).updateComplete
          if (selectedIndex() !== selected) {
            selected = selectedIndex()
            moves.push(time)
          }
        }

        expect(moves).toEqual([delay, 2 * delay, 3 * delay])
      },
    )
  })

  describe('modal', () => {
    const modalPlan = () =>
      shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('[aria-pressed="true"]')?.textContent
    const knowMore = () => widget().getByRole('button', { name: KNOW_MORE_NAME })
    const openModal = async () => {
      knowMore().click()
      await vi.waitFor(() => modal().getByTestId('modal-close-button'))
    }

    it('should open with the plans of the widget, and send no request', async () => {
      let requests = 0
      server.use(
        http.post(ELIGIBILITY_ENDPOINT, () => {
          requests += 1
          return HttpResponse.json(plansWithIneligibleLast)
        }),
      )
      await mountWidget('PaymentPlans', { purchaseAmount: 45000, transitionDelay: -1 })
      await widget().findByTestId('widget-container')

      await openModal()

      expect(requests).toBe(1)
      expect(modalPlan()).toBe('2x')
    })

    it('should render one modal element in the shadow root of the widget, outside the root', async () => {
      const { host } = await mount()

      await openModal()

      const [modalHost] = modalHosts()
      expect(modalHosts()).toHaveLength(1)
      expect(modalHost.parentNode).toBe(shadowRootOf(PAYMENT_PLANS_TAG))
      expect(host?.children).toHaveLength(0)
    })

    it('should pass a new locale and new cards to the open modal', async () => {
      const { host } = await mount()
      await openModal()

      Object.assign(host as AlmaPaymentPlans, { locale: 'en', cards: ['visa'] })
      await (host as AlmaPaymentPlans).updateComplete

      expect(modalHosts()[0]).toMatchObject({ locale: 'en', cards: ['visa'] })
    })

    it('should open on the plan the shopper hovered', async () => {
      await mount()
      await userEvent.hover(widget().getAllByRole('option')[1])

      await openModal()

      expect(modalPlan()).toBe('3x')
    })

    it('should open on the plan the shopper clicked', async () => {
      // Hovering a plan selects it, so the click skips the hover.
      const user = userEvent.setup({ skipHover: true })
      const { host } = await mount()

      await user.click(widget().getAllByRole('option')[1])
      await (host as AlmaPaymentPlans).updateComplete

      expect(modalPlan()).toBe('3x')
    })

    it('should open on the first eligible plan when the current plan is not eligible', async () => {
      const { host } = await mount()
      fireEvent.pointerEnter(widget().getAllByRole('option')[3], { pointerType: 'mouse' })
      await (host as AlmaPaymentPlans).updateComplete
      expect(widget().getAllByRole('option')[3]).toHaveAttribute('aria-selected', 'true')

      await openModal()

      expect(modalPlan()).toBe('2x')
    })

    it('should offer no link without an eligible plan, since the modal has nothing to show', async () => {
      await mount([mockP4XIneligiblePlan, mockP10XIneligiblePlan])

      expect(widget().queryByText('En savoir plus')).not.toBeInTheDocument()
    })

    it.each([
      ['the close button', 'click', () => modal().getByTestId('modal-close-button').click()],
      [
        'Escape',
        'keydown',
        () =>
          portals()[0].dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }),
          ),
      ],
      [
        'a backdrop click',
        'click',
        () => {
          const [dialog] = portals()
          ;['mousedown', 'mouseup', 'click'].forEach((type) =>
            dialog.dispatchEvent(new MouseEvent(type, { bubbles: true })),
          )
        },
      ],
    ])(
      'should call onModalClose once for %s, with the modal still open and the closing event',
      async (_name, type, close) => {
        let portalsDuringCallback: number | undefined
        const onModalClose = vi.fn(() => {
          portalsDuringCallback = portals().length
        })
        const { host } = await mount(undefined, { onModalClose })
        await openModal()

        close()
        await (host as AlmaPaymentPlans).updateComplete

        expect(onModalClose).toHaveBeenCalledOnce()
        expect(portalsDuringCallback).toBe(1)
        expect(portals()).toHaveLength(0)
        const event = (onModalClose.mock.calls[0] as unknown[])[0] as Event
        expect(event.type).toBe(type)
      },
    )

    it('should call onModalClose once with the close event when the browser closes the dialog', async () => {
      const onModalClose = vi.fn()
      await mount(undefined, { onModalClose })
      await openModal()

      portals()[0].close()
      await vi.waitFor(() => expect(modalHosts()).toHaveLength(0))

      expect(onModalClose).toHaveBeenCalledOnce()
      expect(onModalClose.mock.calls[0][0]).toHaveProperty('type', 'close')
    })

    it('should close when onModalClose throws, and let the error reach the page', async () => {
      const error = new Error('merchant callback')
      const pageErrors: unknown[] = []
      const onPageError = (event: ErrorEvent) => {
        pageErrors.push(event.error)
        event.preventDefault()
      }
      window.addEventListener('error', onPageError)
      const { host } = await mount(undefined, {
        onModalClose: () => {
          throw error
        },
      })
      await openModal()

      modal().getByTestId('modal-close-button').click()
      await (host as AlmaPaymentPlans).updateComplete
      window.removeEventListener('error', onPageError)

      expect(pageErrors).toEqual([error])
      expect(portals()).toHaveLength(0)
    })

    it('should close at once, without onModalClose, when another add() replaces the widget', async () => {
      const onModalClose = vi.fn()
      await mount(undefined, { onModalClose })
      await openModal()

      const replaced = mountWidget('PaymentPlans', { purchaseAmount: 45000 })

      expect(portals()).toHaveLength(0)
      expect(onModalClose).not.toHaveBeenCalled()
      await replaced
    })

    it('should close without onModalClose once the host leaves the page', async () => {
      const onModalClose = vi.fn()
      const { host } = await mount(undefined, { onModalClose })
      await openModal()

      host?.remove()
      await Promise.resolve()

      expect(portals()).toHaveLength(0)
      expect(onModalClose).not.toHaveBeenCalled()
    })

    it('should not open by itself on a later update after the portal refused to open', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      vi.spyOn(HTMLDialogElement.prototype, 'getClientRects').mockReturnValueOnce(
        [] as unknown as DOMRectList,
      )
      const { host } = await mount()

      knowMore().click()
      await (host as AlmaPaymentPlans).updateComplete
      expect(portals()).toHaveLength(0)

      ;(host as AlmaPaymentPlans).requestUpdate()
      await (host as AlmaPaymentPlans).updateComplete

      expect(portals()).toHaveLength(0)
    })

    it('should stay closed when the host comes back in a later task', async () => {
      const { host } = await mount()
      const container = host?.parentElement as HTMLElement
      await openModal()

      host?.remove()
      await Promise.resolve()
      container.append(host as AlmaPaymentPlans)
      ;(host as AlmaPaymentPlans).requestUpdate()
      await (host as AlmaPaymentPlans).updateComplete

      expect(portals()).toHaveLength(0)
    })
  })

  describe('inline', () => {
    const mountInline = async (
      plans: EligibilityPlan[] = plansWithIneligibleLast,
      options: Partial<PaymentPlanWidgetOptions> = {},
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

    // Each step schedules the next one once the host has rendered.
    const advanceSeconds = async (host: AlmaPaymentPlans, seconds: number) => {
      for (let second = 0; second < seconds; second += 1) {
        vi.advanceTimersByTime(1000)
        await host.updateComplete
      }
    }

    const sentence = () =>
      shadowRootOf(PAYMENT_PLANS_TAG).querySelector('.sentence:not(.ghost)')?.textContent?.trim()

    const planButton = () => widget().getByRole('button', { name: /^Option de paiement/ })

    const modalPlan = () =>
      shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('[aria-pressed="true"]')?.textContent

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should render one line instead of the badge, on the first eligible plan', async () => {
      await mountInline()

      expect(widget().queryByTestId('widget-container')).not.toBeInTheDocument()
      expect(widget().queryByRole('listbox')).not.toBeInTheDocument()
      expect(sentence()).toBe('Payez en 2x sans frais avec')
    })

    it('should leave the plans that are not eligible out of the rotation', async () => {
      await mountInline()

      expect(shadowRootOf(PAYMENT_PLANS_TAG).querySelectorAll('.ghost')).toHaveLength(3)
    })

    it('should render the loader on one line while the request runs', async () => {
      server.use(eligibilityPending())

      await mountWidget('PaymentPlans', { purchaseAmount: 45000, inline: true })

      expect(shadowRootOf(PAYMENT_PLANS_TAG).querySelector('.plans-inline.pending')).not.toBeNull()
      expect(widget().getByTestId('loader').children).toHaveLength(1)
    })

    it('should go to the next eligible plan after the delay', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const host = await mountInline(plansWithIneligibleLast, { transitionDelay: 1000 })

      vi.advanceTimersByTime(1000)
      await host.updateComplete

      expect(sentence()).toBe('Payez en 3x avec')
    })

    describe('fade', () => {
      const entering = () => shadowRootOf(PAYMENT_PLANS_TAG).querySelector('.sentence.entering')

      const leavingGhost = () =>
        shadowRootOf(PAYMENT_PLANS_TAG).querySelector('.ghost.leaving')?.textContent?.trim()

      it('should fade nothing on the first render', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        await mountInline(plansWithIneligibleLast, { transitionDelay: 1000 })

        expect(entering()).toBeNull()
      })

      it('should fade the line on each step of the rotation', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        const host = await mountInline(plansWithIneligibleLast, { transitionDelay: 1000 })

        await advanceSeconds(host, 1)
        expect(entering()).not.toBeNull()
        expect(leavingGhost()).toBe('Payez en 2x sans frais avec')

        await advanceSeconds(host, 1)
        expect(leavingGhost()).toBe('Payez en 3x avec')
      })

      it('should stop fading when the mouse enters the line', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        const host = await mountInline(plansWithIneligibleLast, { transitionDelay: 1000 })
        await advanceSeconds(host, 1)

        fireEvent.pointerEnter(widget().getByRole('region'), { pointerType: 'mouse' })
        await host.updateComplete

        expect(entering()).toBeNull()
        expect(leavingGhost()).toBeUndefined()
        expect(sentence()).toBe('Payez en 3x avec')
      })

      // A browser plays the animations of a line put back in the page again.
      it('should not fade again when the widget moves in the page', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        const host = await mountInline(plansWithIneligibleLast, { transitionDelay: 1000 })
        await advanceSeconds(host, 1)
        const parent = host.parentElement as HTMLElement

        host.remove()
        parent.append(host)
        await host.updateComplete

        expect(entering()).toBeNull()
        expect(leavingGhost()).toBeUndefined()
        expect(sentence()).toBe('Payez en 3x avec')

        await advanceSeconds(host, 1)
        expect(entering()).not.toBeNull()
      })

      it('should change the line at once on a key', async () => {
        const host = await mountInline()

        fireEvent.keyDown(planButton(), { key: 'ArrowDown' })
        await host.updateComplete

        expect(sentence()).toBe('Payez en 3x avec')
        expect(entering()).toBeNull()
      })

      // A suggested plan replaces the first one right after the first render.
      it('should change the line at once to the suggested plan', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        await mountInline(plansWithIneligibleLast, {
          transitionDelay: 1000,
          suggestedPaymentPlan: 3,
        })

        expect(sentence()).toBe('Payez en 3x avec')
        expect(entering()).toBeNull()
      })
    })

    // Unlike the badge, which stops after one round.
    it('should keep rotating after a full round on a computer', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const host = await mountInline(plansWithIneligibleLast, { transitionDelay: 1000 })

      await advanceSeconds(host, 3)
      expect(sentence()).toBe('Payez en 2x sans frais avec')

      await advanceSeconds(host, 1)
      expect(sentence()).toBe('Payez en 3x avec')
    })

    describe('on a touch screen', () => {
      useFakeMatchMedia(['(hover: none)'])

      it('should stop after one round, back on the first plan', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        const host = await mountInline(plansWithIneligibleLast, { transitionDelay: 1000 })

        await advanceSeconds(host, 3)
        expect(sentence()).toBe('Payez en 2x sans frais avec')

        await advanceSeconds(host, 5)
        expect(sentence()).toBe('Payez en 2x sans frais avec')
      })
    })

    it('should stop for good when the mouse enters the line, wherever it enters', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const host = await mountInline(plansWithIneligibleLast, { transitionDelay: 1000 })

      fireEvent.pointerEnter(
        widget().getByRole('region', { name: 'Options de paiement disponibles' }),
        { pointerType: 'mouse' },
      )
      vi.advanceTimersByTime(5000)
      await host.updateComplete

      expect(sentence()).toBe('Payez en 2x sans frais avec')
    })

    it('should open the modal on the plan clicked, and keep the click from reaching the card', async () => {
      const host = await mountInline()
      const onCardClick = vi.fn()
      host.parentElement?.addEventListener('click', onCardClick)

      await userEvent.click(planButton())

      await vi.waitFor(() => expect(modalPlan()).toBe('2x'))
      expect(onCardClick).not.toHaveBeenCalled()
    })

    it('should open the modal on the shown plan from the link', async () => {
      const host = await mountInline()
      fireEvent.keyDown(planButton(), { key: 'ArrowRight' })
      await host.updateComplete

      await userEvent.click(widget().getByRole('button', { name: KNOW_MORE_NAME }))

      await vi.waitFor(() => expect(modalPlan()).toBe('3x'))
    })

    // A product card that is a link opens unless the click's default is prevented.
    it.each([
      ['the plan', () => planButton()],
      ['the know-more link', () => widget().getByRole('button', { name: KNOW_MORE_NAME })],
    ])('should keep a click on %s from opening a link around the line', async (_name, target) => {
      await mountInline()
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true })

      target().dispatchEvent(event)

      expect(event.defaultPrevented).toBe(true)
    })

    // A tap fires no pointerenter or focusin on its way to the link, unlike the mouse.
    it('should stop rotating when a tap on the link opens the modal', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
      const host = await mountInline(plansWithIneligibleLast, { transitionDelay: 1000 })

      widget().getByRole('button', { name: KNOW_MORE_NAME }).click()
      vi.advanceTimersByTime(1000)
      await host.updateComplete

      expect(sentence()).toBe('Payez en 2x sans frais avec')
    })

    it.each([
      [45000, 'Payez avec à partir de 900€'],
      [200000, "Payez avec jusqu'à 1 350€"],
    ])(
      'should say the amount of the plans for a cart of %i, with no plan, link or modal',
      async (purchaseAmount, text) => {
        await mountInline([mockP4XIneligiblePlan, mockP10XIneligiblePlan], { purchaseAmount })

        expect(shadowRootOf(PAYMENT_PLANS_TAG).querySelector('.sentence')).toHaveTextContent(text)
        expect(widget().queryAllByRole('button')).toHaveLength(0)
      },
    )
  })

  describe('PaymentPlans, several widgets on one page', () => {
    const addContainer = (id: string) => {
      const container = document.createElement('div')
      container.id = id
      document.body.append(container)
      return `#${id}`
    }

    beforeEach(() => {
      server.use(eligibilityPlans(mockButtonPlans))
    })

    it('should render both widgets', async () => {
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
    })

    describe('once the merchant empties one container', () => {
      afterEach(() => {
        vi.useRealTimers()
      })

      it('should keep cycling through the plans of the other widget', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        const emptied = addContainer('alma-widget-emptied')
        const other = addContainer('alma-widget-other')
        await mountWidget('PaymentPlans', { purchaseAmount: 45000, container: emptied })
        await mountWidget('PaymentPlans', { purchaseAmount: 45000, container: other })
        await vi.waitFor(() => expect(widgetContainers()).toHaveLength(2))
        const selectedIndex = () =>
          Array.from(
            shadowRootOf(`${other} ${PAYMENT_PLANS_TAG}`).querySelectorAll('[role="option"]'),
          ).findIndex((plan) => plan.getAttribute('aria-selected') === 'true')
        expect(selectedIndex()).toBe(0)

        document.querySelector(emptied)?.replaceChildren()
        // The first move waits for the default delay, which restarts on each render.
        for (let time = 0; time < 20000 && selectedIndex() === 0; time += 100) {
          await vi.advanceTimersByTimeAsync(100)
        }

        expect(selectedIndex()).toBe(1)
      })
    })
  })
})
