// Good Seat: technical prototype. Head position is the only continuous input; the guests and
// the window are hand-placed stand-ins. All judging is in Sightline.ts; this file feeds it the
// main camera position, steadies the result, and draws it.
// World cm, y = 0 is seated eye level, reader starts at the origin looking along -Z.

import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {System3} from "UIKit.lspkg/Scripts/Themes/System-3.0/System3"
import {ThemeService} from "UIKit.lspkg/Scripts/Themes/ThemeService"
import {arc, dashedMesh, fillMesh, solidMesh} from "./Ribbon"
import {judgeAll, Level, P3, Reason, Room, tally, Verdict, viewAngle} from "./Sightline"

const LINE_MAT = requireAsset("../Materials/LineMat.mat") as Material

const ROOM: Room = {
  guests: [
    {id: "A", head: {x: -60, y: 0, z: -144}},
    {id: "B", head: {x: 0, y: 0, z: -144}},
    {id: "C", head: {x: 60, y: 0, z: -144}},
    {id: "D", head: {x: -60, y: 0, z: 0}},
    {id: "E", head: {x: 60, y: 0, z: 0}},
  ],
  tableCentre: {x: 0, y: 0, z: -72},
  window: {x0: -130, x1: 70, y0: -30, y1: 90, wallZ: -272},
  blindDown: false,
}
const TABLE = {y: -35, z: -72, halfW: 95, halfD: 42}

const ACCENT = new vec4(0.2, 1, 0.55, 1)      // only ever means "clear"
const LIGHT = new vec4(0.86, 0.9, 1, 1)       // everything else that matters
const FAINT = new vec4(0.42, 0.45, 0.52, 1)   // furniture outlines

// Steadying. Position is low-passed; a guest's level must then stay changed for HOLD_S, and
// the reader must have left a DEADBAND_CM ball around the point of the last change.
const SMOOTH_TAU_S = 0.12
const HOLD_S = 0.2
const DEADBAND_CM = 1.5
const TELEPORT_CM = 40

const BLIND_S = 0.7
const SLATS = 9
const SEAT_NEAR_CM = 45
const REASON_TEXT: Record<Reason, string> = {
  "": "", angled: "Angled", profile: "Side view", turned: "Turned away", backlit: "Backlit", blocked: "Blocked",
}

const FRONT = new vec3(0, 0, 1)
const SIDE = new vec3(1, 0, 0)
const UP = new vec3(0, 1, 0)

interface GuestView {
  id: string
  head: vec3
  front: SceneObject
  profile: SceneObject
  outlines: Record<Level, SceneObject>[]   // [front, profile]
  mouths: Record<Level, SceneObject>[]
  label: Text
  labelObj: SceneObject
  showFront: boolean
  shown?: Verdict
  pending: string
  pendingFor: number
  anchor?: vec3
}

@component
export class GoodSeatMain extends BaseScriptComponent {
  // Readable by tests and the runtime inspector.
  verdicts: Verdict[] = []
  counts: Record<Level, number> = {clear: 0, harder: 0, no: 0}
  blindProgress = 0

  private room: Room = ROOM
  private cam!: Transform
  private reader?: vec3
  private guests: GuestView[] = []
  private accentMat!: Material
  private lightMat!: Material
  private faintMat!: Material
  private blindTarget = 0
  private slats: SceneObject[] = []
  private tallyText!: Text
  private buttonText!: Text
  private seats: {pos: vec3; ring: SceneObject; dot: SceneObject; label: SceneObject}[] = []

  onAwake(): void {
    ThemeService.getInstance().setTheme(System3)
    this.accentMat = this.colored(ACCENT)
    this.lightMat = this.colored(LIGHT)
    this.faintMat = this.colored(FAINT)

    this.buildTable()
    this.buildWindow()
    ROOM.guests.forEach((g) => this.guests.push(this.buildGuest(g.id, new vec3(g.head.x, g.head.y, g.head.z))))
    this.buildTally()
    this.buildSeats()
    this.buildButton()

    this.createEvent("OnStartEvent").bind(() => {
      this.cam = WorldCameraFinderProvider.getInstance().getTransform()
      this.createEvent("UpdateEvent").bind(() => this.update())
    })
  }

