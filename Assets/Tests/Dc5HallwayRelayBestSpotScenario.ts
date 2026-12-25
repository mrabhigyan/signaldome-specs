// Dc5HallwayRelayBestSpotScenario.ts
// Done Criterion 5: On Concrete (5 GHz), pinching Add Relay spawns the Hallway Mesh Relay puck,
// bends a 2-hop emerald relay path around the wall to reach 3/3 Rooms Strong, and Best Spot slides
// active nodes to optimal coordinates maintaining 3/3 Rooms Strong.

import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { ScenarioConfig } from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { sleep } from "Leaf.lspkg/Utils/common/Utils";
import {
  ensureState,
  makeScriptedInteractor,
  resolveSignalDomeHandles,
} from "./SignalDomeLeafHelpers";

@component
export class Dc5HallwayRelayBestSpotScenario extends Scenario {
  async run(_config?: ScenarioConfig): Promise<void> {
    const h = await resolveSignalDomeHandles();
    const interactor = makeScriptedInteractor();
    await ensureState(h, interactor, "Concrete", "5GHz", false);
    h.routerPuck.setFloorPositionImmediate(-15.0, -3.0);
    await sleep(150);

    expect(h.relaySlotObj.enabled, "Mesh relay hidden before deploy").toBe(false);
    expect(h.main.getSnapshot()!.strongCount, "Only 2/3 strong on Concrete 5 GHz").toBe(2);

    await interactor.trigger(h.relayBtn);
    await sleep(220);

    expect(h.main.isRelayActive(), "Mesh relay active").toBe(true);
    expect(h.relaySlotObj.enabled, "MeshRelaySlot visible in hallway").toBe(true);

    const relaySnap = h.main.getSnapshot()!;
    expect(relaySnap.rooms[2].viaRelay, "Bedroom routes via 2-hop Hallway Relay").toBe(true);
    expect(relaySnap.strongCount, "3/3 Rooms Strong restored on 5 GHz Concrete").toBe(3);

    h.routerPuck.setFloorPositionImmediate(-20.0, -13.0);
    await sleep(120);
    const cornerPos = h.routerPuck.getFloorPosition();

    await interactor.trigger(h.bestSpotBtn);
    await sleep(750);

    const optPos = h.routerPuck.getFloorPosition();
    const optMove = Math.hypot(optPos.x - cornerPos.x, optPos.z - cornerPos.z);
    expect(optMove, "Best Spot slid router from suboptimal corner").toBeGreaterThan(3.0);
    expect(
      h.main.getSnapshot()!.strongCount,
      "Best Spot maintains 3/3 Rooms Strong"
    ).toBe(3);
  }
}
