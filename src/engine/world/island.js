// The island as a signed distance function — True Guilin / Ha-Long Karst Peak-Forest Archipelago (峰林石林群岛):
// Low emerald valleys (20-38m) erupting into 26 sheer fluted sugarloaf karst spires (78-134m),
// a dense 36-pillar offshore Stone-Forest waterway, and THREE monumental natural Karst Sea Arches
// (Outer Stone-Forest Gate, Grand Tianmen Sky-Gate, and Western Sunset Sea-Arch). No three.js in here.
import { noise2, noise3, fbm2, clamp, lerp, smoothstep, hash1, rng } from '../core/math.js';
import { FALLS, CAVE, LAGOON, SKYLIGHTS, SUN_BELOW, caveLine } from './places.js';

/** Deeply indented karst archipelago coastline (x, z). +Z is south, toward the open sea.
 *  Harbour cove (-330..-92) aligns cleanly with the waterside town quay; eastern/northern/western flanks are dramatically carved. */
export const COAST = [
  [455, -62], [430, -2], [386, 40], [340, 56], [302, 16], [260, -8], [228, 36], [190, 48], [148, 22], [108, 26],
  [74, 48], [44, 62], [20, 102], [-2, 134], [-34, 140], [-56, 114], [-52, 72], [-66, 28], [-92, -10],
  [-132, -36], [-182, -44], [-240, -43], [-292, -34], [-330, -8], [-356, 30], [-392, 54], [-438, 28],
  [-472, -36], [-450, -118], [-378, -190], [-256, -236], [-96, -256], [62, -244], [202, -254], [332, -202], [426, -136],
];

// [x, z, base saddle elevation] — intentionally LOWERED valleys (20..44m) so the 26 towering karst spires
// shoot up dramatically like Guilin's iconic bamboo-shoot peak-forest (千峰竞秀) instead of a fat rounded dome!
const HEIGHTS = [
  [410, -55, 28], [340, -8, 34], [262, -36, 36], [196, -4, 44], [149, 10, 62], [128, -14, 54], [72, 12, 46], [40, -52, 34],
  [200, -132, 36], [74, -152, 32], [312, -148, 30], [-18, 108, 33], [-22, 68, 28], [-26, 8, 24], [-68, -72, 26],
  [-134, -124, 30], [-216, -134, 34], [-302, -114, 30], [-394, -22, 22], [-398, -126, 32], [-164, -204, 36],
  [-22, -204, 34], [28, 38, 38],
];

/** 26 Towering Inland Guilin Karst Peak-Forest Spires (桂林峰林石峰): [x, z, baseRadius, height, fluteFreq].
 *  Steep, sheer-walled fluted sugarloaf monoliths rising 76m–134m out of low emerald saddle valleys!
 *  Placed to create dramatic aerial canyons, frame the Three-Cascade Gorge, ring the Tiankeng sinkhole,
 *  and form a majestic Yangshuo mountain amphitheatre behind the waterside black-tile town. */
export const SPIRES = [
  // Eastern Peak-Forest flanking the Three-Cascade Gorge & emerald bay
  [184, 16, 20, 92, 7],      // East Waterfall Spire (holds Cascade #2!)
  [234, -18, 25, 114, 7],
  [284, -46, 28, 126, 6],
  [346, -24, 24, 104, 8],
  [402, -48, 22, 92, 7],
  [212, -88, 26, 124, 6],
  [274, -126, 30, 134, 7],   // Grand Eastern Summit Peak
  [350, -118, 26, 112, 6],
  [162, -142, 28, 128, 7],
  // Tiankeng Sinkhole Amphitheatre & Aerial Slalom Canyon Pillars (Act III weave!)
  [120, -68, 21, 98, 7],     // North-East Tiankeng Rim Spire
  [66, -114, 25, 118, 6],    // North Tiankeng Monolith
  [8, -104, 23, 108, 8],     // North-West Tiankeng Guardian
  [-16, -42, 19, 88, 7],     // Left Slalom Spire (west of lagoon climb)
  [86, -172, 27, 122, 6],
  [-48, -162, 26, 116, 7],
  // Dramatic Saddle Sentinels flanking the Peak-Forest -> Pagoda flight corridor (leaves clear central canyon!)
  [54, 48, 16, 78, 8],       // East Canyon Sentinel overlooking sea cave
  [-48, 32, 18, 86, 7],      // West Canyon Sentinel across from Pagoda ridge
  [-96, 84, 15, 72, 8],      // Flanking sentinel spire west of Pagoda headland turn
  // Majestic Yangshuo Karst Wall towering behind the Waterside Black-Tile Town & Drum Tower
  [-116, -158, 27, 114, 6],
  [-176, -176, 30, 128, 7],
  [-244, -168, 28, 122, 6],
  [-310, -146, 26, 112, 8],
  [-376, -118, 25, 104, 7],
  [-426, -54, 22, 88, 6],
  [-282, -206, 28, 118, 7],
  [-124, -214, 26, 112, 6],
];

