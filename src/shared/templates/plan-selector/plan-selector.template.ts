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

export interface PlanSelectorChange {
  // The plan under the white pill.
  selected: number
  // The plan whose text shows: the hovered one, else the selected one.
  shown: number
  // A click, Enter or Space on an eligible plan. The badge opens the modal.
  clicked: boolean
}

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
  // Badge: a mouse hover only changes `shown`, focus and click select. Modal: click and arrows select.
  // An async host returns `updateComplete`, so the modal's focus moves after the render. Must not reject.
  onChange: (change: PlanSelectorChange) => void | Promise<unknown>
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

// No wrap: undefined past either end. Ineligible plans count, so the keyboard reaches their limits.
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
  const { plans, current, variant, label, getAriaLabel, describedBy, id } = params
  const { onChange, transition = 'slide' } = params
  const isBadge = variant === 'badge'
  const slides = plans.length <= MAX_SLIDING_PLANS

  const select = (index: number, clicked = false) =>
    onChange({ selected: index, shown: index, clicked })
  const show = (index: number) => onChange({ selected: current, shown: index, clicked: false })
  const badgeOnly = <T>(handler: T) => (isBadge ? handler : nothing)

  const handleKeyDown = async (event: KeyboardEvent, index: number) => {
    if (!NAVIGATION_KEYS.includes(event.key)) {
      return
    }
    event.preventDefault()
    const target = getKeyTarget(event.key, index, plans.length)
    if (target === undefined) {
      return
    }
    const track = (event.currentTarget as HTMLElement).parentElement
    const focusTarget = () => track?.querySelectorAll('button')[target]?.focus()
    // In the badge, the focus selects.
    if (isBadge) {
      focusTarget()
      return
    }
    await select(target)
    // The modal keeps the focus when the plan doesn't change, as it always has.
    if (target !== current) {
      focusTarget()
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
      tabindex=${ifDefined(isBadge ? '0' : undefined)}
      aria-label=${getAriaLabel(plan, shortName)}
      aria-describedby=${ifDefined(describedBy)}
      @pointerenter=${badgeOnly((event: PointerEvent) => isMouse(event) && show(index))}
      @pointerleave=${badgeOnly((event: PointerEvent) => isMouse(event) && show(current))}
      @focus=${badgeOnly(() => select(index))}
      @keydown=${(event: KeyboardEvent) => handleKeyDown(event, index)}
      @click=${() => select(index, eligible)}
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
