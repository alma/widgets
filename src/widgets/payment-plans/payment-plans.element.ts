import { html, nothing, type TemplateResult } from 'lit'
import { property, state } from 'lit/decorators.js'
import { createRef } from 'lit/directives/ref.js'

import { StatusResponse } from '@/domain/api/eligibility.const'
import type { ConfigPlan, EligibilityPlanToDisplay } from '@/domain/plans.types'
import { filterEligiblePlans } from '@/domain/utils/filter-plans'
import { getIneligibleAmount } from '@/domain/utils/ineligible-amount'
import { warnOnce } from '@/lib/errors'
import { type ApiData, EligibilityController } from '@/shared/controllers/eligibility.controller'
import { safeCustomElement } from '@/shared/custom-elements/safe-custom-element'
import { ShadowDomElement } from '@/shared/custom-elements/shadow-dom-element'
import { loadFonts } from '@/shared/fonts/load-fonts'
import { createIntl, isValidLocale } from '@/shared/i18n/create-intl'
import { Locale } from '@/shared/i18n/i18n.const'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import { sharedStyles } from '@/shared/styles/shared-styles.const'
import type { PlanSelectorChangeReason } from '@/shared/templates/plan-selector/plan-selector.template'
// Registers <alma-eligibility-modal>, which renderModal() renders.
import '@/widgets/eligibility-modal/eligibility-modal.element'
import type { AlmaEligibilityModalProperties } from '@/widgets/eligibility-modal/eligibility-modal.element'
import { AnimationInstructionsController } from '@/widgets/payment-plans/controllers/animation-instructions.controller'
import { AnnounceController } from '@/widgets/payment-plans/controllers/announce.controller'
import { PlanCyclingController } from '@/widgets/payment-plans/controllers/plan-cycling.controller'
import { PAYMENT_PLANS_TAG } from '@/widgets/payment-plans/payment-plans.const'
import { paymentPlansMessages } from '@/widgets/payment-plans/payment-plans.messages'
import { paymentPlanInfoTextTemplate } from '@/widgets/payment-plans/templates/payment-plan-info-text/payment-plan-info-text.template'
import {
  plansContentStyles,
  plansLoadingTemplate,
  plansContentTemplate,
} from '@/widgets/payment-plans/templates/plans-content.template'
import {
  type PlansInlineChangeReason,
  plansInlineLoadingTemplate,
  plansInlineStyles,
  plansInlineTemplate,
} from '@/widgets/payment-plans/templates/plans-inline/plans-inline.template'
import { getIndexOfActivePlan } from '@/widgets/payment-plans/utils/active-plan'
import { getPlanDescription } from '@/widgets/payment-plans/utils/plan-description'

const DEFAULT_TRANSITION_TIME = 5500
const ANNOUNCE_DURATION_MS = 1000

// A touch screen has no hover to stop the inline, so it does one round, as the badge does. Read on
// each update, as the cycling reads reduced motion: the widget keeps no listener.
const isTouchScreen = (): boolean => window.matchMedia?.('(hover: none)')?.matches ?? false

type ModalCloseEvent = MouseEvent | KeyboardEvent

interface PlanLists {
  eligiblePlans: EligibilityPlanToDisplay[]
  plansToDisplay: EligibilityPlanToDisplay[]
  eligiblePlanKeys: number[]
}

// Frozen: another bundle of the widget on the same page may have defined the element,
// and this bundle sets these properties on it.
export interface AlmaPaymentPlansProperties {
  purchaseAmount: number
  apiData?: ApiData
  configPlans?: ConfigPlan[]
  transitionDelay?: number
  customerBillingCountry?: string
  customerShippingCountry?: string
  merchantCoversAllFees?: boolean
  hideIfNotEligible?: boolean
  monochrome?: boolean
  suggestedPaymentPlan?: number | number[]
  cards?: AlmaEligibilityModalProperties['cards']
  hideBorder: boolean
  onModalClose?: (event: MouseEvent | KeyboardEvent) => void
  locale: string
  inline?: boolean
}

