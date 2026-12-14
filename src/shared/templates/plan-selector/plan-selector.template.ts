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

export type PlanSelectorTransition = 'slide' | 'fade'

// What the shopper did. The parent decides what it does.
export type PlanSelectorChangeReason = 'hover' | 'focus' | 'activate'

export interface PlanSelectorParams {
  plans: EligibilityPlanToDisplay[]
  current: number
  // Names the listbox or the group.
  label: string
  describedBy?: string
  // The modal's skip link targets it.
  id?: string
  // One class, which the parent's CSS styles, such as the badge at 75 %.
  className?: string
  // A listbox where hover and focus select, as the badge. Otherwise toggle buttons, as the modal.
  selectionFollowsFocus?: boolean
  // Hover and focus come only with selectionFollowsFocus, and never for the current plan.
  // The event lets the parent stop a click.
  onChange: (index: number, reason: PlanSelectorChangeReason, event: Event) => void
  // The end of the badge's round fades. Keep it until `current` changes again, or the fade stops.
  transition?: PlanSelectorTransition
}

const NAVIGATION_KEYS = ['ArrowLeft', 'ArrowRight', 'Home', 'End']

// The CSS places the indicator for up to 12 plans.
const MAX_SLIDING_PLANS = 12

// The inline's plan button shows the same name.
export const getPlanShortName = (plan: EligibilityPlanToDisplay, intl: IntlShape): string => {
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

// Days before months, as the short name.
const getDeferredTime = (plan: EligibilityPlanToDisplay, intl: IntlShape): string | undefined => {
  if (isPayLaterInDays(plan)) {
    return intl.formatMessage(planSelectorMessages.deferredDays, { days: plan.deferred_days })
  }
  if (isPayLaterInMonths(plan)) {
    return intl.formatMessage(planSelectorMessages.deferredMonths, { months: plan.deferred_months })
  }
  return undefined
}

// Keeps the visible name, for voice control. The inline's plan button reads the same.
export const getPlanOptionLabel = (
  plan: EligibilityPlanToDisplay,
  shortName: string,
  intl: IntlShape,
): string => {
  const deferredTime = getDeferredTime(plan, intl)
  if (deferredTime) {
    return intl.formatMessage(planSelectorMessages.deferredOptionAriaLabel, {
      planName: shortName,
      deferredTime,
    })
  }
  // "P1X" alone doesn't say what the plan does.
  const planDescription = isP1X(plan)
    ? `${shortName}, ${intl.formatMessage(planSelectorMessages.payNow)}`
    : shortName
  return intl.formatMessage(planSelectorMessages.optionAriaLabel, { planDescription })
}

// No wrap: undefined past either end.
const getKeyTarget = (key: string, index: number, count: number): number | undefined => {
  const targets: Record<string, number> = {
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    Home: 0,
    End: count - 1,
  }
  const target = targets[key]
  return target >= 0 && target < count ? target : undefined
}

// Touch has no hover, and iOS takes a first tap that changes the page for a hover.
const isMouse = (event: PointerEvent) => event.pointerType === 'mouse'

const planKey = (plan: EligibilityPlanToDisplay) =>
  `p${plan.installments_count}x-d+${plan.deferred_days}-m+${plan.deferred_months}`

export const planSelectorTemplate = (
  params: PlanSelectorParams,
  intl: IntlShape,
): TemplateResult => {
  const {
    plans,
    current,
    label,
    describedBy,
    id,
    className,
    selectionFollowsFocus = false,
    onChange,
    transition = 'slide',
  } = params
  const slides = plans.length <= MAX_SLIDING_PLANS

  const changeTo = (index: number, reason: PlanSelectorChangeReason, event: Event) =>
    index !== current && onChange(index, reason, event)
  const hoverListener = (index: number) =>
    selectionFollowsFocus
      ? (event: PointerEvent) => isMouse(event) && changeTo(index, 'hover', event)
      : nothing
  const focusListener = (index: number) =>
    selectionFollowsFocus ? (event: FocusEvent) => changeTo(index, 'focus', event) : nothing

  // The keys only move the focus, which selects in a listbox.
  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    if (!NAVIGATION_KEYS.includes(event.key)) {
      return
    }
    event.preventDefault()
    const target = getKeyTarget(event.key, index, plans.length)
    if (target !== undefined) {
      const track = (event.currentTarget as HTMLElement).parentElement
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
    // One Tab stop in a listbox, so tabbing past the badge doesn't select every plan.
    // No whitespace around the name, which Prettier would add: the button's textContent is the name.
    // prettier-ignore
    return html`<button
      type="button"
      class=${classes}
      role=${ifDefined(selectionFollowsFocus ? 'option' : undefined)}
      aria-selected=${ifDefined(selectionFollowsFocus ? String(isSelected) : undefined)}
      aria-pressed=${ifDefined(selectionFollowsFocus ? undefined : String(isSelected))}
      tabindex=${ifDefined(selectionFollowsFocus ? (isSelected ? '0' : '-1') : undefined)}
      aria-label=${getPlanOptionLabel(plan, shortName, intl)}
      aria-describedby=${ifDefined(describedBy)}
      @pointerenter=${hoverListener(index)}
      @focus=${focusListener(index)}
      @keydown=${(event: KeyboardEvent) => handleKeyDown(event, index)}
      @click=${(event: MouseEvent) => onChange(index, 'activate', event)}
    >${shortName}</button>`
  }

  const trackClasses = classMap({
    'plan-selector': true,
    ...(className ? { [className]: true } : {}),
    [`count-${plans.length}`]: slides,
    [`at-${current}`]: slides,
    fade: slides && transition === 'fade',
    'many-plans': !slides,
  })
  // The white pill under the selected plan, which slides from one plan to the next.
  // Past 12 plans, the selected plan takes its look instead.
  const indicator = slides ? html`<span class="indicator" aria-hidden="true"></span>` : nothing
  return html`<div
    id=${ifDefined(id)}
    class=${trackClasses}
    role=${selectionFollowsFocus ? 'listbox' : 'group'}
    aria-orientation=${ifDefined(selectionFollowsFocus ? 'horizontal' : undefined)}
    aria-label=${label}
  >
    ${indicator}${repeat(plans, planKey, planTemplate)}
  </div>`
}
