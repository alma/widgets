import { type CSSResultGroup, html, type TemplateResult, unsafeCSS } from 'lit'

import {
  skeletonLineStyles,
  skeletonLineTemplate,
} from '@/shared/templates/skeleton-line/skeleton-line.template'
import modalSkeletonCss from '@/widgets/eligibility-modal/templates/modal-skeleton/modal-skeleton.css?inline'

export const modalSkeletonStyles: CSSResultGroup = [skeletonLineStyles, unsafeCSS(modalSkeletonCss)]

const SCHEDULE_ROWS = 4

// The plan card while the plans load: a line for the plans, then one per installment.
// Sits in modal-content's .plan-card.
export const modalSkeletonTemplate = (): TemplateResult => {
  const rows = Array.from(
    { length: SCHEDULE_ROWS },
    () => html`<div class="skeleton-row">${skeletonLineTemplate({ height: 'sm' })}</div>`,
  )
  return html`<div class="plan-card" role="status" aria-live="polite" data-testid="loader">
    <div class="skeleton-plans">${skeletonLineTemplate()}</div>
    ${rows}
  </div>`
}
