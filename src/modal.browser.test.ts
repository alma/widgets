import type { MockInstance } from 'vitest'
import { page, userEvent } from 'vitest/browser'

import { ShadowDomElement } from '@/shared/custom-elements/shadow-dom-element'
import { sharedStyles } from '@/shared/styles/shared-styles.const'
import { mockButtonPlans } from '@/test/fixtures/plans'
import { mountWidget } from '@/test/utils/mount-widget'
import { shadowRootOf } from '@/test/utils/shadow-screen'
import {
  ModalPortalController,
  modalPortalStyles,
  type RequestClose,
} from '@/widgets/eligibility-modal/controllers/modal-portal.controller'
import { ELIGIBILITY_MODAL_TAG } from '@/widgets/eligibility-modal/eligibility-modal.const'
import { deepActiveElement } from '@/widgets/eligibility-modal/utils/active-element'
import { PAYMENT_PLANS_TAG } from '@/widgets/payment-plans/payment-plans.const'

// Else Chromium downloads the fonts from the CDN.
vi.mock('@/shared/fonts/load-fonts', () => ({ loadFonts: vi.fn() }))

// The styles of the modal element that the portal's dialog relies on.
const portalStyles = [sharedStyles, modalPortalStyles]

class ModalPortalHost extends ShadowDomElement {
  static override styles = portalStyles

  readonly modal = new ModalPortalController(this)
}
customElements.define('test-modal-portal-host', ModalPortalHost)

class ModalCloseHost extends ShadowDomElement {
  static override styles = portalStyles

  readonly onRequestClose = vi.fn<RequestClose>()

  readonly modal = new ModalPortalController(this, this.onRequestClose)
}
customElements.define('test-modal-close-host', ModalCloseHost)

// Resolves after the frames that are already requested.
const nextFrame = (): Promise<number> =>
  new Promise((resolve) => {
    requestAnimationFrame(resolve)
  })

