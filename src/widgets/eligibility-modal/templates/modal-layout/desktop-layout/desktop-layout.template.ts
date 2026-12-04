import { type CSSResultGroup, html, nothing, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'

import type { IntlShape } from '@/shared/i18n/i18n.types'
import { almaLogoTemplate } from '@/shared/templates/alma-logo/alma-logo.template'
import STATIC_CUSTOMISATION_CLASSES from '@/widgets/eligibility-modal/eligibility-modal.const'
import {
  cardsStyles,
  cardsTemplate,
} from '@/widgets/eligibility-modal/templates/modal-layout/cards/cards.template'
import type { Card } from '@/widgets/eligibility-modal/templates/modal-layout/cards/cards.types'
import desktopLayoutCss from '@/widgets/eligibility-modal/templates/modal-layout/desktop-layout/desktop-layout.css?inline'
import {
  infoStyles,
  infoTemplate,
} from '@/widgets/eligibility-modal/templates/modal-layout/info/info.template'
import {
  titleStyles,
  titleTemplate,
} from '@/widgets/eligibility-modal/templates/modal-layout/title/title.template'

export const desktopLayoutStyles: CSSResultGroup = [
  titleStyles,
  infoStyles,
  cardsStyles,
  unsafeCSS(desktopLayoutCss),
]

export interface DesktopLayoutParams {
  isCurrentPlanP1X: boolean
  isSomePlanDeferred: boolean
  cards?: Card[]
  children?: unknown
  intl: IntlShape
}

export const desktopLayoutTemplate = ({
  isCurrentPlanP1X,
  isSomePlanDeferred,
  cards,
  children,
  intl,
}: DesktopLayoutParams): TemplateResult => {
  const containerClasses = classMap({
    'desktop-layout': true,
    [STATIC_CUSTOMISATION_CLASSES.desktopModal]: true,
  })
  const leftClasses = classMap({
    block: true,
    left: true,
    [STATIC_CUSTOMISATION_CLASSES.leftSide]: true,
  })
  const rightClasses = classMap({
    block: true,
    [STATIC_CUSTOMISATION_CLASSES.rightSide]: true,
  })
  return html`<div
    class=${containerClasses}
    data-testid="modal-container"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-title"
  >
    <div class=${leftClasses}>
      ${titleTemplate({ isSomePlanDeferred, isCurrentPlanP1X, intl })}
      ${infoTemplate({ id: 'payment-info', isCurrentPlanP1X, intl })}
      ${cards ? cardsTemplate({ cards, intl }) : nothing}
      ${almaLogoTemplate({ className: 'desktop-logo', width: '75' })}
    </div>
    <div class=${rightClasses}>${children}</div>
  </div>`
}
