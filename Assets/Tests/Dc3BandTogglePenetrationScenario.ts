// Dc3BandTogglePenetrationScenario.ts
// Done Criterion 3: Pinching Band toggles 5 GHz -> 2.4 GHz (widening 3D wave rings and improving
// through-wall Concrete dBm penetration) and back to 5 GHz.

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
export class Dc3BandTogglePenetrationScenario extends Scenario {
  async run(_config?: ScenarioConfig): Promise<void> {
    const h = await resolveSignalDomeHandles();
    const interactor = makeScriptedInteractor();
    await ensureState(h, interactor, "Concrete", "5GHz", false);
    h.routerPuck.setFloorPositionImmediate(-15.0, -3.0);
    await sleep(150);

    const spacing5G = h.main.getWaveRingSpacingCm();
    const bed5GDbm = h.main.getSnapshot()!.rooms[2].dbm;

    await interactor.trigger(h.bandBtn);
    await sleep(200);
    expect(h.main.getBand(), "Toggled to 2.4GHz").toBe("2.4GHz");

    const spacing24G = h.main.getWaveRingSpacingCm();
    const bed24GDbm = h.main.getSnapshot()!.rooms[2].dbm;

    expect(spacing24G, "2.4 GHz wave rings wider than 5 GHz").toBeGreaterThan(spacing5G + 1.0);
    expect(
      bed24GDbm,
      "2.4 GHz improves Concrete Bedroom penetration by > 7 dB"
    ).toBeGreaterThan(bed5GDbm + 7.0);

    await interactor.trigger(h.bandBtn);
    await sleep(180);
    expect(h.main.getBand(), "Returned to 5GHz").toBe("5GHz");
    expect(h.main.getWaveRingSpacingCm(), "Wave ring spacing restored").toBeCloseTo(spacing5G, 1);
  }
}