describe('the modal portal', () => {
  const SCROLL_Y = 500
  let host: ModalPortalHost
  let button: HTMLButtonElement

  beforeEach(() => {
    button = document.createElement('button')
    button.type = 'button'
    button.textContent = 'Open'
    const page = document.createElement('div')
    page.style.height = '3000px'
    host = document.createElement('test-modal-portal-host') as ModalPortalHost
    document.body.append(button, page, host)
    window.scrollTo(0, SCROLL_Y)
    button.focus({ preventScroll: true })
  })

  afterEach(() => {
    host.modal.close()
    window.scrollTo(0, 0)
  })

  it('should focus the dialog without scrolling, then lock the scroll one frame later', async () => {
    const root = document.documentElement

    host.modal.open()

    expect(deepActiveElement()).toBe(host.modal.dialog)
    expect(window.scrollY).toBe(SCROLL_Y)
    expect(root.style.position).toBe('')

    await nextFrame()

    expect(root.style.position).toBe('fixed')
    expect(root.style.overflow).toBe('hidden')
    expect(root.style.top).toBe(`-${SCROLL_Y}px`)
  })

  it('should style the dialog with its CSS', () => {
    host.modal.open()

    expect(window.getComputedStyle(host.modal.dialog).position).toBe('fixed')
  })

  describe('layout', () => {
    afterEach(() => page.viewport(414, 896))

    it('should centre a 700 by 608 box on desktop', async () => {
      await page.viewport(1000, 800)

      host.modal.open()

      const box = host.modal.dialog.getBoundingClientRect()
      expect([box.width, box.height, box.left, box.top]).toEqual([700, 608, 150, 96])
    })

    it('should keep 16px above and below the box on a short desktop window', async () => {
      await page.viewport(1000, 500)

      host.modal.open()

      const box = host.modal.dialog.getBoundingClientRect()
      expect([box.height, box.top]).toEqual([468, 16])
    })

    it('should stick a box 83dvh high to the bottom on mobile', async () => {
      await page.viewport(400, 800)

      host.modal.open()

      const box = host.modal.dialog.getBoundingClientRect()
      expect([box.width, box.height, box.left, box.bottom]).toEqual([400, 0.83 * 800, 0, 800])
    })
  })

  it('should block the page behind the dialog', () => {
    host.modal.open()

    expect(host.modal.dialog.matches(':modal')).toBe(true)
    expect(button.matches(':focus')).toBe(false)
  })

  it('should keep the modal on top when the host moves in the same task', () => {
    host.modal.open()

    host.remove()
    document.body.append(host)

    expect(host.modal.dialog.matches(':modal')).toBe(true)
    expect(deepActiveElement()).toBe(host.modal.dialog)
  })

  it('should follow the browser when it closes the dialog by itself', async () => {
    host.modal.open()

    host.modal.dialog.close()
    await vi.waitFor(() => expect(host.modal.isOpen).toBe(false))

    expect(host.modal.dialog.isConnected).toBe(false)
    expect(document.activeElement).toBe(button)
  })

  it('should restore the scroll position and the focus on close', async () => {
    const root = document.documentElement
    host.modal.open()
    await nextFrame()

    host.modal.close()

    expect(window.scrollY).toBe(SCROLL_Y)
    expect(document.activeElement).toBe(button)
    expect(root.style.position).toBe('')
    expect(root.style.top).toBe('')
    expect(root.style.width).toBe('')
    expect(root.style.overflow).toBe('')
  })

  it('should never lock the scroll when the modal closes before the frame', async () => {
    host.modal.open()
    host.modal.close()
    await nextFrame()

    expect(document.documentElement.style.position).toBe('')
    expect(document.activeElement).toBe(button)
  })

  describe('when the container of the host is hidden', () => {
    let container: HTMLDivElement
    let warn: MockInstance<typeof console.warn>

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      container = document.createElement('div')
      container.style.display = 'none'
      container.append(host)
      document.body.append(container)
    })

    it('should not leave the page behind an invisible dialog', () => {
      host.modal.open()

      expect(host.modal.isOpen).toBe(false)
      expect(host.modal.dialog.isConnected).toBe(false)
      expect(host.modal.dialog.matches(':modal')).toBe(false)
      expect(button.inert).toBe(false)
      expect(document.activeElement).toBe(button)
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('its container is hidden'))
    })

    it('should close the modal when the host moves into a hidden container', () => {
      container.style.display = ''
      host.modal.open()
      const hidden = document.createElement('div')
      hidden.style.display = 'none'
      document.body.append(hidden)

      hidden.append(host)

      expect(host.modal.isOpen).toBe(false)
      expect(host.modal.dialog.isConnected).toBe(false)
      expect(host.modal.dialog.matches(':modal')).toBe(false)
      expect(button.inert).toBe(false)
      expect(document.activeElement).toBe(button)
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('its container is hidden'))
    })

    it('should open once the container shows again', () => {
      host.modal.open()

      container.style.display = ''
      host.modal.open()

      expect(host.modal.isOpen).toBe(true)
      expect(host.modal.dialog.matches(':modal')).toBe(true)
    })
  })
})

describe('the keyboard focus', () => {
  let host: ModalPortalHost
  let outside: HTMLButtonElement[]
  let inside: HTMLButtonElement[]

  const appendButton = (parent: Element, label: string) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    parent.append(button)
    return button
  }

  beforeEach(() => {
    host = document.createElement('test-modal-portal-host') as ModalPortalHost
    outside = [appendButton(document.body, 'Before')]
    document.body.append(host)
    outside.push(appendButton(document.body, 'After'))
    inside = ['First', 'Middle', 'Last'].map((label) => appendButton(host.modal.content, label))
    host.modal.open()
  })

  afterEach(() => {
    host.modal.close()
  })

  const pressedOn = async (press: () => Promise<void>) => {
    const reached = new Set<Element | null>()
    for (let step = 0; step < 8; step += 1) {
      // eslint-disable-next-line no-await-in-loop -- each press depends on the previous focus.
      await press()
      reached.add(deepActiveElement())
    }
    return reached
  }

  it('should keep Tab inside the dialog', async () => {
    const reached = await pressedOn(() => userEvent.tab())

    outside.forEach((button) => expect(reached).not.toContain(button))
    inside.forEach((button) => expect(reached).toContain(button))
  })

  it('should keep Shift+Tab inside the dialog', async () => {
    const reached = await pressedOn(() => userEvent.tab({ shift: true }))

    outside.forEach((button) => expect(reached).not.toContain(button))
    inside.forEach((button) => expect(reached).toContain(button))
  })

  it('should not give the focus to the page behind', () => {
    outside[0].focus()

    expect(deepActiveElement()).not.toBe(outside[0])
  })
})

