// Good Seat: technical prototype. Head pose is the only continuous input; the guests and the
// window are hand-placed stand-ins. All judging is in Sightline.ts; this file feeds it the main
// camera position, steadies the result, and draws it.
// World cm, y = 0 is seated eye level, reader starts at the origin looking along -Z.

import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {System3} from "UIKit.lspkg/Scripts/Themes/System-3.0/System3"
import {ThemeService} from "UIKit.lspkg/Scripts/Themes/ThemeService"
import {arc, dashedMesh, fillMesh, rowsMesh, solidMesh} from "./Ribbon"
import {judgeAll, Level, P3, Reason, Room, tally, Verdict} from "./Sightline"

const LINE_MAT = requireAsset("../Materials/LineMat.mat") as Material

const ROOM: Room = {
  guests: [
    // The far three sit close enough together for the centre seat and each end seat to hold them whole in one view.
    {id: "A", head: {x: -37, y: 0, z: -170}},
    {id: "B", head: {x: 0, y: 0, z: -170}},
    {id: "C", head: {x: 37, y: 0, z: -170}},
    {id: "D", head: {x: -48, y: 0, z: 0}},
    {id: "E", head: {x: 48, y: 0, z: 0}},
  ],
  tableCentre: {x: 0, y: 0, z: -72},
  window: {x0: -104, x1: 44, y0: -30, y1: 90, wallZ: -272},
  blindDown: false,
}
const TABLE = {y: -35, z: -72, halfW: 75, halfD: 42}
const SEATS = [
  {name: "Left", pos: new vec3(-106, 0, -72), marker: new vec3(-TABLE.halfW + 12, TABLE.y, -72)},
  {name: "Centre", pos: new vec3(0, 0, 0), marker: new vec3(0, TABLE.y, TABLE.z + TABLE.halfD - 12)},
  {name: "Right", pos: new vec3(106, 0, -72), marker: new vec3(TABLE.halfW - 12, TABLE.y, -72)},
]

// Additive display: dark is transparent, so dim fills read as faint glass but still hide what is behind.
const rgb = (r: number, g: number, b: number) => new vec4(r, g, b, 1)
const ACCENT = rgb(0.2, 1, 0.55)            // only ever means "clear"
const LIGHT = rgb(0.86, 0.9, 1)
const SOFT = rgb(0.62, 0.66, 0.74)
const FAINT = rgb(0.3, 0.33, 0.4)
const FILL: Record<Level, vec4> = {
  clear: rgb(0.05, 0.26, 0.15), harder: rgb(0.15, 0.16, 0.2), no: rgb(0.02, 0.022, 0.028),
}
const MINI_CLEAR = rgb(0.1, 0.62, 0.33)
const PANE = rgb(0.23, 0.29, 0.4)
const SLAT = rgb(0.1, 0.094, 0.085)
const SLAT_EDGE = rgb(0.5, 0.48, 0.44)
const PLATE = rgb(0.045, 0.05, 0.062)

// Steadying. Position is low-passed; a guest's level must then stay changed for HOLD_S, and
// the reader must have left a DEADBAND_CM ball around the point of the last change.
const SMOOTH_TAU_S = 0.12
const HOLD_S = 0.2
const DEADBAND_CM = 1.5
const TELEPORT_CM = 40

// Moving. While the head travels, no verdict is current, so none is shown. Fast alone is not enough to tell a slow walk
// (peaks near 32 cm/s) from a lean (up to about 43), so distance from the last rest counts too: a lean stays near it.
const FAST_CM_S = 60            // faster than this is travel at once; 45 was tripped once by a lean seen through uneven frames
const SLOW_CM_S = 18            // slower than this counts as stopped
const TRAVEL_CM = 30            // and not slow, this far from the last rest, is travel as well
const SETTLE_S = 0.08           // must stay slow this long before verdicts come back

const BLIND_S = 0.9
const SLATS = 9
const SEAT_NEAR_CM = 45
// Console: lives at arm's length from the nearest seat and lazily follows the head's yaw.
const CONSOLE_CM = 56
const CONSOLE_DOWN_DEG = 18.4
const CONSOLE_MAX_SCALE = 1.6   // grows when the reader steps back from the seat
const FOLLOW_START_DEG = 14
const FOLLOW_STOP_DEG = 2
const REST_OFF_DEG = 1
const REST_S = 0.8
const FOLLOW_MAX_DEG = 50
const MINI_SCALE = 0.075
// Edge cue: one chevron per side, for the nearest guest out of view who is not clear.
const LABEL_CM = 16
const LABEL_MIN_CM = 13.4
const LABEL_HALF_PER_CHAR = 0.0043   // half width per character, as a tangent: labels keep one apparent size
const LABEL_HALF_HIGH = 0.016   // half height, as a tangent
const LABEL_SCALE_CM = 75       // text is drawn at scale 1 at this distance
const LABEL_RIM = 0.96         // share of the half view a label's end may reach
const LABEL_TAN = 0.287         // 16 degrees up
const CUE_CM = 110
const CUE_EDGE = 0.935          // share of the half view: past the outermost head of the far row
const CUE_DROP = 0.073          // 4.2 degrees below eye level, beside that head's neck
const CUE_CUT = 1 / 3           // a guest cut by more than a third of the head counts as not in view
const CUE_LEVEL_MAX = 0.45      // share of the half view it may slide up or down to stay at eye level
const CUE_HYST_DEG = 1
const CUE_LAG_S = 0.12

