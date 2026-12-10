import { type CSSResultGroup, html, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'

import {
  skeletonLineStyles,
  skeletonLineTemplate,
} from '@/shared/templates/skeleton-line/skeleton-line.template'
import { withClassName } from '@/shared/utils/class-name'
import loaderCss from '@/widgets/payment-plans/templates/loader/loader.css?inline'

export const loaderStyles: CSSResultGroup = [skeletonLineStyles, unsafeCSS(loaderCss)]

export interface LoaderParams {
  className?: string
  // One line instead of two, as in the inline badge.
  inline?: boolean
}

export const loaderTemplate = ({ className, inline = false }: LoaderParams = {}): TemplateResult =>
  html`<div class=${classMap(withClassName('loading-indicator', className))} data-testid="loader">
    ${skeletonLineTemplate()}
    ${inline ? null : skeletonLineTemplate({ height: 'sm', width: 'short' })}
  </div>`