// A click above the dialog's top edge, on the backdrop, whatever the viewport.
const BACKDROP_POSITION = { x: 5, y: -5 }

describe('closing the modal', () => {
  let host: ModalCloseHost

  beforeEach(() => {
    host = document.createElement('test-modal-close-host') as ModalCloseHost
    document.body.append(host)
    host.modal.open()
  })

  afterEach(() => {
    host.modal.close()
  })

  it('should request the close on Escape and stop the event', async () => {
    const documentListener = vi.fn()
    document.addEventListener('keydown', documentListener)
    onTestFinished(() => document.removeEventListener('keydown', documentListener))

    await userEvent.keyboard('{Escape}')

    expect(host.onRequestClose).toHaveBeenCalledTimes(1)
    const [event] = host.onRequestClose.mock.calls[0]
    expect(event).toBeInstanceOf(KeyboardEvent)
    expect((event as KeyboardEvent).key).toBe('Escape')
    expect(documentListener).not.toHaveBeenCalled()
  })

  it('should read the keyCode when the event has no code', () => {
    host.modal.content.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 27, bubbles: true }))

    expect(host.onRequestClose).toHaveBeenCalledTimes(1)
  })

  it('should request the close on a click on the backdrop', async () => {
    await userEvent.click(host.modal.dialog, { position: BACKDROP_POSITION })

    expect(host.onRequestClose).toHaveBeenCalledTimes(1)
    expect(host.onRequestClose.mock.calls[0][0]).toBeInstanceOf(MouseEvent)
  })

  it('should not request the close on a click in the content', async () => {
    await userEvent.click(host.modal.content)

    expect(host.onRequestClose).not.toHaveBeenCalled()
  })

  it('should forget a press in the content when the modal opens again', async () => {
    host.modal.content.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    host.modal.close()
    host.modal.open()

    await userEvent.click(host.modal.dialog, { position: BACKDROP_POSITION })

    expect(host.onRequestClose).toHaveBeenCalledTimes(1)
  })

  describe('when the press and the release are not both on the backdrop', () => {
    // Proves that the browser fired the click on the dialog.
    let dialogClicks: number

    beforeEach(() => {
      dialogClicks = 0
      host.modal.dialog.addEventListener('click', (event) => {
        if (event.target === host.modal.dialog) dialogClicks += 1
      })
    })

    it('should not request the close for a press in the content', async () => {
      await userEvent.dragAndDrop(host.modal.content, host.modal.dialog, {
        targetPosition: BACKDROP_POSITION,
      })

      expect(dialogClicks).toBe(1)
      expect(host.onRequestClose).not.toHaveBeenCalled()
    })

    it('should not request the close for a release in the content', async () => {
      await userEvent.dragAndDrop(host.modal.dialog, host.modal.content, {
        sourcePosition: BACKDROP_POSITION,
      })

      expect(dialogClicks).toBe(1)
      expect(host.onRequestClose).not.toHaveBeenCalled()
    })
  })
})

