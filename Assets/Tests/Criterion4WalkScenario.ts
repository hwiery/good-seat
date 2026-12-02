// Done criterion 4. Run with LEAF in the preview; results in BUILD.md. See SeatTestKit.ts.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CENTRE, expectSeat, LEFT, main, placeEyes, sitAt} from "./SeatTestKit"

const WALK_CM_S = 100
const STEP_MS = 16

/**
 * Walking from the centre to the left chair shows "Moving" and no reason words; within about 0.3 s of stopping the
 * verdicts and words return. Sampled about once a frame; the first 0.3 s of the walk are skipped (the Lens cannot know
 * it is a walk yet).
 */
@component
export class Criterion4WalkScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await sitAt(CENTRE)
    const took = CENTRE.distance(LEFT) / WALK_CM_S * 1000
    const t0 = getTime()
    let samples = 0, wrong = 0
    for (;;) {
      const ms = (getTime() - t0) * 1000
      placeEyes(vec3.lerp(CENTRE, LEFT, Math.min(1, ms / took)))
      if (ms >= took) break
      if (ms > 300) {
        samples++
        const r = main().report()
        if (r.tally !== "moving" || r.tallyText !== "Moving" || r.labels !== "" || r.verdicts !== "") wrong++
      }
      await sleep(STEP_MS)
    }
    print(`[SeatTest] walk: ${samples} samples in transit, ${wrong} with a verdict or word on show`)
    expect(samples > 10).toBe(true)
    expect(wrong).toBe(0)

    const stop = getTime()
    while (main().moving && getTime() - stop < 1) await sleep(STEP_MS)
    const back = getTime() - stop
    print(`[SeatTest] verdicts back ${back.toFixed(2)} s after the stop`)
    expect(back <= 0.35).toBe(true)
    expectSeat("2/2/1", "A:Backlit B:Angled D:Angled")
  }
}
