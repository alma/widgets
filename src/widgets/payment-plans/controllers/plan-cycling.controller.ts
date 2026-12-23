import type { ReactiveController, ReactiveControllerHost } from 'lit'

// The controller reads nothing from its host yet: its inputs come through getInputs.
export type PlanCyclingHost = ReactiveControllerHost

// The values that the host computes on each update.
export type PlanCyclingInputs = {
  iterateValues: number[]
  transitionDelay: number
  // Goes on after the first round, as the inline does on a computer.
  endless?: boolean
}

// Read on each update rather than through a change listener, which would outlive the widget.
const prefersReducedMotion = (): boolean =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false

// Highlights each value in turn, for one full round or without end. The host says what each move
// means.
export class PlanCyclingController implements ReactiveController {
  private readonly host: PlanCyclingHost

  private readonly getInputs: () => PlanCyclingInputs

  private timer: ReturnType<typeof setTimeout> | undefined

  private connected = false

  private value = 0

  // False once the shopper has chosen and once the round has ended.
  private running = true

  private chosen = false

  private loopedToFirst = false

  private stepFrom: number | undefined

  private steps = 0

  // Never reset, so a new start doesn't make the round longer.
  private iterationCount = 1

  // What the countdown last started from.
  private lastSyncKey: string | undefined

  constructor(host: PlanCyclingHost, getInputs: () => PlanCyclingInputs) {
    this.host = host
    this.getInputs = getInputs
    host.addController(this)
  }

  get current(): number {
    return this.value
  }

  // Stays true when a new suggested plan starts the round again.
  get hasChosen(): boolean {
    return this.chosen
  }

  // True after a step from the last value to the first, until the value changes again.
  get hasLoopedToFirst(): boolean {
    return this.loopedToFirst
  }

  // The value that the last step of the rotation replaced, until the value changes another way.
  get previous(): number | undefined {
    return this.stepFrom
  }

  // Counts the steps of the rotation only, so each one can play its animation again.
  get stepCount(): number {
    return this.steps
  }

  // Past the step back to the start, which only an endless rotation reaches.
  get isPastFirstRound(): boolean {
    return this.iterationCount > this.getInputs().iterateValues.length + 1
  }

  // The shopper's choice, which stops the round.
  choose(value: number): void {
    this.running = false
    this.stepFrom = undefined
    this.stop()
    if (!this.chosen) {
      this.chosen = true
      this.host.requestUpdate()
    }
    this.setValue(value)
  }

  // Shows the merchant's suggested plan, then goes on with the round.
  startAt(value: number): void {
    this.stepFrom = undefined
    this.setValue(value)
    this.running = true
    this.sync()
  }

  hostConnected(): void {
    this.connected = true
    this.sync()
  }

  // Announcements update the host too: only a change of state restarts the countdown.
  hostUpdate(): void {
    if (this.syncKey() !== this.lastSyncKey) {
      this.sync()
    }
  }

  hostDisconnected(): void {
    this.connected = false
    this.stop()
  }

  private syncKey(): string {
    const { iterateValues, transitionDelay, endless = false } = this.getInputs()
    // Endless turning off past the first round stops the rotation at once.
    return [iterateValues.join(), transitionDelay, endless, prefersReducedMotion()].join('|')
  }

  // A reconnect or a reload builds the line again, which would replay a fade that already ran.
  private sync(): void {
    if (this.stepFrom !== undefined) {
      this.stepFrom = undefined
      this.host.requestUpdate()
    }
    this.stop()
    this.start()
    this.lastSyncKey = this.syncKey()
  }

  private start(): void {
    const { iterateValues, transitionDelay, endless = false } = this.getInputs()
    // A negative delay turns cycling off.
    if (transitionDelay < 0 || prefersReducedMotion() || iterateValues.length === 0) {
      return
    }
    if (!iterateValues.includes(this.value) && this.running) {
      this.setValue(iterateValues[0])
    }
    // One value has nothing to rotate. At or past the end: endless may turn off in a later round.
    const stopsAtRoundEnd = !endless || iterateValues.length < 2
    if (stopsAtRoundEnd && this.iterationCount >= iterateValues.length + 1) {
      this.running = false
    }
    if (this.running && this.connected) {
      // The floor is one second.
      this.timer = setTimeout(this.tick, Math.max(transitionDelay, 1000))
    }
  }

  private stop(): void {
    clearTimeout(this.timer)
    this.timer = undefined
  }

  private readonly tick = (): void => {
    this.timer = undefined
    const { iterateValues } = this.getInputs()
    this.iterationCount += 1
    // A value that isn't in the list gives -1, so the next one is the first.
    const index = iterateValues.indexOf(this.value)
    const next = iterateValues[(index + 1) % iterateValues.length]
    if (next === this.value) {
      // With one plan, no update comes to end the round.
      this.start()
      return
    }
    this.steps += 1
    this.setValue(next, index === iterateValues.length - 1, this.value)
    this.start()
  }

  private setValue(value: number, loopedToFirst = false, stepFrom?: number): void {
    if (value !== this.value) {
      this.value = value
      this.loopedToFirst = loopedToFirst
      this.stepFrom = stepFrom
      this.host.requestUpdate()
    }
  }
}