@safeCustomElement(PAYMENT_PLANS_TAG)
export class AlmaPaymentPlans extends ShadowDomElement implements AlmaPaymentPlansProperties {
  static override styles = [sharedStyles, plansContentStyles, plansInlineStyles]

  @property({ attribute: false }) purchaseAmount!: number

  @property({ attribute: false }) apiData?: ApiData

  @property({ attribute: false }) configPlans?: ConfigPlan[]

  @property({ attribute: false }) transitionDelay?: number

  @property({ attribute: false }) customerBillingCountry?: string

  @property({ attribute: false }) customerShippingCountry?: string

  @property({ attribute: false }) merchantCoversAllFees?: boolean

  @property({ attribute: false }) hideIfNotEligible?: boolean

  @property({ attribute: false }) monochrome?: boolean

  @property({ attribute: false }) suggestedPaymentPlan?: number | number[]

  @property({ attribute: false }) cards?: AlmaEligibilityModalProperties['cards']

  @property({ attribute: false }) hideBorder = false

  @property({ attribute: false }) onModalClose?: AlmaPaymentPlansProperties['onModalClose']

  @property({ attribute: false }) locale: string = Locale.en

  // One line instead of the badge.
  @property({ attribute: false }) inline = false

  @state() private isOpen = false

  private readonly eligibility = new EligibilityController(this)

  private readonly cycling = new PlanCyclingController(this, () => ({
    iterateValues: this.eligiblePlanKeys,
    transitionDelay: this.realTransitionTime,
    endless: this.inline && !isTouchScreen(),
  }))

  private readonly announcer = new AnnounceController(this)

  private readonly inlinePlan = createRef<HTMLButtonElement>()

  private readonly animationInstructions = new AnimationInstructionsController(this, () => ({
    status: this.eligibility.status,
    hasUserInteracted: this.cycling.hasChosen,
    eligiblePlansCount: this.eligiblePlans.length,
    transitionDelay: this.transitionDelay,
    intl: this.intl,
  }))

  private previousStatus: StatusResponse | undefined

  private planListsCache: { plans: EligibilityPlanToDisplay[]; lists: PlanLists } | undefined

  // The current plan, status and locale of the last announcement.
  private announced: string | undefined

  // A locale that Intl rejects, such as `fr_FR` or null, shows nothing.
  private get hasValidLocale(): boolean {
    return isValidLocale(this.locale)
  }

  // English for an invalid locale, so createIntl adds no warning to the one of render().
  private get intl(): IntlShape {
    return createIntl(this.hasValidLocale ? this.locale : Locale.en)
  }

  // Recomputed only when the eligibility controller gives new plans.
  private get planLists(): PlanLists {
    const { plans } = this.eligibility
    if (this.planListsCache?.plans !== plans) {
      // filterEligibility hides the plans that are ineligible for another reason than the amount.
      const plansToDisplay = plans.filter((plan) => !plan.hidden)
      this.planListsCache = {
        plans,
        lists: {
          eligiblePlans: filterEligiblePlans(plans),
          plansToDisplay,
          eligiblePlanKeys: plansToDisplay.reduce<number[]>(
            (keys, plan, index) => (plan.eligible ? [...keys, index] : keys),
            [],
          ),
        },
      }
    }
    return this.planListsCache.lists
  }

  private get eligiblePlans(): EligibilityPlanToDisplay[] {
    return this.planLists.eligiblePlans
  }

  private get plansToDisplay(): EligibilityPlanToDisplay[] {
    return this.planLists.plansToDisplay
  }

  private get eligiblePlanKeys(): number[] {
    return this.planLists.eligiblePlanKeys
  }

  // The modal and the inline show eligible plans only: the first one when the cycle sits on another.
  private get currentEligibleIndex(): number {
    return Math.max(this.eligiblePlanKeys.indexOf(this.cycling.current), 0)
  }

  // A suggested plan without a delay turns cycling off.
  private get realTransitionTime(): number {
    if (this.suggestedPaymentPlan !== undefined && !this.transitionDelay) {
      return -1
    }
    return this.transitionDelay ?? DEFAULT_TRANSITION_TIME
  }

