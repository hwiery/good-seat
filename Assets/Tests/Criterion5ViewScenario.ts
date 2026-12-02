// Done criterion 5. Run with LEAF in the preview; results in BUILD.md. See SeatTestKit.ts.
// This checks geometry with the camera's own projection. Whether the result reads well is only seen in screenshots.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {HEAD_H, HEAD_R} from "../Scripts/GoodSeatMain"
import {camera, cameraObject, CENTRE, LEFT, main, RIGHT, sitAt} from "./SeatTestKit"

const OUTLINE_HALF = 1
const LABEL_HALF_HIGH = 0.016

/**
 * From each chair, looking across the table, the three far faces and their words are inside the view; a guest out of
 * view who is not clear is pointed to by a chevron on its side, in its line style, itself inside the view.
 */
@component
export class Criterion5ViewScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    for (const seat of [CENTRE, LEFT, RIGHT]) {
      await sitAt(seat)
      await sleep(500)          // chevrons trail the head by 0.12 s
      this.checkView()
    }
  }

  private inView(p: vec3): boolean {
    const t = cameraObject().getTransform()
    if (p.sub(t.getWorldPosition()).dot(t.back) <= 0) return false
    const s = camera().worldSpaceToScreenSpace(p)
    return s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1
  }

  private checkView(): void {
    const t = cameraObject().getTransform()
    const eye = t.getWorldPosition()
    const r = t.right, u = t.up
    const guests = main().sceneReport()
    for (const g of guests.filter((x) => x.id === "A" || x.id === "B" || x.id === "C")) {
      const mid = g.head.add(new vec3(0, 1, 0))
      const w = HEAD_R + OUTLINE_HALF, h = HEAD_H + OUTLINE_HALF
      const head = [mid.add(r.uniformScale(w)), mid.sub(r.uniformScale(w)), mid.add(u.uniformScale(h)), mid.sub(u.uniformScale(h))]
      expect(head.every((p) => this.inView(p))).toBe(true)
      if (g.labelOn) {
        const hh = LABEL_HALF_HIGH * g.label.distance(eye)
        const word = [g.label.add(r.uniformScale(g.labelHalfW)), g.label.sub(r.uniformScale(g.labelHalfW)),
          g.label.add(u.uniformScale(hh)), g.label.sub(u.uniformScale(hh))]
        expect(word.every((p) => this.inView(p))).toBe(true)
      }
    }
    const cues = main().cueReport()
    const outOfView = guests.filter((x) => x.level !== "clear" && x.level !== "moving" && !this.inView(x.head))
    print(`[SeatTest] view from (${eye.x.toFixed(0)}, ${eye.z.toFixed(0)}): out of view and not clear [${outOfView.map((g) => g.id).join(",")}], chevrons [${cues.map((q) => `${q.guest}@${q.side}`).join(",")}]`)
    expect(cues.filter((q) => q.side < 0).length <= 1 && cues.filter((q) => q.side > 0).length <= 1).toBe(true)   // at most one per side
    for (const g of outOfView) {
      const side = g.head.sub(eye).dot(r) < 0 ? -1 : 1
      expect(cues.some((q) => q.side === side)).toBe(true)
    }
    for (const q of cues) {
      const g = guests.filter((x) => x.id === q.guest)[0]
      expect(!!g && g.level !== "clear" && q.styled && this.inView(q.pos)).toBe(true)
    }
  }
}