/** 36 Towering Offshore Karst Sea-Pillars (海上峰林石林): [x, z, radius, height].
 *  Forms a dense, unmistakable Ha-Long / Guilin sea-pillar forest in Act I AND a sunset spire corridor in Act IV! */
export const STACKS = [
  // === ACT I: Dense Outer Karst Stone-Forest Sea-Pillar Waterway (x: 130..445, z: 75..305) ===
  // Flanking Frame 0 high-altitude dive & Outer Sea-Gate Arch (286, 198)
  [364, 248, 12.5, 62], [312, 264, 9.5, 48], [392, 210, 14.0, 68], [338, 188, 9.0, 52],
  [254, 246, 10.5, 56], [220, 224, 11.5, 60], [262, 142, 11.5, 56], [292, 142, 8.2, 42],
  [356, 142, 12.0, 58], [396, 140, 10.5, 46], [358, 92, 15.0, 74], [320, 82, 8.8, 48],
  [426, 84, 11.0, 54], [442, 18, 12.5, 58], [234, 178, 5.4, 28], [216, 154, 4.6, 22],
  // Mid-bay Stone-Forest Pillars framing Grand Tianmen Arch (196, 113) & Three-Cascade Gorge
  [140, 102, 7.6, 42], [122, 118, 5.2, 26], [166, 148, 6.2, 34], [96, 108, 6.5, 32],
  [58, 116, 9.5, 48], [76, 128, 4.8, 22], [18, 148, 6.8, 30], [-66, 154, 7.8, 36],
  [-92, 126, 6.0, 28],
  // === ACT IV: Western Sunset Karst Sea-Spire Corridor (x: -565..-340, z: 38..196) ===
  [-346, 56, 7.8, 36], [-398, 76, 8.8, 42], [-428, 56, 8.0, 38], [-374, 134, 9.2, 46],
  [-418, 152, 10.5, 52], [-478, 72, 10.0, 48], [-502, 168, 11.5, 54], [-542, 88, 9.5, 44],
  [-472, -10, 10.5, 44], [-344, 116, 5.5, 24], [-494, 42, 7.2, 32],
];

/** THREE Monumental Natural Karst Sea Arches (三重天然穿山石拱门):
 *  1) Outer Stone-Forest Sea-Gate (Act I dive, t≈3.0s)
 *  2) Grand Tianmen Sky-Gate Monolith (Act I finale into Waterfall Gorge, t≈6.5s)
 *  3) Western Sunset Sea-Gate (Act IV golden-hour wave run, t≈67.2s) */
export const ARCH = { x: 196, z: 113, hx: -0.82, hz: -0.57, half: 35, thick: 8.2, height: 52, holeW: 13.0, holeH: 21 };

export const ARCHES = [
  // 1. Outer Stone-Forest Gate Arch: tall jagged limestone bridge between coastal needles
  { x: 288, z: 204, hx: -0.74, hz: -0.67, half: 34, thick: 7.5, height: 46, holeW: 15.0, holeH: 24, shoulder: 10 },
  // 2. Grand Tianmen Sky-Gate Arch: colossal twin-spired natural karst portal
  { ...ARCH, shoulder: 13 },
  // 3. Western Sunset Sea-Arch: dramatic backlit golden-hour portal past the harbour breakwater
  { x: -454, z: 118, hx: -0.95, hz: 0.31, half: 32, thick: 7.0, height: 42, holeW: 15.5, holeH: 20, shoulder: 11 },
];

