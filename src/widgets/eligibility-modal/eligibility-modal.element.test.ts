import { within } from '@testing-library/dom'
import { http, HttpResponse } from 'msw'
import type { MockInstance } from 'vitest'

import type { EligibilityPlan, EligibilityPlanToDisplay } from '@/domain/plans.types'
import { ApiMode } from '@/public-api/public-api.const'
import {
  baseIneligblePlan,
  mockButtonPlans,
  mockP10XEligiblePlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XIneligiblePlan,
} from '@/test/fixtures/plans'
import { ELIGIBILITY_ENDPOINT } from '@/test/msw/eligibility-handlers'
import { server } from '@/test/msw/msw-server'
import { useFakeMatchMedia } from '@/test/utils/match-media'
import { TEST_MERCHANT_ID } from '@/test/utils/mount-widget'
import { renderedChildren, shadowRootOf, shadowScreen } from '@/test/utils/shadow-screen'
import { closeModalOf } from '@/widgets/eligibility-modal/controllers/modal-portal.controller'
import {
  desktopMediaQuery,
  ELIGIBILITY_MODAL_TAG,
} from '@/widgets/eligibility-modal/eligibility-modal.const'
import {
  AlmaEligibilityModal,
  type AlmaEligibilityModalProperties,
} from '@/widgets/eligibility-modal/eligibility-modal.element'

const FROZEN =
  'Frozen: another bundle of the widget on the same page may have defined the element, and this bundle sets these properties on it. Never remove, rename or retype one. A new one needs a default, so the element still works when a bundle that does not know it sets the others.'

const portals = () =>
  // A host with an invalid locale has no shadow root yet.
  [...document.querySelectorAll(ELIGIBILITY_MODAL_TAG)].flatMap((host) => [
    ...(host.shadowRoot?.querySelectorAll('dialog') ?? []),
  ])

const screen = () => shadowScreen(ELIGIBILITY_MODAL_TAG)

const appendModal = (properties: Partial<AlmaEligibilityModalProperties> = {}) => {
  const host = document.createElement('alma-eligibility-modal')
  Object.assign(host, {
    purchaseAmount: 45000,
    apiData: { domain: ApiMode.TEST, merchantId: TEST_MERCHANT_ID },
    locale: 'fr',
    ...properties,
  })
  const container = document.createElement('div')
  document.body.append(container)
  container.append(host)
  return host
}

