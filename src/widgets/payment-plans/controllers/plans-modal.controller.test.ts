import { screen } from '@testing-library/dom'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { mockP2XEligiblePlan, mockP3XEligiblePlanWithFees } from '@/test/fixtures/plans'
import { closeModalOf } from '@/widgets/eligibility-modal/controllers/modal-portal.controller'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import '@/widgets/eligibility-modal/eligibility-modal.element'
import {
  PlansModalController,
  type PlansModalParams,
} from '@/widgets/payment-plans/controllers/plans-modal.controller'

const PLANS = [mockP2XEligiblePlan, mockP3XEligiblePlanWithFees] as EligibilityPlanToDisplay[]

const paramsOf = (params: Partial<PlansModalParams> = {}): PlansModalParams => ({
  eligiblePlans: PLANS,
  initialPlanIndex: () => 0,
  locale: 'fr',
  ...params,
})

const modals = () => document.querySelectorAll(ELIGIBILITY_MODAL_TAG)

const setUp = () => {
  const host = document.createElement('div')
  document.body.append(host)
  const onRequestClose = vi.fn()
  const onDismiss = vi.fn()
  const controller = new PlansModalController(host, onRequestClose, onDismiss)
  return { host, controller, onRequestClose, onDismiss }
}

describe('PlansModalController', () => {
  it('should open one modal element in the host, slotted, with the given options', () => {
    const { host, controller } = setUp()
    const cards = ['visa' as const]

    controller.sync(paramsOf({ initialPlanIndex: () => 1, cards, locale: 'en' }))

    const [modal] = modals()
    expect([...host.children]).toEqual([modal])
    expect(modal.slot).toBe('modal')
    expect(modal).toMatchObject({ plans: PLANS, initialPlanIndex: 1, cards, locale: 'en' })
    expect(document.querySelector('dialog')).not.toBeNull()
  })

  it('should pass new options to the open modal, and read the initial plan on open only', () => {
    const { controller } = setUp()
    const initialPlanIndex = vi.fn(() => 0)
    controller.sync(paramsOf({ initialPlanIndex }))
    const [modal] = modals()

    controller.sync(paramsOf({ initialPlanIndex, eligiblePlans: [PLANS[0]], locale: 'en' }))

    expect([...modals()]).toEqual([modal])
    expect(modal).toMatchObject({ plans: [PLANS[0]], locale: 'en' })
    expect(initialPlanIndex).toHaveBeenCalledOnce()
  })

  it('should remove the modal without params, and not call onDismiss', async () => {
    const { controller, onDismiss } = setUp()
    controller.sync(paramsOf())

    controller.sync()
    await Promise.resolve()

    expect(modals()).toHaveLength(0)
    expect(document.querySelector('dialog')).toBeNull()
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('should pass a close request to onRequestClose, and keep the modal', () => {
    const { controller, onRequestClose } = setUp()
    controller.sync(paramsOf())

    screen.getByTestId('modal-close-button').click()

    expect(onRequestClose).toHaveBeenCalledOnce()
    expect(onRequestClose.mock.calls[0][0]).toBeInstanceOf(MouseEvent)
    expect(modals()).toHaveLength(1)
  })

  it('should remove a modal that closes by itself, and call onDismiss', () => {
    const { host, controller, onDismiss } = setUp()
    controller.sync(paramsOf())

    closeModalOf(host)

    expect(modals()).toHaveLength(0)
    expect(onDismiss).toHaveBeenCalledOnce()
  })

  it('should not open the modal again when the host comes back', async () => {
    const { host, controller, onDismiss } = setUp()
    controller.sync(paramsOf())

    host.remove()
    await Promise.resolve()
    document.body.append(host)

    expect(onDismiss).toHaveBeenCalledOnce()
    expect(host.children).toHaveLength(0)
    expect(document.querySelector('dialog')).toBeNull()
  })

  it('should call onDismiss for a host out of the page, with no modal', () => {
    const { host, controller, onDismiss } = setUp()
    host.remove()

    controller.sync(paramsOf())

    expect(onDismiss).toHaveBeenCalledOnce()
    expect(host.children).toHaveLength(0)
  })

  it('should call onDismiss when the modal cannot open, as in a hidden container', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(HTMLDialogElement.prototype, 'getClientRects').mockReturnValue(
      [] as unknown as DOMRectList,
    )
    const { host, controller, onDismiss } = setUp()

    controller.sync(paramsOf())

    expect(onDismiss).toHaveBeenCalledOnce()
    expect(host.children).toHaveLength(0)
  })
})
