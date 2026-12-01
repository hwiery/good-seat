// Shared helpers for the LEAF scenarios. Moves the real main camera (device tracking is
// paused for the scenario) so GoodSeatMain runs exactly as it does for a person.
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {GoodSeatMain} from "../Scripts/GoodSeatMain"
import {Level} from "../Scripts/Sightline"

export const CENTRE = new vec3(0, 0, 0)
export const LEFT = new vec3(-128, 0, -72)
export const RIGHT = new vec3(128, 0, -72)

export function main(): GoodSeatMain {
  const o = findSceneObjectByName("GoodSeat")
  if (!o) throw new Error("GoodSeat object not found")
  return o.getComponent(GoodSeatMain.getTypeName()) as GoodSeatMain
}

export async function sitAt(pos: vec3): Promise<void> {
  const o = findSceneObjectByName("Camera Object")
  if (!o) throw new Error("Camera Object not found")
  const tracking = o.getComponent("Component.DeviceTracking") as DeviceTracking
  if (!isNull(tracking)) tracking.enabled = false
  o.getTransform().setWorldPosition(pos)
  const d = new vec3(0, -14, -72).sub(pos).normalize()
  // A camera looks along its local -Z.
  o.getTransform().setWorldRotation(quat.lookAt(d.uniformScale(-1), new vec3(0, 1, 0)))
  await sleep(1200)
}

export async function pressBlind(): Promise<void> {
  const button = findInteractableByName("BlindButton")
  if (!button) throw new Error("BlindButton interactable not found")
  await new DefaultLeafInteractor().trigger(button)
  await sleep(1800)   // blind animation + settling
}

export function tallyText(): string {
  return (findSceneObjectByName("Tally")!.getComponent("Component.Text") as Text).text
}

export function labelOn(id: string): boolean {
  return findSceneObjectByName("Label " + id)!.enabled
}

export function labelText(id: string): string {
  return (findSceneObjectByName("Label " + id)!.getComponent("Component.Text") as Text).text
}

export function expectCounts(clear: number, harder: number, no: number): void {
  const c: Record<Level, number> = main().counts
  print(`[SeatTest] counts ${c.clear}/${c.harder}/${c.no}, expected ${clear}/${harder}/${no}`)
  expect(c.clear).toBe(clear)
  expect(c.harder).toBe(harder)
  expect(c.no).toBe(no)
  expect(tallyText()).toBe(`Clear ${clear} of 5`)
}
