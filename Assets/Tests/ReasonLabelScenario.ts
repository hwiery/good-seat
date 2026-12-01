import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CENTRE, labelOn, labelText, LEFT, pressBlind, sitAt} from "./SeatTestKit"

/** Labels: B's "Backlit" goes when the blind covers the window; C and E follow the reader. */
@component
export class ReasonLabelScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    await sitAt(CENTRE)
    expect(labelOn("B")).toBe(true)
    expect(labelText("B")).toBe("Backlit")
    expect(labelOn("C")).toBe(false)
    expect(labelOn("E")).toBe(true)
    expect(labelText("E")).toBe("Angled")

    await pressBlind()
    expect(labelOn("B")).toBe(false)
    await pressBlind()
    expect(labelOn("B")).toBe(true)

    await sitAt(LEFT)
    expect(labelOn("E")).toBe(false)
    expect(labelText("D")).toBe("Side view")
    await sitAt(CENTRE)
    expect(labelOn("E")).toBe(true)
  }
}
