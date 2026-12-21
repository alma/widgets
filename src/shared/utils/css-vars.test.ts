import { html, render } from 'lit'

import { cssVars, type CssVars } from '@/shared/utils/css-vars'
import { renderTemplate } from '@/test/utils/render-template'

const track = (vars: CssVars) => html`<div ${cssVars(vars)}></div>`

const trackElement = (container: Element) => container.querySelector('div') as HTMLElement

describe('cssVars', () => {
  it('should set each custom property on the element', () => {
    const container = renderTemplate(track({ '--alma-plan-count': 3, '--alma-plan-at': '1' }))

    const { style } = trackElement(container)
    expect(style.getPropertyValue('--alma-plan-count')).toBe('3')
    expect(style.getPropertyValue('--alma-plan-at')).toBe('1')
  })

  it('should update a custom property on re-render', () => {
    const container = renderTemplate(track({ '--alma-plan-at': 0 }))

    render(track({ '--alma-plan-at': 2 }), container)

    expect(trackElement(container).style.getPropertyValue('--alma-plan-at')).toBe('2')
  })

  // A strict style-src policy blocks the attribute, not the CSSOM.
  it('should never write the style attribute', () => {
    const setAttribute = vi.spyOn(Element.prototype, 'setAttribute')

    const container = renderTemplate(track({ '--alma-plan-at': 0 }))
    render(track({ '--alma-plan-at': 1 }), container)

    expect(setAttribute).not.toHaveBeenCalledWith('style', expect.anything())
  })

  it('should throw when bound to an attribute', () => {
    expect(() =>
      renderTemplate(html`<div style=${cssVars({ '--alma-plan-at': 0 })}></div>`),
    ).toThrow('cssVars goes on an element')
  })
})