describe('the modal opened from the PaymentPlans widget', () => {
  const knowMore = () =>
    shadowRootOf(PAYMENT_PLANS_TAG).querySelector<HTMLButtonElement>('.know-more')!

  beforeEach(async () => {
    // The browser project has no msw server, so nothing must reach the network.
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    // Not monochrome, which keeps the link neutral, so its orange shows.
    await mountWidget('PaymentPlans', { purchaseAmount: 40000, monochrome: false })
    await vi.waitFor(() => expect(knowMore()).not.toBeNull())
    await userEvent.click(knowMore())
    await vi.waitFor(() =>
      expect(shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('dialog')).not.toBeNull(),
    )
  })

  it.each([
    ['Escape', () => userEvent.keyboard('{Escape}')],
    [
      'the close button',
      () =>
        userEvent.click(
          shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('[data-testid="modal-close-button"]')!,
        ),
    ],
  ])('should give the focus back to the know-more button after %s', async (_name, close) => {
    await close()

    await vi.waitFor(() => expect(document.querySelector(ELIGIBILITY_MODAL_TAG)).toBeNull())
    expect(deepActiveElement()).toBe(knowMore())
  })

  // The link's colour fades, so each reading waits for its transition.
  const settledColor = async () => {
    const transitions = knowMore().getAnimations()
    await Promise.all(transitions.map((transition) => transition.finished))
    return window.getComputedStyle(knowMore()).color
  }

  it.each([
    [
      'the close button',
      () =>
        userEvent.click(
          shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('[data-testid="modal-close-button"]')!,
        ),
      false,
    ],
    ['Escape', () => userEvent.keyboard('{Escape}'), true],
  ])(
    'should colour the know-more button that gets the focus back after %s only for the keyboard',
    async (_name, close, coloured) => {
      await close()
      await vi.waitFor(() => expect(deepActiveElement()).toBe(knowMore()))
      await userEvent.unhover(knowMore())
      const focusedColor = await settledColor()

      knowMore().blur()

      expect(focusedColor !== (await settledColor())).toBe(coloured)
    },
  )
})

describe('the modal opened from a widget inside a link', () => {
  const closeButton = () =>
    shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('[data-testid="modal-close-button"]')!
  const dialog = () => shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('dialog')!

  // Real clicks only: the browser runs Lit's update, which removes the modal, before the click
  // leaves the dialog. A dispatched event doesn't.
  it.each([
    ['the close button', () => userEvent.click(closeButton())],
    ['the backdrop', () => userEvent.click(dialog(), { position: BACKDROP_POSITION })],
  ])('should not open the link after a close with %s', async (_name, close) => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    const link = document.createElement('a')
    link.href = '#product'
    link.innerHTML = '<div id="product-widget"></div>'
    const onLinkClick = vi.fn()
    link.addEventListener('click', onLinkClick)
    document.body.append(link)
    const { href } = window.location
    onTestFinished(() => window.history.replaceState(null, '', href))
    await mountWidget('PaymentPlans', { container: '#product-widget', purchaseAmount: 40000 })
    const root = shadowRootOf(PAYMENT_PLANS_TAG)
    await vi.waitFor(() => expect(root.querySelector('.know-more')).not.toBeNull())
    await userEvent.click(root.querySelector('.know-more')!)
    await vi.waitFor(() => expect(deepActiveElement()).toBe(dialog()))

    await close()

    await vi.waitFor(() => expect(root.querySelector(ELIGIBILITY_MODAL_TAG)).toBeNull())
    expect(onLinkClick).not.toHaveBeenCalled()
    expect(window.location.href).toBe(href)
  })
})

