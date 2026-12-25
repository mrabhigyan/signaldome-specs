// LeafIndex.ts
// Scenario registration index for SignalDome automated LEAF verification in Lens Studio Preview.

import { scenariosIndex } from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator";
import { ScenarioMetadata } from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata";
import { Dc1InitialFrameScenario } from "./Dc1InitialFrameScenario";
import { Dc2WallConcreteDeadZoneScenario } from "./Dc2WallConcreteDeadZoneScenario";
import { Dc3BandTogglePenetrationScenario } from "./Dc3BandTogglePenetrationScenario";
import { Dc4GrabDragRouterScenario } from "./Dc4GrabDragRouterScenario";
import { Dc5HallwayRelayBestSpotScenario } from "./Dc5HallwayRelayBestSpotScenario";

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static readonly scenarios: ScenarioMetadata[] = [
    {
      id: "dc1_initial_frame_and_ik_reach",
      typename: Dc1InitialFrameScenario.getTypeName(),
    },
    {
      id: "dc2_wall_material_concrete_deadzone",
      typename: Dc2WallConcreteDeadZoneScenario.getTypeName(),
    },
    {
      id: "dc3_band_toggle_24ghz_penetration",
      typename: Dc3BandTogglePenetrationScenario.getTypeName(),
    },
    {
      id: "dc4_grab_drag_router_live_beams",
      typename: Dc4GrabDragRouterScenario.getTypeName(),
    },
    {
      id: "dc5_hallway_mesh_relay_and_best_spot",
      typename: Dc5HallwayRelayBestSpotScenario.getTypeName(),
    },
  ];
}
