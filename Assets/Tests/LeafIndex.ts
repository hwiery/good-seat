// One scenario per done criterion in devpost/design-brief.md. Attached to the root "LeafIndex" scene object.
import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {Criterion1CentreScenario} from "./Criterion1CentreScenario"
import {Criterion2BlindScenario} from "./Criterion2BlindScenario"
import {Criterion3EndSeatsScenario} from "./Criterion3EndSeatsScenario"
import {Criterion4WalkScenario} from "./Criterion4WalkScenario"
import {Criterion5ViewScenario} from "./Criterion5ViewScenario"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "c1-centre", typename: Criterion1CentreScenario.getTypeName()},
    {id: "c2-blind", typename: Criterion2BlindScenario.getTypeName()},
    {id: "c3-end-seats", typename: Criterion3EndSeatsScenario.getTypeName()},
    {id: "c4-walk", typename: Criterion4WalkScenario.getTypeName()},
    {id: "c5-view", typename: Criterion5ViewScenario.getTypeName()},
  ]
}
