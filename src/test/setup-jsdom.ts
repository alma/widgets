// What jsdom lacks. The browser project keeps the real implementations.
import { server, startServer, unhandledRequests } from '@/test/msw/msw-server'

const useUtc = () => {
  process.env.TZ = 'UTC'
}

// A test may switch to another zone for itself. The next one is back in UTC.
useUtc()
afterEach(useUtc)

// No media query matches, so the widget sees no reduced motion preference.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn((query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

vi.mock('no-scroll', () => ({ default: { on: vi.fn(), off: vi.fn(), toggle: vi.fn() } }))

// jsdom has no showModal() and no close(). The stubs only toggle "open",
//  and close() fires the "close" event in a microtask, as a browser does in a task.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.setAttribute('open', '')
}
HTMLDialogElement.prototype.close = function close() {
  if (!this.open) return
  this.removeAttribute('open')
  queueMicrotask(() => this.dispatchEvent(new Event('close')))
}
// jsdom has no layout, so every box is empty. An open dialog gets one, as in a visible page.
HTMLDialogElement.prototype.getClientRects = function getClientRects() {
  return (this.open ? [new DOMRect(0, 0, 800, 550)] : []) as unknown as DOMRectList
}

// axe-core draws text on a canvas to detect icon fonts, and jsdom has no canvas.
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: vi.fn(() => ({
    fillStyle: '',
    fillRect: vi.fn(),
    measureText: vi.fn(() => ({ width: 0 })),
    clearRect: vi.fn(),
    getImageData: vi.fn(() => ({ data: [] })),
    putImageData: vi.fn(),
    createImageData: vi.fn(() => ({ data: [] })),
    setTransform: vi.fn(),
    drawImage: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
  })),
})

// Fails the test on a request that no handler answered, even one the code caught.
startServer()
afterAll(() => server.close())
afterEach(() => {
  server.resetHandlers()
  const leaked = unhandledRequests.splice(0)
  expect(leaked, 'requests with no msw handler').toEqual([])
})
