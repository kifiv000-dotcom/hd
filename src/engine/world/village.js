// The fishing village: houses crowded up the slope of the cove with lanes and terrace walls between them, a
// church tower, a working stone quay, and the breakwater with its little red beacon.
import { MAT } from './mesher.js';
import { house } from './house.js';
import { groundHeight } from './island.js';
import { lerp, rng } from '../core/math.js';
import {
  BLOOMS, GREEN, pick, tone, leaves, pot, laundry, person, netHeap, creels, barrel, crates, ropeCoil, skiff, cafe,
  lampPost, stall, bunting, gardenTree,
} from './clutter.js';

const SHORE = [[-338, 6], [-330, -8], [-292, -34], [-240, -43], [-182, -44], [-132, -36], [-92, -10], [-80, 8]];

export function shoreZ(x) {
  if (x <= SHORE[0][0]) return SHORE[0][1];
  for (let i = 1; i < SHORE.length; i++) {
    if (x <= SHORE[i][0]) {
      const f = (x - SHORE[i - 1][0]) / (SHORE[i][0] - SHORE[i - 1][0]);
      return lerp(SHORE[i - 1][1], SHORE[i][1], f);
    }
  }
  return SHORE[SHORE.length - 1][1];
}

// Crisp whitewashed lime walls, misty grey plaster & aged dark timber (粉墙) with charcoal-slate tiles (黛瓦)
const WALLS = [
  [0.86, 0.85, 0.81], [0.84, 0.83, 0.78], [0.81, 0.81, 0.78], [0.76, 0.75, 0.72], [0.87, 0.86, 0.82],
  [0.72, 0.70, 0.66], [0.42, 0.31, 0.22], [0.84, 0.82, 0.77], [0.78, 0.79, 0.77], [0.52, 0.41, 0.30],
];
const ROOFS = [
  [0.13, 0.15, 0.18], [0.16, 0.18, 0.21], [0.11, 0.13, 0.16], [0.19, 0.20, 0.22], [0.15, 0.16, 0.17], [0.22, 0.21, 0.20],
];

const CHURCH = { x: -204, z: -96 };
const stone = [0.44, 0.43, 0.40];
const paving = [0.48, 0.47, 0.44];

