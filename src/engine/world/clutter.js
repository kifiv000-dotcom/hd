// The small things that make a harbour look lived in: leaves and blossom, laundry, pots, nets, creels,
// barrels, upturned skiffs, café tables, market stalls, people.
import { MAT } from './mesher.js';

export const BLOOMS = [[0.62, 0.015, 0.19], [0.62, 0.015, 0.19], [0.72, 0.035, 0.025], [0.85, 0.46, 0.015], [0.8, 0.72, 0.62], [0.28, 0.07, 0.48]];
export const GREEN = [0.07, 0.14, 0.022];
const IRON = [0.035, 0.032, 0.03];
const WOOD = [0.33, 0.19, 0.085];
const CLOTHES = [[0.82, 0.8, 0.74], [0.82, 0.8, 0.74], [0.62, 0.05, 0.03], [0.04, 0.13, 0.36], [0.85, 0.52, 0.04], [0.05, 0.26, 0.22], [0.5, 0.2, 0.3], [0.12, 0.12, 0.14]];

export const pick = (rand, list) => list[(rand() * list.length) | 0];
export const tone = (c, k) => c.map((v) => v * k);

/** A loose cluster of small leaf cards inside an ellipsoid. `tint` is the blossom colour; GREEN for plain leaves. */
export function leaves(m, rand, x, y, z, rx, ry, rz, count, size, tint) {
  for (let i = 0; i < count; i++) {
    const a = rand() * 6.283, b = Math.acos(rand() * 2 - 1), d = 0.35 + rand() * 0.65;
    const cx = x + Math.sin(b) * Math.cos(a) * rx * d, cy = y + Math.cos(b) * ry * d, cz = z + Math.sin(b) * Math.sin(a) * rz * d;
    const yaw = rand() * 6.283, tilt = (rand() - 0.5) * 2.2;
    const s = size * (0.7 + rand() * 0.7) * 0.5;
    const ux = Math.cos(yaw) * s, uz = Math.sin(yaw) * s;
    const vx = -Math.sin(yaw) * Math.sin(tilt) * s, vy = Math.cos(tilt) * s, vz = Math.cos(yaw) * Math.sin(tilt) * s;
    m.face([
      [cx - ux - vx, cy - vy, cz - uz - vz], [cx + ux - vx, cy - vy, cz + uz - vz],
      [cx + ux + vx, cy + vy, cz + uz + vz], [cx - ux + vx, cy + vy, cz - uz + vz],
    ], tint, MAT.leaf);
  }
}

export function pot(m, rand, x, y, z, s = 1) {
  const clay = tone([0.48, 0.17, 0.065], 0.7 + rand() * 0.6);
  m.lathe(x, z, [[0.13 * s, y], [0.24 * s, y + 0.38 * s], [0.28 * s, y + 0.42 * s], [0.02, y + 0.4 * s]], 7, clay, MAT.stone);
  leaves(m, rand, x, y + 0.62 * s, z, 0.34 * s, 0.3 * s, 0.34 * s, 11, 0.32 * s, rand() < 0.55 ? pick(rand, BLOOMS) : GREEN);
}

/** Washing on a line between two points at the same height. */
export function laundry(m, rand, a, b) {
  m.rod(a, b, 0.03, IRON, MAT.metal);
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const len = Math.hypot(dx, dz);
  const ux = dx / len, uz = dz / len;
  let s = 0.15;
  while (s < len - 0.5) {
    const w = Math.min(0.35 + rand() * 0.7, len - s - 0.1);
    const h = 0.4 + rand() * 0.75;
    const c = pick(rand, CLOTHES);
    const swing = (rand() - 0.5) * 0.5;
    const at = (f, g) => [a[0] + ux * (s + w * f) - uz * swing * g * g, a[1] - h * g, a[2] + uz * (s + w * f) + ux * swing * g * g];
    for (let k = 0; k < 3; k++) m.face([at(0, (k + 1) / 3), at(1, (k + 1) / 3), at(1, k / 3), at(0, k / 3)], c, MAT.cloth);
    s += w + 0.08 + rand() * 0.35;
  }
}