/** Where the village stands: a gentle slope down to the water, between the headland and the west point. */
export function villageWeight(x, z) {
  return smoothstep(-360, -318, x) * (1 - smoothstep(-96, -66, x)) * smoothstep(-175, -135, z) * (1 - smoothstep(20, 40, z));
}

function polygonDistance(x, z) {
  let best = 1e12, inside = false;
  for (let i = 0, j = COAST.length - 1; i < COAST.length; j = i++) {
    const ax = COAST[j][0], az = COAST[j][1], bx = COAST[i][0], bz = COAST[i][1];
    const ex = bx - ax, ez = bz - az, px = x - ax, pz = z - az;
    const t = clamp((px * ex + pz * ez) / (ex * ex + ez * ez));
    const dx = px - ex * t, dz = pz - ez * t;
    const d = dx * dx + dz * dz;
    if (d < best) best = d;
    if ((az > z) !== (bz > z) && x < ax + ((z - az) / (bz - az)) * ex) inside = !inside;
  }
  return Math.sqrt(best) * (inside ? -1 : 1);
}

/** The parts of the shape that only depend on (x, z). d: distance to coast (negative inland). */
export function column(x, z) {
  const v = villageWeight(x, z);
  const warp = 1 - v;
  const wx = x + ((fbm2(x * 0.028 + 11, z * 0.028, 3) - 0.5) * 28) * warp;
  const wz = z + ((fbm2(x * 0.028, z * 0.028 + 23, 3) - 0.5) * 28) * warp;
  let d = polygonDistance(wx, wz);
  // dramatic vertical karst buttresses & deep ravines carved into the cliff line
  const b = noise2(x * 0.068 + 5.3, z * 0.068 + 1.9);
  d += (Math.abs(b - 0.5) * 20 - 3.6) * warp;

  let sum = 0, weight = 0;
  for (const [hx, hz, h] of HEIGHTS) {
    const q = (x - hx) * (x - hx) + (z - hz) * (z - hz) + 260;
    const w = 1 / (q * q);
    sum += h * w;
    weight += w;
  }
  let H = sum / weight + (fbm2(x * 0.024, z * 0.024, 4) - 0.5) * 14 + (noise2(x * 0.085, z * 0.085) - 0.5) * 3.2;
  const inland = Math.max(0, -d);
  H += smoothstep(0, 42, inland) * 4 - 2.5;
  if (v > 0) {
    const slope = 1.65 + Math.max(0, inland - 11) * 0.375 + (fbm2(x * 0.05, z * 0.05, 3) - 0.5) * 2.2 * smoothstep(13, 34, inland);
    H = lerp(H, Math.min(H + 4, slope), v);
  }
  return { d, H, v };
}

const smax = (a, b, k) => {
  const h = clamp(0.5 - (0.5 * (b - a)) / k);
  return lerp(b, a, h) + k * h * (1 - h);
};
const smin = (a, b, k) => -smax(-a, -b, k);

/** Horizontal & fluted karst bedding at height y: layered limestone ledges + vertical solution grooves + wave notch. */
function strata(x, y, z) {
  const warp = noise2(x * 0.018 + 3.1, z * 0.018 + 7.7) * 9.5;
  const s = (y + warp) / 6.4;
  const i = Math.floor(s), f = s - i;
  const ledge = lerp(hash1(i), hash1(i + 1), smoothstep(0.76, 0.96, f));
  const s2 = (y + warp * 0.6) / 2.2;
  const j = Math.floor(s2), g = s2 - j;
  const thin = lerp(hash1(j + 57), hash1(j + 58), smoothstep(0.68, 0.94, g));
  // crisp vertical karst solution flutes (溶沟) carving sheer stone columns
  const flute = (noise2(x * 0.145 + z * 0.05, z * 0.145 - x * 0.05) - 0.5) * 3.1;
  return (ledge - 0.5) * 4.5 + (thin - 0.5) * 1.4 + flute;
}

function cliffs(x, y, z, c) {
  const notch = (y - 0.7) / 1.5;
  let off = strata(x, y, z) - 2.8 * Math.exp(-notch * notch);
  if (y < 9) off += (1 - clamp(y / 9)) * (noise2(x * 0.09, z * 0.09) - 0.42) * 7;
  if (y < 0) off += -y * 1.4;
  off -= Math.max(0, y) * 0.072;
  const side = c.d - off;
  const top = y - c.H;
  return smax(side, top, 3.4);
}

