// SignalDomeMain.ts
// Authored-scene orchestrator for SignalDome (3D Spatial Wi-Fi Physics Coach on SPECS).
// Owns simulation state, wires UIKit surface events to the 3D hologram renderer and
// draggable InteractionKit pucks inside OnStartEvent, and exposes read-only getters
// for runtime verification and automated LEAF test scenarios.

import { SignalDomeAudioController } from "./SignalDomeAudioController";
import { SignalDomeBoardRenderer } from "./SignalDomeBoardRenderer";
import { SignalDomeCoachUI } from "./SignalDomeCoachUI";
import { SignalDomeControlUI } from "./SignalDomeControlUI";
import { SignalDomePuckController } from "./SignalDomePuckController";
import { evaluateApartmentRf, solveBestSpot } from "./SignalDomeRfEngine";
import { SignalDomeRoomBadgeUI } from "./SignalDomeRoomBadgeUI";
import {
  FloorPoint2D,
  HALLWAY_SWEET_SPOT,
  nextWallMaterial,
  PRIMARY_ROUTER_START,
  RfEvaluationSnapshot,
  WallMaterialKind,
  WifiBandKind,
} from "./SignalDomeTypes";

@component
export class SignalDomeMain extends BaseScriptComponent {
  @input
  @hint("Authored root anchor of the 3D apartment tabletop board")
  boardAnchor!: SceneObject;

  @input
  @hint("Authored draggable slot for the Primary Router puck under BoardAnchor")
  primaryRouterSlot!: SceneObject;

  @input
  @hint("Authored draggable slot for the Hallway Mesh Relay puck under BoardAnchor")
  meshRelaySlot!: SceneObject;

  @input
  @hint("Procedural 3D MeshBuilder holographic renderer on BoardAnchor")
  boardRenderer!: SignalDomeBoardRenderer;

  @input
  @hint("Draggable puck controller on PrimaryRouterSlot")
  primaryRouterPuck!: SignalDomePuckController;

  @input
  @hint("Draggable puck controller on MeshRelaySlot")
  meshRelayPuck!: SignalDomePuckController;

  @input
  @hint("Low-latency spatial SFX controller")
  audioController!: SignalDomeAudioController;

  @input
  @hint("Front tilted Low-Arm Control Strip UIKit component")
  controlUI!: SignalDomeControlUI;

  @input
  @hint("Conditional Dead-Zone & Spatial RF Coach Callout UIKit component")
  coachUI!: SignalDomeCoachUI;

  @input
  @hint("Floating room dBm status badge above Work Desk")
  workDeskBadgeUI!: SignalDomeRoomBadgeUI;

  @input
  @hint("Floating room dBm status badge above Living TV")
  livingTvBadgeUI!: SignalDomeRoomBadgeUI;

  @input
  @hint("Floating room dBm status badge above Bedroom")
  bedroomBadgeUI!: SignalDomeRoomBadgeUI;

  @input
  @hint("Router transmit reference power in dBm at 1 meter")
  txPowerDbm: number = -30.0;

  @input
  @hint("Seconds before a Solved coach banner recedes out of view")
  coachAutoHideSec: number = 2.0;

  @input
  @hint("Render collider wireframes for hit-zone debugging")
  debugColliders: boolean = false;

  private wallMaterial: WallMaterialKind = "Drywall";
  private band: WifiBandKind = "5GHz";
  private relayActive: boolean = false;
  private latestSnapshot: RfEvaluationSnapshot | null = null;
  private hadDeadZone: boolean = false;
  private elapsedSec: number = 0;
  private excitationBoost: number = 0;
  private started: boolean = false;

  onAwake(): void {
    // Strict CLAD lifecycle gate: touch NO sibling components in onAwake.
    this.createEvent("OnStartEvent").bind(() => this.onStart());
    this.createEvent("UpdateEvent").bind(() => this.onUpdate());
  }

