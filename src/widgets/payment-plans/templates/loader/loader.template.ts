import { html, type TemplateResult } from 'lit'
import { classMap } from 'lit/directives/class-map.js'

import { withClassName } from '@/shared/utils/class-name'

export interface LoaderParams {
  className?: string
}

export const loaderTemplate = ({ className }: LoaderParams = {}): TemplateResult =>
  html`<div class=${classMap(withClassName('loading-indicator', className))} data-testid="loader">
    <div class="line-1"></div>
    <div class="line-2"></div>
  </div>`
