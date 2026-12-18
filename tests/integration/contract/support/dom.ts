// Each widget renders inside a host element, which the container holds.
const HOST_TAGS = ['alma-payment-plans', 'alma-eligibility-modal']

const isHost = (element: Element): boolean => HOST_TAGS.includes(element.localName)

/** The element children of a container, with each host replaced by its shadow root's children. */
export const containerChildren = (container: ParentNode): Element[] =>
  Array.from(container.children).flatMap((child) => {
    // Without adoptedStyleSheets, as in jsdom, Lit puts a <style> in the shadow root.
    if (child.localName === 'style') return []
    if (!isHost(child)) return [child]
    // A modal with an invalid locale has no shadow root.
    return child.shadowRoot ? containerChildren(child.shadowRoot) : []
  })

/** Every element under root that matches the selector, inside the open shadow roots too. */
export const deepQueryAll = <T extends Element = Element>(
  root: ParentNode,
  selector: string,
): T[] => [
  ...Array.from(root.querySelectorAll<T>(selector)),
  ...Array.from(root.querySelectorAll('*')).flatMap((element) =>
    element.shadowRoot ? deepQueryAll<T>(element.shadowRoot, selector) : [],
  ),
]
