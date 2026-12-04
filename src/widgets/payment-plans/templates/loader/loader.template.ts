import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'

import { withClassName } from '@/shared/utils/class-name'
import loaderCss from '@/widgets/payment-plans/templates/loader/loader.css?inline'

export const loaderStyles: CSSResult = unsafeCSS(loaderCss)

export interface LoaderParams {
  className?: string
}

export const loaderTemplate = ({ className }: LoaderParams = {}): TemplateResult =>
  html`<div class=${classMap(withClassName('loading-indicator', className))} data-testid="loader">
    <div class="line-1"></div>
    <div class="line-2"></div>
  </div>`