  private onStart(): void {
    if (
      !this.boardAnchor ||
      !this.primaryRouterSlot ||
      !this.meshRelaySlot ||
      !this.boardRenderer ||
      !this.primaryRouterPuck ||
      !this.meshRelayPuck ||
      !this.audioController ||
      !this.controlUI ||
      !this.coachUI ||
      !this.workDeskBadgeUI ||
      !this.livingTvBadgeUI ||
      !this.bedroomBadgeUI
    ) {
      console.error("[SignalDomeMain] Missing required @input scene reference. Check Phase B wiring.");
      return;
    }

    this.boardRenderer.initVisuals(this.primaryRouterSlot, this.meshRelaySlot);

    this.primaryRouterPuck.setWallConstraint(this.wallMaterial);
    this.primaryRouterPuck.setFloorPositionImmediate(
      PRIMARY_ROUTER_START.x,
      PRIMARY_ROUTER_START.z
    );

    this.meshRelayPuck.setWallConstraint(this.wallMaterial);
    this.meshRelayPuck.setFloorPositionImmediate(HALLWAY_SWEET_SPOT.x, HALLWAY_SWEET_SPOT.z);
    this.meshRelaySlot.enabled = false;

    this.primaryRouterPuck.onMoved.add(() => {
      this.excitationBoost = 1.0;
      this.recomputeRfState(false);
    });
    this.meshRelayPuck.onMoved.add(() => {
      this.excitationBoost = 1.0;
      this.recomputeRfState(false);
    });

    this.controlUI.onWallCycle.add(() => this.handleWallCycle());
    this.controlUI.onBandToggle.add(() => this.handleBandToggle());
    this.controlUI.onRelayToggle.add(() => this.handleRelayToggle());
    this.controlUI.onBestSpot.add(() => this.handleBestSpot());

    this.coachUI.hideImmediate();
    this.started = true;
    this.recomputeRfState(true);

    if (this.debugColliders) {
      this.setColliderDebugAll(this.boardAnchor, true);
    }
    console.info("[SignalDomeMain] Started cleanly — 3/3 Rooms Strong on Drywall 5 GHz.");
  }

  private onUpdate(): void {
    if (!this.started || !this.latestSnapshot) return;
    const dt = getDeltaTime();
    this.elapsedSec += dt;

    if (this.primaryRouterPuck.isActivelyMoving() || this.meshRelayPuck.isActivelyMoving()) {
      this.excitationBoost = 1.0;
      this.recomputeRfState(false);
    } else {
      this.excitationBoost = Math.max(0.0, this.excitationBoost - dt * 1.4);
    }

    this.boardRenderer.updateField(this.latestSnapshot, this.elapsedSec, this.excitationBoost);
  }

  public handleWallCycle(): void {
    if (!this.started) return;
    this.wallMaterial = nextWallMaterial(this.wallMaterial);
    this.boardRenderer.setWallMaterial(this.wallMaterial);
    this.primaryRouterPuck.setWallConstraint(this.wallMaterial);
    this.meshRelayPuck.setWallConstraint(this.wallMaterial);
    this.excitationBoost = 1.0;
    this.audioController.playUiClick();
    this.recomputeRfState(false);
  }

  public handleBandToggle(): void {
    if (!this.started) return;
    this.band = this.band === "5GHz" ? "2.4GHz" : "5GHz";
    this.excitationBoost = 1.0;
    this.audioController.playUiClick();
    this.recomputeRfState(false);
  }

  public handleRelayToggle(): void {
    if (!this.started) return;
    this.relayActive = !this.relayActive;
    this.meshRelaySlot.enabled = this.relayActive;
    if (this.relayActive) {
      this.meshRelayPuck.setFloorPositionImmediate(HALLWAY_SWEET_SPOT.x, HALLWAY_SWEET_SPOT.z);
      this.audioController.playRelayDeploy();
    } else {
      this.audioController.playUiClick();
    }
    this.excitationBoost = 1.0;
    this.recomputeRfState(false);
  }

  public handleBestSpot(): void {
    if (!this.started) return;
    const tx = this.txPowerDbm !== 0 ? this.txPowerDbm : -30.0;
    const best = solveBestSpot(this.wallMaterial, this.band, this.relayActive, tx);
    this.primaryRouterPuck.slideToFloorPosition(best.routerPos.x, best.routerPos.z, 0.55);
    if (this.relayActive) {
      this.meshRelayPuck.slideToFloorPosition(best.relayPos.x, best.relayPos.z, 0.55);
    }
    this.excitationBoost = 1.0;
    this.audioController.playCoverageSolved();
    this.recomputeRfState(false);
  }