export function person(m, rand, x, y, z, seated = false) {
  const shirt = tone(pick(rand, CLOTHES), 0.5 + rand() * 0.3), legs = pick(rand, [[0.035, 0.048, 0.09], [0.12, 0.1, 0.07], [0.028, 0.028, 0.032]]);
  const skin = tone([0.45, 0.24, 0.14], 0.65 + rand() * 0.6);
  const hair = tone([0.07, 0.04, 0.02], 0.4 + rand() * 1.6);
  m.push([x, y - (seated ? 0.36 : 0), z], rand() * 6.283, 0.9 + rand() * 0.1);
  const stride = (rand() - 0.5) * 0.4;
  for (const s of [-1, 1]) {
    m.rod([s * 0.09, 0.86, 0], [s * 0.11, 0.44, seated ? 0.4 : (s * stride) / 2], 0.14, legs, MAT.cloth);
    m.rod([s * 0.11, 0.44, seated ? 0.4 : (s * stride) / 2], [s * 0.12, 0, seated ? 0.44 : s * stride], 0.11, legs, MAT.cloth);
    m.rod([s * 0.18, 1.36, 0], [s * 0.25, 1.08, (rand() - 0.5) * 0.12], 0.085, shirt, MAT.cloth);
    m.rod([s * 0.25, 1.08, 0], [s * 0.26, 0.8, (rand() - 0.4) * 0.22], 0.065, skin, MAT.cloth);
  }
  m.lathe(0, 0, [[0.12, 0.82], [0.14, 0.98], [0.12, 1.08], [0.18, 1.3], [0.17, 1.38], [0.06, 1.45]], 7, shirt, MAT.cloth);
  m.lathe(0, 0, [[0.045, 1.43], [0.05, 1.5], [0.1, 1.55], [0.11, 1.63], [0.07, 1.7]], 7, skin, MAT.cloth);
  if (rand() < 0.3) m.lathe(0, 0, [[0.2, 1.66], [0.1, 1.69], [0.08, 1.77], [0.01, 1.78]], 8, [0.6, 0.48, 0.27], MAT.cloth);
  else m.lathe(0, 0, [[0.105, 1.62], [0.115, 1.68], [0.07, 1.74], [0.01, 1.75]], 7, hair, MAT.cloth);
  m.pop();
}

/** A tumbled heap of fishing net with its floats. */
export function netHeap(m, rand, x, y, z) {
  const base = pick(rand, [[0.04, 0.13, 0.11], [0.05, 0.08, 0.12], [0.19, 0.12, 0.055], [0.1, 0.13, 0.05], [0.17, 0.1, 0.05]]);
  for (let k = 0; k < 4; k++) {
    const cx = x + (rand() - 0.5) * 1.5, cz = z + (rand() - 0.5) * 1.1;
    const r = 0.4 + rand() * 0.55, h = 0.15 + rand() * 0.38, n = 9;
    const ring = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 6.283, rr = r * (0.65 + rand() * 0.7);
      return [cx + Math.cos(a) * rr, y + 0.02, cz + Math.sin(a) * rr];
    });
    const mid = ring.map(([px, , pz]) => [cx + (px - cx) * 0.6 + (rand() - 0.5) * 0.2, y + h * (0.5 + rand() * 0.7), cz + (pz - cz) * 0.6]);
    const col = tone(base, 0.7 + rand() * 0.8);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.face([ring[j], ring[i], mid[i], mid[j]], col, MAT.net);
      m.face([mid[j], mid[i], [cx, y + h, cz]], col, MAT.net);
    }
  }
  for (let k = 0; k < 5; k++) {
    const fx = x + (rand() - 0.5) * 1.8, fz = z + (rand() - 0.5) * 1.4, fy = y + 0.1 + rand() * 0.35;
    m.lathe(fx, fz, [[0.01, fy], [0.13, fy + 0.07], [0.13, fy + 0.17], [0.01, fy + 0.24]], 6, rand() < 0.7 ? [0.85, 0.26, 0.02] : [0.8, 0.76, 0.62], MAT.paint);
  }
}

/** Lobster creels stacked any old how. */
export function creels(m, rand, x, y, z) {
  const n = 2 + ((rand() * 5) | 0);
  for (let i = 0; i < n; i++) {
    const level = i < 3 ? 0 : 1;
    m.push([x + ((i % 3) - 1) * 0.78 + (rand() - 0.5) * 0.15, y + level * 0.46, z + (rand() - 0.5) * 0.2], (rand() - 0.5) * 0.6);
    const c = tone(WOOD, 0.7 + rand() * 0.8);
    const X = 0.33, Y = 0.42, Z = 0.45;
    for (const sx of [-X, X]) {
      for (const sz of [-Z, Z]) m.rod([sx, 0, sz], [sx, Y, sz], 0.05, c, MAT.wood);
      for (const sy of [0.04, Y]) m.rod([sx, sy, -Z], [sx, sy, Z], 0.05, c, MAT.wood);
    }
    for (const sz of [-Z, -Z / 3, Z / 3, Z]) m.rod([-X, Y, sz], [X, Y, sz], 0.04, c, MAT.wood);
    m.box(0, 0.03, 0, X * 1.6, Y * 0.62, Z * 1.6, [0.045, 0.1, 0.09], MAT.net);
    m.pop();
  }
}