export function buildVillage(m, rand) {
  const footprints = [];
  const lamps = [];
  const blockAt = (x, z, r) => footprints.push([x, z, r]);

  // Serene, uncluttered waterside fishing hamlet: 3–4 airy terraced clusters in Huizhou/Jiangnan style,
  // leaving green pine/banyan groves, gardens, and karst spires clearly visible behind the fishing boats.
  for (let row = 0; row < 4; row++) {
    let x = -296 + rand() * 8;
    while (x < -122) {
      const narrow = rand() < 0.25;
      const w = narrow ? 4.0 + rand() * 1.2 : 5.2 + rand() * 3.0;
      const d = 4.6 + rand() * 2.2;
      const cx = x + w / 2;
      // Generous breathing room between clusters so gardens and trees weave between the whitewashed walls
      x += w + (rand() < 0.32 ? 2.0 + rand() * 2.2 : 6.0 + rand() * (row === 0 ? 6.5 : 10.5));
      if (row === 0 && rand() < 0.28) continue;
      if (row === 1 && rand() < 0.42) continue;
      if (row === 2 && rand() < 0.56) continue;
      if (row >= 3 && rand() < 0.72) continue;
      const z = shoreZ(cx) - 12.2 - row * 13.4 + (rand() - 0.5) * (row === 0 ? 2.4 : 4.8);
      if (Math.hypot(cx - CHURCH.x, z - CHURCH.z) < 17) continue;
      const y = groundHeight(cx, z + d * 0.3);
      if (y < 0.5 || y > 26) continue;
      const slope = (shoreZ(cx + 5) - shoreZ(cx - 5)) / 10;
      const rot = -Math.atan(slope) + (rand() - 0.5) * (row === 0 ? 0.14 : 0.45);
      const floors = row === 0 ? (rand() < 0.35 ? 1 : 2) : (rand() < 0.55 ? 1 : 2);
      house(m, rand, {
        x: cx, y: Math.max(y - 0.25, 1.75), z, rot, w, d, floors,
        wall: pick(rand, WALLS), roof: pick(rand, ROOFS),
      });
      blockAt(cx, z, Math.max(w, d) * 0.7 + 1.0);
    }
  }

  // Waterside Ancestral Hall & 3-Tiered Courtyard Drum Tower Pavilion (水乡鼓楼飞檐)
  const cy = groundHeight(CHURCH.x, CHURCH.z) - 0.4;
  const white = [0.86, 0.85, 0.80];
  const vermilion = [0.54, 0.09, 0.06];
  const tileDark = [0.14, 0.16, 0.19];
  const gold = [0.75, 0.56, 0.19];
  house(m, rand, { x: CHURCH.x + 6, y: cy, z: CHURCH.z - 1, rot: 0.05, w: 17, d: 9.5, floors: 2, wall: white, roof: tileDark, style: 'horsehead', age: 0.45 });
  m.push([CHURCH.x - 5.5, cy, CHURCH.z + 1], 0.05);
  m.setWear(0.55, 22);
  // Carved stone Drum Tower pedestal
  m.box(0, -5, 0, 7.6, 10.6, 7.6, stone, MAT.stone);
  // Three stacked sweeping-eave pavilion stories
  const stories = [
    { y0: 5.6, h: 4.8, w: 6.2, eave: 8.8, eaveH: 1.8 },
    { y0: 11.4, h: 4.2, w: 5.1, eave: 7.4, eaveH: 1.6 },
    { y0: 16.4, h: 3.8, w: 4.0, eave: 6.2, eaveH: 1.5 },
  ];
  for (const st of stories) {
    m.box(0, st.y0, 0, st.w, st.h, st.w, white, MAT.plaster);
    // Vermilion corner pillars & veranda beams
    const cw = st.w * 0.54;
    for (const sx of [-cw, cw]) for (const sz of [-cw, cw]) {
      m.rod([sx, st.y0, sz], [sx, st.y0 + st.h, sz], 0.2, vermilion, MAT.wood);
    }
    // Warm glowing paper-lattice windows on all 4 facades
    for (let k = 0; k < 4; k++) {
      m.push([0, 0, 0], (k * Math.PI) / 2);
      m.box(0, st.y0 + 1.0, st.w * 0.51, st.w * 0.45, st.h * 0.55, 0.12, vermilion, MAT.wood);
      m.box(0, st.y0 + 1.15, st.w * 0.525, st.w * 0.34, st.h * 0.44, 0.08, [0.95, 0.68, 0.28], MAT.lamp);
      m.pop();
    }
    // Sweeping charcoal-tile pavilion eave
    const ey = st.y0 + st.h - 0.15;
    const hw = st.w * 0.52, he = st.eave * 0.5;
    m.face([[-he, ey, he], [he, ey, he], [hw, ey + st.eaveH, hw], [-hw, ey + st.eaveH, hw]], tileDark, MAT.tile);
    m.face([[he, ey, he], [he, ey, -he], [hw, ey + st.eaveH, -hw], [hw, ey + st.eaveH, hw]], tileDark, MAT.tile);
    m.face([[he, ey, -he], [-he, ey, -he], [-hw, ey + st.eaveH, -hw], [hw, ey + st.eaveH, -hw]], tileDark, MAT.tile);
    m.face([[-he, ey, -he], [-he, ey, he], [-hw, ey + st.eaveH, hw], [-hw, ey + st.eaveH, -hw]], tileDark, MAT.tile);
  }
  // Crowning pyramid roof & gilded spire finial
  const apex = [0, 25.2, 0], e = 3.2, b = 20.6;
  m.face([[-e, b, e], [e, b, e], apex], tileDark, MAT.tile);
  m.face([[e, b, e], [e, b, -e], apex], tileDark, MAT.tile);
  m.face([[e, b, -e], [-e, b, -e], apex], tileDark, MAT.tile);
  m.face([[-e, b, -e], [-e, b, e], apex], tileDark, MAT.tile);
  m.lathe(0, 0, [[0.4, 25.0], [0.52, 25.4], [0.22, 26.0], [0.04, 27.6]], 10, gold, MAT.metal);
  m.pop();
  m.setWear(0.4, 8);
  blockAt(CHURCH.x, CHURCH.z, 15);

  // Traditional Chinese Waterfront Paifang Archway (渔港水乡牌坊) at the east quay entrance
  const px = -126, pz = shoreZ(px) - 2.6;
  const prot = -Math.atan((shoreZ(px + 4) - shoreZ(px - 4)) / 8);
  m.push([px, 1.72, pz], prot);
  for (const sx of [-3.2, 3.2]) {
    m.box(sx, -0.4, 0, 0.9, 1.1, 0.9, stone, MAT.stone);
    m.rod([sx, 0.5, 0], [sx, 6.2, 0], 0.34, vermilion, MAT.wood);
  }
  m.rod([-3.7, 4.9, 0], [3.7, 4.9, 0], 0.3, vermilion, MAT.wood);
  m.rod([-3.9, 6.1, 0], [3.9, 6.1, 0], 0.36, [0.22, 0.12, 0.06], MAT.wood);
  // Carved timber plaque & upturned flying-eave roof cap
  m.box(0, 5.2, 0, 2.8, 0.85, 0.24, [0.16, 0.09, 0.05], MAT.wood);
  m.face([[-4.6, 6.15, 0.95], [4.6, 6.15, 0.95], [4.1, 7.25, 0], [-4.1, 7.25, 0]], tileDark, MAT.tile);
  m.face([[4.6, 6.15, -0.95], [-4.6, 6.15, -0.95], [-4.1, 7.25, 0], [4.1, 7.25, 0]], tileDark, MAT.tile);
  m.rod([-4.4, 7.28, 0], [4.4, 7.28, 0], 0.22, gold, MAT.metal);
  for (const sx of [-2.3, 2.3]) {
    m.lathe(sx, 0.55, [[0.18, 4.1], [0.34, 4.35], [0.34, 4.65], [0.16, 4.82]], 8, [1.0, 0.26, 0.12], MAT.lamp);
  }
  m.pop();
  blockAt(px, pz, 5.0);
  lamps.push({ x: px, y: 6.2, z: pz, r: 1.55, g: 0.42, b: 0.20, size: 3.6, water: 1.35, phase: 4.1 });

  const free = (x, z, r = 0.8) => !footprints.some(([fx, fz, fr]) => (x - fx) ** 2 + (z - fz) ** 2 < (fr * 0.8 + r) ** 2);
  lanes(m, rand);
  gardens(m, rand, free);
  quay(m, rand, lamps);
  breakwater(m, rand);

  /** Keep wild plants out of buildings and off the quay. */
  const blocked = (x, z) => {
    if (x > -318 && x < -112 && z > shoreZ(x) - 9.5) return true;
    return footprints.some(([fx, fz, r]) => (x - fx) ** 2 + (z - fz) ** 2 < r * r);
  };
  return { blocked, lamps };
}