const REASON_TEXT: Record<Reason, string> = {
  "": "", angled: "Angled", profile: "Side view", turned: "Turned away", backlit: "Backlit", blocked: "Blocked",
}
const FRONT = new vec3(0, 0, 1)
const UP = new vec3(0, 1, 0)
export const HEAD_R = 8
export const HEAD_H = 10.6
// Half widths and heights of shoulders and neck, bottom to top.
const BODY: [number, number][] = [
  [19, -34], [18.8, -29.5], [18, -26], [16.4, -23.2], [14.2, -21.2], [11.2, -19.6], [8.2, -18], [5.8, -16.2],
  [5.2, -13.6], [5, -9],
]

type Look = {mesh: RenderMesh; mat: Material}
type Looks = Record<Level | "moving", Look>

interface GuestView {
  id: string
  head: vec3
  facing: vec3
  root: SceneObject
  outline: RenderMeshVisual
  fill: RenderMeshVisual
  eyes: SceneObject[]
  nose: SceneObject
  mouth: SceneObject
  mouthLook: RenderMeshVisual
  mini: SceneObject
  miniOutline: RenderMeshVisual
  miniFill: RenderMeshVisual
  label: Text
  labelObj: SceneObject
  labelPlate: RenderMeshVisual
  shown?: Verdict
  pending: string
  pendingFor: number
  anchor?: vec3
}

interface Cue {
  side: number
  root: SceneObject
  visual: RenderMeshVisual
  guest?: GuestView
}

const flatXY = (a: number, b: number) => new vec3(a, b, 0)

/** Head-and-shoulders line from bottom left to bottom right, in cm around the eyes. */
function bustLine(): vec3[] {
  const left = BODY.map((p) => new vec3(-p[0], p[1], 0))
  const right = BODY.map((p) => new vec3(p[0], p[1], 0)).reverse()
  return left.concat(arc(0, 1, HEAD_R, HEAD_H, 231, -51, 28, flatXY)).concat(right)
}

function bustFill(scale: number): RenderMesh {
  const head = arc(0, 1, HEAD_R, HEAD_H, 0, 360, 32, (a, b) => new vec3(a * scale, b * scale, 0))
  const rows = BODY.concat([[5, -6]])
  return rowsMesh(rows.map((p): [vec3, vec3] =>
    [new vec3(-p[0] * scale, p[1] * scale, 0), new vec3(p[0] * scale, p[1] * scale, 0)]), head)
}

function roundRect(hw: number, hh: number, r: number, map: (a: number, b: number) => vec3): vec3[] {
  const pts = arc(hw - r, hh - r, r, r, 0, 90, 8, map)
    .concat(arc(-hw + r, hh - r, r, r, 90, 180, 8, map))
    .concat(arc(-hw + r, -hh + r, r, r, 180, 270, 8, map))
    .concat(arc(hw - r, -hh + r, r, r, 270, 360, 8, map))
  return pts.concat([pts[0]])
}

@component
export class GoodSeatMain extends BaseScriptComponent {
  // Readable by tests and the runtime inspector.
  verdicts: Verdict[] = []
  counts: Record<Level, number> = {clear: 0, harder: 0, no: 0}
  /** True while the head travels; verdicts is then empty and nothing is shown as current. */
  moving = false
  blindProgress = 0
  blindButton!: SceneObject

  /** Test seam: only SelfCheck.ts sets this. Left undefined, the tracked camera is the reader. */
  readerOverride?: () => vec3

  private room: Room = ROOM
  private cam!: Transform
  private cues: Cue[] = []
  private reader?: vec3
  private rest!: vec3             // where the head last was slow
  private slowFor = 0
  private halfX = 0.29            // half the view, radians; measured from the camera in measureView
  private halfY = 0.33
  private viewAge = Infinity
  private guests: GuestView[] = []
  private mats: Record<string, Material> = {}
  private bust!: Looks
  private mini!: Looks
  private mouths!: Looks
  private chevrons!: Looks
  private labelPlates = {} as Record<Reason, RenderMesh>
  private blindTarget = 0
  private slats: SceneObject[] = []
  private panel!: SceneObject
  private panelYaw = 0
  private panelGoal = 0
  private following = false
  private restOff = 0
  private rowDone = false
  private seat = 1
  private tallyText!: Text
  private buttonText!: Text
  private seats: {pos: vec3; dot: SceneObject; label: SceneObject}[] = []

