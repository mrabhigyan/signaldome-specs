// SignalDomeBoardRenderer.ts
// Procedural 3D MeshBuilder holographic renderer for the 3-room apartment tabletop,
// dynamic Drywall/Brick/Concrete divider wall, sculpted Router & Mesh Relay pucks,
// animated 5 GHz vs 2.4 GHz wavelength rings, 3D Fresnel ray beams, and photon beads.
// Size reason: co-locates all 4 MeshBuilder geometry passes (floorplan, wall, pucks, dynamic RF field) sharing typed buffers.

import {
  appendBox,
  appendLatheY,
  appendRing3D,
  appendTube3D,
  createStandardMeshBuilder,
  MeshGeometryBuffer,
  RgbaColor,
} from "./SignalDomeMeshPrimitives";
import {
  BOARD_HALF_D,
  BOARD_HALF_W,
  HALLWAY_SWEET_SPOT,
  RfEvaluationSnapshot,
  SignalTier,
  WALL_HEIGHT_CM,
  WallMaterialKind,
  wallThicknessForMaterial,
} from "./SignalDomeTypes";

@component
export class SignalDomeBoardRenderer extends BaseScriptComponent {
  @input
  @hint("Vertex-color material asset from SimpleVertexBaseColor package")
  vertexColorMaterial!: Material;

  private staticBuf: MeshGeometryBuffer = new MeshGeometryBuffer(4500, 10000);
  private wallBuf: MeshGeometryBuffer = new MeshGeometryBuffer(1600, 3600);
  private dynamicBuf: MeshGeometryBuffer = new MeshGeometryBuffer(5500, 12500);
  private puckBuf: MeshGeometryBuffer = new MeshGeometryBuffer(1600, 3600);

  private wallBuilder: MeshBuilder | null = null;
  private dynamicBuilder: MeshBuilder | null = null;
  private routerArrowObj: SceneObject | null = null;
  private initialized: boolean = false;

  onAwake(): void {
    // Visuals initialize from SignalDomeMain.onStart once sibling SceneObjects are ready.
  }

  public initVisuals(routerSlot: SceneObject, relaySlot: SceneObject): void {
    if (this.initialized) return;
    this.initialized = true;

    this.buildStaticApartmentMesh();
    this.initDividerWallMesh("Drywall");
    this.buildPrimaryRouterMesh(routerSlot);
    this.buildMeshRelayMesh(relaySlot);
    this.initDynamicFieldMesh();
  }

  private createCloneMaterial(translucent: boolean): Material | null {
    if (!this.vertexColorMaterial) return null;
    const mat = this.vertexColorMaterial.clone();
    mat.mainPass.twoSided = translucent;
    if (translucent) {
      mat.mainPass.blendMode = BlendMode.Normal;
      mat.mainPass.depthWrite = false;
    }
    return mat;
  }

  private attachMeshHost(
    name: string,
    parent: SceneObject,
    builder: MeshBuilder,
    translucent: boolean,
    renderOrder: number
  ): SceneObject {
    const obj = global.scene.createSceneObject(name);
    obj.setParent(parent);
    const rmv = obj.createComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    rmv.mesh = builder.getMesh();
    rmv.renderOrder = renderOrder;
    const mat = this.createCloneMaterial(translucent);
    if (mat) {
      rmv.clearMaterials();
      rmv.addMaterial(mat);
    }
    return obj;
  }

