import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import { formatRichText, type RichText } from '@/shared/i18n/rich-text'
import noEligiblePlanCss from '@/widgets/eligibility-modal/templates/no-eligible-plan/no-eligible-plan.css?inline'
import { noEligiblePlanMessages } from '@/widgets/eligibility-modal/templates/no-eligible-plan/no-eligible-plan.messages'
import { formatPrice } from '@/widgets/eligibility-modal/utils/format'

export const noEligiblePlanStyles: CSSResult = unsafeCSS(noEligiblePlanCss)

// A union on `failed`, so a failed request can't come with an amount.
export type NoEligiblePlanReason =
  | { failed: true }
  // In cents: the smallest minimum above the cart, when a plan has one.
  | { failed?: false; minAmount?: number }

export interface NoEligiblePlanParams {
  reason: NoEligiblePlanReason
  intl: IntlShape
}

const strong = (chunks: RichText) => html`<strong>${chunks}</strong>`

// The mockup's 3D cross only exists as a PNG, so this is the Design System's CloseCircleIcon.
const crossIcon = html`<svg
  class="no-eligible-plan-icon"
  width="80"
  height="80"
  viewBox="0 0 24 24"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  aria-hidden="true"
  focusable="false"
>
  <path
    fill-rule="evenodd"
    clip-rule="evenodd"
    d="M12 2.25C6.61522 2.25 2.25 6.61522 2.25 12C2.25 17.3848 6.61522 21.75 12 21.75C17.3848 21.75 21.75 17.3848 21.75 12C21.75 6.61522 17.3848 2.25 12 2.25ZM10.2803 9.21967C9.98744 8.92678 9.51256 8.92678 9.21967 9.21967C8.92678 9.51256 8.92678 9.98744 9.21967 10.2803L10.9393 12L9.21967 13.7197C8.92678 14.0126 8.92678 14.4874 9.21967 14.7803C9.51256 15.0732 9.98744 15.0732 10.2803 14.7803L12 13.0607L13.7197 14.7803C14.0126 15.0732 14.4874 15.0732 14.7803 14.7803C15.0732 14.4874 15.0732 14.0126 14.7803 13.7197L13.0607 12L14.7803 10.2803C15.0732 9.98744 15.0732 9.51256 14.7803 9.21967C14.4874 8.92678 14.0126 8.92678 13.7197 9.21967L12 10.9393L10.2803 9.21967Z"
    fill="var(--alma-icon-alma)"
  />
</svg>`

const textOf = ({ reason, intl }: NoEligiblePlanParams): RichText | string => {
  if (reason.failed) return intl.formatMessage(noEligiblePlanMessages.failed)
  const { minAmount } = reason
  if (minAmount === undefined) {
    return formatRichText(intl, noEligiblePlanMessages.other, { strong })
  }
  return formatRichText(intl, noEligiblePlanMessages.minAmount, {
    minAmount: formatPrice(intl, minAmount),
    strong,
  })
}

// Replaces the plans and the schedule when there is none to show. The modal has no footer then.
export const noEligiblePlanTemplate = (params: NoEligiblePlanParams): TemplateResult =>
  html`<div class="no-eligible-plan">
    ${crossIcon}
    <p class="no-eligible-plan-text" role="alert">${textOf(params)}</p>
  </div>`
