// Dc4GrabDragRouterScenario.ts
// Done Criterion 4: Pinch-grabbing and dragging the Primary Router puck across the apartment board
// moves it smoothly along the floorplane and updates room dBm readouts live in real time.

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
export class Dc4GrabDragRouterScenario extends Scenario {
  async run(_config?: ScenarioConfig): Promise<void> {
    const h = await resolveSignalDomeHandles();
    const interactor = makeScriptedInteractor();
    await ensureState(h, interactor, "Concrete", "5GHz", false);
    h.routerPuck.setFloorPositionImmediate(-16.0, -8.0);
    await sleep(150);

    const startFloor = h.routerPuck.getFloorPosition();
    const startTvDbm = h.main.getSnapshot()!.rooms[1].dbm;
    const startBedDbm = h.main.getSnapshot()!.rooms[2].dbm;

    await interactor.drag(h.routerInteractable, new vec3(0.45, 0, 0.45), 550);
    await sleep(200);

    const endLocal = h.routerSlotObj.getTransform().getLocalPosition();
    const movedDist = Math.hypot(endLocal.x - startFloor.x, endLocal.z - startFloor.z);

    expect(movedDist, "Router puck translated across board floor").toBeGreaterThan(2.5);
    expect(Math.abs(endLocal.y), "Router puck stayed clamped on floor plane y=0").toBeLessThan(
      0.05
    );

    const afterSnap = h.main.getSnapshot()!;
    const tvChanged = Math.abs(afterSnap.rooms[1].dbm - startTvDbm) > 0.5;
    const bedChanged = Math.abs(afterSnap.rooms[2].dbm - startBedDbm) > 0.5;
    expect(tvChanged || bedChanged, "Room dBm readings updated live after drag").toBe(true);
  }
}