  private buildStaticApartmentMesh(): void {
    const builder = createStandardMeshBuilder();
    this.staticBuf.reset();
    const b = this.staticBuf;

    // Luminous cyan-slate tabletop base frame (no dark/black fill — additive safe!)
    const railColor: RgbaColor = [0.22, 0.78, 0.96, 1.0];
    const subGrid: RgbaColor = [0.14, 0.44, 0.66, 1.0];
    const pillarCol: RgbaColor = [0.45, 0.92, 1.0, 1.0];

    // Outer architectural perimeter rails (48 x 34 cm)
    appendBox(b, 0, 0.25, -BOARD_HALF_D, BOARD_HALF_W, 0.35, 0.35, railColor);
    appendBox(b, 0, 0.25, BOARD_HALF_D, BOARD_HALF_W, 0.35, 0.35, railColor);
    appendBox(b, -BOARD_HALF_W, 0.25, 0, 0.35, 0.35, BOARD_HALF_D, railColor);
    appendBox(b, BOARD_HALF_W, 0.25, 0, 0.35, 0.35, BOARD_HALF_D, railColor);

    // 4 glowing corner architectural posts
    const corners: [number, number][] = [
      [-BOARD_HALF_W, -BOARD_HALF_D],
      [BOARD_HALF_W, -BOARD_HALF_D],
      [-BOARD_HALF_W, BOARD_HALF_D],
      [BOARD_HALF_W, BOARD_HALF_D],
    ];
    for (let i = 0; i < corners.length; i++) {
      appendBox(b, corners[i][0], 1.6, corners[i][1], 0.55, 1.6, 0.55, pillarCol);
    }

    // Subtle holographic 6-cm floor grid lines so depth reads from all 4 walking angles
    for (let gx = -18; gx <= 18; gx += 6) {
      appendBox(b, gx, 0.05, 0, 0.08, 0.04, BOARD_HALF_D - 0.5, subGrid);
    }
    for (let gz = -12; gz <= 12; gz += 6) {
      appendBox(b, 0, 0.05, gz, BOARD_HALF_W - 0.5, 0.04, 0.08, subGrid);
    }

    // Open-plan low glass counter between Work Desk (back-left) and Living TV (front-left)
    appendBox(b, -15.5, 1.1, 0.8, 7.5, 1.1, 0.32, [0.24, 0.68, 0.86, 1.0]);

    // Room 0 miniature 3D prop: Work Desk + glowing cyan laptop at (-15.5, 0, -11.5)
    appendBox(b, -15.5, 1.2, -11.5, 4.0, 0.22, 1.8, [0.28, 0.66, 0.92, 1.0]);
    appendBox(b, -18.8, 0.6, -11.5, 0.25, 0.6, 1.5, [0.22, 0.52, 0.78, 1.0]);
    appendBox(b, -12.2, 0.6, -11.5, 0.25, 0.6, 1.5, [0.22, 0.52, 0.78, 1.0]);
    appendBox(b, -15.5, 2.0, -12.0, 1.3, 0.75, 0.12, [0.55, 0.98, 1.0, 1.0]);

    // Room 1 miniature 3D prop: Living Room sofa + widescreen TV console at (-7.5, 0, +11)
    appendBox(b, -7.5, 0.75, 6.5, 3.8, 0.55, 1.4, [0.24, 0.76, 0.76, 1.0]);
    appendBox(b, -7.5, 1.5, 5.4, 3.8, 0.5, 0.35, [0.32, 0.86, 0.86, 1.0]);
    appendBox(b, -7.5, 2.2, 13.8, 4.2, 1.4, 0.18, [0.46, 0.95, 1.0, 1.0]);

    // Room 2 miniature 3D prop: Bedroom bed + headboard + nightstand at (+15, 0, -8.5)
    appendBox(b, 15.0, 0.8, -8.5, 4.4, 0.6, 3.2, [0.46, 0.54, 0.94, 1.0]);
    appendBox(b, 15.0, 1.85, -11.5, 4.4, 1.0, 0.3, [0.62, 0.7, 1.0, 1.0]);
    appendBox(b, 15.0, 1.45, -10.2, 3.4, 0.22, 0.9, [0.85, 0.9, 1.0, 1.0]);

    // Hallway doorway threshold chevrons around (+2, +9.5)
    appendBox(b, 2.0, 0.09, 9.5, 0.6, 0.06, 4.6, [0.36, 0.92, 0.84, 1.0]);

    b.uploadTo(builder);
    this.attachMeshHost("ApartmentFloorplanMesh", this.sceneObject, builder, false, 10);
  }

  private initDividerWallMesh(initialKind: WallMaterialKind): void {
    this.wallBuilder = createStandardMeshBuilder();
    this.setWallMaterial(initialKind);
    this.attachMeshHost("InteriorDividerWallMesh", this.sceneObject, this.wallBuilder, true, 20);
  }

