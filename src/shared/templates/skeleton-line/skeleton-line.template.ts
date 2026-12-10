import { type CSSResult, html, type TemplateResult, unsafeCSS } from 'lit'
import { classMap } from 'lit/directives/class-map.js'

import skeletonLineCss from '@/shared/templates/skeleton-line/skeleton-line.css?inline'
import { withClassName } from '@/shared/utils/class-name'

export const skeletonLineStyles: CSSResult = unsafeCSS(skeletonLineCss)

export interface SkeletonLineParams {
  className?: string
  height?: 'sm' | 'md'
  width?: 'full' | 'short'
}

// Decorative: the page around it says what is loading, so it has no role or name.
export const skeletonLineTemplate = ({
  className,
  height = 'md',
  width = 'full',
}: SkeletonLineParams = {}): TemplateResult =>
  html`<div
    class=${classMap({
      ...withClassName('skeleton-line', className),
      [`skeleton-line-height-${height}`]: true,
      [`skeleton-line-width-${width}`]: width === 'short',
    })}
    data-testid="skeleton-line"
  ></div>`