function mainIsland(x, y, z, c) {
  let s = c.v < 0.999 ? cliffs(x, y, z, c) : 0;
  if (c.v > 0.001) {
    // quay wall at the water, then the slope
    const t = smax(c.d - (y < 0 ? -y : 0), (y - c.H) * 0.92, 0.8);
    s = c.v >= 0.999 ? t : lerp(s, t, c.v);
  }
  return s;
}

/** Towering fluted sugarloaf karst pinnacles (桂林峰林) shooting vertically out of low emerald valleys. */
function karstSpires(x, y, z) {
  let best = 1e9;
  for (let i = 0; i < SPIRES.length; i++) {
    const [sx, sz, r, h, flutes] = SPIRES[i];
    const dx = x - sx, dz = z - sz;
    const reach = r * 1.7 + 12;
    if (dx > reach || dx < -reach || dz > reach || dz < -reach) {
      best = Math.min(best, Math.max(Math.abs(dx), Math.abs(dz)) - r * 1.3);
      continue;
    }
    const t = clamp(y / h);
    const ang = Math.atan2(dz, dx);
    // iconic steep Guilin tower-karst silhouette: sheer fluted vertical walls tapering swiftly near the mossy dome tip
    const taper = 1.06 - 0.34 * Math.pow(t, 1.45) - 0.36 * smoothstep(0.68, 1.0, t);
    const rib = Math.sin(ang * flutes + i * 2.1 + noise2(x * 0.032, z * 0.032) * 2.4) * (r * 0.14) * (1 - 0.42 * t);
    const rr = r * taper + rib + strata(x + i * 19, y, z) * 0.26;
    const radial = Math.hypot(dx + Math.sin(y * 0.05 + i) * r * 0.07, dz + Math.cos(y * 0.042 + i * 1.7) * r * 0.06) - rr;
    const crown = y - h * (0.91 + 0.14 * noise2(x * 0.08 + i * 7, z * 0.08));
    best = Math.min(best, smax(radial, crown, Math.min(6.0, r * 0.24)));
  }
  return best;
}

/** Dramatic offshore Ha-Long / Guilin sea-pillars with undercut tidal waists, towering fluted shafts, and vegetated crowns. */
function stacks(x, y, z) {
  let best = 1e9;
  for (let i = 0; i < STACKS.length; i++) {
    const [sx, sz, r, h] = STACKS[i];
    const dx = x - sx, dz = z - sz;
    const reach = r * 2.3 + 6;
    if (dx > reach || dx < -reach || dz > reach || dz < -reach) {
      best = Math.min(best, Math.max(Math.abs(dx), Math.abs(dz)) - r * 1.5);
      continue;
    }
    const t = clamp(y / h);
    const ang = Math.atan2(dz, dx);
    // unmistakable Ha-Long Bay / Guilin sea-pillar silhouette: deeply undercut wave-waist, slight upper bulge, craggy mossy pinnacle
    const waist = 0.30 * Math.exp(-(((y - 1.3) / 2.2) ** 2));
    const bulge = 0.14 * Math.sin(t * Math.PI);
    const tipTaper = 0.28 * smoothstep(0.74, 1.0, t);
    const rib = Math.sin(ang * (5 + (i % 3)) + i * 1.9) * r * 0.15;
    const rr = r * (1.18 - 0.26 * t + bulge - waist - tipTaper) + rib + strata(x + i * 31, y, z) * 0.24 * Math.min(1, r / 5);
    const radial = Math.hypot(dx + Math.sin(y * 0.11 + i) * r * 0.1, dz + Math.cos(y * 0.09 + i) * r * 0.08) - rr - Math.max(0, -y) * 0.85;
    const top = y - h * (0.89 + 0.2 * noise2(x * 0.2 + i, z * 0.2));
    best = Math.min(best, smax(radial, top, Math.min(2.8, r * 0.36)));
  }
  return best;
}