describe('AlmaEligibilityModal', () => {
  beforeEach(() => {
    server.use(http.post(ELIGIBILITY_ENDPOINT, () => HttpResponse.json(mockButtonPlans)))
  })

  describe('properties', () => {
    it('should keep the frozen properties', () => {
      const names = [...AlmaEligibilityModal.elementProperties]
        .filter(([, options]) => !options.state)
        .map(([name]) => name)
        .sort()

      expect(names, FROZEN).toEqual([
        'apiData',
        'cards',
        'configPlans',
        'customerBillingCountry',
        'customerShippingCountry',
        'initialPlanIndex',
        'locale',
        'merchantCoversAllFees',
        'onClose',
        'onDismiss',
        'plans',
        'purchaseAmount',
      ])
    })

    it("should default the locale to 'en'", () => {
      expect(new AlmaEligibilityModal().locale).toBe('en')
    })
  })

  describe('rendering', () => {
    it('should render only the modal, in an open shadow root', async () => {
      const host = appendModal()

      await screen().findByText('M+1')

      expect(host.shadowRoot?.mode).toBe('open')
      expect(host.children).toHaveLength(0)
      expect(renderedChildren(host)).toEqual(portals())
      expect(portals()).toHaveLength(1)
    })

    it('should show the loader until the plans arrive', async () => {
      appendModal()

      expect(screen().getByTestId('loader')).toBeInTheDocument()
      await screen().findByText('M+1')
      expect(screen().queryByTestId('loader')).not.toBeInTheDocument()
    })
  })

  describe('plans', () => {
    const respondWith = (plans: EligibilityPlan[]) => {
      server.use(http.post(ELIGIBILITY_ENDPOINT, () => HttpResponse.json(plans)))
    }

    const scheduleRows = () =>
      within(screen().getByTestId('modal-installments-element')).getAllByRole('listitem')

    it('should display the schedule for the selected payment plan', async () => {
      appendModal()
      const button = await screen().findByRole('button', { name: /4x$/ })
      expect(scheduleRows()).toHaveLength(1)

      button.click()

      await vi.waitFor(() => expect(scheduleRows()).toHaveLength(4))
    })

    it('should show no tab for an ineligible plan', async () => {
      respondWith([mockP2XEligiblePlan, mockP4XIneligiblePlan, mockP10XEligiblePlan])
      appendModal()

      const group = await screen().findByRole('group', { name: 'Options de paiement disponibles' })

      expect(
        within(group)
          .getAllByRole('button')
          .map((button) => button.textContent),
      ).toEqual(['2x', '10x'])
    })

    it('should keep the deferred title when the only deferred plan is ineligible because of the amount', async () => {
      const ineligibleDeferredPlan = {
        ...baseIneligblePlan
          .withInstallmentsCount(1)
          .withReasons({ purchase_amount: 'invalid_value' })
          .withConstraints({ purchase_amount: { maximum: 20000, minimum: 9000 } }),
        deferred_months: 1,
      }
      respondWith([ineligibleDeferredPlan, mockP2XEligiblePlan])
      appendModal()

      await screen().findByText('2x')

      expect(screen().getByTestId('modal-title-element')).toHaveTextContent(
        'Payez en plusieurs fois ou plus tard par carte bancaire avec Alma.',
      )
    })

    it('should drop the deferred title when the only deferred plan is not shown', async () => {
      const ineligibleDeferredPlan = {
        ...baseIneligblePlan
          .withInstallmentsCount(1)
          .withReasons({ installments_count: 'not_allowed' })
          .withConstraints(undefined),
        deferred_months: 1,
      }
      respondWith([ineligibleDeferredPlan, mockP2XEligiblePlan])
      appendModal()

      await screen().findByText('2x')

      expect(screen().getByTestId('modal-title-element')).toHaveTextContent(
        'Payez en plusieurs fois par carte bancaire avec Alma.',
      )
    })
  })

  describe('with plans already loaded', () => {
    const PLANS = [mockP2XEligiblePlan, mockP3XEligiblePlanWithFees] as EligibilityPlanToDisplay[]

    const activePlan = () =>
      shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('[aria-pressed="true"]')

    it('should show the given plans at once, with no request', async () => {
      const request = vi.fn(() => HttpResponse.json(mockButtonPlans))
      server.use(http.post(ELIGIBILITY_ENDPOINT, request))

      appendModal({ plans: PLANS })

      expect(screen().queryByTestId('loader')).not.toBeInTheDocument()
      expect(screen().getByRole('button', { name: /3x/ })).toBeInTheDocument()
      // A request goes out once the microtasks have run.
      await new Promise((resolve) => {
        setTimeout(resolve)
      })
      expect(request).not.toHaveBeenCalled()
    })

    it('should open on the initial plan, and keep it when the index changes', async () => {
      const host = appendModal({ plans: PLANS, initialPlanIndex: 1 })
      expect(activePlan()?.textContent).toBe('3x')

      host.initialPlanIndex = 0
      await host.updateComplete

      expect(activePlan()?.textContent).toBe('3x')
    })

    it('should keep the picked plan when the host moves', async () => {
      const host = appendModal({ plans: PLANS })
      screen().getByRole('button', { name: /3x/ }).click()
      await host.updateComplete

      document.body.append(host)
      await host.updateComplete

      expect(activePlan()?.textContent).toBe('3x')
    })
  })

  describe('onDismiss', () => {
    it('should be called once the modal closes, but not for a close request', async () => {
      const onDismiss = vi.fn()
      const host = appendModal({ onDismiss })
      ;(await screen().findByTestId('modal-close-button')).click()
      expect(onDismiss).not.toHaveBeenCalled()

      closeModalOf(host)

      expect(onDismiss).toHaveBeenCalledOnce()
    })

    it('should be called once the host leaves the page', async () => {
      const onDismiss = vi.fn()
      const host = appendModal({ onDismiss })

      host.remove()
      await Promise.resolve()

      expect(onDismiss).toHaveBeenCalledOnce()
    })

    it('should be called once when the modal cannot open, as in a hidden container', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      vi.spyOn(HTMLDialogElement.prototype, 'getClientRects').mockReturnValue(
        [] as unknown as DOMRectList,
      )
      const onDismiss = vi.fn()

      appendModal({ onDismiss })

      expect(portals()).toHaveLength(0)
      expect(onDismiss).toHaveBeenCalledOnce()
    })

    it('should be called once when a move hides the open modal', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      const onDismiss = vi.fn()
      const host = appendModal({ onDismiss })
      vi.spyOn(HTMLDialogElement.prototype, 'getClientRects').mockReturnValue(
        [] as unknown as DOMRectList,
      )

      document.body.append(host)

      expect(portals()).toHaveLength(0)
      expect(onDismiss).toHaveBeenCalledOnce()
    })
  })

  describe('layout', () => {
    const media = useFakeMatchMedia([desktopMediaQuery])

    it('should follow the 800 px query', async () => {
      appendModal()
      await screen().findByText('M+1')
      expect(screen().getByTestId('modal-container')).toHaveClass('desktop-layout')

      media.setMatches(desktopMediaQuery, false)

      await vi.waitFor(() =>
        expect(screen().getByTestId('modal-container')).toHaveClass('mobile-layout'),
      )
    })
  })

  describe('closing', () => {
    it('should call onClose once with the click event', async () => {
      const onClose = vi.fn()
      appendModal({ onClose })
      const button = await screen().findByTestId('modal-close-button')

      button.click()

      expect(onClose).toHaveBeenCalledOnce()
      const [event] = onClose.mock.calls[0]
      expect(event).toBeInstanceOf(MouseEvent)
    })

    it('should call onClose once for Escape, with the keydown event', async () => {
      const onClose = vi.fn()
      appendModal({ onClose })
      await screen().findByText('M+1')

      const dialog = shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('dialog') as HTMLElement
      dialog.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }),
      )

      expect(onClose).toHaveBeenCalledOnce()
      const [event] = onClose.mock.calls[0]
      expect(event).toBeInstanceOf(KeyboardEvent)
    })
  })

  describe.each([['fr_FR'], [null]])('with the locale %s', (locale) => {
    let warn: MockInstance<typeof console.warn>

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    it('should throw nothing, open no portal and warn once', () => {
      expect(() => appendModal({ locale: locale as string })).not.toThrow()

      expect(portals()).toHaveLength(0)
      expect(warn).toHaveBeenCalledOnce()
      expect(warn.mock.calls[0][0]).toMatch(/^\[Alma widgets\] /)
    })

    it('should open, and send its request, once a valid locale arrives', async () => {
      const request = vi.fn(() => HttpResponse.json(mockButtonPlans))
      server.use(http.post(ELIGIBILITY_ENDPOINT, request))
      const host = appendModal({ locale: locale as string })

      host.locale = 'fr'
      await screen().findByText('M+1')

      expect(portals()).toHaveLength(1)
      expect(request).toHaveBeenCalledOnce()
    })

    it('should send no request', async () => {
      const fetch = vi.spyOn(window, 'fetch')

      appendModal({ locale: locale as string })
      // A valid locale has sent its request once the microtasks have run.
      await new Promise((resolve) => {
        setTimeout(resolve)
      })

      expect(fetch).not.toHaveBeenCalled()
    })
  })
})
