// Self-check: walks the reader through the seats, presses the blind button and compares what the
// Lens shows with values worked out beforehand. This is not LEAF. Off unless `run` is ticked, and it
// never runs outside the editor. Every check is labelled with the design brief's done criterion (C1-C5).
// C1-C4 move the reader through GoodSeatMain.readerOverride; C5 needs the real view, so it pauses
// DeviceTracking, poses the camera at each chair and projects what is drawn with the camera itself.

import {InteractionManager} from "InteractionKit.lspkg/Core/InteractionManager/InteractionManager"
import {Interactable} from "InteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {InteractorInputType} from "InteractionKit.lspkg/Core/Interactor/Interactor"
import {GoodSeatMain, HEAD_H, HEAD_R} from "./GoodSeatMain"

const START_S = 1.5
const MOVE_S = 1.2      // smoothing plus hold
const MID_S = 0.4       // the blind is still travelling
const BLIND_S = 2.2     // animation plus hold
const WALK_CM_S = 100   // constant, with a dead stop: the worst case for settling
const WALK_GRACE_S = 0.3 // the first moments of a walk, before the Lens can know it is one
const SETTLE_MAX_S = 0.35 // verdicts must be back within this of the stop (about 0.3 s and a frame)
const LOOK_DOWN_DEG = 10 // C5: looking across the table at the far row
const LABEL_HALF_HIGH = 0.016
const OUTLINE_HALF = 1   // half the "clear" outline's 2 cm width
const WINDOW_BOTTOM = -30

const SEAT: Record<string, vec3> = {
  centre: new vec3(0, 0, 0), left: new vec3(-106, 0, -72), right: new vec3(106, 0, -72),
}