/** Three monumental twin-spired natural Karst Sea-Arches (三重石林天门). */
function arches(x, y, z) {
  let best = 1e9;
  for (let i = 0; i < ARCHES.length; i++) {
    const A = ARCHES[i];
    const dx = x - A.x, dz = z - A.z;
    if (Math.abs(dx) > 58 || Math.abs(dz) > 58) {
      best = Math.min(best, Math.max(Math.abs(dx), Math.abs(dz)) - 42);
      continue;
    }
    const u = dx * A.hx + dz * A.hz; // along the flight path
    const v = dx * -A.hz + dz * A.hx; // across it
    const ledge = strata(x + i * 17, y, z);
    const thick = A.thick * (1 + 0.65 * smoothstep(10, 32, Math.abs(v))) + ledge * 0.38 + Math.max(0, 6 - y) * 0.35;
    // Dramatic twin karst peak shoulders framing each natural Sky-Gate bridge
    const twinShoulder = A.shoulder * Math.exp(-(((Math.abs(v) - 22) / 8.5) ** 2));
    const top = A.height * (1 - 0.30 * smoothstep(18, A.half, Math.abs(v))) + twinShoulder + (noise2(v * 0.14 + i * 5, u * 0.14) - 0.5) * 6.5;
    let s = smax(Math.abs(u) - thick, Math.abs(v) - A.half - ledge * 0.65, 4.5);
    s = smax(s, y - top, 3.6);
    if (y < 0) s -= -y * 0.6;
    // Tall vaulted gothic-karst portal opening
    const hole = (Math.hypot(v / A.holeW, Math.max(0, y - 0.8) / A.holeH) - 1) * Math.min(A.holeW, A.holeH) - ledge * 0.28;
    best = Math.min(best, smax(s, -hole, 2.2));
  }
  return best;
}

/** The sea cave: a tall ragged tunnel, wide at both mouths. Negative in the open air of it. */
function caveAir(x, y, z) {
  if (x < 45 || x > 132 || z < -50 || z > 72) return 40;
  const [d, along] = caveLine(x, z);
  const widen = 1 + 0.45 * (1 - smoothstep(0.7, 1.8, along)) + 0.4 * smoothstep(3.7, 5, along);
  const rx = CAVE.half * widen + (noise2(along * 2.7 + 3, y * 0.13) - 0.5) * 4.5;
  const ry = CAVE.height * (0.82 + 0.2 * widen) + (noise2(x * 0.1, z * 0.1) - 0.5) * 5;
  const s = (Math.hypot(d / rx, Math.max(0, y - 1) / ry) - 1) * Math.min(rx, ry);
  return Math.max(s, -(y + 7));
}

/** The lagoon: a Tiankeng karst sinkhole cavern whose roof fell in, walls towering & leaning inward. */
function lagoonAir(x, y, z) {
  const dx = x - LAGOON.x, dz = z - LAGOON.z;
  const r = Math.hypot(dx, dz);
  if (r > LAGOON.r + 22) return r - LAGOON.r - 12;
  const a = Math.atan2(dz, dx);
  const wobble = (noise2(Math.cos(a) * 2.6 + 4, Math.sin(a) * 2.6 + y * 0.05) - 0.5) * 13 + strata(x, y, z) * 0.75;
  const R = LAGOON.r + wobble - LAGOON.lean * smoothstep(14, 48, y);
  return Math.max(r - R, -(y + 8));
}

function skylightAir(x, y, z) {
  let best = 1e9;
  for (const s of SKYLIGHTS) {
    const px = x - s.x, py = y - s.y, pz = z - s.z;
    const t = clamp(px * SUN_BELOW[0] + py * SUN_BELOW[1] + pz * SUN_BELOW[2], 0, 95);
    const d = Math.hypot(px - SUN_BELOW[0] * t, py - SUN_BELOW[1] * t, pz - SUN_BELOW[2] * t);
    best = Math.min(best, d - s.r * (0.8 + 0.5 * noise2(t * 0.21 + s.x, px * 0.2)));
  }
  return best;
}

