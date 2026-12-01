// Self-check: walks the reader through the seats, presses the blind button and compares what the
// Lens shows with values worked out beforehand. This is not LEAF. Off unless `run` is ticked, and it
// never runs outside the editor. It moves the reader through GoodSeatMain.readerOverride, because the
// tracked camera cannot be moved from a script; nothing else in the Lens uses that.

import {InteractionManager} from "InteractionKit.lspkg/Core/InteractionManager/InteractionManager"
import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {InteractorInputType} from "InteractionKit.lspkg/Core/Interactor/Interactor"
import {GoodSeatMain} from "./GoodSeatMain"

const START_S = 1.5
const MOVE_S = 1.2      // smoothing plus hold
const MID_S = 0.4       // the blind is still travelling
const BLIND_S = 2.2     // animation plus hold
const WALK_CM_S = 100   // constant, with a dead stop: the worst case for settling
const WALK_GRACE_S = 0.3 // the first moments of a walk, before the Lens can know it is one
const SETTLE_MAX_S = 0.35 // verdicts must be back within this of the stop (about 0.3 s and a frame)

const SEAT: Record<string, vec3> = {
  centre: new vec3(0, 0, 0), left: new vec3(-106, 0, -72), right: new vec3(106, 0, -72),
}

// tally (clear/harder/no) | verdicts | labels | button
const EXPECT: Record<string, [string, string, string]> = {
  "centre up": ["1/2/2", "A:no/backlit B:no/backlit C:clear/ D:harder/angled E:harder/angled",
    "A:Backlit B:Backlit D:Angled E:Angled"],
  "left up": ["2/2/1", "A:no/backlit B:harder/angled C:clear/ D:harder/angled E:clear/",
    "A:Backlit B:Angled D:Angled"],
  "right up": ["2/2/1", "A:clear/ B:harder/angled C:no/backlit D:clear/ E:harder/angled",
    "B:Angled C:Backlit E:Angled"],
  "centre down": ["3/2/0", "A:clear/ B:clear/ C:clear/ D:harder/angled E:harder/angled",
    "D:Angled E:Angled"],
  "left down": ["2/3/0", "A:harder/angled B:harder/angled C:clear/ D:harder/angled E:clear/",
    "A:Angled B:Angled D:Angled"],
  "right down": ["2/3/0", "A:clear/ B:harder/angled C:harder/angled D:clear/ E:harder/angled",
    "B:Angled C:Angled E:Angled"],
}

@component
export class SelfCheck extends BaseScriptComponent {
  @input
  @hint("Runs the self-check when the Lens starts in the editor. Leave off.")
  run: boolean = false

  private main!: GoodSeatMain
  private passed = 0
  private total = 0
  private steps: [number, () => void][] = []
  private probe?: (t: number) => void
  private probeStart = 0

  onAwake(): void {
    if (!this.run || !global.deviceInfoSystem.isEditor()) return
    this.createEvent("OnStartEvent").bind(() => {
      this.main = this.getSceneObject().getComponent(GoodSeatMain.getTypeName()) as GoodSeatMain
      this.createEvent("LateUpdateEvent").bind(() => { if (this.probe) this.probe(getTime() - this.probeStart) })
      this.plan()
      this.next()
    })
  }

  private plan(): void {
    const go = (seat: string) => this.steps.push([MOVE_S, () => { this.main.readerOverride = () => SEAT[seat] }])
    const check = (state: string, button: string) => this.steps.push([0, () => this.compare(state, state, button)])
    const visit = (seat: string, blind: string, button: string) => {
      go(seat)
      check(seat + " " + blind, button)
    }
    this.steps.push([START_S, () => {}])
    visit("centre", "up", "Lower blind")
    visit("left", "up", "Lower blind")
    visit("right", "up", "Lower blind")
    // Press at the right seat: the label changes at once, the verdicts only when the blind is down.
    this.steps.push([MID_S, () => this.press()])
    this.steps.push([BLIND_S, () => this.compare("right, blind moving", "right up", "Raise blind")])
    check("right down", "Raise blind")
    visit("left", "down", "Raise blind")
    visit("centre", "down", "Raise blind")
    this.steps.push([MID_S, () => this.press()])
    // Raising uncovers the window at once, but a verdict is held for a moment; check only the settled state.
    this.steps.push([BLIND_S, () => {}])
    check("centre up", "Lower blind")
    this.walkSteps()
    this.smallMoveSteps()
    this.steps.push([0, () => {
      this.probe = undefined
      this.main.readerOverride = undefined
      print(`[SelfCheck] TOTAL ${this.passed}/${this.total} ${this.passed === this.total ? "PASS" : "FAIL"}`)
    }])
  }

