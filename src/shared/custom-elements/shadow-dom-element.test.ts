import { html } from 'lit'
import { property } from 'lit/decorators.js'
import type { MockInstance } from 'vitest'

import { resetWarnOnce } from '@/lib/errors'
import { ShadowDomElement } from '@/shared/custom-elements/shadow-dom-element'

class TestShadowDomElement extends ShadowDomElement {
  @property() label = 'inside'

  renderCount = 0

  protected override render() {
    this.renderCount += 1
    return html`<p>${this.label}</p>`
  }
}
customElements.define('test-shadow-dom-element', TestShadowDomElement)

class ThrowingShadowDomElement extends ShadowDomElement {
  @property({ attribute: false }) failure: unknown = new Error('broken template')

  protected override render() {
    if (this.failure !== undefined) {
      throw this.failure
    }
    return html`<p>fixed</p>`
  }
}
customElements.define('test-throwing-shadow-dom-element', ThrowingShadowDomElement)

const appendElement = (): TestShadowDomElement => {
  const element = document.createElement('test-shadow-dom-element') as TestShadowDomElement
  document.body.append(element)
  return element
}

const createThrowingElement = (failure: unknown): ThrowingShadowDomElement => {
  const element = document.createElement(
    'test-throwing-shadow-dom-element',
  ) as ThrowingShadowDomElement
  element.failure = failure
  return element
}

describe('ShadowDomElement', () => {
  afterEach(() => {
    resetWarnOnce()
  })

  const paragraph = (element: Element) => element.shadowRoot?.querySelector('p')

  it('should render into an open shadow root as soon as it is appended', () => {
    const element = appendElement()

    expect(element.shadowRoot?.mode).toBe('open')
    expect(paragraph(element)).toHaveTextContent('inside')
    expect(element.querySelector('p')).toBeNull()
  })

  it('should set display: contents through the CSSOM, without a style attribute write', () => {
    const setAttribute = vi.spyOn(Element.prototype, 'setAttribute')

    const element = appendElement()

    expect(element.style.display).toBe('contents')
    expect(setAttribute).not.toHaveBeenCalledWith('style', expect.anything())
  })

  it('should call render() once for the first update', async () => {
    const element = appendElement()
    await element.updateComplete

    expect(element.renderCount).toBe(1)
  })

  it('should render again after a property change', async () => {
    const element = appendElement()

    element.label = 'second'
    await element.updateComplete

    expect(paragraph(element)).toHaveTextContent('second')
  })

  it('should keep display: contents when it is removed and appended again', async () => {
    const element = appendElement()
    await element.updateComplete

    expect(() => {
      element.remove()
      document.body.append(element)
    }).not.toThrow()
    expect(element.style.display).toBe('contents')
    expect(element.renderCount).toBe(1)
  })

  describe('when render() throws', () => {
    const message = '[Alma widgets] <test-throwing-shadow-dom-element> could not render.'
    let warn: MockInstance<typeof console.warn>

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    })

    it.each([
      ['an error', new Error('broken template')],
      ['a value that cannot become a string', Object.create(null) as unknown],
    ])('should warn with %s instead of throwing on the first render', (_, failure) => {
      const element = createThrowingElement(failure)

      expect(() => document.body.append(element)).not.toThrow()
      expect(warn).toHaveBeenCalledWith(message, failure)
    })

    it('should not throw when it is appended again after a failed render', () => {
      const element = createThrowingElement(new Error('broken template'))
      document.body.append(element)

      expect(() => {
        element.remove()
        document.body.append(element)
      }).not.toThrow()
    })

    it('should try to render again when it is appended again after a failed render', () => {
      const element = createThrowingElement(new Error('broken template'))
      document.body.append(element)
      element.remove()

      element.failure = undefined
      document.body.append(element)

      expect(paragraph(element)).toHaveTextContent('fixed')
    })

    it('should render again once the failure is gone', async () => {
      const element = createThrowingElement(new Error('broken template'))
      document.body.append(element)

      element.failure = undefined
      await element.updateComplete

      expect(paragraph(element)).toHaveTextContent('fixed')
    })

    it('should warn instead of rejecting when a later render throws', async () => {
      const element = createThrowingElement(undefined)
      document.body.append(element)
      const failure = new Error('broken later')

      element.failure = failure

      await expect(element.updateComplete).resolves.toBe(true)
      expect(warn).toHaveBeenCalledWith(message, failure)
    })
  })
})