  // ─── Per-frame ────────────────────────────────────────────────────────────
  private update(): void {
    const dt = Math.min(getDeltaTime(), 0.1)
    const raw = this.cam.getWorldPosition()
    this.reader = !this.reader || raw.distance(this.reader) > TELEPORT_CM
      ? raw : vec3.lerp(this.reader, raw, 1 - Math.exp(-dt / SMOOTH_TAU_S))

    this.stepBlind(dt)
    const p: P3 = {x: this.reader.x, y: this.reader.y, z: this.reader.z}
    const raws = judgeAll(p, this.room)
    let changed = false
    this.guests.forEach((g, i) => {
      if (this.settle(g, raws[i], dt)) changed = true
      this.poseGuest(g, p, raw)
    })
    if (changed) {
      this.verdicts = this.guests.map((g) => g.shown!)
      this.counts = tally(this.verdicts)
      this.tallyText.text = `Clear ${this.counts.clear} of ${this.guests.length}`
      print("[GoodSeat] " + JSON.stringify(this.counts) + " " +
        this.verdicts.map((v) => `${v.id}:${v.level}${v.reason ? "/" + v.reason : ""}`).join(" "))
    }
    this.poseSeats(raw)
  }

  /** Commit a guest's new verdict only when it is steady. Returns true when the shown one changed. */
  private settle(g: GuestView, v: Verdict, dt: number): boolean {
    const key = v.level + v.reason
    if (g.shown && key === g.shown.level + g.shown.reason) {
      g.shown = v
      g.pendingFor = 0
      return false
    }
    if (g.shown) {
      g.pendingFor = key === g.pending ? g.pendingFor + dt : 0
      g.pending = key
      const moved = !g.anchor || this.reader!.distance(g.anchor) > DEADBAND_CM
      if (g.pendingFor < HOLD_S || !moved) return false
    }
    g.shown = v
    g.pendingFor = 0
    g.anchor = this.reader
    this.paint(g)
    return true
  }

  private paint(g: GuestView): void {
    const v = g.shown!
    const levels: Level[] = ["clear", "harder", "no"]
    for (const set of g.outlines.concat(g.mouths)) levels.forEach((l) => { set[l].enabled = l === v.level })
    g.labelObj.enabled = v.level !== "clear"
    g.label.text = REASON_TEXT[v.reason]
  }

  private poseGuest(g: GuestView, reader: P3, eye: vec3): void {
    const a = viewAngle(ROOM.guests.find((o) => o.id === g.id)!, reader, ROOM.tableCentre)
    const off = Math.min(a, 180 - a)   // how far from seeing the front/back outline flat
    if (g.showFront ? off > 62 : off < 55) g.showFront = !g.showFront
    g.front.enabled = g.showFront
    g.profile.enabled = !g.showFront
    const t = g.labelObj.getTransform()
    this.face(t, eye)
    const s = this.textScale(t.getWorldPosition(), eye)
    t.setLocalScale(new vec3(s, s, s))
  }

  private poseSeats(eye: vec3): void {
    for (const s of this.seats) {
      const here = Math.sqrt((eye.x - s.pos.x) ** 2 + (eye.z - s.pos.z) ** 2) < SEAT_NEAR_CM
      s.dot.enabled = here
      s.label.enabled = !here
      const t = s.label.getTransform()
      this.face(t, eye)
      const k = this.textScale(t.getWorldPosition(), eye)
      t.setLocalScale(new vec3(k, k, k))
    }
  }

  /** Constant apparent size, bounded so a close label does not shrink to nothing. */
  private textScale(pos: vec3, eye: vec3): number {
    return Math.max(0.55, Math.min(2.2, pos.distance(eye) / 110))
  }

  private face(t: Transform, eye: vec3): void {
    const d = eye.sub(t.getWorldPosition())
    if (d.length > 1) t.setWorldRotation(quat.lookAt(d.normalize(), UP))
  }

  // ─── Blind ────────────────────────────────────────────────────────────────
  private toggleBlind(): void {
    this.blindTarget = this.blindTarget === 1 ? 0 : 1
    this.buttonText.text = this.blindTarget === 1 ? "Raise blind" : "Lower blind"
  }

  private stepBlind(dt: number): void {
    if (this.blindProgress !== this.blindTarget) {
      const d = dt / BLIND_S
      this.blindProgress = this.blindTarget > this.blindProgress
        ? Math.min(1, this.blindProgress + d) : Math.max(0, this.blindProgress - d)
      const e = this.blindProgress * this.blindProgress * (3 - 2 * this.blindProgress)
      const w = ROOM.window
      this.slats.forEach((s, i) => {
        s.enabled = this.blindProgress > 0
        const y = w.y1 - (w.y1 - w.y0) * e * (i + 1) / SLATS
        s.getTransform().setLocalPosition(new vec3((w.x0 + w.x1) / 2, y, w.wallZ + 1))
      })
      // The window only counts as covered once the blind is all the way down.
      const down = this.blindProgress === 1
      if (down !== this.room.blindDown) {
        this.room = {...this.room, blindDown: down}
        // The room changed, not the reader, so the movement deadband must not hold it back.
        this.guests.forEach((g) => { g.anchor = undefined })
      }
    }
  }

