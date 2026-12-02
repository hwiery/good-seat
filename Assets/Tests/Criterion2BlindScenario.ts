// Done criterion 2. Run with LEAF in the preview; results in BUILD.md. See SeatTestKit.ts.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {BLIND_MS, buttonText, CENTRE, expectSeat, main, pressBlind, sitAt} from "./SeatTestKit"

/**
 * Pinch "Lower blind": the blind visibly lowers; once down the centre shows 3/2/0 and the button says "Raise blind";
 * raising it restores criterion 1.
 */
@component
export class Criterion2BlindScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await sitAt(CENTRE)
    const raisedY = main().blindReport().bottomY

    await pressBlind(400)
    const mid = main().blindReport()
    expect(mid.progress > 0 && mid.progress < 1).toBe(true)
    expect(mid.bottomY < raisedY - 5).toBe(true)
    await sleep(BLIND_MS - 400)
    const down = main().blindReport()
    expect(down.progress).toBe(1)
    expect(Math.round(down.bottomY)).toBe(-30)          // the window sill
    expectSeat("3/2/0", "D:Angled E:Angled")
    expect(buttonText()).toBe("Raise blind")

    await pressBlind(400)
    expect(main().blindReport().bottomY > down.bottomY + 5).toBe(true)
    await sleep(BLIND_MS - 400)
    expect(main().blindReport().progress).toBe(0)
    expectSeat("1/2/2", "A:Backlit B:Backlit D:Angled E:Angled")
    expect(buttonText()).toBe("Lower blind")
  }
}
