import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {CentreBlindScenario} from "./CentreBlindScenario"
import {EndSeatsScenario} from "./EndSeatsScenario"
import {ReasonLabelScenario} from "./ReasonLabelScenario"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "centre-blind", typename: CentreBlindScenario.getTypeName()},
    {id: "end-seats", typename: EndSeatsScenario.getTypeName()},
    {id: "reason-label", typename: ReasonLabelScenario.getTypeName()},
  ]
}
