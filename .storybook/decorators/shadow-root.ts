import type { Decorator } from '@storybook/web-components-vite'
import { adoptStyles, type CSSResultGroup, type CSSResultOrNative, render } from 'lit'

import { sharedStyles } from '@/shared/styles/shared-styles.const'

// Renders a template story in a shadow root with its template's styles, as inside its element.
export const withShadowRoot: Decorator = (story, { parameters }) => {
  const styles = parameters.shadowStyles as CSSResultGroup | undefined
  if (!styles) return story()
  const host = document.createElement('div')
  const root = host.attachShadow({ mode: 'open' })
  adoptStyles(root, ([sharedStyles, styles] as unknown[]).flat(Infinity) as CSSResultOrNative[])
  render(story(), root)
  return host
}
