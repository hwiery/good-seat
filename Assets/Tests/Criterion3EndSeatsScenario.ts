// Done criterion 3. Run with LEAF in the preview; results in BUILD.md. See SeatTestKit.ts.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CENTRE, expectSeat, LEFT, pressBlind, RIGHT, sitAt} from "./SeatTestKit"

/** Left and right end chairs: 2/2/1 with the window open, 2/3/0 with the blind down. */
@component
export class Criterion3EndSeatsScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await sitAt(LEFT)
    expectSeat("2/2/1", "A:Backlit B:Angled D:Angled")
    await sitAt(RIGHT)
    expectSeat("2/2/1", "B:Angled C:Backlit E:Angled")

    await pressBlind()                       // the console follows to the nearest chair, so press from here
    expectSeat("2/3/0", "B:Angled C:Angled E:Angled")
    await sitAt(LEFT)
    expectSeat("2/3/0", "A:Angled B:Angled D:Angled")

    await sitAt(CENTRE)
    await pressBlind()                       // leave the blind up for the next scenario
    expectSeat("1/2/2", "A:Backlit B:Backlit D:Angled E:Angled")
  }
}