  onAwake(): void {
    ThemeService.getInstance().setTheme(System3)
    this.buildWindow()
    this.buildTable()
    this.buildLooks()
    ROOM.guests.forEach((g) => this.guests.push(this.buildGuest(g.id, new vec3(g.head.x, g.head.y, g.head.z))))
    this.buildSeats()
    this.buildPanel()
    this.cues = [-1, 1].map((side) => this.buildCue(side))

    this.createEvent("OnStartEvent").bind(() => {
      this.cam = WorldCameraFinderProvider.getInstance().getTransform()
      this.createEvent("UpdateEvent").bind(() => this.update())
    })
  }

  // ─── Per-frame ────────────────────────────────────────────────────────────
  private update(): void {
    const dt = Math.min(getDeltaTime(), 0.1)
    const raw = this.readerOverride ? this.readerOverride() : this.cam.getWorldPosition()
    const jumped = !this.reader || raw.distance(this.reader) > TELEPORT_CM
    // The low-pass and the speed use the real frame time, so one long frame does not look like a dash.
    const real = Math.max(getDeltaTime(), 1e-3)
    const before = this.reader
    this.reader = jumped ? raw : vec3.lerp(this.reader!, raw, 1 - Math.exp(-real / SMOOTH_TAU_S))
    const arrived = this.stepMoving(raw, jumped, jumped ? 0 : this.reader.distance(before!) / real, real)

    this.stepBlind(dt)
    if (!this.moving) {
      const p: P3 = {x: this.reader.x, y: this.reader.y, z: this.reader.z}
      const raws = judgeAll(p, this.room)
      let changed = false
      this.guests.forEach((g, i) => { if (this.settle(g, raws[i], dt, arrived)) changed = true })
      if (changed) {
        this.verdicts = this.guests.map((g) => g.shown!)
        this.counts = tally(this.verdicts)
        this.tallyText.text = `${this.counts.clear} of ${this.guests.length} clear`
        print("[GoodSeat] " + JSON.stringify(this.counts) + " " +
          this.verdicts.map((v) => `${v.id}:${v.level}${v.reason ? "/" + v.reason : ""}`).join(" "))
      }
    }
    this.measureView(dt)
    this.guests.forEach((g) => this.poseGuest(g, raw))
    this.poseSeats(raw)
    this.posePanel(raw, dt, jumped)
    this.poseCues(dt, jumped)
  }

  /** Enter or leave the moving state. Returns true on the frame the head has come to rest. */
  private stepMoving(raw: vec3, jumped: boolean, speed: number, dt: number): boolean {
    if (!this.moving) {
      if (!jumped && speed < SLOW_CM_S) this.rest = this.reader!
      const travelling = speed > FAST_CM_S || (speed > SLOW_CM_S && this.reader!.distance(this.rest) > TRAVEL_CM)
      if (jumped || travelling) {
        this.moving = true
        this.slowFor = 0
        this.showMoving()
      }
      return false
    }
    this.slowFor = !jumped && speed < SLOW_CM_S ? this.slowFor + dt : 0
    if (this.slowFor < SETTLE_S) return false
    this.moving = false
    this.reader = raw             // drop what is left of the low-pass lag, so the verdicts are for here
    this.rest = raw
    return true
  }

  /** Nothing is judged while travelling: plain dim outlines, no labels, no counts. */
  private showMoving(): void {
    this.verdicts = []
    this.counts = {clear: 0, harder: 0, no: 0}
    this.tallyText.text = "Moving"
    this.guests.forEach((g) => {
      g.shown = undefined
      this.paint(g)
    })
    print("[GoodSeat] moving")
  }

