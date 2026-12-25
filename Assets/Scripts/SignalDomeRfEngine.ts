// SignalDomeRfEngine.ts
// Real-time 2D/3D indoor RF propagation engine (Friis log-distance path loss +
// segment-wall intersection + dual-band wall absorption + 2-hop mesh backhaul)
// and continuous max-min dBm spatial optimizer for SignalDome.

import {
  BOARD_HALF_D,
  BOARD_HALF_W,
  classifySignalTier,
  FloorPoint2D,
  HALLWAY_SWEET_SPOT,
  INTERIOR_WALLS,
  RfEvaluationSnapshot,
  RoomLinkSample,
  ROOMS,
  WallMaterialKind,
  WallSegment2D,
  wallThicknessForMaterial,
  waveRingSpacingForBand,
  WifiBandKind,
} from "./SignalDomeTypes";

export interface WallHitResult {
  count: number;
  firstHit: FloorPoint2D | null;
}

export function wallLossDb(wall: WallMaterialKind, band: WifiBandKind): number {
  if (wall === "Drywall") {
    return band === "5GHz" ? 3.0 : 1.8;
  }
  if (wall === "Brick") {
    return band === "5GHz" ? 11.0 : 6.5;
  }
  // Reinforced Concrete: steep 5 GHz scatter vs +9 dB better 2.4 GHz penetration
  return band === "5GHz" ? 20.0 : 11.0;
}

function segmentIntersection2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number
): FloorPoint2D | null {
  const rX = bx - ax;
  const rZ = bz - az;
  const sX = dx - cx;
  const sZ = dz - cz;
  const denom = rX * sZ - rZ * sX;
  if (Math.abs(denom) < 1e-6) {
    return null;
  }
  const qpx = cx - ax;
  const qpz = cz - az;
  const t = (qpx * sZ - qpz * sX) / denom;
  const u = (qpx * rZ - qpz * rX) / denom;
  if (t > 0.01 && t < 0.99 && u >= 0.0 && u <= 1.0) {
    return { x: ax + t * rX, z: az + t * rZ };
  }
  return null;
}

export function countStructuralWallCrossings(
  from: FloorPoint2D,
  to: FloorPoint2D,
  walls: readonly WallSegment2D[] = INTERIOR_WALLS
): WallHitResult {
  let count = 0;
  let firstHit: FloorPoint2D | null = null;
  let bestDistSq = Infinity;

  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (!w.isStructural) continue;
    const hit = segmentIntersection2D(from.x, from.z, to.x, to.z, w.x1, w.z1, w.x2, w.z2);
    if (hit) {
      count++;
      const dx = hit.x - from.x;
      const dz = hit.z - from.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        firstHit = hit;
      }
    }
  }
  return { count, firstHit };
}

export function computeSingleHopDbm(
  from: FloorPoint2D,
  to: FloorPoint2D,
  wall: WallMaterialKind,
  band: WifiBandKind,
  txPowerDbm: number
): { dbm: number; wallHits: number; scatterPoint: FloorPoint2D | null } {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const distCm = Math.sqrt(dx * dx + dz * dz);
  // 1:20 architectural tabletop scale (1 cm on board = 0.20 m real room)
  const distMeters = Math.max(0.65, distCm * 0.2);

  const freeSpaceAndClutter =
    band === "5GHz"
      ? 11.0 + 21.0 * Math.log10(distMeters)
      : 9.0 + 19.2 * Math.log10(distMeters);

  const crossings = countStructuralWallCrossings(from, to);
  const perWall = wallLossDb(wall, band);
  const totalWallLoss = crossings.count * perWall;

  const rawDbm = txPowerDbm - freeSpaceAndClutter - totalWallLoss;
  const clampedDbm = Math.max(-94.0, Math.min(-34.0, Math.round(rawDbm * 10) / 10));
  return {
    dbm: clampedDbm,
    wallHits: crossings.count,
    scatterPoint: crossings.firstHit,
  };
}

