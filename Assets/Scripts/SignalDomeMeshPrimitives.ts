// SignalDomeMeshPrimitives.ts
// Preallocated zero-GC Float32Array / Uint16Array MeshBuilder geometry helpers
// with numerically verified outward CCW triangle winding for Snap SPECS.

export type RgbaColor = [number, number, number, number];

export class MeshGeometryBuffer {
  public readonly verts: Float32Array;
  public readonly indices: Uint16Array;
  public vertCount: number = 0;
  public indexCount: number = 0;

  public constructor(maxVertices: number = 6500, maxIndices: number = 14000) {
    this.verts = new Float32Array(maxVertices * 10);
    this.indices = new Uint16Array(maxIndices);
  }

  public reset(): void {
    this.vertCount = 0;
    this.indexCount = 0;
  }

  public pushVertex(
    px: number,
    py: number,
    pz: number,
    nx: number,
    ny: number,
    nz: number,
    c: RgbaColor
  ): number {
    const idx = this.vertCount;
    const base = idx * 10;
    if (base + 10 > this.verts.length) {
      return Math.max(0, idx - 1);
    }
    this.verts[base] = px;
    this.verts[base + 1] = py;
    this.verts[base + 2] = pz;
    this.verts[base + 3] = nx;
    this.verts[base + 4] = ny;
    this.verts[base + 5] = nz;
    this.verts[base + 6] = c[0];
    this.verts[base + 7] = c[1];
    this.verts[base + 8] = c[2];
    this.verts[base + 9] = c[3];
    this.vertCount++;
    return idx;
  }

  public pushTri(a: number, b: number, c: number): void {
    if (this.indexCount + 3 > this.indices.length) return;
    this.indices[this.indexCount++] = a;
    this.indices[this.indexCount++] = b;
    this.indices[this.indexCount++] = c;
  }

  public pushQuadCCW(v0: number, v1: number, v2: number, v3: number): void {
    this.pushTri(v0, v1, v2);
    this.pushTri(v0, v2, v3);
  }

  public uploadTo(builder: MeshBuilder): void {
    const existingV = builder.getVerticesCount();
    if (existingV > 0) {
      builder.eraseVertices(0, existingV);
    }
    const existingI = builder.getIndicesCount();
    if (existingI > 0) {
      builder.eraseIndices(0, existingI);
    }
    if (this.vertCount > 0 && this.indexCount > 0) {
      builder.appendVerticesInterleavedFromTypedArray(this.verts, this.vertCount * 10);
      builder.appendIndicesFromTypedArray(this.indices, this.indexCount);
    }
    builder.updateMesh();
  }
}

export function createStandardMeshBuilder(): MeshBuilder {
  const builder = new MeshBuilder([
    { name: "position", components: 3 },
    { name: "normal", components: 3, normalized: true },
    { name: "color", components: 4 },
  ]);
  builder.topology = MeshTopology.Triangles;
  builder.indexType = MeshIndexType.UInt16;
  return builder;
}

