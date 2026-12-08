import { type CSSResult, html, nothing, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'
import { ifDefined } from 'lit/directives/if-defined.js'
import { repeat } from 'lit/directives/repeat.js'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { isP1X, isPayLaterInDays, isPayLaterInMonths } from '@/domain/utils/plan-kind'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import planSelectorCss from '@/shared/templates/plan-selector/plan-selector.css?inline'
import { planSelectorMessages } from '@/shared/templates/plan-selector/plan-selector.messages'

export const planSelectorStyles: CSSResult = unsafeCSS(planSelectorCss)

// The badge is a listbox at 75 % of the modal's size. The modal is a group of toggle buttons.
export type PlanSelectorVariant = 'badge' | 'modal'

export type PlanSelectorTransition = 'slide' | 'fade'

export interface PlanSelectorParams {
  plans: EligibilityPlanToDisplay[]
  current: number
  variant: PlanSelectorVariant
  // Names the badge's listbox, or the hidden heading above the modal's group.
  label: string
  // What a screen reader reads for a plan. Each widget words it.
  getAriaLabel: (plan: EligibilityPlanToDisplay, shortName: string) => string
  describedBy?: string
  // The modal's skip link targets it.
  id?: string
  // Arrows, Home and End. An async host returns `updateComplete`, so focus moves after the render.
  // Must not reject.
  onSelect: (index: number) => void | Promise<unknown>
  // Every click, ineligible plans included: the badge stops them.
  onClick: (event: MouseEvent, index: number) => void
  // Mouse enter and touch start of every plan, ineligible ones included.
  // Focus of eligible plans only, so a disabled plan never reacts to the keyboard.
  onHover?: (index: number) => void
  // Mouse leave, blur and touch end.
  onLeave?: () => void
  // The end of the badge's round fades. Keep it until `current` changes again, or the fade stops.
  transition?: PlanSelectorTransition
}

const NAVIGATION_KEYS = ['ArrowLeft', 'ArrowRight', 'Home', 'End']

// The CSS places the indicator for up to 12 plans.
const MAX_SLIDING_PLANS = 12

// Checks the deferred days before the months, as master does.
const getPlanShortName = (plan: EligibilityPlanToDisplay, intl: IntlShape): string => {
  // Not translated, like the Nx names.
  if (isP1X(plan)) {
    return 'P1X'
  }
  if (isPayLaterInDays(plan)) {
    return intl.formatMessage(planSelectorMessages.dayAbbreviation, {
      deferredDays: `+${plan.deferred_days}`,
    })
  }
  if (isPayLaterInMonths(plan)) {
    return intl.formatMessage(planSelectorMessages.monthAbbreviation, {
      deferredMonths: `+${plan.deferred_months}`,
    })
  }
  return `${plan.installments_count}x`
}

// No wrap: undefined past either end. Ineligible plans are skipped.
const getKeyTarget = (
  key: string,
  index: number,
  plans: EligibilityPlanToDisplay[],
): number | undefined => {
  const eligible = plans.flatMap((plan, planIndex) => (plan.eligible ? [planIndex] : []))
  const position = eligible.indexOf(index)
  const targets: Record<string, number | undefined> = {
    ArrowLeft: eligible[position - 1],
    ArrowRight: eligible[position + 1],
    Home: eligible[0],
    End: eligible[eligible.length - 1],
  }
  return targets[key]
}

const planKey = (plan: EligibilityPlanToDisplay) =>
  `p${plan.installments_count}x-d+${plan.deferred_days}-m+${plan.deferred_months}`

export const planSelectorTemplate = (
  params: PlanSelectorParams,
  intl: IntlShape,
): TemplateResult => {
  const { plans, current, variant, label, getAriaLabel, describedBy, id } = params
  const { onSelect, onClick, onHover, onLeave, transition = 'slide' } = params
  const isBadge = variant === 'badge'
  const slides = plans.length <= MAX_SLIDING_PLANS

  const handleKeyDown = async (event: KeyboardEvent, index: number) => {
    if (!NAVIGATION_KEYS.includes(event.key) || !plans[index]?.eligible) {
      return
    }
    event.preventDefault()
    const target = getKeyTarget(event.key, index, plans)
    if (target === undefined) {
      return
    }
    const track = (event.currentTarget as HTMLElement).parentElement
    await onSelect(target)
    // The modal keeps the focus when the plan doesn't change, as it always has.
    if (isBadge || target !== current) {
      track?.querySelectorAll('button')[target]?.focus()
    }
  }

  const planTemplate = (plan: EligibilityPlanToDisplay, index: number) => {
    const isSelected = index === current
    const { eligible } = plan
    const shortName = getPlanShortName(plan, intl)
    const classes = classMap({
      plan: true,
      selected: isSelected,
      selectable: eligible && !isSelected,
      'not-eligible': !eligible,
    })
    // The badge marks every option. The modal only marks what differs from a plain button.
    const ariaDisabled = isBadge || !eligible ? String(!eligible) : undefined
    const eligibleTabIndex = isBadge ? '0' : undefined
    const hover = onHover ? () => onHover(index) : nothing
    const leave = onLeave ?? nothing
    // No whitespace around the name, which Prettier would add: the button's textContent is the name.
    // prettier-ignore
    return html`<button
      type="button"
      class=${classes}
      role=${ifDefined(isBadge ? 'option' : undefined)}
      aria-selected=${ifDefined(isBadge ? String(isSelected) : undefined)}
      aria-pressed=${ifDefined(isBadge ? undefined : String(isSelected))}
      aria-current=${ifDefined(!isBadge && isSelected ? 'true' : undefined)}
      aria-disabled=${ifDefined(ariaDisabled)}
      tabindex=${ifDefined(eligible ? eligibleTabIndex : '-1')}
      aria-label=${getAriaLabel(plan, shortName)}
      aria-describedby=${ifDefined(describedBy)}
      @mouseenter=${hover}
      @touchstart=${hover}
      @focus=${eligible ? hover : nothing}
      @mouseleave=${leave}
      @blur=${leave}
      @touchend=${leave}
      @keydown=${(event: KeyboardEvent) => handleKeyDown(event, index)}
      @click=${(event: MouseEvent) => onClick(event, index)}
    >${shortName}</button>`
  }

  const trackClasses = classMap({
    'plan-selector': true,
    [variant]: true,
    [`count-${plans.length}`]: slides,
    [`at-${current}`]: slides,
    fade: slides && transition === 'fade',
    'many-plans': !slides,
  })
  // The white pill under the selected plan, which slides from one plan to the next.
  // Past 12 plans, the selected plan takes its look instead.
  const indicator = slides ? html`<span class="indicator" aria-hidden="true"></span>` : nothing
  const content = html`${indicator}${repeat(plans, planKey, planTemplate)}`

  if (isBadge) {
    return html`<div id=${ifDefined(id)} class=${trackClasses} role="listbox" aria-label=${label}>
      ${content}
    </div>`
  }
  return html`<div>
    <div id="payment-plans-title" class="sr-only" role="heading" aria-level="2">${label}</div>
    <div
      id=${ifDefined(id)}
      class=${trackClasses}
      role="group"
      aria-labelledby="payment-plans-title"
    >
      ${content}
    </div>
  </div>`
}