/** Cobbled lanes running between the terraced clusters, each held up by a rough stone wall. */
function lanes(m, rand) {
  for (let k = 1; k <= 3; k++) {
    const step = 3.6;
    for (let x = -298 + rand() * 8; x < -120 - k * 4; x += step) {
      const x1 = x + step;
      const z0 = shoreZ(x) - 12.2 - k * 13.4 + 6.2, z1 = shoreZ(x1) - 12.2 - k * 13.4 + 6.2;
      const y0 = groundHeight(x, z0), y1 = groundHeight(x1, z1);
      if (y0 < 1 || y1 < 1 || y0 > 26 || Math.abs(y1 - y0) > 3) continue;
      const mid = [(x + x1) / 2, (z0 + z1) / 2];
      if (Math.hypot(mid[0] - CHURCH.x, mid[1] - CHURCH.z) < 15) continue;
      const lift = 0.22;
      m.face([[x, y0 + lift, z0 + 1.0], [x1, y1 + lift, z1 + 1.0], [x1, y1 + lift + 0.12, z1 - 1.0], [x, y0 + lift + 0.12, z0 - 1.0]], tone(paving, 0.8 + rand() * 0.3), MAT.cobble);
      if (rand() < 0.72) {
        const top = Math.max(y0, y1) + 0.35 + rand() * 0.45;
        m.push([mid[0], 0, mid[1] + 1.2], -Math.atan2(z1 - z0, x1 - x));
        m.box(0, Math.min(y0, y1) - 2.6, 0, step + 0.15, top - Math.min(y0, y1) + 2.6, 0.42, tone(stone, 0.7 + rand() * 0.45), MAT.stone);
        if (rand() < 0.42) leaves(m, rand, (rand() - 0.5) * 2, top + 0.1, 0.1, 1.1, 0.35, 0.45, 22, 0.45, rand() < 0.4 ? pick(rand, BLOOMS) : GREEN);
        m.pop();
      }
      if (rand() < 0.08) person(m, rand, x + rand() * step, y0 + lift, z0 + (rand() - 0.5));
      if (rand() < 0.1) pot(m, rand, x + rand() * step, y0 + lift, z0 - 0.8, 1 + rand() * 0.6);
    }
  }
}