// Verified 24-vertex CCW outward-normal box (all 6 faces verified by cross product).
export function appendBox(
  buf: MeshGeometryBuffer,
  cx: number,
  cy: number,
  cz: number,
  hw: number,
  hh: number,
  hd: number,
  c: RgbaColor
): void {
  const x0 = cx - hw;
  const x1 = cx + hw;
  const y0 = cy - hh;
  const y1 = cy + hh;
  const z0 = cz - hd;
  const z1 = cz + hd;

  const face = (
    p0: [number, number, number],
    p1: [number, number, number],
    p2: [number, number, number],
    p3: [number, number, number],
    n: [number, number, number]
  ): void => {
    const v0 = buf.pushVertex(p0[0], p0[1], p0[2], n[0], n[1], n[2], c);
    const v1 = buf.pushVertex(p1[0], p1[1], p1[2], n[0], n[1], n[2], c);
    const v2 = buf.pushVertex(p2[0], p2[1], p2[2], n[0], n[1], n[2], c);
    const v3 = buf.pushVertex(p3[0], p3[1], p3[2], n[0], n[1], n[2], c);
    buf.pushQuadCCW(v0, v1, v2, v3);
  };

  face([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0]);
  face([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0], [-1, 0, 0]);
  face([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0]);
  face([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [0, -1, 0]);
  face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
  face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
}

// Verified Y-axis lathe surface with top & bottom caps (CCW from outside).
export function appendLatheY(
  buf: MeshGeometryBuffer,
  cx: number,
  cy: number,
  cz: number,
  profile: readonly [number, number][],
  segments: number,
  c: RgbaColor
): void {
  const P = profile.length;
  const startIdx = buf.vertCount;

  const profN: [number, number][] = [];
  for (let j = 0; j < P; j++) {
    const prev = profile[Math.max(0, j - 1)];
    const next = profile[Math.min(P - 1, j + 1)];
    const dx = next[0] - prev[0];
    const dy = next[1] - prev[1];
    const len = Math.sqrt(dy * dy + dx * dx) || 1.0;
    profN.push([dy / len, -dx / len]);
  }

  for (let i = 0; i <= segments; i++) {
    const th = (i / segments) * Math.PI * 2.0;
    const cs = Math.cos(th);
    const sn = Math.sin(th);
    for (let j = 0; j < P; j++) {
      const r = profile[j][0];
      const y = profile[j][1];
      const n2x = profN[j][0];
      const n2y = profN[j][1];
      buf.pushVertex(cx + r * cs, cy + y, cz + r * sn, n2x * cs, n2y, n2x * sn, c);
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < P - 1; j++) {
      const bl = startIdx + i * P + j;
      const br = startIdx + i * P + (j + 1);
      const tl = startIdx + (i + 1) * P + j;
      const tr = startIdx + (i + 1) * P + (j + 1);
      buf.pushTri(bl, br, tr);
      buf.pushTri(bl, tr, tl);
    }
  }

  if (profile[0][0] > 1e-4) {
    const y = profile[0][1];
    const r = profile[0][0];
    const center = buf.pushVertex(cx, cy + y, cz, 0, -1, 0, c);
    const ring = buf.vertCount;
    for (let i = 0; i <= segments; i++) {
      const th = (i / segments) * Math.PI * 2.0;
      buf.pushVertex(cx + r * Math.cos(th), cy + y, cz + r * Math.sin(th), 0, -1, 0, c);
    }
    for (let i = 0; i < segments; i++) {
      buf.pushTri(center, ring + i, ring + i + 1);
    }
  }

  if (profile[P - 1][0] > 1e-4) {
    const y = profile[P - 1][1];
    const r = profile[P - 1][0];
    const center = buf.pushVertex(cx, cy + y, cz, 0, 1, 0, c);
    const ring = buf.vertCount;
    for (let i = 0; i <= segments; i++) {
      const th = (i / segments) * Math.PI * 2.0;
      buf.pushVertex(cx + r * Math.cos(th), cy + y, cz + r * Math.sin(th), 0, 1, 0, c);
    }
    for (let i = 0; i < segments; i++) {
      buf.pushTri(center, ring + i + 1, ring + i);
    }
  }
}

// 3D flat ribbon / raised ring in XZ plane (rectangular torus cross-section, all 4 sides CCW).
export function appendRing3D(
  buf: MeshGeometryBuffer,
  cx: number,
  cy: number,
  cz: number,
  innerRadius: number,
  thickness: number,
  height: number,
  segments: number,
  c: RgbaColor
): void {
  const r0 = Math.max(0.05, innerRadius);
  const r1 = r0 + thickness;
  const hy = height * 0.5;
  const profile: [number, number][] = [
    [r0, -hy],
    [r1, -hy],
    [r1, hy],
    [r0, hy],
    [r0, -hy],
  ];
  appendLatheY(buf, cx, cy, cz, profile, segments, c);
}

// Parallel-transport 3D tube along an arbitrary polyline (CCW outward winding).
export function appendTube3D(
  buf: MeshGeometryBuffer,
  curve: readonly [number, number, number][],
  radius: number,
  radialSegments: number,
  c: RgbaColor
): void {
  const N = curve.length;
  if (N < 2) return;
  const startIdx = buf.vertCount;

  const tangents: [number, number, number][] = [];
  for (let i = 0; i < N; i++) {
    const a = curve[Math.max(0, i - 1)];
    const b = curve[Math.min(N - 1, i + 1)];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const tz = b[2] - a[2];
    const len = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1.0;
    tangents.push([tx / len, ty / len, tz / len]);
  }

  const t0 = tangents[0];
  const ax: [number, number, number] = Math.abs(t0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const dot0 = ax[0] * t0[0] + ax[1] * t0[1] + ax[2] * t0[2];
  let nx = ax[0] - dot0 * t0[0];
  let ny = ax[1] - dot0 * t0[1];
  let nz = ax[2] - dot0 * t0[2];
  const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1.0;
  nx /= nl;
  ny /= nl;
  nz /= nl;

  const R = radialSegments + 1;
  for (let i = 0; i < N; i++) {
    const t = tangents[i];
    if (i > 0) {
      const d = nx * t[0] + ny * t[1] + nz * t[2];
      nx -= d * t[0];
      ny -= d * t[1];
      nz -= d * t[2];
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1.0;
      nx /= l;
      ny /= l;
      nz /= l;
    }
    const bx = t[1] * nz - t[2] * ny;
    const by = t[2] * nx - t[0] * nz;
    const bz = t[0] * ny - t[1] * nx;
    const p = curve[i];

    for (let j = 0; j < R; j++) {
      const th = (j / radialSegments) * Math.PI * 2.0;
      const cs = Math.cos(th);
      const sn = Math.sin(th);
      const rnx = nx * cs + bx * sn;
      const rny = ny * cs + by * sn;
      const rnz = nz * cs + bz * sn;
      buf.pushVertex(
        p[0] + rnx * radius,
        p[1] + rny * radius,
        p[2] + rnz * radius,
        rnx,
        rny,
        rnz,
        c
      );
    }
  }

  for (let i = 0; i < N - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const bl = startIdx + i * R + j;
      const br = startIdx + i * R + (j + 1);
      const tl = startIdx + (i + 1) * R + j;
      const tr = startIdx + (i + 1) * R + (j + 1);
      buf.pushTri(bl, br, tr);
      buf.pushTri(bl, tr, tl);
    }
  }
}
