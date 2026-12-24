import { html } from 'lit'

import { ShadowDomElement } from '@/shared/custom-elements/shadow-dom-element'
import { useFakeMatchMedia } from '@/test/utils/match-media'
import { PlanCyclingController } from '@/widgets/payment-plans/controllers/plan-cycling.controller'

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

class TestPlanCyclingHost extends ShadowDomElement {
  iterateValues: number[] = []

  transitionDelay = 1000

  endless = false

  readonly cycling = new PlanCyclingController(this, () => ({
    iterateValues: this.iterateValues,
    transitionDelay: this.transitionDelay,
    endless: this.endless,
  }))

  protected override render() {
    return html`${this.cycling.current}`
  }
}
customElements.define('test-plan-cycling-host', TestPlanCyclingHost)

const appendHost = (
  iterateValues: number[],
  transitionDelay: number,
  endless = false,
): TestPlanCyclingHost => {
  const host = document.createElement('test-plan-cycling-host') as TestPlanCyclingHost
  host.iterateValues = iterateValues
  host.transitionDelay = transitionDelay
  host.endless = endless
  document.body.append(host)
  return host
}

describe('PlanCyclingController', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('Initial state', () => {
    it('should initialize with first value when iterateValues is provided', () => {
      const host = appendHost([100, 200, 300], 1000)

      expect(host.cycling.current).toBe(100)
      expect(host.cycling.hasChosen).toBe(false)
    })

    it('should initialize with 0 when iterateValues is empty', () => {
      const host = appendHost([], 1000)

      expect(host.cycling.current).toBe(0)
    })
  })

  describe('Animation behavior', () => {
    it('should cycle through iterateValues automatically', async () => {
      const host = appendHost([100, 200, 300], 1000)

      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(200)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(300)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(100)
    })

    it('should stop animation after one complete cycle', async () => {
      const host = appendHost([100, 200], 1000)

      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(200)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(100)

      const currentValue = host.cycling.current
      await vi.advanceTimersByTimeAsync(2000)
      expect(host.cycling.current).toBe(currentValue)
    })
  })

  describe('hasLoopedToFirst', () => {
    it('should be true only on the step from the last value to the first', async () => {
      const host = appendHost([100, 200, 300], 1000)
      expect(host.cycling.hasLoopedToFirst).toBe(false)

      await vi.advanceTimersByTimeAsync(2000)
      expect(host.cycling.current).toBe(300)
      expect(host.cycling.hasLoopedToFirst).toBe(false)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(100)
      expect(host.cycling.hasLoopedToFirst).toBe(true)
    })

    it('should follow the loop to the first value, not the end of the round, when the round starts elsewhere', async () => {
      const host = appendHost([100, 200, 300], 1000)
      host.cycling.startAt(200)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(300)
      expect(host.cycling.hasLoopedToFirst).toBe(false)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(100)
      expect(host.cycling.hasLoopedToFirst).toBe(true)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(200)
      expect(host.cycling.hasLoopedToFirst).toBe(false)
    })

    it('should stay true while the value stays the same', async () => {
      const host = appendHost([100, 200], 1000)
      await vi.advanceTimersByTimeAsync(2000)

      host.cycling.choose(100)

      expect(host.cycling.hasLoopedToFirst).toBe(true)
    })

    it('should be false again once the shopper chooses another value', async () => {
      const host = appendHost([100, 200], 1000)
      await vi.advanceTimersByTimeAsync(2000)

      host.cycling.choose(200)

      expect(host.cycling.hasLoopedToFirst).toBe(false)
    })
  })

  describe('previous and stepCount', () => {
    it('should have no previous value and no step before the first step', () => {
      const host = appendHost([100, 200, 300], 1000)

      expect(host.cycling.previous).toBeUndefined()
      expect(host.cycling.stepCount).toBe(0)
    })

    it('should give the value that each step left, and count the steps', async () => {
      const host = appendHost([100, 200], 1000)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.previous).toBe(100)
      expect(host.cycling.stepCount).toBe(1)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.previous).toBe(200)
      expect(host.cycling.stepCount).toBe(2)
    })

    it('should forget the previous value on a choice of the current value, and keep the count', async () => {
      const host = appendHost([100, 200], 1000)
      await vi.advanceTimersByTimeAsync(1000)

      host.cycling.choose(200)

      expect(host.cycling.previous).toBeUndefined()
      expect(host.cycling.stepCount).toBe(1)
    })

    it('should forget the previous value on a choice of another value', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await vi.advanceTimersByTimeAsync(1000)

      host.cycling.choose(300)

      expect(host.cycling.previous).toBeUndefined()
      expect(host.cycling.stepCount).toBe(1)
    })

    it('should forget the previous value on a new start', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await vi.advanceTimersByTimeAsync(1000)

      host.cycling.startAt(300)

      expect(host.cycling.previous).toBeUndefined()
    })

    it('should forget the previous value on a reconnect, and keep the count', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await vi.advanceTimersByTimeAsync(1000)
      host.remove()

      document.body.append(host)

      expect(host.cycling.previous).toBeUndefined()
      expect(host.cycling.stepCount).toBe(1)
    })

    it('should forget the previous value when the values change', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await vi.advanceTimersByTimeAsync(1000)

      host.iterateValues = []
      host.requestUpdate()
      await host.updateComplete

      expect(host.cycling.previous).toBeUndefined()
    })

    it('should keep the previous value through an update that changes nothing', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await vi.advanceTimersByTimeAsync(1000)

      host.requestUpdate()
      await host.updateComplete

      expect(host.cycling.previous).toBe(100)
    })

    it('should count no step with one value', async () => {
      const host = appendHost([100], 1000)

      await vi.advanceTimersByTimeAsync(3000)

      expect(host.cycling.previous).toBeUndefined()
      expect(host.cycling.stepCount).toBe(0)
    })
  })

  describe('endless', () => {
    it('should go on after the first round', async () => {
      const host = appendHost([100, 200], 1000, true)

      await vi.advanceTimersByTimeAsync(2000)
      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(200)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(100)
    })

    it('should be past the first round only after the step back to the start', async () => {
      const host = appendHost([100, 200, 300], 1000, true)

      await vi.advanceTimersByTimeAsync(3000)
      expect(host.cycling.current).toBe(100)
      expect(host.cycling.isPastFirstRound).toBe(false)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.isPastFirstRound).toBe(true)
    })

    it('should never be past the first round when it stops after one', async () => {
      const host = appendHost([100, 200], 1000)

      await vi.advanceTimersByTimeAsync(5000)

      expect(host.cycling.isPastFirstRound).toBe(false)
    })

    it('should stop at the first choice', async () => {
      const host = appendHost([100, 200, 300], 1000, true)

      host.cycling.choose(300)
      await vi.advanceTimersByTimeAsync(5000)

      expect(host.cycling.current).toBe(300)
    })

    it('should leave no timer with one value', async () => {
      appendHost([100], 1000, true)

      await vi.advanceTimersByTimeAsync(1000)

      expect(vi.getTimerCount()).toBe(0)
    })

    it('should stop at once when it turns off after the first round', async () => {
      const host = appendHost([100, 200], 1000, true)
      await vi.advanceTimersByTimeAsync(3000)
      expect(host.cycling.current).toBe(200)

      host.endless = false
      host.requestUpdate()
      await vi.advanceTimersByTimeAsync(5000)

      expect(host.cycling.current).toBe(200)
    })
  })

  describe('Transition delay handling', () => {
    it('should enforce minimum delay of 1000ms', async () => {
      const host = appendHost([100, 200], 500)

      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(500)
      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(500)
      expect(host.cycling.current).toBe(200)
    })

    it('should disable animation when delay is -1', async () => {
      const host = appendHost([100, 200, 300], -1)

      const initialValue = host.cycling.current

      await vi.advanceTimersByTimeAsync(5000)

      expect(host.cycling.current).toBe(initialValue)
    })

    it('should use custom delay when it is >= 1000ms', async () => {
      const host = appendHost([100, 200], 2000)

      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1500)
      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(500)
      expect(host.cycling.current).toBe(200)
    })

    // Plugins may pass the delay as a string.
    it('should read a numeric string delay as a number', async () => {
      const host = appendHost([100, 200], '2000' as unknown as number)

      await vi.advanceTimersByTimeAsync(1999)
      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1)
      expect(host.cycling.current).toBe(200)
    })

    it('should disable animation for a negative numeric string delay', async () => {
      const host = appendHost([100, 200, 300], '-1' as unknown as number)
      const initialValue = host.cycling.current

      expect(vi.getTimerCount()).toBe(0)
      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(initialValue)
    })
  })

  describe('choose', () => {
    it('should show the chosen value and stop the round', async () => {
      const host = appendHost([100, 200, 300], 1000)

      host.cycling.choose(200)
      expect(host.cycling.current).toBe(200)
      expect(host.cycling.hasChosen).toBe(true)

      await vi.advanceTimersByTimeAsync(5000)
      expect(host.cycling.current).toBe(200)
      expect(vi.getTimerCount()).toBe(0)
    })

    // The host reads hasChosen on its update, even when the value stays the same.
    it('should update the host when the shopper chooses the current value', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await host.updateComplete
      const update = vi.spyOn(host, 'requestUpdate')

      host.cycling.choose(100)

      expect(update).toHaveBeenCalledOnce()
    })
  })

  describe('startAt', () => {
    it('should show the value, then go on with the round', async () => {
      const host = appendHost([100, 200, 300], 1000)

      host.cycling.startAt(200)
      expect(host.cycling.current).toBe(200)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(300)
      expect(host.cycling.hasChosen).toBe(false)
    })

    it('should start the round again after a choice, and keep the choice', async () => {
      const host = appendHost([100, 200, 300], 1000)
      host.cycling.choose(300)

      host.cycling.startAt(100)
      await vi.advanceTimersByTimeAsync(1000)

      expect(host.cycling.current).toBe(200)
      expect(host.cycling.hasChosen).toBe(true)
    })

    it('should go to the first value when the value is not in the list', async () => {
      const host = appendHost([100, 200, 300], 1000)

      host.cycling.startAt(150)

      expect(host.cycling.current).toBe(100)
    })

    it('should stay on a value that is not in the list when cycling is off', () => {
      const host = appendHost([100, 200, 300], -1)

      host.cycling.startAt(150)

      expect(host.cycling.current).toBe(150)
    })
  })

  describe('Prefers reduced motion', () => {
    useFakeMatchMedia([REDUCED_MOTION])

    it('should disable animation when user prefers reduced motion', async () => {
      const host = appendHost([100, 200, 300], 1000)

      const initialValue = host.cycling.current

      await vi.advanceTimersByTimeAsync(5000)

      expect(host.cycling.current).toBe(initialValue)
    })

    it('should still show the chosen and the suggested values', async () => {
      const host = appendHost([100, 200, 300], 1000)

      host.cycling.choose(200)
      expect(host.cycling.current).toBe(200)

      host.cycling.startAt(300)
      await vi.advanceTimersByTimeAsync(2000)
      expect(host.cycling.current).toBe(300)
    })
  })

  describe('Edge cases', () => {
    it('should handle empty iterateValues array', async () => {
      const host = appendHost([], 1000)

      await vi.advanceTimersByTimeAsync(2000)

      expect(host.cycling.current).toBe(0)
    })

    it('should handle single value in iterateValues', async () => {
      const host = appendHost([100], 1000)

      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(100)
    })

    it('should handle component unmounting during animation', () => {
      const host = appendHost([100, 200, 300], 1000)

      host.remove()

      expect(() => vi.advanceTimersByTime(2000)).not.toThrow()
    })
  })

  describe('Hook stability', () => {
    it('should update when iterateValues change', async () => {
      const host = appendHost([100, 200], 1000)

      expect(host.cycling.current).toBe(100)

      host.iterateValues = [300, 400, 500]
      host.requestUpdate()
      await host.updateComplete

      expect(host.cycling.current).toBe(300)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(400)
    })
  })

  describe('SSR compatibility', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('should handle absence of matchMedia gracefully', () => {
      vi.stubGlobal('matchMedia', undefined)

      expect(() => appendHost([100, 200, 300], 1000)).not.toThrow()
    })

    it('should cycle when matchMedia is missing', async () => {
      vi.stubGlobal('matchMedia', undefined)
      const host = appendHost([100, 200, 300], 1000)

      await vi.advanceTimersByTimeAsync(1000)

      expect(host.cycling.current).toBe(200)
    })
  })

  describe('Host lifecycle', () => {
    it('should change nothing and leave no timer after a disconnect', async () => {
      const host = appendHost([100, 200, 300], 1000)

      host.remove()
      host.requestUpdate()
      await host.updateComplete
      await vi.advanceTimersByTimeAsync(5000)

      expect(host.cycling.current).toBe(100)
      expect(vi.getTimerCount()).toBe(0)
    })

    it('should take the next step one full delay after a reconnect mid-cycle', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await vi.advanceTimersByTimeAsync(600)
      host.remove()
      await vi.advanceTimersByTimeAsync(5000)

      document.body.append(host)
      await vi.advanceTimersByTimeAsync(999)
      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1)
      expect(host.cycling.current).toBe(200)
    })

    it('should stay on the chosen value after a reconnect', async () => {
      const host = appendHost([100, 200, 300], 1000)
      host.cycling.choose(200)
      host.remove()

      document.body.append(host)
      await vi.advanceTimersByTimeAsync(5000)

      expect(host.cycling.current).toBe(200)
      expect(vi.getTimerCount()).toBe(0)
    })

    it('should not start again after a reconnect once the cycle has ended', async () => {
      const host = appendHost([100, 200], 1000)
      await vi.advanceTimersByTimeAsync(2000)
      host.remove()

      document.body.append(host)

      expect(vi.getTimerCount()).toBe(0)
      await vi.advanceTimersByTimeAsync(5000)
      expect(host.cycling.current).toBe(100)
    })
  })

  describe('Host updates', () => {
    it('should render each step', async () => {
      const host = appendHost([100, 200, 300], 1000)
      expect(host.shadowRoot?.textContent).toContain('100')

      await vi.advanceTimersByTimeAsync(1000)
      await host.updateComplete

      expect(host.shadowRoot?.textContent).toContain('200')
    })

    // Such as an announcement of the element, which empties itself 1000 ms later.
    it('should keep the countdown on a host update that changes no input', async () => {
      const host = appendHost([100, 200, 300], 1500)
      await vi.advanceTimersByTimeAsync(600)

      host.requestUpdate()
      await host.updateComplete

      await vi.advanceTimersByTimeAsync(899)
      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1)
      expect(host.cycling.current).toBe(200)
    })

    it('should restart the countdown when the delay changes', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await vi.advanceTimersByTimeAsync(600)

      host.transitionDelay = 2000
      host.requestUpdate()
      await host.updateComplete

      await vi.advanceTimersByTimeAsync(1999)
      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1)
      expect(host.cycling.current).toBe(200)
    })
  })

  // Known quirks, which only these tests pin.
  describe('Quirks', () => {
    it('should end after one round of steps in total, even after a new start', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await vi.advanceTimersByTimeAsync(1000)

      host.cycling.startAt(300)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(100)

      await vi.advanceTimersByTimeAsync(1000)
      expect(host.cycling.current).toBe(200)

      await vi.advanceTimersByTimeAsync(3000)
      expect(host.cycling.current).toBe(200)
    })

    it('should stay on 0 when cycling is off, even if 0 is not a value', async () => {
      const host = appendHost([100, 200, 300], -1)

      await vi.advanceTimersByTimeAsync(5000)

      expect(host.cycling.current).toBe(0)
    })
  })

  describe('Reduced motion changes', () => {
    const media = useFakeMatchMedia()

    it('should read reduced motion again on each update, with no listener', async () => {
      const host = appendHost([100, 200, 300], 1000)
      await vi.advanceTimersByTimeAsync(1000)

      media.setMatches(REDUCED_MOTION, true)
      host.requestUpdate()
      await host.updateComplete

      expect(media.listenerCount(REDUCED_MOTION)).toBe(0)
      expect(vi.getTimerCount()).toBe(0)
      await vi.advanceTimersByTimeAsync(5000)
      expect(host.cycling.current).toBe(200)
    })
  })
})
