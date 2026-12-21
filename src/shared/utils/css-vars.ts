import { noChange } from 'lit'
import {
  Directive,
  directive,
  type DirectiveParameters,
  type ElementPart,
  type PartInfo,
  PartType,
} from 'lit/directive.js'

export type CssVars = Record<`--alma-${string}`, string | number>

// styleMap writes the style attribute on its first render, which a strict style-src policy
// blocks. A CSSOM write isn't blocked.
class CssVarsDirective extends Directive {
  constructor(partInfo: PartInfo) {
    super(partInfo)
    if (partInfo.type !== PartType.ELEMENT) {
      throw new Error('cssVars goes on an element, as in <div ${cssVars({...})}>')
    }
  }

  render(_vars: CssVars) {
    return noChange
  }

  override update(part: ElementPart, [vars]: DirectiveParameters<this>) {
    const { style } = part.element as HTMLElement
    for (const [name, value] of Object.entries(vars)) {
      style.setProperty(name, String(value))
    }
    return noChange
  }
}

// Sets `--alma-*` custom properties on the element, for values that only the template knows.
export const cssVars = directive(CssVarsDirective)