  public setWallMaterial(kind: WallMaterialKind): void {
    if (!this.wallBuilder) return;
    this.wallBuf.reset();
    const b = this.wallBuf;

    const halfT = wallThicknessForMaterial(kind) * 0.5;
    const h = WALL_HEIGHT_CM;
    let bodyCol: RgbaColor = [0.36, 0.88, 1.0, 0.55];
    let capCol: RgbaColor = [0.68, 0.97, 1.0, 0.95];

    if (kind === "Brick") {
      bodyCol = [0.96, 0.52, 0.24, 0.78];
      capCol = [1.0, 0.78, 0.42, 0.98];
    } else if (kind === "Concrete") {
      bodyCol = [0.58, 0.44, 0.84, 0.92];
      capCol = [0.96, 0.48, 0.68, 1.0];
    }

    // Main vertical structural divider spine: x = +2.0, z in [-17.0, +4.5] (length 21.5, center -6.25)
    appendBox(b, 2.0, h * 0.5, -6.25, halfT, h * 0.5, 10.75, bodyCol);
    appendBox(b, 2.0, h + 0.16, -6.25, halfT + 0.12, 0.16, 10.75, capCol);

    // Bedroom return baffle: z = +4.5, x in [+2.0, +7.5] (length 5.5, center +4.75)
    appendBox(b, 4.75, h * 0.5, 4.5, 2.75, h * 0.5, halfT, bodyCol);
    appendBox(b, 4.75, h + 0.16, 4.5, 2.75, 0.16, halfT + 0.12, capCol);

    // Front doorway jamb: x = +2.0, z in [+14.5, +17.0] (length 2.5, center +15.75)
    appendBox(b, 2.0, h * 0.5, 15.75, halfT, h * 0.5, 1.25, bodyCol);
    appendBox(b, 2.0, h + 0.16, 15.75, halfT + 0.12, 0.16, 1.25, capCol);

    // Material texture cues: brick mortar bands or concrete rebar ribs
    if (kind === "Brick") {
      for (let ry = 2.1; ry < h; ry += 2.1) {
        appendBox(b, 2.0, ry, -6.25, halfT + 0.08, 0.1, 10.7, capCol);
      }
    } else if (kind === "Concrete") {
      for (let rz = -14.5; rz <= 3.0; rz += 3.5) {
        appendBox(b, 2.0, h * 0.5, rz, halfT + 0.14, h * 0.48, 0.16, capCol);
      }
    }

    b.uploadTo(this.wallBuilder);
  }

  private buildPrimaryRouterMesh(routerSlot: SceneObject): void {
    const builder = createStandardMeshBuilder();
    this.puckBuf.reset();
    const b = this.puckBuf;

    const routerProfile: [number, number][] = [
      [0.0, 0.05],
      [3.3, 0.05],
      [3.5, 0.45],
      [3.1, 1.35],
      [2.1, 1.85],
      [0.0, 2.0],
    ];
    appendLatheY(b, 0, 0, 0, routerProfile, 22, [0.14, 0.88, 1.0, 1.0]);
    appendRing3D(b, 0, 1.45, 0, 1.6, 0.45, 0.25, 22, [0.82, 0.99, 1.0, 1.0]);

    // 3 dual-band dipole antennas
    appendBox(b, -1.9, 2.9, -1.1, 0.18, 1.45, 0.18, [0.65, 0.96, 1.0, 1.0]);
    appendBox(b, 1.9, 2.9, -1.1, 0.18, 1.45, 0.18, [0.65, 0.96, 1.0, 1.0]);
    appendBox(b, 0.0, 3.1, -2.0, 0.18, 1.55, 0.18, [0.85, 1.0, 1.0, 1.0]);

    b.uploadTo(builder);
    this.attachMeshHost("PrimaryRouterMesh", routerSlot, builder, false, 25);

    // Small coral directional pointer arrow above the router (points to starved room!)
    const arrowBuilder = createStandardMeshBuilder();
    this.puckBuf.reset();
    // Canonical -Z forward pointer shaft + chevron head
    appendBox(this.puckBuf, 0, 0, -1.2, 0.22, 0.16, 1.2, [1.0, 0.34, 0.52, 1.0]);
    appendBox(this.puckBuf, -0.45, 0, -2.1, 0.45, 0.18, 0.22, [1.0, 0.55, 0.68, 1.0]);
    appendBox(this.puckBuf, 0.45, 0, -2.1, 0.45, 0.18, 0.22, [1.0, 0.55, 0.68, 1.0]);
    appendBox(this.puckBuf, 0, 0, -2.55, 0.32, 0.22, 0.35, [1.0, 0.78, 0.84, 1.0]);
    this.puckBuf.uploadTo(arrowBuilder);

    this.routerArrowObj = this.attachMeshHost("RouterDeadZoneArrow", routerSlot, arrowBuilder, false, 35);
    this.routerArrowObj.getTransform().setLocalPosition(new vec3(0, 4.9, 0));
    this.routerArrowObj.enabled = false;
  }

