import { type CSSResultGroup, html, nothing, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import { type Ref, ref } from 'lit/directives/ref.js'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import type { IneligibleAmount } from '@/domain/utils/ineligible-amount'
import { isPayLater } from '@/domain/utils/plan-kind'
import { shouldNotifyCustomerOfNoFees } from '@/domain/utils/regulatory-figures'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import { formatRichText } from '@/shared/i18n/rich-text'
import { almaLogoPillTemplate } from '@/shared/templates/alma-logo-pill/alma-logo-pill.template'
import {
  getPlanOptionLabel,
  getPlanShortName,
} from '@/shared/templates/plan-selector/plan-selector.template'
import {
  announcementStyles,
  announcementTemplate,
} from '@/widgets/payment-plans/templates/announcement/announcement.template'
import {
  knowMoreStyles,
  knowMoreTemplate,
} from '@/widgets/payment-plans/templates/know-more/know-more.template'
import {
  loaderStyles,
  loaderTemplate,
} from '@/widgets/payment-plans/templates/loader/loader.template'
import plansInlineCss from '@/widgets/payment-plans/templates/plans-inline/plans-inline.css?inline'
import { plansInlineMessages } from '@/widgets/payment-plans/templates/plans-inline/plans-inline.messages'
import { formatEuros } from '@/widgets/payment-plans/utils/format-euros'

export const plansInlineStyles: CSSResultGroup = [
  loaderStyles,
  knowMoreStyles,
  announcementStyles,
  unsafeCSS(plansInlineCss),
]

// What the shopper did. The parent decides what it does.
export type PlansInlineChangeReason = 'key' | 'activate'

export interface PlansInlineParams {
  // The eligible plans, in the order of the rotation.
  plans: EligibilityPlanToDisplay[]
  current: number
  // The plan that the rotation just left. Its line fades out, then the current one fades in.
  previous?: number
  // Counts the rotation steps. Its parity replays the fade on the same nodes.
  step?: number
  monochrome?: boolean
  hideBorder?: boolean
  fullWidth?: boolean
  announceText: string
  // The sentence when no plan is eligible.
  ineligibleAmount?: IneligibleAmount
  // The plan button, which the parent keeps focused after a key.
  planRef?: Ref<HTMLButtonElement>
  onOpenModal: (event: MouseEvent) => void
  // A hover or a focus anywhere on the line.
  onLineEnter: () => void
  onPlanChange: (index: number, reason: PlansInlineChangeReason, event: Event) => void
}

const NEXT_KEYS = ['ArrowRight', 'ArrowDown']
const PREVIOUS_KEYS = ['ArrowLeft', 'ArrowUp']

// Wraps, unlike the badge, since the rotation does.
const getKeyTarget = (key: string, index: number, count: number): number | undefined => {
  if (NEXT_KEYS.includes(key)) return (index + 1) % count
  if (PREVIOUS_KEYS.includes(key)) return (index - 1 + count) % count
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return undefined
}

// "sans frais" follows the badge's rule, pay later included.
const sentenceMessage = (plan: EligibilityPlanToDisplay) => {
  const noFee = shouldNotifyCustomerOfNoFees(plan)
  if (isPayLater(plan))
    return noFee ? plansInlineMessages.payLaterNoFee : plansInlineMessages.payLater
  return noFee ? plansInlineMessages.noFee : plansInlineMessages.withFees
}

const logoTemplate = ({ monochrome }: PlansInlineParams) =>
  almaLogoPillTemplate({ monochrome: !!monochrome, size: 'sm' })

const planClasses = ({ monochrome }: PlansInlineParams) =>
  classMap({ 'inline-plan': true, monochrome: !!monochrome })

const planButtonTemplate = (params: PlansInlineParams, intl: IntlShape): TemplateResult => {
  const { plans, current, planRef } = params
  const plan = plans[current]
  const shortName = getPlanShortName(plan, intl)
  // No whitespace around the name, which Prettier would add: the button's textContent is the name.
  // prettier-ignore
  return html`<button
    type="button"
    class=${planClasses(params)}
    aria-label=${getPlanOptionLabel(plan, shortName, intl)}
    aria-haspopup="dialog"
    ${ref(planRef)}
  >${shortName}</button>`
}

// The sentence of every plan, hidden, so the line keeps the height of the tallest. The one that
// leaves shows while it fades out.
const ghostSentenceTemplate = (
  plan: EligibilityPlanToDisplay,
  leaving: boolean,
  params: PlansInlineParams,
  intl: IntlShape,
): TemplateResult => {
  // prettier-ignore
  const pill = html`<span class=${planClasses(params)}>${getPlanShortName(plan, intl)}</span>`
  const text = formatRichText(intl, sentenceMessage(plan), {
    plan: pill,
    logo: logoTemplate(params),
  })
  const classes = classMap({ sentence: true, ghost: true, leaving })
  return html`<span class=${classes} aria-hidden="true">${text}</span>`
}

const sentencesTemplate = (params: PlansInlineParams, intl: IntlShape): TemplateResult => {
  const { plans, current, previous, step = 0, planRef, onPlanChange } = params
  const fading = previous !== undefined
  const text = formatRichText(intl, sentenceMessage(plans[current]), {
    plan: planButtonTemplate(params, intl),
    logo: logoTemplate(params),
  })
  const ghosts = plans.map((plan, index) =>
    ghostSentenceTemplate(plan, fading && index === previous, params, intl),
  )
  const classes = classMap({
    sentence: true,
    clickable: true,
    entering: fading,
    'odd-step': fading && step % 2 === 1,
  })
  // The whole sentence opens the modal. The plan button's own clicks and keys bubble up here.
  const handleClick = (event: MouseEvent) => {
    // The modal gives the focus back to what had it, and only the button answers Enter.
    planRef?.value?.focus()
    onPlanChange(current, 'activate', event)
  }
  const handleKeyDown = (event: KeyboardEvent) => {
    const target = getKeyTarget(event.key, current, plans.length)
    if (target === undefined) return
    event.preventDefault()
    if (target !== current) onPlanChange(target, 'key', event)
  }
  // Focusable by a click only. Without a focus first, the browser shows the modal's keyboard ring.
  return html`<div class="sentences">
    ${ghosts}<span class=${classes} tabindex="-1" @click=${handleClick} @keydown=${handleKeyDown}
      >${text}</span
    >
  </div>`
}

const ineligibleText = (limit: IneligibleAmount, logo: TemplateResult, intl: IntlShape) => {
  if ('maxAmount' in limit) {
    return formatRichText(intl, plansInlineMessages.ineligibleGreaterThanMax, {
      logo,
      maxAmount: formatEuros(intl, limit.maxAmount),
    })
  }
  return formatRichText(intl, plansInlineMessages.ineligibleLowerThanMin, {
    logo,
    minAmount: formatEuros(intl, limit.minAmount),
  })
}

const ineligibleSentenceTemplate = (
  limit: IneligibleAmount,
  params: PlansInlineParams,
  intl: IntlShape,
): TemplateResult => {
  const text = ineligibleText(limit, logoTemplate(params), intl)
  return html`<div class="sentences"><span class="sentence">${text}</span></div>`
}

export interface PlansInlineLoadingParams {
  fullWidth?: boolean
}

// The badge's loader on one line. No hideBorder and no alert region, as the badge's.
export const plansInlineLoadingTemplate = ({
  fullWidth,
}: PlansInlineLoadingParams = {}): TemplateResult => {
  const rootClasses = classMap({
    root: true,
    'plans-inline': true,
    pending: true,
    'full-width': !!fullWidth,
  })
  return html`<div class=${rootClasses}>${loaderTemplate({ inline: true })}</div>`
}

// Without an eligible plan, no link and no plan button: the modal would have nothing to show.
export const plansInlineTemplate = (params: PlansInlineParams, intl: IntlShape): TemplateResult => {
  const {
    plans,
    monochrome,
    hideBorder,
    fullWidth,
    announceText,
    ineligibleAmount,
    onOpenModal,
    onLineEnter,
  } = params
  const hasPlans = plans.length > 0
  const rootClasses = classMap({
    root: true,
    'plans-inline': true,
    'hide-border': !!hideBorder,
    'full-width': !!fullWidth,
  })
  const title = intl.formatMessage(plansInlineMessages.sectionTitle)
  let sentences: TemplateResult | typeof nothing = nothing
  if (hasPlans) {
    sentences = sentencesTemplate(params, intl)
  } else if (ineligibleAmount) {
    sentences = ineligibleSentenceTemplate(ineligibleAmount, params, intl)
  }
  const line = html`<div
    class=${rootClasses}
    role="region"
    aria-labelledby="payment-plans-title"
    @focusin=${onLineEnter}
    @pointerenter=${(event: PointerEvent) => event.pointerType === 'mouse' && onLineEnter()}
  >
    <div id="payment-plans-title" class="sr-only" role="heading" aria-level="2">${title}</div>
    ${sentences}${hasPlans ? knowMoreTemplate({ monochrome, onOpenModal }, intl) : nothing}
  </div>`
  // One literal for both would put a text node between them.
  return html`${line}${announcementTemplate({ text: announceText })}`
}