describe('the focus styles in the modal', () => {
  const inModal = (selector: string) =>
    shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector<HTMLElement>(selector)!

  beforeEach(async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    await mountWidget('PaymentPlans', { purchaseAmount: 40000 })
    const root = shadowRootOf(PAYMENT_PLANS_TAG)
    await vi.waitFor(() => expect(root.querySelector('.know-more')).not.toBeNull())
    await userEvent.click(root.querySelector('.know-more')!)
    await vi.waitFor(() => expect(deepActiveElement()).toBe(inModal('dialog')))
  })

  it('should show the whole skip link, which the dialog would cut at its edges', () => {
    inModal('.skip-link').focus()

    const link = inModal('.skip-link').getBoundingClientRect()
    const dialog = inModal('dialog').getBoundingClientRect()
    expect(link.height).toBeGreaterThan(1)
    expect(link.top).toBeGreaterThanOrEqual(dialog.top)
    expect(link.left).toBeGreaterThanOrEqual(dialog.left)
  })

  it('should round the ring of the schedule as the card that cuts it', () => {
    inModal('.schedule-container').focus()

    const ring = window.getComputedStyle(inModal('.schedule-container'))
    const card = window.getComputedStyle(inModal('.plan-card'))
    expect(card.borderBottomLeftRadius).not.toBe('0px')
    expect(ring.borderBottomLeftRadius).toBe(card.borderBottomLeftRadius)
    expect(ring.borderBottomRightRadius).toBe(card.borderBottomRightRadius)
  })
})

describe('the card logos in the modal', () => {
  it('should take the 32px of the logos, with no line space that would make 4x scroll', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    await mountWidget('PaymentPlans', {
      purchaseAmount: 40000,
      cards: ['cb', 'amex', 'mastercard', 'visa'],
    })
    const root = shadowRootOf(PAYMENT_PLANS_TAG)
    await vi.waitFor(() => expect(root.querySelector('.know-more')).not.toBeNull())

    await userEvent.click(root.querySelector('.know-more')!)

    await vi.waitFor(() => expect(root.querySelector(ELIGIBILITY_MODAL_TAG)).not.toBeNull())
    const cards = shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('.card-container')!
    expect(cards.getBoundingClientRect().height).toBe(32)
  })
})

describe('the scroll of the modal', () => {
  const inModal = (selector: string) =>
    shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector<HTMLElement>(selector)!
  const bottomOf = (selector: string) => inModal(selector).getBoundingClientRect().bottom

  const openModal = async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    await mountWidget('PaymentPlans', { purchaseAmount: 40000 })
    const root = shadowRootOf(PAYMENT_PLANS_TAG)
    await vi.waitFor(() => expect(root.querySelector('.know-more')).not.toBeNull())
    await userEvent.click(root.querySelector('.know-more')!)
    await vi.waitFor(() => expect(deepActiveElement()).toBe(inModal('dialog')))
  }

  afterEach(() => page.viewport(414, 896))

  it('should keep the legal text at the bottom of the modal when everything fits', async () => {
    await page.viewport(390, 844)
    await openModal()

    expect(inModal('.frame').scrollHeight).toBe(inModal('.frame').clientHeight)
    expect(bottomOf('.legal-footer')).toBeCloseTo(bottomOf('dialog'), 0)
  })

  it('should scroll the legal text with the content on a small screen, and not the close button', async () => {
    await page.viewport(375, 400)
    await openModal()
    const closeButtonTop = inModal('.close-button').getBoundingClientRect().top
    expect(inModal('.legal-footer').getBoundingClientRect().top).toBeGreaterThan(bottomOf('dialog'))

    inModal('.frame').scrollTo(0, inModal('.frame').scrollHeight)

    expect(bottomOf('.legal-footer')).toBeCloseTo(bottomOf('dialog'), 0)
    expect(inModal('.close-button').getBoundingClientRect().top).toBe(closeButtonTop)
  })
})

describe('the focus ring of the dialog', () => {
  const knowMore = () =>
    shadowRootOf(PAYMENT_PLANS_TAG).querySelector<HTMLButtonElement>('.know-more')!
  const dialog = () => shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('dialog')!

  beforeEach(async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    await mountWidget('PaymentPlans', { purchaseAmount: 40000 })
    await vi.waitFor(() => expect(knowMore()).not.toBeNull())
  })

  it.each([
    ['a click', () => userEvent.click(knowMore()), false],
    [
      'the keyboard',
      () => {
        knowMore().focus()
        return userEvent.keyboard('{Enter}')
      },
      true,
    ],
  ])(
    'should show the ring of the dialog that %s opened only for the keyboard',
    async (_name, open, shown) => {
      await open()
      await vi.waitFor(() => expect(deepActiveElement()).toBe(dialog()))

      expect(window.getComputedStyle(dialog()).outlineColor !== 'rgba(0, 0, 0, 0)').toBe(shown)
    },
  )
})