  /** Commit a guest's new verdict only when it is steady, or at once on arrival. Returns true when the shown one changed. */
  private settle(g: GuestView, v: Verdict, dt: number, arrived: boolean): boolean {
    const key = v.level + v.reason
    if (g.shown && !arrived && key === g.shown.level + g.shown.reason) {
      g.shown = v
      g.pending = ""
      g.pendingFor = 0
      return false
    }
    if (g.shown && !arrived) {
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
    const v = g.shown
    const level = v ? v.level : "moving"
    const wear = (r: RenderMeshVisual, look: Look) => {
      r.mesh = look.mesh
      r.mainMaterial = look.mat
    }
    wear(g.outline, this.bust[level])
    wear(g.miniOutline, this.mini[level])
    wear(g.mouthLook, this.mouths[level])
    g.fill.mainMaterial = this.mat(v ? FILL[v.level] : FILL.no)
    g.miniFill.mainMaterial = this.mat(level === "clear" ? MINI_CLEAR : PLATE)
    g.labelObj.enabled = v !== undefined && v.level !== "clear"
    if (v) {
      g.label.text = REASON_TEXT[v.reason]
      g.labelPlate.mesh = this.labelPlates[v.reason]
    }
  }

  /** Turn the bust to the reader and slide the face around the head by how far the guest is turned. */
  private poseGuest(g: GuestView, eye: vec3): void {
    const d = new vec3(eye.x - g.head.x, 0, eye.z - g.head.z)
    if (d.length > 1) {
      const z = d.normalize()
      const x = UP.cross(z)
      g.root.getTransform().setWorldRotation(quat.lookAt(z, UP))
      const yaw = Math.atan2(g.facing.dot(x), g.facing.dot(z))
      this.onHead(g.eyes[0], yaw - 0.42, 2.6)
      this.onHead(g.eyes[1], yaw + 0.42, 2.6)
      this.onHead(g.mouth, yaw, -5)
      if (!g.shown || g.shown.level === "no") g.mouth.enabled = false   // lips cannot be read, or not judged: not drawn
      const s = Math.sin(yaw)
      g.nose.enabled = Math.cos(yaw) > -0.25 && Math.abs(s) > 0.3
      const nt = g.nose.getTransform()
      nt.setLocalPosition(new vec3(HEAD_R * 0.97 * s, 0, 0.5))
      nt.setLocalScale(new vec3(s, 1, 1))
    }
    const t = g.labelObj.getTransform()
    // A guest at arm's length fills the view, so the label comes down to stay inside it.
    t.setWorldPosition(g.head.add(UP.uniformScale(Math.max(LABEL_MIN_CM, Math.min(LABEL_CM, d.length * LABEL_TAN)))))
    this.slideLabel(g, t)
    this.face(t, eye)
    const k = this.textScale(t.getWorldPosition(), eye)
    t.setLocalScale(new vec3(k, k, k))
  }

  /** While part of the head is in view its label is kept whole: it slides along the rim, and down as far as the hair. */
  private slideLabel(g: GuestView, t: Transform): void {
    if (!g.labelObj.enabled) return
    const eye = this.cam.getWorldPosition()
    const r = this.cam.right
    const d = t.getWorldPosition().sub(eye)
    const ahead = d.dot(this.cam.back)
    const h = g.head.sub(eye)
    const az = Math.abs(Math.atan2(h.dot(r), h.dot(this.cam.back)))
    if (ahead <= 1 || az - this.headAngle(h) > this.halfX) return
    const room = Math.max(0, Math.tan(this.halfX) * LABEL_RIM - g.label.text.length * LABEL_HALF_PER_CHAR) * ahead
    const x = d.dot(r)
    const kept = Math.max(-room, Math.min(room, x))
    const high = (Math.tan(this.halfY) * LABEL_RIM - LABEL_HALF_HIGH) * ahead
    const spare = t.getWorldPosition().y - g.head.y - LABEL_MIN_CM
    const drop = Math.max(0, Math.min(spare, d.dot(this.cam.up) - high))
    if (kept !== x || drop > 0) {
      t.setWorldPosition(t.getWorldPosition().add(r.uniformScale(kept - x)).sub(UP.uniformScale(drop)))
    }
  }

  private headAngle(toHead: vec3): number {
    return Math.asin(Math.min(1, (HEAD_R + 1) / toHead.length))
  }

  /** Half angles of the view. The view does not change often, so this is looked up twice a second. */
  private measureView(dt: number): void {
    this.viewAge += dt
    if (this.viewAge < 0.5) return
    this.viewAge = 0
    const eye = this.cam.getWorldPosition()
    const camera = WorldCameraFinderProvider.getInstance()
    const half = (x: number, y: number, axis: vec3) => {
      const d = camera.screenSpaceToWorldSpace(x, y, 100).sub(eye)
      return Math.atan2(Math.abs(d.dot(axis)), d.dot(this.cam.back))
    }
    this.halfX = half(1, 0.5, this.cam.right)
    this.halfY = half(0.5, 0, this.cam.up)
  }

  private onHead(o: SceneObject, azimuth: number, y: number): void {
    const c = Math.cos(azimuth)
    o.enabled = c > 0.06
    const t = o.getTransform()
    const r = HEAD_R * Math.sqrt(1 - ((y - 1) / HEAD_H) ** 2) * 0.78   // the head narrows toward the chin
    t.setLocalPosition(new vec3(r * Math.sin(azimuth), y, 0.5))
    t.setLocalScale(new vec3(Math.max(0.3, c), 1, 1))
  }

  private poseSeats(eye: vec3): void {
    this.seats.forEach((s, i) => {
      const here = Math.sqrt((eye.x - s.pos.x) ** 2 + (eye.z - s.pos.z) ** 2) < SEAT_NEAR_CM
      s.dot.enabled = here
      const t = s.label.getTransform()
      s.label.enabled = i !== this.seat && !this.behindConsole(t.getWorldPosition(), eye)
      this.face(t, eye)
      const k = this.textScale(t.getWorldPosition(), eye)
      t.setLocalScale(new vec3(k, k, k))
    })
  }

  /** Does the line from the eye to a point cross the console, with room for a short word? */
  private behindConsole(p: vec3, eye: vec3): boolean {
    const inv = this.panel.getTransform().getInvertedWorldTransform()
    const a = inv.multiplyPoint(eye)
    const b = inv.multiplyPoint(p)
    if (a.z <= 0 || b.z >= 0) return false
    const hit = vec3.lerp(a, b, a.z / (a.z - b.z))
    return Math.abs(hit.x) < 16 && Math.abs(hit.y) < 8.6
  }

  private posePanel(eye: vec3, dt: number, jumped: boolean): void {
    const dist = (i: number) => Math.sqrt((eye.x - SEATS[i].pos.x) ** 2 + (eye.z - SEATS[i].pos.z) ** 2)
    let best = this.seat
    SEATS.forEach((_, i) => { if (dist(i) < dist(best) - (best === this.seat ? 15 : 0)) best = i })
    const moved = best !== this.seat
    this.seat = best

    // Yaw is measured from the direction seat -> table centre, positive to the right.
    const pos = SEATS[this.seat].pos
    const ahead = new vec3(ROOM.tableCentre.x - pos.x, 0, ROOM.tableCentre.z - pos.z).normalize()
    const right = ahead.cross(UP)
    const look = this.cam.back
    const deg = Math.atan2(look.dot(right), look.dot(ahead)) * 180 / Math.PI
    const gaze = Math.max(-FOLLOW_MAX_DEG, Math.min(FOLLOW_MAX_DEG, deg))
    const off = Math.abs(gaze - this.panelGoal)
    // A small turn is ignored at first, but if the head rests there the console comes back to the middle;
    // otherwise it could stay far enough off for the view to cut the button.
    this.restOff = off > REST_OFF_DEG ? this.restOff + dt : 0
    if (off > FOLLOW_START_DEG || this.restOff > REST_S) this.following = true
    if (this.following || moved) this.panelGoal = gaze
    if (off < FOLLOW_STOP_DEG) this.following = false
    if (jumped || moved) this.panelYaw = this.panelGoal
    this.panelYaw += (this.panelGoal - this.panelYaw) * (1 - Math.exp(-dt / 0.18))

    const a = this.panelYaw * Math.PI / 180
    const e = CONSOLE_DOWN_DEG * Math.PI / 180
    const dir = ahead.uniformScale(Math.cos(a)).add(right.uniformScale(Math.sin(a)))
    const t = this.panel.getTransform()
    t.setWorldPosition(pos.add(dir.uniformScale(CONSOLE_CM * Math.cos(e))).add(UP.uniformScale(-CONSOLE_CM * Math.sin(e))))
    this.face(t, pos)
    const k = Math.max(1, Math.min(CONSOLE_MAX_SCALE, eye.distance(t.getWorldPosition()) / CONSOLE_CM))
    t.setLocalScale(new vec3(k, k, k))

    // Row order follows the room, left to right as seen from this seat.
    if (!moved && this.rowDone) return
    this.rowDone = true
    const bearing = (g: GuestView) => {
      const v = g.head.sub(pos)
      return Math.atan2(v.dot(right), v.dot(ahead))
    }
    this.guests.slice().sort((m, n) => bearing(m) - bearing(n)).forEach((g, i) => {
      g.mini.getTransform().setLocalPosition(new vec3((i - 2) * 4.6, 4.4, 0.3))
    })
  }

  /** Chevrons near the view's left and right edge. They keep a little below world eye level and trail the head. */
  private poseCues(dt: number, jumped: boolean): void {
    const eye = this.cam.getWorldPosition()
    const f = this.cam.back
    const r = this.cam.right
    const u = this.cam.up
    const top = this.halfY * CUE_LEVEL_MAX
    const level = Math.max(-top, Math.min(top, -Math.asin(Math.max(-1, Math.min(1, f.y))) - CUE_DROP))
    const side = this.halfX
    for (const c of this.cues) {
      let nearest: GuestView | undefined
      let least = Infinity
      let place = side * CUE_EDGE
      for (const g of this.guests) {
        if (!g.shown || g.shown.level === "clear") continue
        const d = g.head.sub(eye)
        const az = Math.atan2(d.dot(r), d.dot(f)) * c.side
        // In view means at most a third of the head is cut. A cue already up goes at that point; a new one needs a little more.
        const ha = this.headAngle(d)
        const past = az - side + ha * (1 - 2 * CUE_CUT)
        if (az > 0 && past > (c.guest === g ? 0 : CUE_HYST_DEG * Math.PI / 180) && az < least) {
          least = az
          nearest = g
          // Beside a head that still shows, not on it.
          place = Math.max(0.05, Math.min(side * CUE_EDGE, az - ha - 0.023))
        }
      }
      const fresh = !c.guest || jumped
      c.guest = nearest
      c.root.enabled = nearest !== undefined
      if (!nearest) continue
      const look = this.chevrons[nearest.shown!.level]
      c.visual.mesh = look.mesh
      c.visual.mainMaterial = look.mat
      const dir = f.add(r.uniformScale(c.side * Math.tan(place))).add(u.uniformScale(Math.tan(level))).normalize()
      const goal = eye.add(dir.uniformScale(CUE_CM))
      const t = c.root.getTransform()
      t.setWorldPosition(fresh ? goal : vec3.lerp(t.getWorldPosition(), goal, 1 - Math.exp(-dt / CUE_LAG_S)))
      this.face(t, eye)
    }
  }

  /** Constant apparent size, bounded so a close label does not shrink to nothing. */
  private textScale(pos: vec3, eye: vec3): number {
    return Math.max(0.6, Math.min(4, pos.distance(eye) / LABEL_SCALE_CM))
  }

  private face(t: Transform, eye: vec3): void {
    const d = eye.sub(t.getWorldPosition())
    if (d.length > 1) t.setWorldRotation(quat.lookAt(d.normalize(), UP))
  }

  /** What is on show now, read back from the scene for SelfCheck.ts. */
  report(): {tally: string; verdicts: string; labels: string; tallyText: string; button: string} {
    return {
      tally: this.moving ? "moving" : `${this.counts.clear}/${this.counts.harder}/${this.counts.no}`,
      verdicts: this.guests.filter((g) => g.shown).map((g) => `${g.id}:${g.shown!.level}/${g.shown!.reason}`).join(" "),
      labels: this.guests.filter((g) => g.labelObj.isEnabledInHierarchy).map((g) => `${g.id}:${g.label.text}`).join(" "),
      tallyText: this.tallyText.text,
      button: this.buttonText.text,
    }
  }

  /** Blind as drawn, for SelfCheck.ts: progress 0..1 and the world height of the bottom slat's lower edge. */
  blindReport(): {progress: number; bottomY: number} {
    const last = this.slats[this.slats.length - 1]
    return {progress: this.blindProgress, bottomY: last.getTransform().getWorldPosition().y}
  }

  /** Each guest's head, label (centre, text, half width in cm as drawn now) and shown level, for SelfCheck.ts. */
  sceneReport(): {id: string; head: vec3; level: string; label: vec3; text: string; labelOn: boolean; labelHalfW: number}[] {
    const eye = this.cam.getWorldPosition()
    return this.guests.map((g) => {
      const p = g.labelObj.getTransform().getWorldPosition()
      return {
        id: g.id, head: g.head, level: g.shown ? g.shown.level : "moving", label: p, text: g.label.text,
        labelOn: g.labelObj.isEnabledInHierarchy,
        labelHalfW: (g.label.text.length * LABEL_HALF_PER_CHAR + 0.3 / LABEL_SCALE_CM) * p.distance(eye),
      }
    })
  }

  /** Chevrons on show: side, guest, whether drawn in that guest's line style, and the chevron's world position. */
  cueReport(): {side: number; guest: string; styled: boolean; pos: vec3}[] {
    return this.cues.filter((c) => c.root.isEnabledInHierarchy && c.guest).map((c) => {
      const level = c.guest!.shown ? c.guest!.shown.level : "moving"
      return {side: c.side, guest: c.guest!.id, styled: c.visual.mesh === this.chevrons[level].mesh,
        pos: c.root.getTransform().getWorldPosition()}
    })
  }

  // ─── Blind ────────────────────────────────────────────────────────────────
  private toggleBlind(): void {
    this.blindTarget = this.blindTarget === 1 ? 0 : 1
    this.buttonText.text = this.blindTarget === 1 ? "Raise blind" : "Lower blind"
  }

  private stepBlind(dt: number): void {
    if (this.blindProgress === this.blindTarget) return
    const d = dt / BLIND_S
    this.blindProgress = this.blindTarget > this.blindProgress
      ? Math.min(1, this.blindProgress + d) : Math.max(0, this.blindProgress - d)
    this.poseBlind()
    // The window only counts as covered once the blind is all the way down.
    const down = this.blindProgress === 1
    if (down !== this.room.blindDown) {
      this.room = {...this.room, blindDown: down}
      // The room changed, not the reader, so the movement deadband must not hold it back.
      this.guests.forEach((g) => { g.anchor = undefined })
    }
  }

  /** Slats hang from the top rail; raised, they are stacked under it. */
  private poseBlind(): void {
    const e = this.blindProgress * this.blindProgress * (3 - 2 * this.blindProgress)
    const w = ROOM.window
    const step = (w.y1 - w.y0) / SLATS
    this.slats.forEach((s, i) => {
      const drop = Math.max((i + 1) * step * e, 3 + i * 0.4)
      s.getTransform().setLocalPosition(new vec3((w.x0 + w.x1) / 2, w.y1 - drop, w.wallZ + 2 + i * 0.3))
    })
  }

  // ─── Building ─────────────────────────────────────────────────────────────
  private mat(c: vec4): Material {
    const key = `${c.x},${c.y},${c.z}`
    if (!this.mats[key]) {
      const m = LINE_MAT.clone()
      m.mainPass.baseColor = c
      m.mainPass.twoSided = true
      this.mats[key] = m
    }
    return this.mats[key]
  }

  private obj(parent: SceneObject, name: string, pos?: vec3): SceneObject {
    const o = global.scene.createSceneObject(name)
    o.setParent(parent)
    if (pos) o.getTransform().setLocalPosition(pos)
    return o
  }

  private draw(parent: SceneObject, name: string, mesh: RenderMesh, c: vec4, pos?: vec3): RenderMeshVisual {
    const r = this.obj(parent, name, pos).createComponent("Component.RenderMeshVisual") as RenderMeshVisual
    r.mesh = mesh
    r.mainMaterial = this.mat(c)
    return r
  }

  private text(host: SceneObject, s: string, size: number, w: number, h: number): Text {
    const t = host.createComponent("Component.Text") as Text
    t.text = s
    t.size = size
    t.weight = 600
    t.depthTest = true
    t.renderOrder = 10   // text writes no depth, so anything drawn later and behind would cover it
    t.layoutRect = Rect.create(-w / 2, w / 2, -h / 2, h / 2)
    t.horizontalOverflow = HorizontalOverflow.Overflow
    t.horizontalAlignment = HorizontalAlignment.Center
    t.verticalAlignment = VerticalAlignment.Center
    t.textFill.mode = TextFillMode.Solid
    t.textFill.color = new vec4(1, 1, 1, 1)
    return t
  }

  private looks(line: vec3[], clear: number, harder: number, no: number, on: number, gap: number): Looks {
    return {
      clear: {mesh: solidMesh([line], clear, FRONT), mat: this.mat(ACCENT)},
      harder: {mesh: solidMesh([line], harder, FRONT), mat: this.mat(LIGHT)},
      no: {mesh: dashedMesh([line], no, FRONT, on, gap), mat: this.mat(SOFT)},
      moving: {mesh: solidMesh([line], harder * 0.7, FRONT), mat: this.mat(FAINT)},
    }
  }

  private buildLooks(): void {
    // Every material is made now, not when a verdict first needs it.
    const all = [FILL.clear, FILL.harder, FILL.no, MINI_CLEAR, PLATE, PANE, SLAT, SLAT_EDGE, FAINT, SOFT, LIGHT, ACCENT]
    all.forEach((c) => this.mat(c))
    Object.keys(REASON_TEXT).forEach((k) => {
      this.labelPlates[k as Reason] = this.plateMesh(REASON_TEXT[k as Reason], 52)
    })
    const line = bustLine()
    this.bust = this.looks(line, 2, 0.8, 1, 3.4, 3)
    this.mini = this.looks(line.map((p) => p.uniformScale(MINI_SCALE)), 0.42, 0.17, 0.28, 0.62, 0.52)
    const lips = (w: number, h: number) => arc(0, 0, w, h, 0, 360, 18, flatXY)
    const thin = {mesh: solidMesh([lips(3, 1.1)], 0.55, FRONT), mat: this.mat(LIGHT)}
    this.chevrons = this.looks([flatXY(-1, 2.6), flatXY(1, 0), flatXY(-1, -2.6)], 0.8, 0.45, 0.6, 1.1, 0.75)
    this.mouths = {clear: {mesh: fillMesh(lips(3.4, 1.5)), mat: this.mat(ACCENT)}, harder: thin, no: thin, moving: thin}
  }

  /** Backing for one word, in the text's own units. Almost black, so on the display it only hides the lines behind the word. */
  private plateMesh(word: string, size: number): RenderMesh {
    const k = LABEL_SCALE_CM * size / 52
    const hh = LABEL_HALF_HIGH * k
    return fillMesh(roundRect(Math.max(hh, word.length * LABEL_HALF_PER_CHAR * k + 0.3), hh, 0.45, flatXY))
  }

  private backPlate(host: SceneObject, mesh: RenderMesh): RenderMeshVisual {
    return this.draw(host, "Label plate", mesh, FILL.no, new vec3(0, 0, -0.3))
  }

  private buildCue(side: number): Cue {
    const root = this.obj(this.getSceneObject(), side < 0 ? "Cue left" : "Cue right")
    root.getTransform().setLocalScale(new vec3(side, 1, 1))
    const visual = this.draw(root, "Chevron", this.chevrons.harder.mesh, LIGHT)
    visual.renderOrder = 5
    root.enabled = false
    return {side, root, visual}
  }

  private buildGuest(id: string, head: vec3): GuestView {
    const c = ROOM.tableCentre
    const root = this.obj(this.getSceneObject(), "Guest " + id, head)
    const fill = this.draw(root, "Fill", bustFill(1), FILL.no, new vec3(0, 0, -0.2))
    const outline = this.draw(root, "Outline", this.bust.no.mesh, SOFT)
    const dot = fillMesh(arc(0, 0, 0.85, 1.05, 0, 360, 14, flatXY))
    const eyes = ["Eye L", "Eye R"].map((n) => this.draw(root, n, dot, SOFT).getSceneObject())
    const nose = this.draw(root, "Nose", solidMesh([[flatXY(0, 2.4), flatXY(2.6, -1.4), flatXY(0, -2)]], 0.7, FRONT), SOFT)
    const mouthLook = this.draw(root, "Mouth", this.mouths.harder.mesh, LIGHT)
    const labelObj = this.obj(this.getSceneObject(), "Label " + id, head.add(UP.uniformScale(LABEL_CM)))
    const label = this.text(labelObj, "", 52, 24, 4)
    const labelPlate = this.backPlate(labelObj, this.labelPlates.angled)
    labelObj.enabled = false
    const mini = this.obj(this.getSceneObject(), "Mini " + id)
    return {
      id, head, root, fill, outline, eyes, nose: nose.getSceneObject(),
      mouth: mouthLook.getSceneObject(), mouthLook, label, labelObj, labelPlate, mini,
      facing: new vec3(c.x - head.x, 0, c.z - head.z).normalize(),
      miniFill: this.draw(mini, "Fill", bustFill(MINI_SCALE), PLATE, new vec3(0, 0, -0.05)),
      miniOutline: this.draw(mini, "Outline", this.mini.no.mesh, SOFT),
      pending: "", pendingFor: 0,
    }
  }

  private buildTable(): void {
    const {y, z, halfW, halfD} = TABLE
    this.draw(this.getSceneObject(), "Table",
      solidMesh([roundRect(halfW, halfD, 16, (a, b) => new vec3(a, y, z + b))], 1.2, UP), FAINT)
  }

  private buildWindow(): void {
    const w = ROOM.window
    const cx = (w.x0 + w.x1) / 2
    const cy = w.y1 - 32   // transom, kept above the guests' labels
    const p = (x: number, y: number) => new vec3(x, y, w.wallZ)
    const corners = [p(w.x0, w.y0), p(w.x1, w.y0), p(w.x1, w.y1), p(w.x0, w.y1)]
    const root = this.obj(this.getSceneObject(), "Window")
    this.draw(root, "Pane", fillMesh(corners), PANE, new vec3(0, 0, -1))
    this.draw(root, "Mullions", solidMesh([[p(cx, w.y0), p(cx, w.y1)], [p(w.x0, cy), p(w.x1, cy)]], 2.2, FRONT), SOFT)
    this.draw(root, "Window frame", solidMesh([corners.concat([corners[0]])], 3.2, FRONT), SOFT, new vec3(0, 0, 6))
    const hw = (w.x1 - w.x0) / 2 - 1
    const h = (w.y1 - w.y0) / SLATS
    for (let i = 0; i < SLATS; i++) {
      // Origin is the slat's bottom edge.
      const last = i === SLATS - 1
      const slat = this.obj(root, "Blind slat " + i)
      this.draw(slat, "Face", fillMesh([flatXY(-hw, 0), flatXY(hw, 0), flatXY(hw, h), flatXY(-hw, h)]), SLAT)
      this.draw(slat, "Edge", solidMesh([[flatXY(-hw, 0), flatXY(hw, 0)]], last ? 4 : 1.1, FRONT),
        last ? LIGHT : SLAT_EDGE, new vec3(0, 0, 0.5))
      this.slats.push(slat)
    }
    this.poseBlind()
  }

  private buildSeats(): void {
    const flat = (a: number, b: number) => new vec3(a, 0, b)
    const ringMesh = solidMesh([arc(0, 0, 5, 5, 0, 360, 32, flat)], 0.9, UP)
    const dotMesh = fillMesh(arc(0, 0, 3, 3, 0, 360, 20, flat))
    for (const s of SEATS) {
      const o = this.obj(this.getSceneObject(), "Seat " + s.name, s.marker)
      this.draw(o, "Ring", ringMesh, SOFT)
      const dot = this.draw(o, "Dot", dotMesh, LIGHT).getSceneObject()
      const label = this.obj(o, "Seat label", new vec3(0, 10.5, 0))   // between the console and the far shoulders
      this.text(label, s.name, 40, 20, 4)
      this.backPlate(label, this.plateMesh(s.name, 40))
      this.seats.push({pos: s.pos, dot, label})
    }
  }

  /** Draws every word once, very small behind the plate, so no glyph is rasterised during a verdict change. */
  private warmText(): void {
    const words = Object.keys(REASON_TEXT).map((k) => REASON_TEXT[k as Reason])
      .concat(["Moving", "0123456789 of clear", "Lower blind", "Raise blind"])
    const made = [40, 46, 52].map((size) => {
      const o = this.obj(this.panel, "Warm text", new vec3(0, 0, -0.6))
      o.getTransform().setLocalScale(new vec3(0.02, 0.02, 0.02))
      this.text(o, words.join(" "), size, 40, 4)
      return o
    })
    const e = this.createEvent("DelayedCallbackEvent")
    e.bind(() => made.forEach((o) => o.destroy()))
    e.reset(1.5)
  }

  private buildPanel(): void {
    this.panel = this.obj(this.getSceneObject(), "Console")
    const shape = roundRect(12.6, 7.2, 2.2, flatXY)
    this.draw(this.panel, "Plate", fillMesh(shape), PLATE, new vec3(0, -0.4, -0.3))
    this.draw(this.panel, "Plate edge", solidMesh([shape], 0.1, FRONT), FAINT, new vec3(0, -0.4, 0))
    this.guests.forEach((g) => g.mini.setParent(this.panel))
    this.tallyText = this.text(this.obj(this.panel, "Tally", new vec3(0, 0.7, 0.3)), "", 46, 22, 2)

    this.warmText()
    const o = this.obj(this.panel, "BlindButton", new vec3(0, -4.2, 0.6))
    this.blindButton = o
    const b = o.createComponent(Button.getTypeName()) as Button
    b.size = new vec3(16, 4.8, 1)   // before init
    this.buttonText = this.text(this.obj(o, "BlindButtonLabel", new vec3(0, 0, 0.9)), "Lower blind", 46, 14, 3)
    b.onTriggerUp.add(() => this.toggleBlind())
  }
}
