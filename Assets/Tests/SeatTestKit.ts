// Shared helpers for the LEAF scenarios (one per done criterion in devpost/design-brief.md).
// Written on 2 Dec 2026 against GoodSeat main (GoodSeatMain.report / blindReport / sceneReport / cueReport).
// Compiled and run in the Lens Studio preview with the installed Leaf.lspkg on 2 Dec 2026; results in BUILD.md.
//
// Moves the real main camera (DeviceTracking paused for the scenario), so GoodSeatMain runs as it does for a person.
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {GoodSeatMain} from "../Scripts/GoodSeatMain"

export const CENTRE = new vec3(0, 0, 0)
export const LEFT = new vec3(-106, 0, -72)
export const RIGHT = new vec3(106, 0, -72)
export const SETTLE_MS = 1200      // smoothing plus hold after arriving at a chair
export const BLIND_MS = 2200       // 0.9 s animation plus hold

export function main(): GoodSeatMain {
  const o = findSceneObjectByName("GoodSeat")
  if (!o) throw new Error("GoodSeat object not found")
  return o.getComponent(GoodSeatMain.getTypeName()) as GoodSeatMain
}

export function cameraObject(): SceneObject {
  const o = findSceneObjectByName("Camera Object")
  if (!o) throw new Error("Camera Object not found")
  return o
}

export function camera(): Camera {
  return cameraObject().getComponent("Component.Camera") as Camera
}

function pauseTracking(): void {
  const tracking = cameraObject().getComponent("Component.DeviceTracking") as DeviceTracking
  if (!isNull(tracking)) tracking.enabled = false
}

/** Put the eyes at `pos`, looking at the middle of the far row (halfway between A and C), 10 degrees down. */
export function placeEyes(pos: vec3): void {
  pauseTracking()
  const toward = (x: number) => new vec3(x - pos.x, 0, -170 - pos.z).normalize()
  const flat = toward(-37).add(toward(37)).normalize()
  const e = 10 * Math.PI / 180
  const d = flat.uniformScale(Math.cos(e)).add(new vec3(0, -Math.sin(e), 0))
  const t = cameraObject().getTransform()
  t.setWorldPosition(pos)
  t.setWorldRotation(quat.lookAt(d.uniformScale(-1), new vec3(0, 1, 0)))   // a camera looks along its local -Z
}

export async function sitAt(pos: vec3): Promise<void> {
  placeEyes(pos)
  await sleep(SETTLE_MS)
}

/** Pinch the console's one button. The console sits at the nearest chair, so this works from any chair. */
export async function pressBlind(waitMs: number = BLIND_MS): Promise<void> {
  const button = findInteractableByName("BlindButton")
  if (!button) throw new Error("BlindButton interactable not found")
  await new DefaultLeafInteractor().trigger(button)
  await sleep(waitMs)
}

export function buttonText(): string {
  return (findSceneObjectByName("BlindButtonLabel")!.getComponent("Component.Text") as Text).text
}

/** tally "clear/harder/no", the tally text and the reason words on show, e.g. "A:Backlit B:Backlit D:Angled E:Angled". */
export function expectSeat(tally: string, words: string): void {
  const r = main().report()
  print(`[SeatTest] tally ${r.tally} (want ${tally}), words "${r.labels}" (want "${words}"), button ${r.button}`)
  expect(r.tally).toBe(tally)
  expect(r.tallyText).toBe(`${tally.charAt(0)} of 5 clear`)
  expect(r.labels).toBe(words)
}
