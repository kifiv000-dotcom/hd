// Five-tiered Oriental Cliffside Watch-Pagoda (望云古塔) with upturned charcoal-tile eaves, vermilion columns,
// glowing brass beacon lantern, gilded lotus finial, and an adjacent stone tea pavilion on the karst headland.
import { MAT } from './mesher.js';
import { groundHeight } from './island.js';
import { house } from './house.js';

export const LIGHTHOUSE = { x: -18, z: 108 };

const WHITE = [0.85, 0.84, 0.79];
const VERMILION = [0.54, 0.085, 0.055];
const TILE = [0.14, 0.16, 0.19];
const RIDGE = [0.24, 0.26, 0.28];
const TIMBER = [0.24, 0.13, 0.07];
const GOLD = [0.76, 0.56, 0.18];
const STONE = [0.46, 0.44, 0.40];

/** Build one curved upturned octagonal pagoda roof eave at height yBase. */
function pagodaEave(m, x, z, rWall, rOut, yBase, height) {
  // sweeping concave tiled roof profile
  m.lathe(x, z, [
    [rWall * 0.88, yBase + height],
    [rWall * 1.15, yBase + height * 0.52],
    [rOut * 0.86, yBase + height * 0.12],
    [rOut, yBase + height * 0.24],
    [rOut * 0.98, yBase + height * 0.04],
    [rWall * 0.96, yBase - 0.12],
  ], 8, TILE, MAT.tile);

  // raised corner hip ridges sweeping upward at all 8 octagonal corners
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const p0 = [x + sa * rWall * 0.92, yBase + height * 0.95, z + ca * rWall * 0.92];
    const p1 = [x + sa * rOut * 0.82, yBase + height * 0.2, z + ca * rOut * 0.82];
    const p2 = [x + sa * (rOut * 1.07), yBase + height * 0.36, z + ca * (rOut * 1.07)];
    m.rod(p0, p1, 0.12, RIDGE, MAT.stone);
    m.rod(p1, p2, 0.13, RIDGE, MAT.stone);
  }
}