describe('the modal opened from the sentence of the inline', () => {
  const inline = (selector: string) =>
    shadowRootOf(PAYMENT_PLANS_TAG).querySelector<HTMLElement>(selector)!
  const dialog = () => shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector('dialog')!

  beforeEach(async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    await mountWidget('PaymentPlans', { purchaseAmount: 40000, inline: true })
    await vi.waitFor(() => expect(inline('.clickable')).not.toBeNull())
    // On the first word, outside the plan button.
    await userEvent.click(inline('.clickable'), { position: { x: 5, y: 10 } })
    await vi.waitFor(() => expect(deepActiveElement()).toBe(dialog()))
  })

  // A browser takes the dialog's focus for a keyboard one when nothing had the focus before.
  it('should not show the ring of the dialog', () => {
    expect(window.getComputedStyle(dialog()).outlineColor).toBe('rgba(0, 0, 0, 0)')
  })

  it('should give the focus back to the plan button, where Enter opens the modal again', async () => {
    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(inline(ELIGIBILITY_MODAL_TAG)).toBeNull())
    expect(deepActiveElement()).toBe(inline('button.inline-plan'))

    await userEvent.keyboard('{Enter}')

    await vi.waitFor(() => expect(deepActiveElement()).toBe(dialog()))
  })
})

describe('the close button of the modal', () => {
  const closeButton = () =>
    shadowRootOf(ELIGIBILITY_MODAL_TAG).querySelector<HTMLButtonElement>('.close-button')!
  const outline = () => {
    const { outlineStyle, outlineWidth, outlineColor } = window.getComputedStyle(closeButton())
    return outlineStyle === 'none' ? 'none' : `${outlineWidth} ${outlineColor}`
  }

  beforeEach(async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    await mountWidget('PaymentPlans', { purchaseAmount: 40000 })
    const root = shadowRootOf(PAYMENT_PLANS_TAG)
    await vi.waitFor(() => expect(root.querySelector('.know-more')).not.toBeNull())
    await userEvent.click(root.querySelector('.know-more')!)
    await vi.waitFor(() => expect(closeButton()).not.toBeNull())
  })

  it('should get an orange outline on hover', async () => {
    expect(outline()).toBe('none')

    await userEvent.hover(closeButton())

    expect(outline()).toBe('1px rgb(250, 80, 34)')
  })

  it('should keep the focus ring of the keyboard on hover', async () => {
    await userEvent.hover(closeButton())
    await userEvent.tab()

    expect(deepActiveElement()).toBe(closeButton())
    expect(outline()).toBe('2px rgb(27, 118, 128)')
  })
})

describe('Tab through the PaymentPlans widget', () => {
  it('should go from the page into the shadow root: the selected plan, then the know-more link', async () => {
    vi.spyOn(window, 'fetch').mockResolvedValue(Response.json(mockButtonPlans))
    const pageButton = document.createElement('button')
    pageButton.type = 'button'
    document.body.append(pageButton)
    await mountWidget('PaymentPlans', { purchaseAmount: 40000 })
    const root = shadowRootOf(PAYMENT_PLANS_TAG)
    await vi.waitFor(() => expect(root.querySelector('[role="option"]')).not.toBeNull())
    pageButton.focus()
    // One Tab stop for the plans, so tabbing past them doesn't select each one.
    const tabStops = [
      root.querySelector('[aria-selected="true"]'),
      root.querySelector('.know-more'),
    ]

    for (const tabStop of tabStops) {
      await userEvent.tab()
      expect(deepActiveElement()).toBe(tabStop)
    }
  })
})