export function barrel(m, rand, x, y, z) {
  const c = rand() < 0.3 ? pick(rand, [[0.04, 0.12, 0.3], [0.5, 0.08, 0.03]]) : tone(WOOD, 0.7 + rand() * 0.6);
  m.lathe(x, z, [[0.27, y], [0.35, y + 0.28], [0.35, y + 0.55], [0.27, y + 0.84], [0.01, y + 0.84]], 10, c, MAT.wood);
  for (const h of [0.14, 0.68]) m.lathe(x, z, [[0.34, y + h], [0.345, y + h + 0.06]], 10, IRON, MAT.metal);
}

export function crates(m, rand, x, y, z) {
  const n = 2 + ((rand() * 4) | 0);
  for (let i = 0; i < n; i++) {
    const up = i > 2 ? 0.42 : 0;
    m.push([x + (i % 3) * 0.66 - 0.66 + (rand() - 0.5) * 0.2, y + up, z + (rand() - 0.5) * 0.35], (rand() - 0.5) * 0.9);
    const c = rand() < 0.35 ? pick(rand, [[0.04, 0.16, 0.42], [0.75, 0.2, 0.03], [0.62, 0.6, 0.55]]) : tone([0.42, 0.27, 0.12], 0.7 + rand() * 0.6);
    m.box(0, 0, 0, 0.62, 0.4, 0.5, c, MAT.wood);
    for (const s of [-0.24, 0.24]) m.box(0, s + 0.2 - 0.03, 0, 0.66, 0.06, 0.54, tone(c, 0.7), MAT.wood);
    m.pop();
  }
}

export function ropeCoil(m, rand, x, y, z) {
  const c = tone([0.5, 0.37, 0.18], 0.6 + rand() * 0.7);
  for (let i = 0; i < 3; i++) {
    const r = 0.46 - i * 0.11, h = y + 0.02 + i * 0.045;
    m.lathe(x, z, [[r + 0.055, h], [r, h + 0.08], [r - 0.055, h]], 12, c, MAT.cloth);
  }
}

/** A small open boat, hull up on the stones or afloat. */
export function skiff(m, rand, x, y, z, rot, upturned) {
  const paint = pick(rand, [[0.78, 0.76, 0.7], [0.04, 0.17, 0.36], [0.55, 0.06, 0.03], [0.05, 0.28, 0.25], [0.8, 0.55, 0.08]]);
  const L = 3.4 + rand() * 1.2, N = 9;
  m.push([x, y, z], rot);
  const station = (i) => {
    const s = i / N;
    const beam = 0.74 * (s > 0.5 ? Math.sqrt(Math.max(0.003, 1 - ((s - 0.5) / 0.5) ** 2)) : 0.72 + 0.28 * Math.sin(s * Math.PI));
    const sheer = 0.5 + 0.28 * (2 * s - 1) ** 2;
    const f = (h) => (upturned ? sheer - h + 0.04 : h);
    return [[(s - 0.5) * L, f(0), beam * 0.15], [(s - 0.5) * L, f(0.2), beam * 0.8], [(s - 0.5) * L, f(sheer), beam]];
  };
  for (let i = 0; i < N; i++) {
    const a = station(i), b = station(i + 1);
    const mir = (p) => [p[0], p[1], -p[2]];
    for (let k = 0; k < 2; k++) {
      const col = k === 1 ? paint : tone([0.32, 0.07, 0.04], 1);
      m.face([a[k], b[k], b[k + 1], a[k + 1]], col, MAT.paint);
      m.face([mir(b[k]), mir(a[k]), mir(a[k + 1]), mir(b[k + 1])], col, MAT.paint);
    }
    m.face([a[0], mir(a[0]), mir(b[0]), b[0]], [0.32, 0.07, 0.04], MAT.paint);
    if (!upturned) for (const side of [1, -1]) m.rod([a[2][0], a[2][1], a[2][2] * side], [b[2][0], b[2][1], b[2][2] * side], 0.09, WOOD, MAT.wood);
  }
  const s = station(0);
  m.face([[s[2][0], s[2][1], -s[2][2]], [s[0][0], s[0][1], -s[0][2]], s[0], s[2]], paint, MAT.paint);
  if (!upturned) {
    for (const bx of [-L * 0.2, L * 0.1]) m.box(bx, 0.33, 0, 0.24, 0.06, 1.22, WOOD, MAT.wood);
    m.rod([-L * 0.3, 0.45, 0.3], [L * 0.32, 0.5, 0.12], 0.06, [0.55, 0.4, 0.2], MAT.wood);
  }
  m.pop();
}