  override connectedCallback(): void {
    loadFonts()
    super.connectedCallback()
  }

  // Two effects, in this order. Each runs after the render and causes another one,
  // which restarts the cycling countdown.
  protected override updated(): void {
    // Lit still updates a removed host, such as when the response comes after the merchant emptied
    // the container. The effects wait for the reconnect, which updates the host again.
    if (!this.isConnected) return
    this.announceCurrentPlan()
    this.applySuggestedPlan()
  }

  // Runs when the current plan, the locale or the status changes.
  private announceCurrentPlan(): void {
    const { status } = this.eligibility
    const { current } = this.cycling
    const key = `${current}|${status}|${this.locale}`
    if (key === this.announced) return
    this.announced = key
    if (!this.hasValidLocale) return
    // After its first round, the inline rotates without a word: only the shopper's choices speak.
    if (this.cycling.isPastFirstRound && !this.cycling.hasChosen) return
    const plan = this.inline
      ? this.eligiblePlans[this.currentEligibleIndex]
      : this.plansToDisplay[current]
    if (!plan || status !== StatusResponse.SUCCESS) return
    const intl = this.intl
    this.announcer.announce(
      intl.formatMessage(paymentPlansMessages.planSelectionChanged, {
        planDescription: getPlanDescription(plan, intl),
      }),
      ANNOUNCE_DURATION_MS,
    )
  }

  // Runs when the status changes. The first render of the plans shows, and announces,
  // the plan that the cycle starts on, before the suggested plan replaces it.
  private applySuggestedPlan(): void {
    const { status } = this.eligibility
    if (status === this.previousStatus) return
    this.previousStatus = status
    if (status !== StatusResponse.SUCCESS || this.suggestedPaymentPlan === undefined) return
    this.cycling.startAt(
      getIndexOfActivePlan({
        eligibilityPlans: this.plansToDisplay,
        suggestedPaymentPlan: this.suggestedPaymentPlan ?? 0,
      }),
    )
  }

  protected override render(): TemplateResult | typeof nothing {
    if (!this.hasValidLocale) {
      warnOnce(`The widget shows nothing: "${this.locale}" is not a valid locale.`)
      return nothing
    }
    const { intl } = this
    const { status } = this.eligibility
    if (status === StatusResponse.PENDING) {
      return this.inline ? plansInlineLoadingTemplate() : plansLoadingTemplate()
    }
    const { eligiblePlans, plansToDisplay } = this
    if (
      (this.hideIfNotEligible && eligiblePlans.length === 0) ||
      plansToDisplay.length === 0 ||
      status === StatusResponse.FAILED
    ) {
      return nothing
    }
    const content = this.inline ? this.renderInline(intl) : this.renderBadge(intl)
    return html`${content}${this.renderModal()}`
  }

  // On the widget's plans, so the modal sends no request. Lit sets the properties before the
  // element connects, which opens it on the current plan.
  private renderModal(): TemplateResult | typeof nothing {
    if (!this.isOpen) return nothing
    return html`<alma-eligibility-modal
      .plans=${this.eligiblePlans}
      .initialPlanIndex=${this.currentEligibleIndex}
      .cards=${this.cards}
      .locale=${this.locale}
      .onClose=${this.handleModalClose}
      .onDismiss=${this.handleModalDismiss}
    ></alma-eligibility-modal>`
  }

  private renderBadge(intl: IntlShape): TemplateResult {
    const { eligiblePlans, plansToDisplay } = this
    const { current, isRoundEnd } = this.cycling
    const currentPlan: EligibilityPlanToDisplay | undefined = plansToDisplay[current]
    return plansContentTemplate(
      {
        plans: plansToDisplay,
        current,
        monochrome: this.monochrome,
        hideBorder: this.hideBorder,
        transition: isRoundEnd ? 'fade' : 'slide',
        info: this.renderInfo(currentPlan, intl),
        announceText: this.announcer.text,
        canOpenModal: eligiblePlans.length > 0,
        onOpenModal: this.handleOpenModal,
        onPlansEnter: this.handlePlansEnter,
        onPlanChange: this.handlePlanChange,
      },
      intl,
    )
  }