export function evaluateApartmentRf(
  routerPos: FloorPoint2D,
  relayPos: FloorPoint2D,
  wall: WallMaterialKind,
  band: WifiBandKind,
  relayActive: boolean,
  txPowerDbm: number = -30.0
): RfEvaluationSnapshot {
  const backhaul = computeSingleHopDbm(routerPos, relayPos, wall, band, txPowerDbm);
  // Active dual-band mesh relay regenerates clean packets when backhaul is healthy,
  // but degrades proportionally if the relay itself is placed in a wall shadow.
  const backhaulPenalty = Math.max(0.0, (-56.0 - backhaul.dbm) * 0.65);
  const relayEffectiveTxDbm = txPowerDbm - 2.2 - backhaulPenalty;

  const roomSamples: RoomLinkSample[] = [];
  let strongCount = 0;
  let deadCount = 0;
  let sumDbm = 0;
  let minDbm = Infinity;

  for (let i = 0; i < ROOMS.length; i++) {
    const room = ROOMS[i];
    const target: FloorPoint2D = { x: room.x, z: room.z };
    const direct = computeSingleHopDbm(routerPos, target, wall, band, txPowerDbm);

    let bestDbm = direct.dbm;
    let relayDbm = -95.0;
    let viaRelay = false;
    let wallHits = direct.wallHits;
    let scatterPoint = direct.scatterPoint;

    if (relayActive) {
      const hop2 = computeSingleHopDbm(relayPos, target, wall, band, relayEffectiveTxDbm);
      relayDbm = hop2.dbm;
      if (relayDbm > direct.dbm + 2.0) {
        bestDbm = relayDbm;
        viaRelay = true;
        wallHits = backhaul.wallHits + hop2.wallHits;
        scatterPoint = hop2.scatterPoint;
      }
    }

    const tier = classifySignalTier(bestDbm);
    if (tier === "strong") strongCount++;
    if (tier === "dead") deadCount++;
    sumDbm += bestDbm;
    if (bestDbm < minDbm) minDbm = bestDbm;

    roomSamples.push({
      room,
      dbm: bestDbm,
      directDbm: direct.dbm,
      relayDbm,
      viaRelay,
      tier,
      wallHits,
      scatterPoint,
    });
  }

  let worstRoom = roomSamples[0];
  for (let i = 1; i < roomSamples.length; i++) {
    if (roomSamples[i].dbm < worstRoom.dbm) {
      worstRoom = roomSamples[i];
    }
  }

  return {
    wallMaterial: wall,
    band,
    relayActive,
    routerPos: { x: routerPos.x, z: routerPos.z },
    relayPos: { x: relayPos.x, z: relayPos.z },
    backhaulDbm: backhaul.dbm,
    backhaulWallHits: backhaul.wallHits,
    rooms: roomSamples,
    strongCount,
    deadCount,
    avgDbm: Math.round((sumDbm / roomSamples.length) * 10) / 10,
    minDbm,
    worstRoom,
    waveRingSpacingCm: waveRingSpacingForBand(band),
  };
}

export function clampPuckToFloor(
  x: number,
  z: number,
  wall: WallMaterialKind
): FloorPoint2D {
  const margin = 2.6;
  let cx = Math.max(-BOARD_HALF_W + margin, Math.min(BOARD_HALF_W - margin, x));
  let cz = Math.max(-BOARD_HALF_D + margin, Math.min(BOARD_HALF_D - margin, z));

  const clearance = wallThicknessForMaterial(wall) * 0.5 + 1.8;

  // Push gently outside structural divider spine (x = 2.0, z in [-17, +4.5])
  if (cz < 4.5 + clearance * 0.6 && Math.abs(cx - 2.0) < clearance) {
    cx = cx < 2.0 ? 2.0 - clearance : 2.0 + clearance;
  }
  // Push gently outside front jamb (x = 2.0, z in [14.5, 17])
  if (cz > 14.5 - clearance * 0.6 && Math.abs(cx - 2.0) < clearance) {
    cx = cx < 2.0 ? 2.0 - clearance : 2.0 + clearance;
  }
  // Push gently outside bedroom horizontal baffle (z = 4.5, x in [2.0, 7.5])
  if (cx > 2.0 - clearance * 0.4 && cx < 7.5 + clearance * 0.5 && Math.abs(cz - 4.5) < clearance) {
    cz = cz < 4.5 ? 4.5 - clearance : 4.5 + clearance;
  }

  return { x: cx, z: cz };
}

export function solveBestSpot(
  wall: WallMaterialKind,
  band: WifiBandKind,
  relayActive: boolean,
  txPowerDbm: number = -30.0
): { routerPos: FloorPoint2D; relayPos: FloorPoint2D } {
  let bestScore = -Infinity;
  let bestRouter: FloorPoint2D = { x: -8.0, z: 4.0 };
  let bestRelay: FloorPoint2D = { x: HALLWAY_SWEET_SPOT.x, z: HALLWAY_SWEET_SPOT.z };

  const relayCandidates: FloorPoint2D[] = relayActive
    ? [
        { x: 10.0, z: 9.8 },
        { x: 9.5, z: 9.5 },
        { x: 11.0, z: 9.0 },
        { x: 8.8, z: 10.2 },
      ]
    : [{ x: HALLWAY_SWEET_SPOT.x, z: HALLWAY_SWEET_SPOT.z }];

  for (let rx = -19.0; rx <= 19.0; rx += 2.0) {
    for (let rz = -13.0; rz <= 13.0; rz += 2.0) {
      const candidateRouter = clampPuckToFloor(rx, rz, wall);
      // When relay is active, keep primary router in the left living/work wing
      // so the two nodes form a true spatial multi-room mesh instead of stacking.
      if (relayActive && candidateRouter.x > -1.0) continue;

      for (let k = 0; k < relayCandidates.length; k++) {
        const candidateRelay = clampPuckToFloor(
          relayCandidates[k].x,
          relayCandidates[k].z,
          wall
        );
        const snap = evaluateApartmentRf(
          candidateRouter,
          candidateRelay,
          wall,
          band,
          relayActive,
          txPowerDbm
        );
        // Primary objective: maximize the weakest room (max-min dBm);
        // Secondary tie-breaker: maximize average dBm across all 3 rooms.
        const score = snap.minDbm * 100.0 + snap.avgDbm * 12.0 + snap.strongCount * 25.0;
        if (score > bestScore) {
          bestScore = score;
          bestRouter = candidateRouter;
          bestRelay = candidateRelay;
        }
      }
    }
  }

  return { routerPos: bestRouter, relayPos: bestRelay };
}