/** Lush coastal trees, flowers and laundry filling the breathing space between cottage clusters. */
function gardens(m, rand, free) {
  let placed = 0;
  for (let i = 0; i < 1400 && placed < 220; i++) {
    const x = -310 + rand() * 204;
    const z = shoreZ(x) - 11 - Math.pow(rand(), 1.1) * 60;
    if (!free(x, z, 1.8)) continue;
    const y = groundHeight(x, z);
    if (y < 1.5 || y > 34) continue;
    placed++;
    const what = rand();
    if (what < 0.76) gardenTree(m, rand, x, y, z);
    else if (what < 0.86) {
      const len = 2.2 + rand() * 2;
      for (const s of [-len / 2, len / 2]) m.rod([x + s, y - 0.8, z], [x + s, y + 1.9, z], 0.09, [0.2, 0.12, 0.06], MAT.wood);
      laundry(m, rand, [x - len / 2, y + 1.85, z], [x + len / 2, y + 1.85, z]);
    } else leaves(m, rand, x, y + 0.35, z, 1.4, 0.55, 1.4, 38, 0.55, rand() < 0.45 ? pick(rand, BLOOMS) : GREEN);
  }
}

function quay(m, rand, lamps) {
  let seg = 0;
  for (let x = -316; x < -110; x += 6, seg++) {
    const x1 = Math.min(x + 6, -110);
    const z0 = shoreZ(x), z1 = shoreZ(x1);
    const len = Math.hypot(x1 - x, z1 - z0);
    const midX = (x + x1) / 2, midZ = (z0 + z1) / 2;
    m.push([midX, 0, midZ], -Math.atan2(z1 - z0, x1 - x));
    m.setWear(0.8, 2);
    m.box(0, -4, -1.4, len + 0.5, 5.75 + (rand() - 0.5) * 0.12, 6.4, tone(stone, 0.85 + rand() * 0.3), MAT.stone);
    // cobbles back to the house fronts, and a worn kerb of big blocks
    m.box(0, -3, -8.1, len + 0.9, 4.74 + rand() * 0.04, 7.4, tone(paving, 0.85 + rand() * 0.25), MAT.cobble);
    for (let k = -2.5; k < 3; k += 1.15) m.box(k + (rand() - 0.5) * 0.1, 1.68, 1.62, 1.05, 0.22 + rand() * 0.1, 0.55 + rand() * 0.12, tone(paving, 0.8 + rand() * 0.4), MAT.stone);
    const g = 1.76;
    if (rand() < 0.75) m.lathe(rand() * 3 - 1.5, 1.2, [[0.2, g], [0.15, g + 0.4], [0.25, g + 0.52], [0.01, g + 0.58]], 8, [0.05, 0.045, 0.04], MAT.metal);
    // tyres and ropes hanging down the wall
    if (rand() < 0.45) {
      const tx = rand() * 4 - 2;
      for (let a = 0; a < 10; a++) {
        const p = (i) => [tx + Math.cos((i / 10) * 6.283) * 0.42, 0.75 + Math.sin((i / 10) * 6.283) * 0.42, 1.9];
        m.rod(p(a), p(a + 1), 0.2, [0.02, 0.02, 0.02], MAT.cloth);
      }
      m.rod([tx, 1.15, 1.9], [tx, 1.8, 1.75], 0.05, [0.35, 0.25, 0.12], MAT.cloth);
    }

    // Evenly rhythm'd waterfront Chinese palace-lantern lamps along the stone quay (渔港码头挑檐红灯笼路灯)
    if (seg % 3 === 1) {
      lampPost(m, 0, g, 0.15);
      lamps.push({
        x: midX,
        y: g + 3.55,
        z: midZ + 0.72,
        r: 1.55,
        g: 0.88,
        b: 0.34,
        size: 3.3,
        water: 1.35,
        phase: seg * 0.73,
      });
    }

    // two tasteful props along each stretch so the quay feels lived-in without clutter
    for (let slot = 0; slot < 2; slot++) {
      const ix = -1.6 + slot * 3.2 + (rand() - 0.5) * 0.9;
      const edge = rand() * 1.2 - 0.3, back = -4.2 - rand() * 2.4;
      const what = rand();
      if (what < 0.18) netHeap(m, rand, ix, g, edge);
      else if (what < 0.30) creels(m, rand, ix, g, edge - 0.2);
      else if (what < 0.40) crates(m, rand, ix, g, edge - 0.5);
      else if (what < 0.48) { for (let i = 0; i < 3; i++) barrel(m, rand, ix + i * 0.7 - 0.7, g, -1.8 - rand()); }
      else if (what < 0.55) ropeCoil(m, rand, ix, g, edge + 0.2);
      else if (what < 0.68) cafe(m, rand, ix, g - 0.03, back);
      else if (what < 0.75) stall(m, rand, ix, g - 0.03, -5.4);
      else if (what < 0.83) skiff(m, rand, ix, g + 0.02, -2.4, (rand() - 0.5) * 0.6, true);
      else for (let i = 0, n = 1 + ((rand() * 2) | 0); i < n; i++) person(m, rand, ix + i * 0.65, g, -1 - rand() * 3);
      if (rand() < 0.35) person(m, rand, ix + (rand() - 0.5) * 2, g, -2.6 - rand() * 3.4);
      if (rand() < 0.24) pot(m, rand, ix + rand() - 0.5, g - 0.04, -7.9, 1.1 + rand() * 0.7);
    }
    if (rand() < 0.16) bunting(m, rand, [-3, 5.2, -0.2], [3, 5.0, -7.4]);
    m.pop();
    // small boats tied up under the wall
    if (rand() < 0.32) {
      const sx = x + rand() * 5, sz = shoreZ(sx) + 3.1 + rand() * 1.6;
      skiff(m, rand, sx, -0.14, sz, -Math.atan2(z1 - z0, x1 - x) + (rand() - 0.5) * 0.5, false);
      m.rod([sx + 1.6, 0.5, sz], [sx + 2.2, 1.85, shoreZ(sx + 2.2) + 1.5], 0.04, [0.4, 0.3, 0.15], MAT.cloth);
    }
  }
  m.setWear(0.4, 8);
}