  private recomputeRfState(isInitial: boolean): void {
    const routerPos: FloorPoint2D = this.primaryRouterPuck.getFloorPosition();
    const relayPos: FloorPoint2D = this.meshRelayPuck.getFloorPosition();
    const tx = this.txPowerDbm !== 0 ? this.txPowerDbm : -30.0;

    const snap = evaluateApartmentRf(
      routerPos,
      relayPos,
      this.wallMaterial,
      this.band,
      this.relayActive,
      tx
    );
    this.latestSnapshot = snap;

    this.controlUI.updateDashboard(
      snap.strongCount,
      snap.avgDbm,
      snap.wallMaterial,
      snap.band,
      snap.relayActive
    );

    const badges = [this.workDeskBadgeUI, this.livingTvBadgeUI, this.bedroomBadgeUI];
    for (let i = 0; i < snap.rooms.length && i < badges.length; i++) {
      const s = snap.rooms[i];
      badges[i].setRoomReading(s.room.shortLabel, s.dbm, s.tier, s.viaRelay);
    }

    if (snap.deadCount > 0) {
      const worst = snap.worstRoom;
      const lossHint =
        this.wallMaterial === "Concrete"
          ? "Concrete absorbs -20 dB on 5 GHz — tap Add Relay for hallway LOS or switch to 2.4 GHz"
          : "Wall shadow blocks direct beam — drag Router toward doorway or tap Add Relay";
      this.coachUI.showDeadZoneTip(
        "DEAD ZONE · " + worst.room.name + " (" + Math.round(worst.dbm) + " dBm)",
        lossHint
      );

      if (!this.hadDeadZone && !isInitial) {
        const localRoom = new vec3(worst.room.x, worst.room.y, worst.room.z);
        const worldRoom = this.boardAnchor
          .getTransform()
          .getWorldTransform()
          .multiplyPoint(localRoom);
        this.audioController.playDeadZoneAlertAt(worldRoom);
      }
      this.hadDeadZone = true;
    } else if (this.hadDeadZone && snap.strongCount === 3) {
      this.hadDeadZone = false;
      this.audioController.playCoverageSolved();
      const autoHide = this.coachAutoHideSec > 0.4 ? this.coachAutoHideSec : 2.0;
      this.coachUI.showSolvedAndAutoHide(
        "SOLVED · 3/3 Rooms Strong (Avg " + Math.round(snap.avgDbm) + " dBm)",
        this.relayActive
          ? "Two-hop Hallway Mesh Relay bent clean 5 GHz line-of-sight around the wall"
          : "Direct doorway line-of-sight restored across all 3 rooms",
        autoHide
      );
    } else if (this.hadDeadZone && snap.deadCount === 0) {
      // Climbed out of dead zone into Fair (e.g. switching 5 GHz -> 2.4 GHz on Concrete!)
      this.coachUI.showDeadZoneTip(
        "DEAD ZONE CLEARED · " + snap.worstRoom.room.name + " (" + Math.round(snap.worstRoom.dbm) + " dBm)",
        "2.4 GHz wider waves penetrate Concrete +9 dB better; add Hallway Relay for full 5 GHz Strong"
      );
    }

    this.boardRenderer.updateField(snap, this.elapsedSec, this.excitationBoost);
  }

  private setColliderDebugAll(obj: SceneObject, enable: boolean): void {
    const c = obj.getComponent("Physics.ColliderComponent") as ColliderComponent | null;
    if (c) c.debugDrawEnabled = enable;
    const b = obj.getComponent("Physics.BodyComponent") as BodyComponent | null;
    if (b) b.debugDrawEnabled = enable;
    for (let i = 0; i < obj.getChildrenCount(); i++) {
      this.setColliderDebugAll(obj.getChild(i), enable);
    }
  }

  // Public read-only inspection API for automated LEAF test verification
  public getSnapshot(): RfEvaluationSnapshot | null {
    return this.latestSnapshot;
  }

  public getWallMaterial(): WallMaterialKind {
    return this.wallMaterial;
  }

  public getBand(): WifiBandKind {
    return this.band;
  }

  public isRelayActive(): boolean {
    return this.relayActive;
  }

  public getWaveRingSpacingCm(): number {
    return this.latestSnapshot ? this.latestSnapshot.waveRingSpacingCm : 2.4;
  }
}