  /** Centre to left at walking pace, sampled every frame: no verdict on show in transit, then the right one soon after. */
  private walkSteps(): void {
    const a = SEAT.centre
    const b = SEAT.left
    const took = b.distance(a) / WALK_CM_S
    let frames = 0, wrong = 0, back = -1
    let entered = -1
    let first = ""
    this.steps.push([took + 1, () => {
      this.drive((t) => vec3.lerp(a, b, Math.min(1, t / took)), (t) => {
        const r = this.main.report()
        const moving = r.tally === "moving"
        if (moving && entered < 0) entered = t
        if (t > WALK_GRACE_S && t < took) {
          frames++
          if (!moving || r.verdicts !== "" || r.labels !== "" || r.tallyText !== "Moving") wrong++
        }
        if (t >= took && !moving && back < 0) {
          back = t - took
          first = r.tally + " " + r.verdicts
        }
      })
    }])
    this.steps.push([0, () => {
      this.line("walk: frames sampled in transit", "true", String(frames > 10))
      this.line("walk: frames with a verdict on show", "0", String(wrong))
      this.line("walk: back within " + SETTLE_MAX_S + " s of stopping", "true", String(back >= 0 && back <= SETTLE_MAX_S))
      const want = EXPECT["left up"]
      this.line("walk: first verdicts after stopping", want[0] + " " + want[1], first)
      print(`[SelfCheck] NOTE walk: ${frames} frames in transit, moving after ${entered.toFixed(2)} s, verdicts back ${back.toFixed(2)} s after the stop`)
    }])
  }

  /** Sitting still with sway, then a quick lean: neither may blank the verdicts. */
  private smallMoveSteps(): void {
    const c = SEAT.centre
    let frames = 0, blank = 0
    const watch = () => {
      frames++
      if (this.main.report().tally === "moving") blank++
    }
    const result = (name: string) => this.steps.push([0, () => {
      this.line(name + ": frames sampled", "true", String(frames > 10))
      this.line(name + ": frames without verdicts", "0", String(blank))
      print(`[SelfCheck] NOTE ${name}: ${frames} frames`)
      frames = blank = 0
      this.probe = undefined
    }])
    this.steps.push([MOVE_S, () => { this.probe = undefined; this.main.readerOverride = () => c }])
    this.steps.push([2, () => this.drive((t) => new vec3(3 * Math.sin(t * Math.PI * 2), 0, 0), watch)])
    result("sway 3 cm at 1 Hz")
    this.steps.push([MOVE_S, () => { this.main.readerOverride = () => c }])
    this.steps.push([1.2, () => this.drive((t) => {
      const u = Math.min(1, t / 0.8)
      return new vec3(25 * u * u * (3 - 2 * u), 0, 0)
    }, watch)])
    result("lean 25 cm in 0.8 s")
  }

  private drive(at: (t: number) => vec3, watch: (t: number) => void): void {
    const t0 = getTime()
    this.main.readerOverride = () => at(getTime() - t0)
    this.probeStart = t0
    this.probe = watch
  }

  /** Each step acts, then waits. */
  private next(): void {
    const s = this.steps.shift()
    if (!s) return
    s[1]()
    const e = this.createEvent("DelayedCallbackEvent")
    e.bind(() => this.next())
    e.reset(s[0])
  }

  /**
   * Press and release through InteractionKit's dispatcher, so the Interactable, UIKit's Button and the Lens's
   * own listener all run as in a real press. Aiming (the ray cast) is not part of this.
   */
  private press(): void {
    const ik = InteractionManager.getInstance()
    const button = this.main.blindButton
    const target = button.getComponent(Interactable.getTypeName()) as Interactable
    const interactor = ik.getInteractorsByType(InteractorInputType.Mouse)[0]
    this.line("button is reachable", "true", String(!!target && target.enabled && button.isEnabledInHierarchy && !!interactor))
    if (!target || !interactor) return
    ik.dispatchEvent({target, interactor, eventName: "HoverEnter"})
    ik.dispatchEvent({target, interactor, eventName: "TriggerStart"})
    ik.dispatchEvent({target, interactor, eventName: "TriggerEnd"})
    ik.dispatchEvent({target, interactor, eventName: "HoverExit"})
  }

  private compare(name: string, state: string, button: string): void {
    const want = EXPECT[state]
    const got = this.main.report()
    this.line(name + " tally", want[0], got.tally)
    this.line(name + " verdicts", want[1], got.verdicts)
    this.line(name + " labels", want[2], got.labels)
    this.line(name + " tally text", want[0].charAt(0) + " of 5 clear", got.tallyText)
    this.line(name + " button", button, got.button)
  }

  private line(name: string, want: string, got: string): void {
    this.total++
    if (want === got) this.passed++
    print(`[SelfCheck] ${want === got ? "PASS" : "FAIL"} ${name}: ${got}${want === got ? "" : " (expected " + want + ")"}`)
  }
}
