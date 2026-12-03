import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import type {
  AlmaEligibilityModal,
  AlmaEligibilityModalProperties,
} from '@/widgets/eligibility-modal/eligibility-modal.element'

export type RequestClose = (event: KeyboardEvent | MouseEvent) => void

export interface PlansModalParams {
  eligiblePlans: EligibilityPlanToDisplay[]
  // Among the eligible plans. Called when the modal opens only.
  initialPlanIndex: () => number
  cards?: AlmaEligibilityModalProperties['cards']
  locale: string
}

// The modal on the host's plans, as an <alma-eligibility-modal> in the host's light DOM, so the
// page's widgets.css still styles it.
export class PlansModalController {
  private readonly host: HTMLElement

  private readonly onRequestClose: RequestClose

  private readonly onDismiss?: () => void

  private modal: AlmaEligibilityModal | null = null

  // onDismiss: closed by a disconnect or closeModalOf(), or refused, but not closed by sync().
  constructor(host: HTMLElement, onRequestClose: RequestClose, onDismiss?: () => void) {
    this.host = host
    this.onRequestClose = onRequestClose
    this.onDismiss = onDismiss
  }

  // Call it after each update of the host.
  sync(params?: PlansModalParams): void {
    if (!params) {
      this.removeModal()
      return
    }
    const { eligiblePlans, cards, locale } = params
    if (this.modal) {
      Object.assign(this.modal, { plans: eligiblePlans, cards, locale })
      return
    }
    // A host out of the page would keep asking for a modal that never opens.
    if (!this.host.isConnected) {
      this.onDismiss?.()
      return
    }
    const modal = document.createElement(ELIGIBILITY_MODAL_TAG)
    // Before append(), which opens the modal.
    Object.assign(modal, {
      plans: eligiblePlans,
      initialPlanIndex: params.initialPlanIndex(),
      cards,
      locale,
      onClose: this.onRequestClose,
      onDismiss: () => this.handleDismiss(modal),
    })
    // A host with a shadow root shows the modal only through this slot.
    modal.slot = 'modal'
    this.modal = modal
    this.host.append(modal)
  }

  // Removed at once, so a host that comes back doesn't open it again.
  private handleDismiss(modal: AlmaEligibilityModal): void {
    if (modal !== this.modal) return
    this.removeModal()
    this.onDismiss?.()
  }

  private removeModal(): void {
    const { modal } = this
    this.modal = null
    modal?.remove()
  }
}
