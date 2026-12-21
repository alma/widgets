import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'

import { priceFromCents } from '@/lib/price'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import { formatRichText, type RichText } from '@/shared/i18n/rich-text'
import { withSvgId } from '@/shared/utils/svg-id'
import noEligiblePlanCss from '@/widgets/eligibility-modal/templates/no-eligible-plan/no-eligible-plan.css?inline'
import { noEligiblePlanMessages } from '@/widgets/eligibility-modal/templates/no-eligible-plan/no-eligible-plan.messages'

export const noEligiblePlanStyles: CSSResult = unsafeCSS(noEligiblePlanCss)

// A union on `failed`, so a failed request can't come with an amount.
export type NoEligiblePlanReason =
  | { failed: true }
  // In cents: the smallest minimum above the cart, when a plan has one.
  | { failed?: false; minAmount?: number }

export type NoEligiblePlanParams = NoEligiblePlanReason & { intl: IntlShape }

const strong = (chunks: RichText) => html`<strong>${chunks}</strong>`

// A flat drawing of the mockup's 3D cross, which only exists as a PNG.
const crossIllustration = html`${withSvgId(
  'alma-no-plan-cross',
  (id) =>
    html`<svg
      class="cross-illustration"
      width="130"
      height="130"
      viewBox="0 0 130 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient
          id="${id}-tile"
          x1="20"
          y1="14"
          x2="110"
          y2="114"
          gradientUnits="userSpaceOnUse"
        >
          <stop stop-color="var(--alma-surface-white)" />
          <stop offset="1" stop-color="#e8e4e2" />
        </linearGradient>
        <linearGradient
          id="${id}-bar"
          x1="40"
          y1="38"
          x2="90"
          y2="92"
          gradientUnits="userSpaceOnUse"
        >
          <stop stop-color="#e84a4a" />
          <stop offset="1" stop-color="var(--alma-red)" />
        </linearGradient>
        <filter
          id="${id}-tile-shadow"
          x="0"
          y="0"
          width="130"
          height="130"
          filterUnits="userSpaceOnUse"
        >
          <feDropShadow dy="6" stdDeviation="6" flood-color="#130a07" flood-opacity="0.12" />
        </filter>
        <filter
          id="${id}-bar-shadow"
          x="0"
          y="0"
          width="130"
          height="130"
          filterUnits="userSpaceOnUse"
        >
          <feDropShadow dy="2" stdDeviation="1.5" flood-color="#7a0f0f" flood-opacity="0.3" />
        </filter>
      </defs>
      <rect
        x="15"
        y="11"
        width="100"
        height="100"
        rx="22"
        fill="url(#${id}-tile)"
        filter="url(#${id}-tile-shadow)"
      />
      <rect
        x="15.75"
        y="11.75"
        width="98.5"
        height="98.5"
        rx="21.25"
        stroke="var(--alma-surface-white)"
        stroke-opacity="0.9"
        stroke-width="1.5"
      />
      <path
        d="M44 40 86 82M86 40 44 82"
        stroke="url(#${id}-bar)"
        stroke-width="17"
        stroke-linecap="round"
        filter="url(#${id}-bar-shadow)"
      />
    </svg>`,
)}`

const textOf = (params: NoEligiblePlanParams): RichText | string => {
  const { intl } = params
  if (params.failed) return intl.formatMessage(noEligiblePlanMessages.failed)
  const { minAmount } = params
  if (minAmount === undefined) {
    return formatRichText(intl, noEligiblePlanMessages.other, { strong })
  }
  return formatRichText(intl, noEligiblePlanMessages.minAmount, {
    minAmount: intl.formatNumber(priceFromCents(minAmount), { style: 'currency', currency: 'EUR' }),
    strong,
  })
}

// Replaces the plans and the schedule when there is none to show. The modal has no footer then.
export const noEligiblePlanTemplate = (params: NoEligiblePlanParams): TemplateResult =>
  html`<div class="no-eligible-plan">
    ${crossIllustration}
    <p class="no-eligible-plan-text" role="alert">${textOf(params)}</p>
  </div>`