/** Chinese waterside bamboo/timber tea canopy with square wooden table & stools (临海青布茶摊). */
export function cafe(m, rand, x, y, z) {
  const canopy = pick(rand, [[0.10, 0.22, 0.36], [0.54, 0.10, 0.07], [0.74, 0.66, 0.48], [0.14, 0.28, 0.22]]);
  const beam = [0.24, 0.13, 0.06];
  if (rand() < 0.85) {
    const pw = 1.65, pd = 1.45, ph = 2.28;
    for (const sx of [-pw / 2, pw / 2]) {
      for (const sz of [-pd / 2, pd / 2]) m.rod([x + sx, y, z + sz], [x + sx, y + ph, z + sz], 0.075, beam, MAT.wood);
    }
    for (const sz of [-pd / 2, 0, pd / 2]) m.rod([x - pw / 2 - 0.25, y + ph, z + sz], [x + pw / 2 + 0.25, y + ph, z + sz], 0.065, beam, MAT.wood);
    // Pitched Chinese cloth tea canopy with upturned ridge beam
    m.face([[x - pw / 2 - 0.28, y + ph, z + pd / 2 + 0.25], [x + pw / 2 + 0.28, y + ph, z + pd / 2 + 0.25], [x + pw / 2 + 0.28, y + ph + 0.42, z], [x - pw / 2 - 0.28, y + ph + 0.42, z]], canopy, MAT.cloth);
    m.face([[x + pw / 2 + 0.28, y + ph, z - pd / 2 - 0.25], [x - pw / 2 - 0.28, y + ph, z - pd / 2 - 0.25], [x - pw / 2 - 0.28, y + ph + 0.42, z], [x + pw / 2 + 0.28, y + ph + 0.42, z]], canopy, MAT.cloth);
  }
  // Square timber tea table (八仙方桌) & ceramic teapot
  const tx = x + (rand() - 0.5) * 0.3, tz = z + (rand() - 0.5) * 0.3;
  m.box(tx, y + 0.72, tz, 0.96, 0.07, 0.96, WOOD, MAT.wood);
  for (const sx of [-0.4, 0.4]) for (const sz of [-0.4, 0.4]) m.rod([tx + sx, y, tz + sz], [tx + sx, y + 0.72, tz + sz], 0.065, WOOD, MAT.wood);
  m.lathe(tx + 0.1, tz, [[0.06, y + 0.79], [0.1, y + 0.88], [0.06, y + 0.96], [0.01, y + 0.98]], 7, [0.46, 0.16, 0.08], MAT.paint);
  for (const s of [-1, 1]) {
    if (rand() < 0.2) continue;
    const cx = tx + s * 0.72, cz = tz + (rand() - 0.5) * 0.25;
    m.box(cx, y + 0.42, cz, 0.4, 0.06, 0.76, WOOD, MAT.wood);
    for (const sz of [-0.3, 0.3]) m.rod([cx, y, cz + sz], [cx, y + 0.42, cz + sz], 0.06, WOOD, MAT.wood);
    if (rand() < 0.5) person(m, rand, cx, y, cz, true);
  }
}

/** Traditional Chinese hexagonal waterfront palace-lantern lamp post (仿古挑檐灯笼路灯). */
export function lampPost(m, x, y, z) {
  const darkTimber = [0.16, 0.09, 0.05];
  const vermilion = [0.54, 0.09, 0.055];
  m.lathe(x, z, [[0.24, y], [0.20, y + 0.38], [0.11, y + 0.42]], 6, [0.42, 0.43, 0.44], MAT.stone);
  m.rod([x, y + 0.38, z], [x, y + 3.65, z], 0.13, darkTimber, MAT.wood);
  // Curved bracket arm extending toward the harbour water
  m.rod([x, y + 3.2, z], [x, y + 3.55, z + 0.58], 0.08, vermilion, MAT.wood);
  m.rod([x, y + 3.62, z], [x, y + 3.62, z + 0.64], 0.09, darkTimber, MAT.wood);
  // Glowing hexagonal lantern + miniature upturned tile cap
  m.lathe(x, z + 0.58, [[0.14, y + 3.12], [0.28, y + 3.28], [0.28, y + 3.52], [0.16, y + 3.64]], 6, [1.0, 0.72, 0.28], MAT.lamp);
  m.lathe(x, z + 0.58, [[0.38, y + 3.64], [0.22, y + 3.74], [0.04, y + 3.84]], 6, [0.15, 0.17, 0.20], MAT.tile);
}

