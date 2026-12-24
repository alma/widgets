import { http, HttpResponse } from 'msw'

import { ApiMode, Widgets } from '@/index'
import type { PaymentPlanWidgetOptions } from '@/public-api/public-api.types'
import {
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
} from '@/test/fixtures/plans'
import { ELIGIBILITY_ENDPOINT } from '@/test/msw/eligibility-handlers'
import { server } from '@/test/msw/msw-server'
import { useListenerSpies } from '@/test/utils/listener-spies'
import { TEST_CONTAINER, TEST_MERCHANT_ID } from '@/test/utils/mount-widget'

const threePlans = [mockP2XEligiblePlan, mockP3XEligiblePlanWithFees, mockP4XEligiblePlanWithFees]

const addPaymentPlans = (options: Partial<PaymentPlanWidgetOptions> = {}) =>
  Widgets.initialize(TEST_MERCHANT_ID, ApiMode.TEST).add(Widgets.PaymentPlans, {
    container: TEST_CONTAINER,
    purchaseAmount: 45000,
    locale: 'fr',
    ...options,
  } as PaymentPlanWidgetOptions)

describe('add(PaymentPlans)', () => {
  let container: HTMLElement
  let requestBodies: unknown[]

  const planButtons = () =>
    container
      .querySelector('alma-payment-plans')
      ?.shadowRoot?.querySelectorAll('[role="option"]') ?? []
  const whenRendered = () => vi.waitFor(() => expect(planButtons()).toHaveLength(3))

  beforeEach(() => {
    requestBodies = []
    server.use(
      http.post(ELIGIBILITY_ENDPOINT, async ({ request }) => {
        requestBodies.push(await request.json())
        return HttpResponse.json(threePlans)
      }),
    )
    container = document.createElement('div')
    container.id = TEST_CONTAINER.slice(1)
    document.body.append(container)
  })

  describe('a second add() on the same container', () => {
    it('should send one more request, with the new amount', async () => {
      addPaymentPlans()
      await whenRendered()

      addPaymentPlans({ purchaseAmount: 30000 })
      await vi.waitFor(() => expect(requestBodies).toHaveLength(2))
      await whenRendered()

      expect(requestBodies).toHaveLength(2)
      expect(requestBodies[1]).toMatchObject({ purchase_amount: 30000 })
    })
  })

  describe('leaks', () => {
    const spies = useListenerSpies()

    afterEach(() => {
      vi.useRealTimers()
    })

    it('should leave no more listeners and timers than one widget after three add() calls', async () => {
      vi.useFakeTimers({
        toFake: [
          'setTimeout',
          'clearTimeout',
          'setInterval',
          'clearInterval',
          'requestAnimationFrame',
          'cancelAnimationFrame',
        ],
      })
      addPaymentPlans()
      await whenRendered()
      const timersOfOneWidget = vi.getTimerCount()
      addPaymentPlans({ purchaseAmount: 30000 })
      await whenRendered()
      addPaymentPlans()
      await whenRendered()

      expect(vi.getTimerCount()).toBe(timersOfOneWidget)
      expect(spies.attached()).toEqual({})
    })
  })
})
