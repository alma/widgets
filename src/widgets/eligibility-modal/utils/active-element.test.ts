import { html } from 'lit'

import { ShadowDomElement } from '@/shared/custom-elements/shadow-dom-element'
import { deepActiveElement } from '@/widgets/eligibility-modal/utils/active-element'

class InnerHost extends ShadowDomElement {
  protected override render() {
    return html`<button type="button">Pay</button>`
  }
}
customElements.define('test-active-element-inner', InnerHost)

class OuterHost extends ShadowDomElement {
  protected override render() {
    return html`<test-active-element-inner></test-active-element-inner>`
  }
}
customElements.define('test-active-element-outer', OuterHost)

describe('deepActiveElement', () => {
  it('should return the focused element of the document', () => {
    const button = document.createElement('button')
    document.body.append(button)

    button.focus()

    expect(deepActiveElement()).toBe(button)
  })

  it('should return the focused element inside nested shadow roots, not their host', () => {
    const outer = document.createElement('test-active-element-outer')
    document.body.append(outer)
    const inner = outer.shadowRoot!.querySelector('test-active-element-inner')!
    const button = inner.shadowRoot!.querySelector('button')!

    button.focus()

    expect(document.activeElement).toBe(outer)
    expect(deepActiveElement()).toBe(button)
  })

  it('should return the body when nothing has the focus', () => {
    expect(deepActiveElement()).toBe(document.body)
  })
})
