// Dc1InitialFrameScenario.ts
// Done Criterion 1 + Inverse-Kinematics Reachability Check on UIKit front control strip.

import { IKBodyInteractor } from "Leaf.lspkg/Interactors/interactor/ik/IKBodyInteractor";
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
export class Dc1InitialFrameScenario extends Scenario {
  async run(_config?: ScenarioConfig): Promise<void> {
    const h = await resolveSignalDomeHandles();
    const scripted = makeScriptedInteractor();
    await ensureState(h, scripted, "Drywall", "5GHz", false);
    h.routerPuck.setFloorPositionImmediate(-15.0, -3.0);
    await sleep(150);

    const boardPos = h.boardAnchorObj.getTransform().getWorldPosition();
    const stripPos = h.controlStripObj.getTransform().getWorldPosition();

    expect(boardPos.z, "BoardAnchor world Z (~ -115 cm)").toBeWithinRange(-125, -100);
    expect(boardPos.y, "BoardAnchor below eye level").toBeWithinRange(-32, -12);
    expect(stripPos.z, "ControlStripUI world Z (~ -88 cm)").toBeWithinRange(-98, -78);
    expect(stripPos.y, "ControlStripUI low-arm height").toBeWithinRange(-42, -25);

    expect(findSceneObjectByName("ApartmentFloorplanMesh")?.enabled, "3D floorplan visible").toBe(
      true
    );
    expect(findSceneObjectByName("PrimaryRouterMesh")?.enabled, "Primary Router puck visible").toBe(
      true
    );
    expect(findSceneObjectByName("DynamicRfFieldMesh")?.enabled, "3D signal beams visible").toBe(
      true
    );

    const snap = h.main.getSnapshot()!;
    expect(snap.strongCount, "3/3 rooms strong at start").toBe(3);
    expect(
      h.controlUI.getDisplayedSummary().includes("3/3 Strong"),
      "Dashboard shows 3/3 Strong"
    ).toBe(true);
    expect(h.coachUI.isCalloutVisible(), "Coach callout hidden when healthy").toBe(false);

    // Inverse-Kinematics physical reachability check on UIKit control button
    const ik = new IKBodyInteractor({ fallback: makeScriptedInteractor() });
    await ik.ready;
    const beforeWall = h.main.getWallMaterial();
    await ik.trigger(h.wallBtn, "right");
    await sleep(250);
    expect(h.main.getWallMaterial() !== beforeWall, "IK pinch changed Wall Material").toBe(true);
  }
}
