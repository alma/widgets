import { adoptStyles, type CSSResultOrNative, render } from 'lit'
import { cdp } from 'vitest/browser'

import { createIntl } from '@/shared/i18n/create-intl'
import { sharedStyles } from '@/shared/styles/shared-styles.const'
import hostilePageCss from '@/test/fixtures/hostile-page.css?raw'
import { mockButtonPlans, mockDisplayPlansAllEligible } from '@/test/fixtures/plans'
import { mountWidget } from '@/test/utils/mount-widget'
import { shadowRootOf } from '@/test/utils/shadow-screen'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import { PAYMENT_PLANS_TAG } from '@/widgets/payment-plans/payment-plans.const'
import {
  plansInlineStyles,
  plansInlineTemplate,
} from '@/widgets/payment-plans/templates/plans-inline/plans-inline.template'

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
    expect(frame.width).toBe(376)
    // The mockups draw the border inside the padding.
    expect(frame.height).toBe(78)
    root.querySelectorAll('[role="option"]').forEach((option) => {
      expect(option.getBoundingClientRect().height).toBe(24)
    })
  })

  it('should keep the size of the inline format', async () => {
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

    const frame = root.querySelector('.plans-inline')!.getBoundingClientRect()
    expect(frame.width).toBe(376)
    expect(frame.height).toBe(46)
  })

  it.each([
    ['badge', false, '.widget-container:not(.pending)'],
    ['inline format', true, '.plans-inline:not(.pending)'],
  ])('should fit the %s to its container with fullWidth: true', async (_format, inline, frame) => {
    container.style.width = '600px'
    const { host } = await mountWidget('PaymentPlans', {
      purchaseAmount: 40000,
      container: '#alma-widget',
      inline,
      fullWidth: true,
    })
    const root = host!.shadowRoot!
    await vi.waitFor(() => expect(root.querySelector(frame)).not.toBeNull())
    const width = () => root.querySelector(frame)!.getBoundingClientRect().width

    expect(width()).toBe(600)
    container.style.width = '300px'
    expect(width()).toBe(300)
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

// jsdom runs no CSS animation, so the fade and reduced motion are checked here.
describe('fade of the inline format', () => {
  const setReducedMotion = (value: string) =>
    cdp().send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value }],
    })

  // A step of the rotation, from the first plan to the second, then the next one back.
  const renderStep = () => {
    const host = document.createElement('div')
    // eslint-disable-next-line no-restricted-syntax -- a template with its styles, as in its story
    const root = host.attachShadow({ mode: 'open' })
    const styles = ([sharedStyles, plansInlineStyles] as unknown[]).flat(Infinity)
    adoptStyles(root, styles as CSSResultOrNative[])
    document.body.append(host)
    const params = {
      plans: mockDisplayPlansAllEligible.slice(2, 4),
      current: 1,
      previous: 0,
      step: 1,
      announceText: '',
      onOpenModal: () => {},
      onLineEnter: () => {},
      onPlanChange: () => {},
    }
    const entering = () => root.querySelector('.sentence.entering') as HTMLElement
    render(plansInlineTemplate(params, createIntl('fr')), root)
    return {
      frame: root.querySelector('.plans-inline') as HTMLElement,
      entering: entering(),
      leaving: root.querySelector('.sentence.leaving') as HTMLElement,
      nextStep: () => {
        const next = { ...params, current: 0, previous: 1, step: 2 }
        render(plansInlineTemplate(next, createIntl('fr')), root)
        return entering()
      },
    }
  }

  // Each animation paused at a time, in ms.
  const at = (element: HTMLElement, time: number) => {
    const [animation] = element.getAnimations()
    animation.pause()
    animation.currentTime = time
    const { opacity, transform, visibility } = getComputedStyle(element)
    return { opacity: Number(opacity), y: new DOMMatrix(transform).m42, visibility }
  }

  afterEach(async () => {
    await setReducedMotion('')
  })

  it('should fade the previous line out, then the current one in', () => {
    const { entering, leaving } = renderStep()

    expect(at(leaving, 0)).toEqual({ opacity: 1, y: 0, visibility: 'visible' })
    expect(at(entering, 0)).toEqual({ opacity: 0, y: 8, visibility: 'visible' })
    expect(at(leaving, 200)).toEqual({ opacity: 0, y: -8, visibility: 'hidden' })
    expect(at(entering, 200)).toEqual({ opacity: 0, y: 8, visibility: 'visible' })
    expect(at(entering, 400)).toEqual({ opacity: 1, y: 0, visibility: 'visible' })
  })

  // On a touch screen, a tap during the fade would open a plan that doesn't show yet.
  it('should let the new line take a tap only once it is half visible', () => {
    const { entering } = renderStep()
    const tapAt = (time: number) => ({
      halfVisible: at(entering, time).opacity >= 0.5,
      pointerEvents: getComputedStyle(entering).pointerEvents,
    })

    expect(tapAt(0)).toEqual({ halfVisible: false, pointerEvents: 'none' })
    expect(tapAt(250)).toEqual({ halfVisible: false, pointerEvents: 'none' })
    expect(tapAt(300)).toEqual({ halfVisible: true, pointerEvents: 'auto' })
    expect(tapAt(400)).toEqual({ halfVisible: true, pointerEvents: 'auto' })
  })

  // The line stays the same element, so only a new animation can replay the fade.
  it('should replay the fade on the next step, on the same line', () => {
    const { entering, nextStep } = renderStep()
    const [first] = entering.getAnimations()
    at(entering, 400)

    expect(nextStep()).toBe(entering)
    expect(entering.getAnimations()).not.toContain(first)
    expect(at(entering, 0)).toEqual({ opacity: 0, y: 8, visibility: 'visible' })
    expect(getComputedStyle(entering).pointerEvents).toBe('none')
    expect(at(entering, 400)).toEqual({ opacity: 1, y: 0, visibility: 'visible' })
  })

  // Nothing clips the lines, so they must move less than the frame's padding.
  it('should keep the moving lines inside the frame', () => {
    const { frame, entering, leaving } = renderStep()
    const { top, bottom } = frame.getBoundingClientRect()

    at(leaving, 200)
    at(entering, 0)

    expect(leaving.getBoundingClientRect().top).toBeGreaterThanOrEqual(top + 1)
    expect(entering.getBoundingClientRect().bottom).toBeLessThanOrEqual(bottom - 1)
  })

  it('should move nothing when the shopper asks for reduced motion', async () => {
    await setReducedMotion('reduce')
    const { entering, leaving } = renderStep()

    expect(entering.getAnimations()).toEqual([])
    expect(leaving.getAnimations()).toEqual([])
    expect(getComputedStyle(leaving).visibility).toBe('hidden')
  })
})
