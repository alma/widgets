import { mockButtonPlans } from '@/test/fixtures/plans'
import { mountWidget } from '@/test/utils/mount-widget'
import { shadowRootOf } from '@/test/utils/shadow-screen'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import { PAYMENT_PLANS_TAG } from '@/widgets/payment-plans/payment-plans.const'

// Else Chromium downloads the fonts from the CDN.
vi.mock('@/shared/fonts/load-fonts', () => ({ loadFonts: vi.fn() }))

// One rule for each way merchant CSS reached the 4.x widget: an element, a 4.x class and the host.
const MERCHANT_RULES = [
  'button { color: red }',
  '.alma-payment-plans-container { display: none }',
  '#alma-widget > * { font-family: serif }',
]

// Every computed property of every element in the shadow root.
const computedStyles = (root: ShadowRoot) =>
  Array.from(root.querySelectorAll('*'), (element) => {
    const style = getComputedStyle(element)
    return Object.fromEntries(Array.from(style, (name) => [name, style.getPropertyValue(name)]))
  })

describe('merchant CSS on the PaymentPlans widget', () => {
  const pageStyle = document.createElement('style')
  let container: HTMLElement

  beforeEach(async () => {
    // The browser project has no msw server, so nothing must reach the network.
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    container = document.createElement('div')
    container.id = 'alma-widget'
    document.body.append(container)
    await mountWidget('PaymentPlans', { purchaseAmount: 40000, container: '#alma-widget' })
    await vi.waitFor(() =>
      expect(shadowRootOf(PAYMENT_PLANS_TAG).querySelector('[role="option"]')).not.toBeNull(),
    )
  })

  // The setup empties <body>, not <head>.
  afterEach(() => {
    pageStyle.remove()
  })

  it('should still apply the rules to the page around the widget', () => {
    const pageButton = document.createElement('button')
    container.append(pageButton)

    pageStyle.textContent = MERCHANT_RULES.join('\n')
    document.head.append(pageStyle)

    expect(getComputedStyle(pageButton).color).toBe('rgb(255, 0, 0)')
    expect(getComputedStyle(container.querySelector(PAYMENT_PLANS_TAG)!).fontFamily).toBe('serif')
  })

  it.each(MERCHANT_RULES)('should leave the widget unchanged with %s', (rule) => {
    const root = shadowRootOf(PAYMENT_PLANS_TAG)
    const before = computedStyles(root)

    pageStyle.textContent = rule
    document.head.append(pageStyle)

    expect(computedStyles(root)).toEqual(before)
  })

  // Only the position of the 1px screen reader texts changes, which a full comparison would catch.
  it('should stay left to right on a right-to-left page', () => {
    const root = shadowRootOf(PAYMENT_PLANS_TAG)

    pageStyle.textContent = '#alma-widget { direction: rtl }'
    document.head.append(pageStyle)

    const rightToLeft = Array.from(root.querySelectorAll('*')).filter(
      (element) => getComputedStyle(element).direction !== 'ltr',
    )
    expect(rightToLeft).toEqual([])
    const knowMore = root.querySelector('.know-more')!.getBoundingClientRect()
    const firstPlan = root.querySelector('[role="option"]')!.getBoundingClientRect()
    expect(knowMore.left).toBeLessThan(firstPlan.left)
  })

  it('should hide the widget and block its clicks with a container that the page hides', async () => {
    const option = shadowRootOf(PAYMENT_PLANS_TAG).querySelector('[role="option"]')!

    pageStyle.textContent = '#alma-widget { visibility: hidden; pointer-events: none }'
    document.head.append(pageStyle)

    expect(getComputedStyle(option).pointerEvents).toBe('none')
    // The plan buttons transition every property, visibility included.
    await vi.waitFor(() => expect(getComputedStyle(option).visibility).toBe('hidden'))
  })

  // In 4.x, these sizes came from the page's box-sizing, which no longer reaches the widget.
  it('should keep the widget and its plan buttons at the sizes that its CSS sets', () => {
    const root = shadowRootOf(PAYMENT_PLANS_TAG)

    expect(root.querySelector('.widget-container')!.getBoundingClientRect().width).toBe(368)
    root.querySelectorAll('[role="option"]').forEach((option) => {
      expect(option.getBoundingClientRect().height).toBe(24)
    })
  })
})

describe('merchant CSS on the modal opened from the PaymentPlans widget', () => {
  // One rule for each way merchant CSS reached the 4.x modal: an element, the dialog's ID, a 4.x
  // class, a custom property of ours, and the properties that the widget's container passes down.
  const MODAL_RULES = [
    'button, dialog { color: red; background: red }',
    '#alma-widget-modal-main-container { padding: 40px; font-family: serif }',
    '.alma-eligibility-modal-active-option { color: red }',
    ':root { --alma-orange: red; --alma-off-black: red }',
    '#alma-widget { direction: rtl; font-family: serif; line-height: 3 }',
  ]

  const pageStyle = document.createElement('style')

  beforeEach(async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    const container = document.createElement('div')
    container.id = 'alma-widget'
    document.body.append(container)
    await mountWidget('PaymentPlans', { purchaseAmount: 40000, container: '#alma-widget' })
    const knowMore = await vi.waitFor(() => {
      const button = shadowRootOf(PAYMENT_PLANS_TAG).querySelector<HTMLButtonElement>('.know-more')
      expect(button).not.toBeNull()
      return button!
    })
    knowMore.click()
    await vi.waitFor(() =>
      expect(shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('dialog[open]')).not.toBeNull(),
    )
  })

  afterEach(() => {
    pageStyle.remove()
  })

  it.each(MODAL_RULES)('should leave the modal unchanged with %s', (rule) => {
    const root = shadowRootOf(ELIGIBILITY_MODAL_TAG)
    const before = computedStyles(root)

    pageStyle.textContent = rule
    document.head.append(pageStyle)

    expect(computedStyles(root)).toEqual(before)
  })
})