/** The notch the stream has worn into the top of the cliff before it falls. */
function streamAir(x, y, z) {
  const ax = FALLS.x, ay = FALLS.lipY + 2.4, az = 40;
  const ex = -5, ey = 4.6, ez = -38;
  const t = clamp(((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / (ex * ex + ey * ey + ez * ez));
  const wide = FALLS.width * (0.62 + 0.25 * noise2(t * 9, 3.1));
  return Math.hypot((x - ax - ex * t) / 1.25, y - ay - ey * t, (z - az - ez * t) / 1.25) - wide * 0.8;
}

function beach(x, y, z) {
  const b = LAGOON.beach;
  const ripple = (noise2(x * 0.16, z * 0.16) - 0.5) * 0.7;
  return (Math.hypot((x - b.x) / b.rx, (y + 1.5 - ripple) / b.ry, (z - b.z) / b.rz) - 1) * Math.min(b.rx, b.ry * 2);
}

/** Signed distance (roughly, in metres) to rock or ground. Negative inside. */
export function islandSDF(x, y, z, c) {
  let s = mainIsland(x, y, z, c);
  // Union the 26 steep Guilin karst peak-forest spires onto the low valley base
  s = smin(s, karstSpires(x, y, z), 7.0);
  s = smin(s, stacks(x, y, z), 2.5);
  s = smin(s, arches(x, y, z), 2.5);
  const hollow = x > 5 && x < 172 && z > -95 && z < 75;
  if (hollow) {
    const air = Math.min(caveAir(x, y, z), lagoonAir(x, y, z), skylightAir(x, y, z), streamAir(x, y, z));
    s = smax(s, -air, 2);
  }
  if (s < 14 && s > -14) s = roughen(s, x, y, z, c);
  // white sand left in the back of the lagoon
  if (hollow && z < -45 && y < 8) s = smin(s, beach(x, y, z), 1.2);
  return s;
}

function roughen(s, x, y, z, c) {
  const rough = 1 - c.v * 0.93;
  const top = smoothstep(-7, 0, y - c.H);
  const k = rough * (1 - top * 0.72);
  if (k > 0.02) {
    s += (noise3(x * 0.071, y * 0.036, z * 0.071, 0.3) - 0.5) * 6.4 * k;
    s += (noise3(x * 0.19, y * 0.075, z * 0.19, 0.55) - 0.5) * 3.1 * k;
    s += (noise3(x * 0.24, y * 0.46, z * 0.24, 0.68) - 0.5) * 1.5 * k;
    s += (noise3(x * 0.71, y * 0.8, z * 0.71, 0.3) - 0.5) * 0.62 * k;
  } else {
    s += (noise3(x * 0.2, y * 0.2, z * 0.2) - 0.5) * 0.3;
  }
  return s;
}

/** Height of the ground at (x, z), found by walking down from above. */
export function groundHeight(x, z, from = 152) {
  const c = column(x, z);
  let y = Math.min(from, 152);
  for (let i = 0; i < 220 && y > -3; i++) {
    const d = islandSDF(x, y, z, c);
    if (d < 0.06) return y;
    y -= Math.max(0.08, d * 0.45);
  }
  return -3;
}

/** Places for loose boulders along the waterline. */
export function boulderSites(count = 520) {
  const r = rng(515);
  const sites = [];
  const lengths = COAST.map((p, i) => Math.hypot(p[0] - COAST[(i + 1) % COAST.length][0], p[1] - COAST[(i + 1) % COAST.length][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  let guard = 0;
  while (sites.length < count && guard++ < count * 8) {
    let t = r() * total, i = 0;
    while (t > lengths[i]) t -= lengths[i++];
    const a = COAST[i], b = COAST[(i + 1) % COAST.length];
    const f = t / lengths[i];
    const x0 = a[0] + (b[0] - a[0]) * f, z0 = a[1] + (b[1] - a[1]) * f;
    const x = x0 + (r() - 0.5) * 22, z = z0 + (r() - 0.5) * 22;
    if (villageWeight(x, z) > 0.1) continue;
    const c = column(x, z);
    if (c.d < -1 || c.d > 9) continue;
    if (Math.hypot(x - 105, z - 36) < 19 || Math.hypot(x - FALLS.x, z - 38) < 13) continue;
    const size = 0.5 + Math.pow(r(), 2.6) * 3.6;
    sites.push([x, -size * 0.25 + r() * 0.35, z, size, r() * 6.283, r() * 6.283]);
  }
  return sites;
}