/** Chinese waterfront fish & fruit timber stall with indigo/red awning and bamboo baskets. */
export function stall(m, rand, x, y, z) {
  const awning = pick(rand, [[0.10, 0.22, 0.36], [0.54, 0.09, 0.06], [0.20, 0.30, 0.20]]);
  for (const sx of [-1.25, 1.25]) for (const sz of [-0.7, 0.7]) m.rod([x + sx, y, z + sz], [x + sx, y + (sz > 0 ? 2.1 : 2.55), z + sz], 0.08, WOOD, MAT.wood);
  m.face([[x - 1.42, y + 2.0, z + 0.98], [x + 1.42, y + 2.0, z + 0.98], [x + 1.42, y + 2.62, z - 0.76], [x - 1.42, y + 2.62, z - 0.76]], awning, MAT.cloth);
  m.box(x, y, z + 0.15, 2.4, 0.85, 0.85, tone(WOOD, 0.85), MAT.wood);
  for (let i = 0; i < 40; i++) {
    const fx = x - 1.05 + rand() * 2.1, fz = z - 0.15 + rand() * 0.6, fy = y + 0.85;
    const fruit = pick(rand, [[0.82, 0.30, 0.02], [0.86, 0.66, 0.03], [0.68, 0.05, 0.03], [0.22, 0.38, 0.04]]);
    m.lathe(fx, fz, [[0.01, fy], [0.1, fy + 0.07], [0.07, fy + 0.15], [0.01, fy + 0.17]], 5, fruit, MAT.paint);
  }
  person(m, rand, x + 0.4, y, z - 0.55);
}

/** Festive string of glowing red Chinese lanterns sagging along harbour lanes (红灯笼串). */
export function bunting(m, rand, a, b) {
  const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.45));
  const at = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - Math.sin(f * Math.PI) * 0.55, a[2] + (b[2] - a[2]) * f];
  for (let i = 0; i < n; i++) {
    const p = at(i / n), q = at((i + 1) / n), mid = at((i + 0.5) / n);
    m.rod(p, q, 0.025, IRON, MAT.metal);
    m.lathe(mid[0], mid[2], [
      [0.09, mid[1] - 0.38],
      [0.18, mid[1] - 0.25],
      [0.18, mid[1] - 0.12],
      [0.08, mid[1] - 0.02],
    ], 7, [1.0, 0.24, 0.12], MAT.lamp);
  }
}

/** Lush multi-branched courtyard tree (banyan, osmanthus, or flowering magnolia) for village terraces. */
export function gardenTree(m, rand, x, y, z) {
  const h = 2.6 + rand() * 2.1;
  const leanX = (rand() - 0.5) * 0.65, leanZ = (rand() - 0.5) * 0.65;
  const bark = [0.14, 0.09, 0.055];
  m.rod([x, y - 0.6, z], [x + leanX, y + h, z + leanZ], 0.24, bark, MAT.wood);
  const foliage = rand() < 0.26
    ? pick(rand, [[0.86, 0.58, 0.06], [0.76, 0.26, 0.34], [0.86, 0.34, 0.08]])
    : GREEN;
  const tx = x + leanX, ty = y + h, tz = z + leanZ;
  const r = 1.45 + rand() * 1.35;
  leaves(m, rand, tx, ty + r * 0.35, tz, r, r * 0.72, r, Math.round(52 * r), 0.74, foliage);
  for (let b = 0; b < 2; b++) {
    const ang = rand() * 6.283;
    const bx = tx + Math.cos(ang) * (r * 0.72), bz = tz + Math.sin(ang) * (r * 0.72), by = ty - 0.25 + rand() * 0.85;
    m.rod([tx * 0.6 + x * 0.4, ty - 0.75, tz * 0.6 + z * 0.4], [bx, by, bz], 0.12, bark, MAT.wood);
    leaves(m, rand, bx, by + 0.35, bz, r * 0.68, r * 0.5, r * 0.68, Math.round(28 * r), 0.66, foliage);
  }
}
