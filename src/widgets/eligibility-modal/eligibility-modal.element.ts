import { nothing, type PropertyValues, render } from 'lit'
import { property, state } from 'lit/decorators.js'

import { StatusResponse } from '@/domain/api/eligibility.const'
import type { ConfigPlan, EligibilityPlanToDisplay } from '@/domain/plans.types'
import { filterEligiblePlans } from '@/domain/utils/filter-plans'
import { isSomePlanDeferred } from '@/domain/utils/plan-kind'
import { warnOnce } from '@/lib/errors'
import { withReactEventMembers } from '@/lib/react-event'
import { type ApiData, EligibilityController } from '@/shared/controllers/eligibility.controller'
import { MediaQueryController } from '@/shared/controllers/media-query.controller'
import { safeCustomElement } from '@/shared/custom-elements/safe-custom-element'
import { ShadowDomElement } from '@/shared/custom-elements/shadow-dom-element'
import { loadFonts } from '@/shared/fonts/load-fonts'
import { createIntl, isValidLocale } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import { sharedStyles } from '@/shared/styles/shared-styles.const'
import {
  ModalPortalController,
  modalPortalStyles,
} from '@/widgets/eligibility-modal/controllers/modal-portal.controller'
import {
  desktopMediaQuery,
  ELIGIBILITY_MODAL_TAG,
} from '@/widgets/eligibility-modal/eligibility-modal.const'
import {
  modalContentStyles,
  modalContentTemplate,
} from '@/widgets/eligibility-modal/templates/modal-content.template'
import type { Card } from '@/widgets/eligibility-modal/templates/modal-layout/cards/cards.types'

// Frozen: another bundle of the widget on the same page may have defined the element, and this
// bundle sets these properties on it.
export interface AlmaEligibilityModalProperties {
  purchaseAmount: number
  apiData?: ApiData
  configPlans?: ConfigPlan[]
  customerBillingCountry?: string
  customerShippingCountry?: string
  merchantCoversAllFees?: boolean
  cards?: Card[]
  locale: string
  onClose?: (event: MouseEvent | KeyboardEvent) => void
  // Plans already loaded, such as the widget's: the modal sends no request.
  plans?: EligibilityPlanToDisplay[]
  // Among the eligible plans. Read when the modal opens.
  initialPlanIndex?: number
  // After the modal closes, or when it can't open.
  onDismiss?: () => void
}

// The modal of add(Modal), and of the widget's know-more button, which sets plans.
// It renders only its <dialog>, in its shadow root.
@safeCustomElement(ELIGIBILITY_MODAL_TAG)
export class AlmaEligibilityModal
  extends ShadowDomElement
  implements AlmaEligibilityModalProperties
{
  static override styles = [sharedStyles, modalPortalStyles, modalContentStyles]

  @property({ attribute: false }) purchaseAmount!: number

  @property({ attribute: false }) apiData?: ApiData

  @property({ attribute: false }) configPlans?: ConfigPlan[]

  @property({ attribute: false }) customerBillingCountry?: string

  @property({ attribute: false }) customerShippingCountry?: string

  @property({ attribute: false }) merchantCoversAllFees?: boolean

  @property({ attribute: false }) cards?: Card[]

  // A host that couldn't open for an invalid locale opens when a valid one arrives.
  @property({ attribute: false })
  get locale(): string {
    return this.currentLocale
  }

  set locale(locale: string) {
    this.currentLocale = locale
    if (this.isConnected && !this.portal.isOpen) {
      this.open()
    }
  }

  @property({ attribute: false }) onClose?: (event: MouseEvent | KeyboardEvent) => void

  @property({ attribute: false }) plans?: EligibilityPlanToDisplay[]

  @property({ attribute: false }) initialPlanIndex?: number

  @property({ attribute: false }) onDismiss?: () => void

  // Among the eligible plans.
  @state() private currentPlanIndex = 0

  // Starts on the first valid connect only, and never when plans are set.
  private eligibility?: EligibilityController

  private readonly bigScreen = new MediaQueryController(this, desktopMediaQuery)

  private readonly portal = new ModalPortalController(
    this,
    (event) => this.requestClose(event),
    () => this.onDismiss?.(),
  )

  private currentLocale: string = Locale.en

  override connectedCallback(): void {
    this.open()
  }

  private open(): void {
    // An invalid locale shows no modal and sends no request.
    if (!isValidLocale(this.locale)) {
      warnOnce(`The modal doesn't open: "${this.locale}" is not a valid locale.`)
      return
    }
    loadFonts()
    // Callers set the properties before append(), so plans is known here.
    if (!this.plans && !this.eligibility) {
      this.eligibility = new EligibilityController(this)
    }
    // A host moved while open keeps the plan the shopper picked, and its portal calls onDismiss
    // itself if the move closes it.
    const wasOpen = this.portal.isOpen
    if (!wasOpen) {
      this.currentPlanIndex = this.initialPlanIndex ?? 0
    }
    super.connectedCallback()
    this.portal.open()
    if (!wasOpen && !this.portal.isOpen) {
      this.onDismiss?.()
    }
  }

  protected override render() {
    return nothing
  }

  protected override update(changedProperties: PropertyValues): void {
    super.update(changedProperties)
    const { plans, status } = this.loadedPlans()
    render(
      modalContentTemplate({
        eligiblePlans: filterEligiblePlans(plans),
        isSomePlanDeferred: isSomePlanDeferred(plans),
        status,
        currentPlanIndex: this.currentPlanIndex,
        setCurrentPlanIndex: this.setCurrentPlanIndex,
        isBigScreen: this.bigScreen.matches,
        cards: this.cards,
        onClose: this.requestClose,
        intl: createIntl(this.locale),
      }),
      this.portal.content,
    )
  }

  private loadedPlans(): { plans: EligibilityPlanToDisplay[]; status: StatusResponse } {
    if (this.plans) {
      return { plans: this.plans, status: StatusResponse.SUCCESS }
    }
    return {
      plans: this.eligibility?.plans ?? [],
      status: this.eligibility?.status ?? StatusResponse.PENDING,
    }
  }

  private readonly setCurrentPlanIndex = (index: number): Promise<boolean> => {
    this.currentPlanIndex = index
    return this.updateComplete
  }

  private readonly requestClose = (event: MouseEvent | KeyboardEvent): void => {
    this.onClose?.(withReactEventMembers(event))
  }
}

declare global {
  interface HTMLElementTagNameMap {
    [ELIGIBILITY_MODAL_TAG]: AlmaEligibilityModal
  }
}