export function buildLighthouse(m, rand) {
  const { x, z } = LIGHTHOUSE;
  const ground = Math.max(groundHeight(x, z), groundHeight(x + 3, z), groundHeight(x - 3, z), groundHeight(x, z + 3));
  LIGHTHOUSE.base = ground;
  const y = ground - 0.4;

  // Two-tiered octagonal carved granite plinth rooted deep into the karst headland
  m.setWear(0.65, y + 3.2);
  m.lathe(x, z, [[8.4, y - 8], [8.1, y + 1.2], [7.2, y + 1.25]], 8, STONE, MAT.stone);
  m.lathe(x, z, [[6.8, y + 1.2], [6.5, y + 2.3], [0.01, y + 2.35]], 8, STONE, MAT.stone);
  // stone balustrade around the base terrace
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2;
    const p = (t, dy) => [x + Math.sin(t) * 6.3, y + 2.3 + dy, z + Math.cos(t) * 6.3];
    m.rod(p(a, 0), p(a, 1.05), 0.18, STONE, MAT.stone);
    if (i !== 0) m.rod(p(a, 0.82), p(b, 0.82), 0.14, STONE, MAT.stone);
  }

  // Five tapering octagonal pagoda tiers with vermilion pillars, whitewashed walls, balconies, and upturned eaves
  const tiers = [
    { r: 4.5, h: 4.9, eave: 7.0, eaveH: 1.7 },
    { r: 3.9, h: 4.4, eave: 6.2, eaveH: 1.55 },
    { r: 3.35, h: 4.1, eave: 5.5, eaveH: 1.45 },
    { r: 2.85, h: 3.8, eave: 4.8, eaveH: 1.35 },
    { r: 2.4, h: 3.7, eave: 4.3, eaveH: 1.45 },
  ];

  let curY = y + 2.3;
  tiers.forEach((tier, idx) => {
    const isTop = idx === tiers.length - 1;
    m.setWear(0.45, curY + tier.h);

    // Core octagonal plaster chamber (top tier is an open glass & glowing beacon lantern hall)
    if (isTop) {
      m.lathe(x, z, [[tier.r * 0.92, curY], [tier.r * 0.92, curY + 0.7]], 8, VERMILION, MAT.wood);
      m.lathe(x, z, [[tier.r * 0.84, curY + 0.7], [tier.r * 0.84, curY + tier.h - 0.2]], 8, [0.05, 0.08, 0.09], MAT.glass);
      // Warm luminous beacon lantern inside the top pavilion
      m.lathe(x, z, [
        [0.45, curY + 1.0], [1.05, curY + 1.65], [1.05, curY + 2.65], [0.55, curY + 3.2],
      ], 10, [0.85, 0.62, 0.24], MAT.lamp);
      LIGHTHOUSE.top = curY + 2.1;
    } else {
      m.lathe(x, z, [[tier.r, curY], [tier.r * 0.96, curY + tier.h]], 8, WHITE, MAT.plaster);
    }

    // 8 vermilion lacquered columns & timber frieze beams at every corner
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const b = ((i + 1) / 8) * Math.PI * 2;
      const rCol = tier.r * 1.06;
      const c0 = [x + Math.sin(a) * rCol, curY, z + Math.cos(a) * rCol];
      const c1 = [x + Math.sin(a) * rCol, curY + tier.h, z + Math.cos(a) * rCol];
      const cNext = [x + Math.sin(b) * rCol, curY + tier.h - 0.15, z + Math.cos(b) * rCol];
      m.rod(c0, c1, 0.17, VERMILION, MAT.wood);
      m.rod([c1[0], c1[1] - 0.15, c1[2]], cNext, 0.15, TIMBER, MAT.wood);

      // Vermilion veranda railings on upper tiers
      if (idx > 0) {
        const rBal = tier.r * 1.24;
        const b0 = [x + Math.sin(a) * rBal, curY + 0.88, z + Math.cos(a) * rBal];
        const b1 = [x + Math.sin(b) * rBal, curY + 0.88, z + Math.cos(b) * rBal];
        m.rod([x + Math.sin(a) * rBal, curY, z + Math.cos(a) * rBal], b0, 0.08, VERMILION, MAT.wood);
        m.rod(b0, b1, 0.09, VERMILION, MAT.wood);
      }

      // Arched lattice windows on alternating faces
      if (!isTop && (i + idx) % 2 === 0) {
        const midA = (a + b) / 2;
        const rWin = tier.r * 0.93;
        m.push([x + Math.sin(midA) * rWin, curY + tier.h * 0.3, z + Math.cos(midA) * rWin], midA);
        m.box(0, 0, 0, 1.1, 1.65, 0.16, TIMBER, MAT.wood);
        m.box(0, 0.12, 0.06, 0.82, 1.32, 0.08, idx === 0 ? [0.42, 0.07, 0.05] : [0.04, 0.05, 0.06], idx === 0 ? MAT.wood : MAT.glass);
        m.pop();
      }
    }

    // Sweeping upturned octagonal tiled eave
    pagodaEave(m, x, z, tier.r * 1.05, tier.eave, curY + tier.h - 0.25, tier.eaveH);
    curY += tier.h + tier.eaveH * 0.52;
  });

  // Crowning octagonal pagoda spire roof & gilded lotus finial (塔刹)
  const capY = curY + 0.35;
  m.lathe(x, z, [
    [2.35, capY], [1.6, capY + 1.5], [0.85, capY + 2.6], [0.22, capY + 3.4], [0.01, capY + 3.55],
  ], 8, TILE, MAT.tile);
  m.lathe(x, z, [
    [0.52, capY + 3.5], [0.74, capY + 3.85], [0.36, capY + 4.3], [0.5, capY + 4.75],
    [0.24, capY + 5.2], [0.32, capY + 5.65], [0.1, capY + 6.4], [0.02, capY + 7.4],
  ], 12, GOLD, MAT.metal);

  // Adjacent Cliffside Tea House & whitewashed courtyard wall with charcoal roof coping
  const hx = x - 3.5, hz = z - 16;
  house(m, rand, {
    x: hx, y: groundHeight(hx, hz) - 0.2, z: hz, rot: 0.12, w: 10.5, d: 6.5, floors: 1,
    wall: WHITE, roof: TILE, style: 'hip', age: 0.35,
  });

  const ring = 18;
  for (let i = 0; i < ring; i++) {
    const a = (i / ring) * Math.PI * 2, b = ((i + 0.86) / ring) * Math.PI * 2;
    if (Math.abs(a - Math.PI) < 0.5) continue;
    const ax = x + Math.sin(a) * 11.8, az = z + Math.cos(a) * 11.8;
    const bx = x + Math.sin(b) * 11.8, bz = z + Math.cos(b) * 11.8;
    const gy = Math.min(groundHeight(ax, az), groundHeight(bx, bz));
    if (gy < ground - 6) continue;
    const segLen = Math.hypot(bx - ax, bz - az);
    m.push([(ax + bx) / 2, gy - 0.6, (az + bz) / 2], Math.atan2(bx - ax, bz - az));
    m.setWear(0.75, 1.7);
    m.box(0, 0, 0, 0.45, 1.55, segLen, WHITE, MAT.plaster);
    m.box(0, 1.55, 0, 0.72, 0.24, segLen + 0.08, TILE, MAT.tile);
    m.pop();
  }
}
