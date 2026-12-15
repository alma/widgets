import hostilePageCss from '@/test/fixtures/hostile-page.css?raw'
import { mockButtonPlans } from '@/test/fixtures/plans'
import { mountWidget } from '@/test/utils/mount-widget'
import { shadowRootOf } from '@/test/utils/shadow-screen'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import { PAYMENT_PLANS_TAG } from '@/widgets/payment-plans/payment-plans.const'

// Else Chromium downloads the fonts from the CDN.
vi.mock('@/shared/fonts/load-fonts', () => ({ loadFonts: vi.fn() }))

// One case per rule, so a failure names the rule that reached the widget.
const parseRules = (css: string) => {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  return Array.from(sheet.cssRules, (rule) => rule.cssText)
}
const HOSTILE_RULES = parseRules(hostilePageCss)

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

    pageStyle.textContent = hostilePageCss
    document.head.append(pageStyle)

    expect(getComputedStyle(pageButton).color).toBe('rgb(255, 0, 0)')
    expect(getComputedStyle(container.querySelector(PAYMENT_PLANS_TAG)!).fontFamily).toBe('serif')
  })

  it.each(HOSTILE_RULES)('should leave the widget unchanged with %s', (rule) => {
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
    const logo = root.querySelector('[data-testid="Alma-Logo"]')!.getBoundingClientRect()
    const firstPlan = root.querySelector('[role="option"]')!.getBoundingClientRect()
    const info = root.querySelector('.info')!.getBoundingClientRect()
    const knowMore = root.querySelector('.know-more')!.getBoundingClientRect()
    expect(logo.left).toBeLessThan(firstPlan.left)
    expect(info.left).toBeLessThan(knowMore.left)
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

    const frame = root.querySelector('.widget-container')!.getBoundingClientRect()
    expect(frame.width).toBe(368)
    // The mockups draw the border inside the padding.
    expect(frame.height).toBe(78)
    root.querySelectorAll('[role="option"]').forEach((option) => {
      expect(option.getBoundingClientRect().height).toBe(24)
    })
  })

  it('should keep the inline format at the height of the mockups', async () => {
    const inlineContainer = document.createElement('div')
    inlineContainer.id = 'alma-widget-inline'
    document.body.append(inlineContainer)
    const { host } = await mountWidget('PaymentPlans', {
      purchaseAmount: 40000,
      container: '#alma-widget-inline',
      inline: true,
    })
    const root = host!.shadowRoot!
    // The loading frame is shorter, so wait for the plan.
    await vi.waitFor(() => expect(root.querySelector('button.inline-plan')).not.toBeNull())

    expect(root.querySelector('.plans-inline')!.getBoundingClientRect().height).toBe(46)
  })

  it('should draw the text without the thickening of macOS, whatever the page sets', () => {
    const root = shadowRootOf(PAYMENT_PLANS_TAG)

    pageStyle.textContent = '#alma-widget { -webkit-font-smoothing: subpixel-antialiased }'
    document.head.append(pageStyle)

    const smoothings = Array.from(root.querySelectorAll('*'), (element) =>
      getComputedStyle(element).getPropertyValue('-webkit-font-smoothing'),
    )
    expect(new Set(smoothings)).toEqual(new Set(['antialiased']))
  })
})

describe('merchant CSS on the modal opened from the PaymentPlans widget', () => {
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

  // The PaymentPlans widget checks right to left in a test of its own.
  it.each([...HOSTILE_RULES, '#alma-widget { direction: rtl }'])(
    'should leave the modal unchanged with %s',
    (rule) => {
      const root = shadowRootOf(ELIGIBILITY_MODAL_TAG)
      const before = computedStyles(root)

      pageStyle.textContent = rule
      document.head.append(pageStyle)

      expect(computedStyles(root)).toEqual(before)
    },
  )
})

describe('merchant CSS on the modal of add(Modal)', () => {
  const pageStyle = document.createElement('style')

  beforeEach(async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    const container = document.createElement('div')
    container.id = 'alma-modal'
    document.body.append(container)
    const { handle } = await mountWidget('Modal', {
      purchaseAmount: 40000,
      container: '#alma-modal',
    })
    handle?.open()
    await vi.waitFor(() =>
      expect(
        shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('[aria-pressed="true"]'),
      ).not.toBeNull(),
    )
  })

  afterEach(() => {
    pageStyle.remove()
  })

  it.each([...HOSTILE_RULES, '#alma-modal { direction: rtl }'])(
    'should leave the modal unchanged with %s',
    (rule) => {
      const root = shadowRootOf(ELIGIBILITY_MODAL_TAG)
      const before = computedStyles(root)

      pageStyle.textContent = rule
      document.head.append(pageStyle)

      expect(computedStyles(root)).toEqual(before)
    },
  )
})