  // ─── Building ─────────────────────────────────────────────────────────────
  private colored(c: vec4): Material {
    const m = LINE_MAT.clone()
    m.mainPass.baseColor = c
    m.mainPass.twoSided = true
    return m
  }

  private obj(parent: SceneObject, name: string, pos?: vec3): SceneObject {
    const o = global.scene.createSceneObject(name)
    o.setParent(parent)
    if (pos) o.getTransform().setLocalPosition(pos)
    return o
  }

  private draw(parent: SceneObject, name: string, mesh: RenderMesh, mat: Material): SceneObject {
    const o = this.obj(parent, name)
    const r = o.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
    r.mesh = mesh
    r.mainMaterial = mat
    return o
  }

  private text(host: SceneObject, s: string, size: number, w: number, h: number): Text {
    const t = host.createComponent("Component.Text") as Text
    t.text = s
    t.size = size
    t.weight = 700
    t.depthTest = true
    t.layoutRect = Rect.create(-w / 2, w / 2, -h / 2, h / 2)
    t.horizontalOverflow = HorizontalOverflow.Overflow
    t.horizontalAlignment = HorizontalAlignment.Center
    t.verticalAlignment = VerticalAlignment.Center
    t.textFill.mode = TextFillMode.Solid
    t.textFill.color = new vec4(1, 1, 1, 1)
    return t
  }

  private buildGuest(id: string, head: vec3): GuestView {
    const root = this.obj(this.getSceneObject(), "Guest " + id, head)
    const c = ROOM.tableCentre
    root.getTransform().setWorldRotation(quat.lookAt(new vec3(c.x - head.x, 0, c.z - head.z).normalize(), UP))

    const levels: Level[] = ["clear", "harder", "no"]
    const shape = (parent: SceneObject, lines: vec3[][], normal: vec3): Record<Level, SceneObject> => ({
      clear: this.draw(parent, "Outline clear", solidMesh(lines, 2.0, normal), this.accentMat),
      harder: this.draw(parent, "Outline harder", solidMesh(lines, 0.7, normal), this.lightMat),
      no: this.draw(parent, "Outline no", dashedMesh(lines, 1.1, normal, 4, 3.2), this.lightMat),
    })
    const mouth = (parent: SceneObject, pts: vec3[], normal: vec3): Record<Level, SceneObject> => ({
      clear: this.draw(parent, "Mouth clear", fillMesh(pts), this.accentMat),
      harder: this.draw(parent, "Mouth harder", solidMesh([pts], 0.6, normal), this.lightMat),
      no: this.draw(parent, "Mouth no", solidMesh([pts], 0.6, normal), this.lightMat),
    })

    // Front: head, neck and shoulders as one open line. Local +Z is the way the guest faces.
    const xy = (a: number, b: number) => new vec3(a, b, 0)
    const front = this.obj(root, "Front")
    const frontLine: vec3[] = ([xy(-22, -33)] as vec3[])
      .concat(arc(-14, -27, 8, 8, 180, 90, 5, xy))
      .concat([xy(-5, -17), xy(-4.6, -10.5)])
      .concat(arc(0, 0.5, 8.5, 12, 237, -57, 26, xy))
      .concat([xy(5, -17)])
      .concat(arc(14, -27, 8, 8, 90, 0, 5, xy))
      .concat([xy(22, -33)])
    const frontMouth = arc(0, -5.5, 3.4, 1.4, 0, 360, 16, (a, b) => new vec3(a, b, 0.6))

    // Profile: the same head from the side, nose toward +Z.
    const zy = (a: number, b: number) => new vec3(0, b, a)
    const profile = this.obj(root, "Profile")
    const sideLine: vec3[] = ([zy(-12, -33), zy(-11, -24), zy(-7, -17), zy(-6.5, -10)] as vec3[])
      .concat(arc(-1, 2.5, 9.5, 10, 225, 45, 16, zy))
      .concat([zy(7.6, 4), zy(8, 1.5), zy(11, -2.6), zy(8, -3.6), zy(8.8, -5.2), zy(7.6, -6), zy(8.6, -7.2),
        zy(7.4, -8.6), zy(7.6, -11), zy(4, -12.4), zy(2.6, -13), zy(3, -18), zy(9, -23), zy(11, -33)])
    const sideMouth = [zy(9.2, -5), zy(5.2, -5.6), zy(5.2, -6.6), zy(9.2, -7.2), zy(9.2, -5)]

    const outlines = [shape(front, [frontLine], FRONT), shape(profile, [sideLine], SIDE)]
    const mouths = [mouth(front, frontMouth, FRONT), mouth(profile, sideMouth, SIDE)]
    for (const set of outlines.concat(mouths)) levels.forEach((l) => { set[l].enabled = false })

    const labelObj = this.obj(this.getSceneObject(), "Label " + id, head.add(new vec3(0, 20, 0)))
    const label = this.text(labelObj, "", 52, 24, 4)
    labelObj.enabled = false
    return {id, head, front, profile, outlines, mouths, label, labelObj, showFront: true, pending: "", pendingFor: 0}
  }

