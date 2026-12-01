import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CENTRE, expectCounts, LEFT, pressBlind, RIGHT, sitAt} from "./SeatTestKit"

/** Both end seats: 2/2/1 with the window open, 2/3/0 with the blind down. */
@component
export class EndSeatsScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await sitAt(LEFT)
    expectCounts(2, 2, 1)
    await sitAt(RIGHT)
    expectCounts(2, 2, 1)
    // The button is by the centre seat, so it is pressed from there.
    await sitAt(CENTRE)
    await pressBlind()
    await sitAt(LEFT)
    expectCounts(2, 3, 0)
    await sitAt(RIGHT)
    expectCounts(2, 3, 0)
    await sitAt(CENTRE)
    await pressBlind()
  }
}