  // Nothing when no plan is eligible and none gives an amount to show.
  private renderInline(intl: IntlShape): TemplateResult | typeof nothing {
    const { eligiblePlans } = this
    const ineligibleAmount =
      eligiblePlans.length > 0
        ? undefined
        : getIneligibleAmount(this.plansToDisplay, this.purchaseAmount)
    if (eligiblePlans.length === 0 && !ineligibleAmount) return nothing
    const { previous, stepCount } = this.cycling
    const previousIndex = previous === undefined ? -1 : this.eligiblePlanKeys.indexOf(previous)
    return plansInlineTemplate(
      {
        plans: eligiblePlans,
        current: this.currentEligibleIndex,
        previous: previousIndex < 0 ? undefined : previousIndex,
        step: stepCount,
        monochrome: this.monochrome,
        hideBorder: this.hideBorder,
        announceText: this.announcer.text,
        ineligibleAmount,
        planRef: this.inlinePlan,
        onOpenModal: this.handleOpenModal,
        onLineEnter: this.handlePlansEnter,
        onPlanChange: this.handleInlinePlanChange,
      },
      intl,
    )
  }

  // The template throws, such as for an eligible plan without payment_plan. The error says why.
  private renderInfo(
    plan: EligibilityPlanToDisplay | undefined,
    intl: IntlShape,
  ): TemplateResult | typeof nothing {
    if (!plan) return nothing
    try {
      return paymentPlanInfoTextTemplate({ plan, intl })
    } catch (error) {
      warnOnce('The payment information could not be shown.', error)
      return nothing
    }
  }

  private openModal(): void {
    this.isOpen = true
  }

  // State first: the modal closes even if the callback throws.
  private closeModal(event: ModalCloseEvent): void {
    this.isOpen = false
    this.onModalClose?.(event)
  }

  private readonly handleModalClose = (event: ModalCloseEvent): void => {
    this.closeModal(event)
  }

  // Closed by a disconnect or closeModalOf(), or refused. It stays closed when the host comes back.
  private readonly handleModalDismiss = (): void => {
    this.isOpen = false
  }

  // The clicks the badge acts on end here: a clickable card around it doesn't react, and a link
  // around it doesn't open. The round stops too: a tap doesn't stop it on its way, and the plans
  // would move behind the modal.
  private readonly handleOpenModal = (event: MouseEvent): void => {
    event.stopPropagation()
    event.preventDefault()
    this.cycling.choose(this.cycling.current)
    this.openModal()
  }

  // The selector sends nothing for the current plan, so the round stops here too.
  private readonly handlePlansEnter = (): void => {
    this.cycling.choose(this.cycling.current)
  }

  // A click is stopped like the link's. A greyed plan shows why it's greyed, and the modal only
  // shows eligible plans.
  private readonly handlePlanChange = (
    index: number,
    reason: PlanSelectorChangeReason,
    event: Event,
  ): void => {
    this.cycling.choose(index)
    if (reason !== 'activate') return
    event.stopPropagation()
    event.preventDefault()
    if (this.plansToDisplay[index]?.eligible) this.openModal()
  }

  // The inline's index counts eligible plans only.
  private readonly handleInlinePlanChange = (
    index: number,
    reason: PlansInlineChangeReason,
    event: Event,
  ): void => {
    const key = this.eligiblePlanKeys[index]
    if (key === undefined) return
    if (reason === 'activate') {
      this.handlePlanChange(key, reason, event)
      return
    }
    this.cycling.choose(key)
    void this.keepInlinePlanFocused()
  }

  // Lit builds a new button when the next plan's sentence puts it elsewhere, as a translation may.
  private async keepInlinePlanFocused(): Promise<void> {
    await this.updateComplete
    this.inlinePlan.value?.focus()
  }
}

// Dev builds only. The second render after an announcement is on purpose: see updated().
AlmaPaymentPlans.disableWarning?.('change-in-update')

declare global {
  interface HTMLElementTagNameMap {
    [PAYMENT_PLANS_TAG]: AlmaPaymentPlans
  }
}