  private buildTable(): void {
    const {y, z, halfW: w, halfD: d} = TABLE
    const p = (x: number, dz: number) => new vec3(x, y, z + dz)
    this.draw(this.getSceneObject(), "Table", solidMesh(
      [[p(-w, -d), p(w, -d), p(w, d), p(-w, d), p(-w, -d)]], 1.4, UP), this.faintMat)
  }

  private buildWindow(): void {
    const w = ROOM.window
    const p = (x: number, y: number) => new vec3(x, y, w.wallZ)
    const root = this.obj(this.getSceneObject(), "Window")
    this.draw(root, "Window frame", solidMesh(
      [[p(w.x0, w.y0), p(w.x1, w.y0), p(w.x1, w.y1), p(w.x0, w.y1), p(w.x0, w.y0)]], 3, FRONT), this.lightMat)
    const half = (w.x1 - w.x0) / 2 - 2
    for (let i = 0; i < SLATS; i++) {
      const last = i === SLATS - 1
      const slat = this.draw(root, "Blind slat " + i,
        solidMesh([[new vec3(-half, 0, 0), new vec3(half, 0, 0)]], last ? 5 : 2.2, FRONT),
        last ? this.lightMat : this.faintMat)
      slat.enabled = false
      this.slats.push(slat)
    }
  }

  private buildTally(): void {
    const o = this.obj(this.getSceneObject(), "Tally", new vec3(0, TABLE.y + 3.5, -98))
    // Leans back on the table so it faces the reader's starting eyes.
    this.face(o.getTransform(), new vec3(0, 0, 0))
    this.tallyText = this.text(o, "", 54, 30, 4.5)
  }

  private buildSeats(): void {
    const ring = arc(0, 0, 5, 5, 0, 360, 28, (a, b) => new vec3(a, 0, b))
    const ringMesh = solidMesh([ring], 1, UP)
    const dotMesh = fillMesh(arc(0, 0, 3, 3, 0, 360, 20, (a, b) => new vec3(a, 0, b)))
    const add = (name: string, seat: vec3, marker: vec3) => {
      const o = this.obj(this.getSceneObject(), "Seat " + name, marker)
      const r = this.draw(o, "Ring", ringMesh, this.lightMat)
      const dot = this.draw(o, "Dot", dotMesh, this.lightMat)
      const label = this.obj(o, "Seat label", new vec3(0, 8, 0))
      this.text(label, name, 44, 20, 4)
      this.seats.push({pos: seat, ring: r, dot, label})
    }
    const y = TABLE.y + 1
    add("Left", new vec3(-128, 0, -72), new vec3(-TABLE.halfW + 9, y, -72))
    add("Centre", new vec3(0, 0, 0), new vec3(0, y, TABLE.z + TABLE.halfD - 9))
    add("Right", new vec3(128, 0, -72), new vec3(TABLE.halfW - 9, y, -72))
  }

  private buildButton(): void {
    const o = this.obj(this.getSceneObject(), "BlindButton", new vec3(0, -22, -47))
    this.face(o.getTransform(), new vec3(0, 0, 0))
    const b = o.createComponent(Button.getTypeName()) as Button
    b.size = new vec3(17, 6.5, 1.5)   // before init
    const label = this.obj(o, "BlindButtonLabel", new vec3(0, 0, 1.2))
    this.buttonText = this.text(label, "Lower blind", 44, 15, 3)
    b.onTriggerUp.add(() => this.toggleBlind())
  }
}
