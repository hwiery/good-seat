// Done criterion 1. Run with LEAF in the preview; results in BUILD.md. See SeatTestKit.ts.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {buttonText, CENTRE, expectSeat, main, sitAt} from "./SeatTestKit"

/** Centre chair, window open: 1 clear, 2 harder, 2 cannot be read; the two backlit faces carry "Backlit". */
@component
export class Criterion1CentreScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await sitAt(CENTRE)
    expectSeat("1/2/2", "A:Backlit B:Backlit D:Angled E:Angled")
    expect(main().report().verdicts).toBe("A:no/backlit B:no/backlit C:clear/ D:harder/angled E:harder/angled")
    expect(buttonText()).toBe("Lower blind")
  }
}
