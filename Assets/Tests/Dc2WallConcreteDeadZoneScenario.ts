// Dc2WallConcreteDeadZoneScenario.ts
// Done Criterion 2: Wall Material cycle (Drywall -> Brick -> Concrete) triggers Bedroom dead zone
// (< -75 dBm) on 5 GHz and opens Spatial RF Coach Callout while healthy rooms stay compact & strong.

import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { ScenarioConfig } from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { findSceneObjectByName, sleep } from "Leaf.lspkg/Utils/common/Utils";
import {
  ensureState,
  makeScriptedInteractor,
  resolveSignalDomeHandles,
} from "./SignalDomeLeafHelpers";

@component
export class Dc2WallConcreteDeadZoneScenario extends Scenario {
  async run(_config?: ScenarioConfig): Promise<void> {
    const h = await resolveSignalDomeHandles();
    const interactor = makeScriptedInteractor();
    await ensureState(h, interactor, "Drywall", "5GHz", false);
    h.routerPuck.setFloorPositionImmediate(-15.0, -3.0);
    await sleep(120);

    const drywallBedDbm = h.main.getSnapshot()!.rooms[2].dbm;
    expect(drywallBedDbm, "Drywall Bedroom strong >= -65 dBm").toBeGreaterThan(-65.0);

    await interactor.trigger(h.wallBtn);
    await sleep(180);
    expect(h.main.getWallMaterial(), "First pinch -> Brick").toBe("Brick");
    const brickBedDbm = h.main.getSnapshot()!.rooms[2].dbm;
    expect(brickBedDbm, "Brick attenuates Bedroom below Drywall").toBeLessThan(drywallBedDbm - 4.0);

    await interactor.trigger(h.wallBtn);
    await sleep(180);
    expect(h.main.getWallMaterial(), "Second pinch -> Concrete").toBe("Concrete");

    const concreteSnap = h.main.getSnapshot()!;
    const bedroomSample = concreteSnap.rooms[2];
    expect(bedroomSample.dbm, "Concrete 5 GHz Bedroom dead zone < -75 dBm").toBeLessThan(-75.0);
    expect(bedroomSample.tier, "Bedroom tier is dead").toBe("dead");
    expect(concreteSnap.rooms[0].tier, "Work Desk stays strong").toBe("strong");
    expect(concreteSnap.rooms[1].tier, "Living TV stays strong").toBe("strong");
    expect(h.coachUI.isCalloutVisible(), "Spatial RF Coach Callout opens on dead zone").toBe(true);
    expect(
      findSceneObjectByName("RouterDeadZoneArrow")?.enabled,
      "Router directional arrow points toward starved room"
    ).toBe(true);
  }
}