  private buildMeshRelayMesh(relaySlot: SceneObject): void {
    const builder = createStandardMeshBuilder();
    this.puckBuf.reset();
    const b = this.puckBuf;

    const relayProfile: [number, number][] = [
      [0.0, 0.05],
      [2.7, 0.05],
      [2.9, 0.5],
      [2.3, 1.45],
      [1.1, 2.2],
      [0.35, 3.1],
      [0.0, 3.3],
    ];
    // Hexagonal-faceted sculpted pod (6 radial segments gives a crisp modern mesh-pod look!)
    appendLatheY(b, 0, 0, 0, relayProfile, 8, [0.22, 1.0, 0.72, 1.0]);
    appendRing3D(b, 0, 1.2, 0, 1.8, 0.38, 0.22, 16, [0.85, 1.0, 0.92, 1.0]);

    b.uploadTo(builder);
    this.attachMeshHost("HallwayRelayMesh", relaySlot, builder, false, 25);
  }

  private initDynamicFieldMesh(): void {
    this.dynamicBuilder = createStandardMeshBuilder();
    this.dynamicBuf.reset();
    this.dynamicBuf.uploadTo(this.dynamicBuilder);
    this.attachMeshHost("DynamicRfFieldMesh", this.sceneObject, this.dynamicBuilder, false, 30);
  }

  private colorForTier(tier: SignalTier, pulse: number): RgbaColor {
    if (tier === "strong") {
      return [0.16, 0.98, 0.58, 1.0];
    }
    if (tier === "fair") {
      return [1.0, 0.76, 0.2, 1.0];
    }
    const glow = 0.26 + 0.14 * pulse;
    return [1.0, glow, 0.46, 1.0];
  }

  public updateField(
    snap: RfEvaluationSnapshot,
    elapsedSec: number,
    excitationBoost: number
  ): void {
    if (!this.dynamicBuilder) return;
    this.dynamicBuf.reset();
    const b = this.dynamicBuf;
    const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 5.2);

    // 1. Update directional dead-zone arrow on Primary Router
    if (this.routerArrowObj) {
      if (snap.deadCount > 0) {
        this.routerArrowObj.enabled = true;
        const dx = snap.worstRoom.room.x - snap.routerPos.x;
        const dz = snap.worstRoom.room.z - snap.routerPos.z;
        const yaw = Math.atan2(dx, -dz);
        const bob = 4.8 + 0.35 * Math.sin(elapsedSec * 6.0);
        this.routerArrowObj.getTransform().setLocalPosition(new vec3(0, bob, 0));
        this.routerArrowObj.getTransform().setLocalRotation(quat.angleAxis(yaw, vec3.up()));
      } else {
        this.routerArrowObj.enabled = false;
      }
    }