// tally (clear/harder/no) | verdicts | labels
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
  private byCriterion: Record<string, [number, number]> = {}
  private steps: [number, () => void][] = []
  private probe?: (t: number) => void
  private probeStart = 0
  private camObj?: SceneObject
  private camera?: Camera
  private tracking?: DeviceTracking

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
    const check = (c: string, state: string, button: string, name?: string) =>
      this.steps.push([0, () => this.compare(c, name || state, state, button)])
    const visit = (c: string, seat: string, blind: string, button: string) => {
      go(seat)
      check(c, seat + " " + blind, button)
    }
    this.steps.push([START_S, () => {}])

    // C1: centre chair, window open.
    visit("C1", "centre", "up", "Lower blind")

    // C2: lower the blind from the centre chair; it must visibly move, then the centre shows 3/2/0.
    let raisedY = 0
    this.steps.push([0, () => { raisedY = this.main.blindReport().bottomY }])
    this.steps.push([MID_S, () => this.press("C2")])
    this.steps.push([BLIND_S, () => {
      const b = this.main.blindReport()
      this.line("C2", "lowering: blind part way down", "true", String(b.progress > 0 && b.progress < 1 && b.bottomY < raisedY - 5))
      print(`[SelfCheck] NOTE C2 lowering: progress ${b.progress.toFixed(2)}, bottom slat ${raisedY.toFixed(1)} -> ${b.bottomY.toFixed(1)} cm`)
      this.compare("C2", "centre, blind lowering", "centre up", "Raise blind")
    }])
    this.steps.push([0, () => {
      const b = this.main.blindReport()
      // progress, and the bottom slat's height in whole cm
      this.line("C2", "lowered: blind progress and bottom slat (cm)", `1 ${WINDOW_BOTTOM}`, `${b.progress} ${Math.round(b.bottomY)}`)
    }])
    check("C2", "centre down", "Raise blind")

    // C3: end chairs with the blind down.
    visit("C3", "left", "down", "Raise blind")
    visit("C3", "right", "down", "Raise blind")

    // C2: raise it again from the centre chair: criterion 1 comes back.
    go("centre")
    let downY = 0
    this.steps.push([0, () => { downY = this.main.blindReport().bottomY }])
    this.steps.push([MID_S, () => this.press("C2")])
    this.steps.push([BLIND_S, () => {
      const b = this.main.blindReport()
      this.line("C2", "raising: blind part way up", "true", String(b.progress > 0 && b.progress < 1 && b.bottomY > downY + 5))
    }])
    check("C2", "centre up", "Lower blind", "raised again: centre up as C1")

    // C3: end chairs with the window open.
    visit("C3", "left", "up", "Lower blind")
    visit("C3", "right", "up", "Lower blind")

    // C4: walking between chairs.
    go("centre")
    this.walkSteps()
    this.smallMoveSteps()

    // C5: the real view from each chair.
    this.viewSteps()

    this.steps.push([0, () => {
      this.probe = undefined
      this.main.readerOverride = undefined
      Object.keys(this.byCriterion).sort().forEach((c) => {
        const [p, n] = this.byCriterion[c]
        print(`[SelfCheck] ${c} ${p}/${n} ${p === n ? "PASS" : "FAIL"}`)
      })
      print(`[SelfCheck] TOTAL ${this.passed}/${this.total} ${this.passed === this.total ? "PASS" : "FAIL"}`)
    }])
  }

  /** Centre to left at walking pace, sampled every frame: nothing judged in transit, then verdicts and words soon after. */
  private walkSteps(): void {
    const a = SEAT.centre
    const b = SEAT.left
    const took = b.distance(a) / WALK_CM_S
    let frames = 0, verdictOn = 0, wordOn = 0, notMoving = 0, back = -1
    let entered = -1
    let first = "", words = ""
    this.steps.push([took + 1, () => {
      this.drive((t) => vec3.lerp(a, b, Math.min(1, t / took)), (t) => {
        const r = this.main.report()
        const moving = r.tally === "moving"
        if (moving && entered < 0) entered = t
        if (t > WALK_GRACE_S && t < took) {
          frames++
          if (!moving || r.verdicts !== "") verdictOn++
          if (r.labels !== "") wordOn++
          if (r.tallyText !== "Moving") notMoving++
        }
        if (t >= took && !moving && back < 0) {
          back = t - took
          first = r.tally + " " + r.verdicts
          words = r.labels
        }
      })
    }])
    this.steps.push([0, () => {
      const want = EXPECT["left up"]
      this.line("C4", "walk: frames sampled in transit", "true", String(frames > 10))
      this.line("C4", "walk: frames with a verdict on show", "0", String(verdictOn))
      this.line("C4", "walk: frames with a reason word on show", "0", String(wordOn))
      this.line("C4", "walk: frames whose tally is not \"Moving\"", "0", String(notMoving))
      this.line("C4", "walk: back within " + SETTLE_MAX_S + " s of stopping", "true", String(back >= 0 && back <= SETTLE_MAX_S))
      this.line("C4", "walk: first verdicts after stopping", want[0] + " " + want[1], first)
      this.line("C4", "walk: first reason words after stopping", want[2], words)
      print(`[SelfCheck] NOTE C4 walk: ${frames} frames in transit, moving after ${entered.toFixed(2)} s, verdicts back ${back.toFixed(2)} s after the stop`)
    }])
  }

  /** Sitting still with sway, then a quick lean: neither may blank the verdicts (brief: small leans are judged as usual). */
  private smallMoveSteps(): void {
    const c = SEAT.centre
    let frames = 0, blank = 0
    const watch = () => {
      frames++
      if (this.main.report().tally === "moving") blank++
    }
    const result = (name: string) => this.steps.push([0, () => {
      this.line("C4", name + ": frames sampled", "true", String(frames > 10))
      this.line("C4", name + ": frames without verdicts", "0", String(blank))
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

  // ─── C5: the view ─────────────────────────────────────────────────────────
  private findCamera(): void {
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
      const o = global.scene.getRootObject(i)
      const cam = o.getComponent("Component.Camera") as Camera
      if (!isNull(cam)) {
        this.camObj = o
        this.camera = cam
        this.tracking = o.getComponent("Component.DeviceTracking") as DeviceTracking
        return
      }
    }
  }

  private viewSteps(): void {
    this.steps.push([0, () => {
      this.probe = undefined
      this.main.readerOverride = undefined
      this.findCamera()
      if (this.tracking && !isNull(this.tracking)) this.tracking.enabled = false
    }])
    for (const seat of ["centre", "left", "right"]) {
      const at = SEAT[seat]
      this.steps.push([MOVE_S + 0.5, () => this.poseCamera(at)])
      this.steps.push([0, () => this.checkView(seat, at)])
    }
    this.steps.push([0.2, () => {
      if (this.tracking && !isNull(this.tracking)) this.tracking.enabled = true
    }])
  }

  /** From the chair, look across the table at the middle of the far row (halfway between A and C), 10 degrees down. */
  private poseCamera(at: vec3): void {
    const toward = (x: number) => new vec3(x - at.x, 0, -170 - at.z).normalize()
    const flat = toward(-37).add(toward(37)).normalize()
    const e = LOOK_DOWN_DEG * Math.PI / 180
    const d = flat.uniformScale(Math.cos(e)).add(new vec3(0, -Math.sin(e), 0))
    const t = this.camObj!.getTransform()
    t.setWorldPosition(at)
    t.setWorldRotation(quat.lookAt(d.uniformScale(-1), new vec3(0, 1, 0)))   // a camera looks along its local -Z
  }

  private margin = 1   // smallest distance of a checked face or word point from the view's edge, as a share of the view

  private inView(p: vec3, keep = false): boolean {
    const t = this.camObj!.getTransform()
    if (p.sub(t.getWorldPosition()).dot(t.back) <= 0) return false
    const s = this.camera!.worldSpaceToScreenSpace(p)
    if (keep) this.margin = Math.min(this.margin, s.x, 1 - s.x, s.y, 1 - s.y)
    return s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1
  }

  private checkView(seat: string, at: vec3): void {
    const c = "C5"
    const t = this.camObj!.getTransform()
    const posed = t.getWorldPosition().distance(at) < 1
    this.line(c, seat + ": camera posed at the chair", "true", String(posed))
    if (!posed) return
    const r = t.right, u = t.up
    const report = this.main.sceneReport()
    const far = report.filter((g) => g.id === "A" || g.id === "B" || g.id === "C")

    // The three far faces, whole: both sides of the head, crown and chin, to the outer edge of the thickest outline (2 cm).
    this.margin = 1
    const cutHeads = far.filter((g) => {
      const mid = g.head.add(new vec3(0, 1, 0))
      const w = HEAD_R + OUTLINE_HALF, h = HEAD_H + OUTLINE_HALF
      return ![mid.add(r.uniformScale(w)), mid.sub(r.uniformScale(w)),
        mid.add(u.uniformScale(h)), mid.sub(u.uniformScale(h))].map((p) => this.inView(p, true)).every((x) => x)
    }).map((g) => g.id)
    this.line(c, seat + ": far faces A B C whole in view; cut", "", cutHeads.join(" "))

    // Their words: both ends and top and bottom of each word that is on show.
    const worded = far.filter((g) => g.labelOn)
    const cutWords = worded.filter((g) => {
      const hh = LABEL_HALF_HIGH * g.label.distance(t.getWorldPosition())
      return ![g.label.add(r.uniformScale(g.labelHalfW)), g.label.sub(r.uniformScale(g.labelHalfW)),
        g.label.add(u.uniformScale(hh)), g.label.sub(u.uniformScale(hh))].map((p) => this.inView(p, true)).every((x) => x)
    }).map((g) => g.id)
    const s = this.camera!.worldSpaceToScreenSpace(t.getWorldPosition().add(t.back))
    print(`[SelfCheck] NOTE C5 ${seat}: smallest margin of a far face or word to the view's edge: ${(this.margin * 100).toFixed(1)} % of the view` +
      ` (aspect ${this.camera!.aspect.toFixed(3)}, centre ${s.x.toFixed(2)},${s.y.toFixed(2)})`)
    const expectWords = EXPECT[seat + " up"][2].split(" ").filter((w) => "ABC".indexOf(w.charAt(0)) >= 0).join(" ")
    this.line(c, seat + ": far faces' words on show", expectWords, worded.map((g) => `${g.id}:${g.text}`).join(" "))
    this.line(c, seat + ": far faces' words whole in view; cut", "", cutWords.join(" "))

    // Chevrons: every guest out of view who is not clear has one on its side; each one points at such a guest,
    // in that guest's line style, and is itself in view.
    const cues = this.main.cueReport()
    const out = report.filter((g) => g.level !== "clear" && g.level !== "moving" && !this.inView(g.head))
    const missing = out.filter((g) => {
      const side = g.head.sub(t.getWorldPosition()).dot(r) < 0 ? -1 : 1
      return !cues.some((q) => q.side === side)
    }).map((g) => g.id)
    const want = ["-1", "1"].filter((s) => out.some((g) => (g.head.sub(t.getWorldPosition()).dot(r) < 0 ? "-1" : "1") === s))
    this.line(c, seat + ": out-of-view guests not clear with no chevron on their side", "", missing.join(" "))
    const bad = cues.filter((q) => {
      const g = report.filter((x) => x.id === q.guest)[0]
      return !g || g.level === "clear" || !q.styled || !this.inView(q.pos)
    }).map((q) => q.guest)
    this.line(c, seat + ": chevrons wrong (clear guest, wrong style or out of view)", "", bad.join(" "))
    print(`[SelfCheck] NOTE C5 ${seat}: out of view and not clear: ${out.map((g) => g.id + ":" + g.level).join(" ") || "none"};` +
      ` chevrons: ${cues.map((q) => (q.side < 0 ? "left->" : "right->") + q.guest).join(" ") || "none"}; sides wanted ${want.join(",") || "none"}`)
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
  private press(c: string): void {
    const ik = InteractionManager.getInstance()
    const button = this.main.blindButton
    const target = button.getComponent(Interactable.getTypeName()) as Interactable
    const interactor = ik.getInteractorsByType(InteractorInputType.Mouse)[0]
    this.line(c, "button is reachable", "true", String(!!target && target.enabled && button.isEnabledInHierarchy && !!interactor))
    if (!target || !interactor) return
    ik.dispatchEvent({target, interactor, eventName: "HoverEnter"})
    ik.dispatchEvent({target, interactor, eventName: "TriggerStart"})
    ik.dispatchEvent({target, interactor, eventName: "TriggerEnd"})
    ik.dispatchEvent({target, interactor, eventName: "HoverExit"})
  }

  private compare(c: string, name: string, state: string, button: string): void {
    const want = EXPECT[state]
    const got = this.main.report()
    this.line(c, name + " tally", want[0], got.tally)
    this.line(c, name + " verdicts", want[1], got.verdicts)
    this.line(c, name + " reason words", want[2], got.labels)
    this.line(c, name + " tally text", want[0].charAt(0) + " of 5 clear", got.tallyText)
    this.line(c, name + " button", button, got.button)
  }

  private line(c: string, name: string, want: string, got: string): void {
    const ok = want === got
    this.total++
    if (ok) this.passed++
    const n = this.byCriterion[c] || [0, 0]
    this.byCriterion[c] = [n[0] + (ok ? 1 : 0), n[1] + 1]
    print(`[SelfCheck] ${ok ? "PASS" : "FAIL"} ${c} ${name}: ${got}${ok ? "" : " (expected " + want + ")"}`)
  }
}
