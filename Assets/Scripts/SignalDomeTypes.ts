// SignalDomeTypes.ts
// Shared spatial coordinates (cm), RF material/band constants, and state snapshots
// for the SignalDome 3D Spatial Wi-Fi Physics Coach on Snap SPECS.

export type WallMaterialKind = "Drywall" | "Brick" | "Concrete";
export type WifiBandKind = "5GHz" | "2.4GHz";
export type SignalTier = "strong" | "fair" | "dead";

export interface FloorPoint2D {
  x: number;
  z: number;
}

export interface RoomDefinition {
  id: string;
  name: string;
  shortLabel: string;
  x: number;
  y: number;
  z: number;
}

export interface WallSegment2D {
  id: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  isStructural: boolean;
}

export interface RoomLinkSample {
  room: RoomDefinition;
  dbm: number;
  directDbm: number;
  relayDbm: number;
  viaRelay: boolean;
  tier: SignalTier;
  wallHits: number;
  scatterPoint: FloorPoint2D | null;
}

export interface RfEvaluationSnapshot {
  wallMaterial: WallMaterialKind;
  band: WifiBandKind;
  relayActive: boolean;
  routerPos: FloorPoint2D;
  relayPos: FloorPoint2D;
  backhaulDbm: number;
  backhaulWallHits: number;
  rooms: RoomLinkSample[];
  strongCount: number;
  deadCount: number;
  avgDbm: number;
  minDbm: number;
  worstRoom: RoomLinkSample;
  waveRingSpacingCm: number;
}

export const BOARD_WIDTH_CM = 48.0;
export const BOARD_DEPTH_CM = 34.0;
export const BOARD_HALF_W = 24.0;
export const BOARD_HALF_D = 17.0;
export const WALL_HEIGHT_CM = 8.4;

export const PRIMARY_ROUTER_START: FloorPoint2D = { x: -15.0, z: -3.0 };
export const HALLWAY_SWEET_SPOT: FloorPoint2D = { x: 10.0, z: 9.8 };

export const ROOMS: readonly RoomDefinition[] = [
  { id: "work_desk", name: "Work Desk", shortLabel: "WORK", x: -15.5, y: 4.8, z: -9.0 },
  { id: "living_tv", name: "Living TV", shortLabel: "TV", x: -7.5, y: 4.8, z: 9.5 },
  { id: "bedroom", name: "Bedroom", shortLabel: "BED", x: 15.0, y: 4.8, z: -7.0 },
];

// L-shaped structural interior divider separating the Left Wing (Work Desk + Living TV)
// from the Right Wing (Bedroom), leaving a wide central Hallway Doorway corridor at
// x = +2.0, z in [+4.5, +14.5] and x in [+7.5, +24.0] into the Bedroom.
export const INTERIOR_WALLS: readonly WallSegment2D[] = [
  { id: "divider_spine", x1: 2.0, z1: -17.0, x2: 2.0, z2: 4.5, isStructural: true },
  { id: "bedroom_baffle", x1: 2.0, z1: 4.5, x2: 7.5, z2: 4.5, isStructural: true },
  { id: "front_jamb", x1: 2.0, z1: 14.5, x2: 2.0, z2: 17.0, isStructural: true },
];

export const WALL_ORDER: readonly WallMaterialKind[] = ["Drywall", "Brick", "Concrete"];

export function nextWallMaterial(current: WallMaterialKind): WallMaterialKind {
  const idx = WALL_ORDER.indexOf(current);
  return WALL_ORDER[(idx + 1) % WALL_ORDER.length];
}

export function classifySignalTier(dbm: number): SignalTier {
  if (dbm >= -65.0) return "strong";
  if (dbm >= -75.0) return "fair";
  return "dead";
}

export function wallThicknessForMaterial(kind: WallMaterialKind): number {
  if (kind === "Drywall") return 0.85;
  if (kind === "Brick") return 1.45;
  return 2.2;
}

export function waveRingSpacingForBand(band: WifiBandKind): number {
  return band === "5GHz" ? 2.4 : 4.4;
}