    // 2. Animated 3D concentric wavelength rings around Primary Router
    // Tighter spacing (2.4 cm) on 5 GHz vs wider spacing (4.4 cm) on 2.4 GHz!
    const ringSpacing = snap.waveRingSpacingCm;
    const waveSpeed = snap.band === "5GHz" ? 2.4 : 1.75;
    const ringThickness = 0.22 + 0.12 * excitationBoost;
    const ringHeight = 0.18 + 0.14 * excitationBoost;
    const waveBaseCol: RgbaColor =
      snap.band === "5GHz"
        ? [0.22, 0.92, 1.0, 1.0]
        : [0.42, 0.78, 1.0, 1.0];

    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const phase = ((elapsedSec * waveSpeed + rIdx * 0.333) % 1.0);
      const radius = 2.6 + phase * ringSpacing * 3.1;
      const fade = Math.max(0.28, 1.0 - phase * 0.72);
      const c: RgbaColor = [
        waveBaseCol[0] * fade,
        waveBaseCol[1] * fade,
        waveBaseCol[2] * fade,
        1.0,
      ];
      appendRing3D(
        b,
        snap.routerPos.x,
        0.38 + phase * 0.45,
        snap.routerPos.z,
        radius,
        ringThickness,
        ringHeight,
        24,
        c
      );
    }

    // Secondary relay emission ring + backhaul beam when Mesh Relay is deployed
    if (snap.relayActive) {
      const rPhase = (elapsedSec * 2.1) % 1.0;
      appendRing3D(
        b,
        snap.relayPos.x,
        0.42,
        snap.relayPos.z,
        2.3 + rPhase * 6.0,
        0.22,
        0.18,
        20,
        [0.24, 0.96, 0.72, 1.0]
      );

      const backhaulCol: RgbaColor =
        snap.backhaulDbm >= -65 ? [0.24, 1.0, 0.76, 1.0] : [1.0, 0.76, 0.24, 1.0];
      const hop1Curve: [number, number, number][] = [
        [snap.routerPos.x, 2.2, snap.routerPos.z],
        [
          (snap.routerPos.x + snap.relayPos.x) * 0.5,
          3.4,
          (snap.routerPos.z + snap.relayPos.z) * 0.5,
        ],
        [snap.relayPos.x, 2.2, snap.relayPos.z],
      ];
      appendTube3D(b, hop1Curve, 0.26, 7, backhaulCol);
    }

    // 3. Golden Hallway Sweet-Spot target ring when a dead zone needs solving
    if (snap.deadCount > 0 && !snap.relayActive) {
      const sweetRadius = 2.5 + 0.45 * pulse;
      appendRing3D(
        b,
        HALLWAY_SWEET_SPOT.x,
        0.28,
        HALLWAY_SWEET_SPOT.z,
        sweetRadius,
        0.42,
        0.24,
        22,
        [1.0, 0.84, 0.22, 1.0]
      );
    }

    // 4. Three Room Receiver Orbs + 3D Fresnel Ray Beams + Traveling Photon Beads
    const orbProfile: [number, number][] = [
      [0.0, -1.25],
      [0.95, -0.75],
      [1.3, 0.0],
      [0.95, 0.75],
      [0.0, 1.25],
    ];

    for (let i = 0; i < snap.rooms.length; i++) {
      const sample = snap.rooms[i];
      const rm = sample.room;
      const tierCol = this.colorForTier(sample.tier, pulse);

      // Receiver beacon orb + vertical stand stem
      appendLatheY(b, rm.x, rm.y, rm.z, orbProfile, 12, tierCol);
      appendBox(b, rm.x, rm.y * 0.42, rm.z, 0.12, rm.y * 0.42, 0.12, tierCol);

      const srcX = sample.viaRelay ? snap.relayPos.x : snap.routerPos.x;
      const srcZ = sample.viaRelay ? snap.relayPos.z : snap.routerPos.z;
      const srcY = 2.2;
      const midX = (srcX + rm.x) * 0.5;
      const midZ = (srcZ + rm.z) * 0.5;
      const midY = sample.viaRelay ? 4.3 : 3.6;

      const beamCurve: [number, number, number][] = [
        [srcX, srcY, srcZ],
        [midX, midY, midZ],
        [rm.x, rm.y, rm.z],
      ];
      const tubeRadius = sample.tier === "strong" ? 0.24 : sample.tier === "fair" ? 0.2 : 0.16;
      appendTube3D(b, beamCurve, tubeRadius, 6, tierCol);

      // 2 traveling photon pulse beads along each active link
      const beadSpeed = sample.tier === "strong" ? 1.35 : sample.tier === "fair" ? 0.85 : 0.42;
      const beadCol: RgbaColor =
        sample.tier === "dead" ? [1.0, 0.52, 0.66, 1.0] : [0.86, 1.0, 0.96, 1.0];
      for (let pIdx = 0; pIdx < 2; pIdx++) {
        const u = (elapsedSec * beadSpeed + pIdx * 0.5 + i * 0.19) % 1.0;
        const inv = 1.0 - u;
        const bx = inv * inv * srcX + 2 * inv * u * midX + u * u * rm.x;
        const by = inv * inv * srcY + 2 * inv * u * midY + u * u * rm.y;
        const bz = inv * inv * srcZ + 2 * inv * u * midZ + u * u * rm.z;
        appendBox(b, bx, by, bz, 0.34, 0.34, 0.34, beadCol);
      }

      // 5. 3D Wall-Scatter Impact Burst where blocked ray hits Brick or Concrete
      if (sample.scatterPoint && !sample.viaRelay && sample.tier !== "strong") {
        const sR = 0.85 + 0.55 * pulse;
        appendBox(
          b,
          sample.scatterPoint.x,
          3.7,
          sample.scatterPoint.z,
          0.26,
          sR,
          sR,
          [1.0, 0.38, 0.52, 1.0]
        );
      }
    }

    b.uploadTo(this.dynamicBuilder);
  }
}