function breakwater(m, rand) {
  const arm = [[-322, -14], [-318, 6], [-308, 22], [-292, 33], [-272, 38]];
  const r2 = rng(515);
  for (let i = 0; i < arm.length - 1; i++) {
    const [ax, az] = arm[i], [bx, bz] = arm[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    m.push([(ax + bx) / 2, 0, (az + bz) / 2], -Math.atan2(bz - az, bx - ax));
    m.box(0, -5, 0, len + 2.4, 6.7 + i * 0.01, 3.8, stone, MAT.stone);
    m.box(0, 1.7, -1.5, len + 2, 0.7, 0.6, paving, MAT.stone);
    for (let k = 0; k < len * 1.6; k++) {
      const s = 0.7 + r2() * 1.6;
      const side = r2() < 0.5 ? -1 : 1;
      m.push([(r2() - 0.5) * len, -0.9 + r2() * 0.9, side * (2.1 + r2() * 1.4)], r2() * 3);
      m.box(0, 0, 0, s, s * (0.55 + r2() * 0.45), s * (0.8 + r2() * 0.6), tone(stone, 0.55 + r2() * 0.45), MAT.stone);
      m.pop();
    }
    if (rand() < 0.7) netHeap(m, rand, (rand() - 0.5) * len * 0.6, 1.72, 0.5);
    if (rand() < 0.7) creels(m, rand, (rand() - 0.5) * len * 0.6, 1.72, 0.9);
    m.pop();
  }
  // Hexagonal carved stone harbour port-channel beacon tower (防波堤红航标石灯笼) at the tip of the breakwater
  const [lx, lz] = arm[arm.length - 1];
  m.lathe(lx, lz, [[1.55, 1.6], [1.15, 2.5], [0.72, 2.8], [0.68, 5.1], [1.2, 5.3]], 6, stone, MAT.stone);
  m.lathe(lx, lz, [[0.62, 5.3], [0.62, 6.45]], 6, [1.0, 0.20, 0.12], MAT.lamp);
  m.lathe(lx, lz, [[1.55, 6.4], [1.72, 6.62], [1.05, 7.15], [0.32, 7.6], [0.05, 8.2]], 6, [0.16, 0.18, 0.21], MAT.tile);

  // Starboard emerald channel marker buoy across the east harbour mouth (东航道绿灯浮标)
  const bx = -116, bz = 12;
  m.lathe(bx, bz, [[1.1, -0.4], [1.15, 0.45], [0.55, 0.75], [0.22, 1.95]], 8, [0.08, 0.36, 0.22], MAT.paint);
  m.lathe(bx, bz, [[0.34, 1.95], [0.34, 2.55]], 8, [0.16, 0.98, 0.48], MAT.lamp);
  m.lathe(bx, bz, [[0.52, 2.55], [0.05, 2.95]], 8, [0.08, 0.36, 0.22], MAT.metal);
}
