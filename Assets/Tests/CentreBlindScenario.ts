import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CENTRE, expectCounts, main, pressBlind, sitAt} from "./SeatTestKit"

/** Centre seat: 1/2/2, press the real button, 3/2/0, press again, back to 1/2/2. */
@component
export class CentreBlindScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await sitAt(CENTRE)
    expectCounts(1, 2, 2)
    await pressBlind()
    expect(main().blindProgress).toBe(1)
    expectCounts(3, 2, 0)
    await pressBlind()
    expect(main().blindProgress).toBe(0)
    expectCounts(1, 2, 2)
  }
}
