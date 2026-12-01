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

  onAwake(): void {
    if (!this.run || !global.deviceInfoSystem.isEditor()) return
    this.createEvent("OnStartEvent").bind(() => {
      this.main = this.getSceneObject().getComponent(GoodSeatMain.getTypeName()) as GoodSeatMain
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
    this.steps.push([0, () => {
      this.main.readerOverride = undefined
      print(`[SelfCheck] TOTAL ${this.passed}/${this.total} ${this.passed === this.total ? "PASS" : "FAIL"}`)
    }])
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
