// Traditional Southern Chinese waterfront architecture (江南/岭南水乡渔港民居):
// Whitewashed lime walls on bluestone plinths, upturned charcoal-tile flying eaves (飞檐翘角),
// stepped Huizhou horse-head gable walls (马头墙), carved timber lattice windows (木格花窗),
// lacquered timber columns, cantilevered wooden balconies, and hanging red silk lanterns (红灯笼).
import { MAT } from './mesher.js';
import { BLOOMS, GREEN, pick, tone, leaves, pot, laundry } from './clutter.js';

const GLASS = [0.035, 0.045, 0.055];
const TIMBER = [[0.24, 0.13, 0.065], [0.30, 0.16, 0.08], [0.18, 0.10, 0.055], [0.38, 0.14, 0.07]];
const VERMILION = [0.54, 0.09, 0.055];
const STONE = [0.40, 0.41, 0.42];
const RIDGE_GREY = [0.22, 0.24, 0.27];
const LANTERN_RED = [1.0, 0.26, 0.12];
const GOLD = [0.78, 0.58, 0.20];

/** Carved Chinese wooden lattice window (雕花木格窗), glowing warmly at dusk/night via MAT.glass. */
function latticeWindow(m, rand, x, y, s) {
  const { w, h, timber } = s;
  m.box(x, y - 0.06, 0.01, w + 0.18, h + 0.14, 0.08, timber, MAT.wood);
  m.box(x, y, 0.055, w, h, 0.04, GLASS, MAT.glass);
  // Traditional Chinese lattice mullions (井字/回纹木格)
  const cols = w > 0.9 ? 2 : 1;
  for (let i = 1; i <= cols; i++) {
    const gx = x - w / 2 + (w * i) / (cols + 1);
    m.box(gx, y, 0.08, 0.045, h, 0.025, timber, MAT.wood);
  }
  for (const fy of [0.33, 0.68]) {
    m.box(x, y + h * fy, 0.08, w, 0.045, 0.025, timber, MAT.wood);
  }
  // Carved timber sill & overhanging mini lintel eaves
  m.box(x, y - 0.11, 0.11, w + 0.26, 0.09, 0.18, STONE, MAT.stone);
  if (s.lintel) {
    m.box(x, y + h + 0.07, 0.12, w + 0.34, 0.11, 0.24, timber, MAT.wood);
  }
  if (rand() < s.flowers) {
    m.box(x, y - 0.34, 0.22, w + 0.08, 0.18, 0.22, tone(timber, 0.85), MAT.wood);
    leaves(m, rand, x, y - 0.1, 0.28, w * 0.6, 0.2, 0.18, 12, 0.24, s.bloom);
  }
}

/** Hanging traditional red silk lantern (大红灯笼). */
function redLantern(m, x, y, z, r = 0.24) {
  m.rod([x, y + r * 2.1, z], [x, y + r * 1.35, z], 0.025, [0.05, 0.04, 0.04], MAT.metal);
  m.lathe(x, z, [
    [r * 0.45, y],
    [r * 0.96, y + r * 0.42],
    [r * 1.0, y + r * 0.78],
    [r * 0.48, y + r * 1.2],
  ], 8, LANTERN_RED, MAT.lamp);
  m.lathe(x, z, [[r * 0.56, y - 0.05], [r * 0.56, y + 0.02]], 8, GOLD, MAT.metal);
  m.lathe(x, z, [[r * 0.58, y + r * 1.18], [r * 0.58, y + r * 1.26]], 8, GOLD, MAT.metal);
  // Crimson tassel beneath
  m.rod([x, y - 0.04, z], [x, y - 0.28, z], 0.045, VERMILION, MAT.cloth);
}

/** Stepped Huizhou horse-head firewall gable (徽派马头墙) with white lime wall & charcoal tile coping. */
function horseHeadGable(m, gx, d, h, rise, wall, roof) {
  const stepCount = 3;
  const halfD = d / 2 + 0.24;
  const thick = 0.34;
  // Base gable triangle above wall top
  const sign = gx > 0 ? 1 : -1;
  m.box(gx, h - 0.15, 0, thick, rise * 0.52 + 0.3, d + 0.42, wall, MAT.plaster);
  for (let i = 0; i < stepCount; i++) {
    const f = i / stepCount;
    const span = halfD * (1 - f * 0.62) * 2;
    const stepH = h + 0.25 + f * (rise * 0.36);
    const topH = stepH + 0.55 + f * 0.18;
    m.box(gx, stepH - 0.35, 0, thick, topH - (stepH - 0.35), span, wall, MAT.plaster);
    // Upturned dark charcoal-tile coping cap (雀尾翘角墙头)
    m.box(gx, topH, 0, thick + 0.18, 0.16, span + 0.24, roof, MAT.tile);
    for (const s of [-1, 1]) {
      const tipZ = s * (span / 2 + 0.14);
      m.box(gx + sign * 0.02, topH + 0.12, tipZ, thick + 0.2, 0.18, 0.24, RIDGE_GREY, MAT.tile);
    }
  }
}

/**
 * Concave sweeping Chinese pitched tile roof with upturned flying eaves (举折曲坡 + 飞檐翘角).
 * Ridge runs along X; slopes face +Z and -Z.
 */
function chineseRoof(m, rand, w, d, h, wall, roof, style, age, timber) {
  const rise = (Math.min(w, d) / 2) * (0.48 + rand() * 0.16);
  const overhangX = style === 'horsehead' ? 0.16 : 0.62 + rand() * 0.22;
  const overhangZ = 0.68 + rand() * 0.24;
  const x0 = -w / 2 - overhangX, x1 = w / 2 + overhangX;
  const zFront = d / 2 + overhangZ, zBack = -d / 2 - overhangZ;
  const eaveY = h - 0.14;
  const ridgeY = h + rise;

  const isHip = style === 'hip';
  const rInset = isHip ? Math.min(w * 0.26, d * 0.38) : 0;
  const rx0 = x0 + rInset, rx1 = x1 - rInset;
  const sag = (0.03 + rand() * 0.08) * age;

  const SEG_X = 6;
  // Classical Chinese roof curvature (举折): steeper near the ridge, flaring flat & upward at the eaves
  const curveSteps = [
    [0.0, 1.0, 0.0],
    [0.34, 0.56, 0.0],
    [0.72, 0.18, 0.0],
    [1.0, 0.0, 0.18], // upturned corner flare (飞檐微翘)
  ];

  const pt = (fx, tIdx, zSign) => {
    const [, fy, upFlare] = curveSteps[tIdx];
    const cornerRatio = Math.pow(Math.abs(fx * 2 - 1), 2.1);
    const lift = upFlare * cornerRatio * Math.min(1.15, overhangZ * 1.15);
    const px = fx * (rx1 - rx0) + rx0;
    const ex = fx * (x1 - x0) + x0;
    const x = px + (ex - px) * (1 - fy);
    const z = zSign * (zFront * (1 - fy));
    const midDip = Math.sin(fx * Math.PI) * sag * (1 - fy * 0.5);
    const y = eaveY + (ridgeY - eaveY) * fy + lift - midDip;
    return [x, y, z];
  };

  // Front & back concave tiled slopes
  for (let i = 0; i < SEG_X; i++) {
    const fx0 = i / SEG_X, fx1 = (i + 1) / SEG_X;
    for (let s = 0; s < curveSteps.length - 1; s++) {
      // Front (+Z)
      m.face([pt(fx0, s + 1, 1), pt(fx1, s + 1, 1), pt(fx1, s, 1), pt(fx0, s, 1)], roof, MAT.tile);
      // Back (-Z)
      m.face([pt(fx1, s + 1, -1), pt(fx0, s + 1, -1), pt(fx0, s, -1), pt(fx1, s, -1)], roof, MAT.tile);
    }
  }

  // Side roofs (hipped) OR gable walls / horse-head walls
  if (isHip) {
    for (let s = 0; s < curveSteps.length - 1; s++) {
      m.face([pt(1, s + 1, 1), pt(1, s + 1, -1), pt(1, s, -1), pt(1, s, 1)], roof, MAT.tile);
      m.face([pt(0, s + 1, -1), pt(0, s + 1, 1), pt(0, s, 1), pt(0, s, -1)], roof, MAT.tile);
    }
  } else {
    // Whitewashed lime gable triangles
    m.face([[w / 2, h - 0.1, d / 2], [w / 2, h - 0.1, -d / 2], [w / 2, ridgeY, 0]], wall, MAT.plaster);
    m.face([[-w / 2, h - 0.1, -d / 2], [-w / 2, h - 0.1, d / 2], [-w / 2, ridgeY, 0]], wall, MAT.plaster);
    if (style === 'horsehead') {
      horseHeadGable(m, w / 2 + 0.04, d, h, rise, wall, roof);
      horseHeadGable(m, -w / 2 - 0.04, d, h, rise, wall, roof);
    } else {
      // Timber bargeboards & exposed purlin ends under overhanging gable eaves (悬山双坡挑檐)
      for (const sx of [-1, 1]) {
        const gx = sx > 0 ? x1 - 0.06 : x0 + 0.06;
        m.rod([gx, ridgeY, 0], [gx, eaveY + 0.12, zFront], 0.11, timber, MAT.wood);
        m.rod([gx, ridgeY, 0], [gx, eaveY + 0.12, zBack], 0.11, timber, MAT.wood);
      }
    }
  }

  // Timber eave rafters & carved fascia beams under front/back eaves
  for (const zSign of [1, -1]) {
    const ez = zSign * (d / 2 + overhangZ * 0.72);
    m.rod([x0 + 0.12, eaveY - 0.04, ez], [x1 - 0.12, eaveY - 0.04, ez], 0.11, timber, MAT.wood);
    const rafterStep = 0.65;
    for (let x = x0 + 0.35; x <= x1 - 0.35; x += rafterStep) {
      m.rod([x, h - 0.05, zSign * (d / 2 - 0.05)], [x, eaveY - 0.04, zSign * (d / 2 + overhangZ * 0.92)], 0.075, timber, MAT.wood);
    }
  }

  // Main ridge pole (正脊) & upturned swallowtail ridge finials (翘脊吻兽)
  const ridgeLen = Math.max(1, Math.round((rx1 - rx0) / 0.45));
  for (let k = 0; k < ridgeLen; k++) {
    const f0 = k / ridgeLen, f1 = (k + 1) / ridgeLen;
    const p0 = pt(f0, 0, 1), p1 = pt(f1, 0, 1);
    m.rod([p0[0], p0[1] + 0.08, 0], [p1[0], p1[1] + 0.08, 0], 0.22, RIDGE_GREY, MAT.tile);
  }
  for (const ex of [rx0, rx1]) {
    const dir = ex > 0 ? 1 : -1;
    m.rod([ex - dir * 0.2, ridgeY + 0.06, 0], [ex + dir * 0.36, ridgeY + 0.48, 0], 0.2, RIDGE_GREY, MAT.tile);
  }

  // Upturned corner hip ridges & eave-tip finials (飞檐角脊)
  for (const fx of [0, 1]) {
    for (const zSign of [1, -1]) {
      const top = pt(fx, 0, zSign);
      const mid = pt(fx, 2, zSign);
      const tip = pt(fx, 3, zSign);
      m.rod(top, mid, 0.13, RIDGE_GREY, MAT.tile);
      m.rod(mid, tip, 0.14, RIDGE_GREY, MAT.tile);
      m.rod(tip, [tip[0] + (fx ? 0.16 : -0.16), tip[1] + 0.24, tip[2] + zSign * 0.16], 0.11, RIDGE_GREY, MAT.tile);
    }
  }
}

/** Lush creeper up a whitewashed lime wall. */
function creeper(m, rand, x, top, z, tint) {
  m.rod([x, -0.3, z - 0.02], [x + (rand() - 0.5) * 0.6, top * 0.78, z - 0.02], 0.08, [0.14, 0.09, 0.04], MAT.wood);
  for (let k = 0; k < 14; k++) {
    const f = k / 13;
    const spread = 0.25 + Math.max(0, f - 0.58) * 3.0;
    leaves(m, rand, x + (rand() - 0.5) * spread * 1.5, f * top + (rand() - 0.5) * 0.4, z + 0.14, 0.3 + spread * 0.38, 0.4, 0.18, 12, 0.32, f > 0.38 || rand() < 0.3 ? tint : GREEN);
  }
}

export function house(m, rand, o) {
  const { x, y, z, rot, w, d, floors, wall, roof } = o;
  const age = o.age ?? 0.14 + Math.pow(rand(), 0.85) * 0.75;
  const style = o.style ?? (rand() < 0.44 ? 'horsehead' : rand() < 0.76 ? 'gable' : 'hip');
  const turned = style === 'gable' && w < 8 && rand() < 0.28;
  const fh = 2.65 + rand() * 0.35;
  const h = floors * fh + 0.25 + rand() * 0.35;
  const roofShade = tone(roof, 0.84 + rand() * 0.28);
  const timber = pick(rand, TIMBER);
  const pillarCol = rand() < 0.42 ? VERMILION : timber;

  m.push([x, y, z], rot);
  m.setWear(age, h);

  // Whitewashed lime body & bluestone base plinth (粉墙 + 青石勒脚基座)
  m.box(0, -5, 0, w, h + 5, d, wall, MAT.plaster, { top: false });
  m.box(0, -5, 0, w + 0.2, 5.48 + rand() * 0.55, d + 0.2, tone(STONE, 0.82 + rand() * 0.3), MAT.stone);

  // Timber corner columns & horizontal story tie-beams (穿斗式木构立柱与横枋)
  const cx = w / 2 - 0.05, cz = d / 2 - 0.05;
  for (const sx of [-cx, cx]) {
    for (const sz of [-cz, cz]) {
      m.rod([sx, 0.35, sz], [sx, h, sz], 0.2, pillarCol, MAT.wood);
    }
  }
  for (let f = 1; f <= floors; f++) {
    const by = f * fh - 0.06;
    for (const sz of [-cz - 0.04, cz + 0.04]) m.rod([-cx, by, sz], [cx, by, sz], 0.14, timber, MAT.wood);
    for (const sx of [-cx - 0.04, cx + 0.04]) m.rod([sx, by, -cz], [sx, by, cz], 0.14, timber, MAT.wood);
  }

  // Sweeping Chinese curved tile roof (or rotated gable)
  if (turned) {
    m.push([0, 0, 0], Math.PI / 2);
    chineseRoof(m, rand, d, w, h, wall, roofShade, 'gable', age, timber);
    m.pop();
  } else {
    chineseRoof(m, rand, w, d, h, wall, roofShade, style, age, timber);
  }

  // Carved Chinese wooden lattice windows & timber doors
  const spec = {
    w: 0.72 + rand() * 0.42,
    h: 0.96 + rand() * 0.48,
    lintel: rand() < 0.55,
    timber,
    flowers: rand() < 0.35 ? 0.3 : 0.04,
    bloom: pick(rand, BLOOMS),
  };
  const faces = [
    { rot: 0, width: w, depth: d / 2, front: true },
    { rot: Math.PI / 2, width: d, depth: w / 2 },
    { rot: -Math.PI / 2, width: d, depth: w / 2 },
    { rot: Math.PI, width: w, depth: d / 2 },
  ];
  faces.forEach((face) => {
    const cols = Math.max(1, Math.floor((face.width - 0.8) / (1.85 + rand() * 0.55)));
    m.push([Math.sin(face.rot) * (face.depth + 0.01), 0, Math.cos(face.rot) * (face.depth + 0.01)], face.rot);
    const door = face.front ? ((cols / 2) | 0) : -1;
    for (let floor = 0; floor < floors; floor++) {
      for (let c = 0; c < cols; c++) {
        const wx = (c - (cols - 1) / 2) * (face.width / (cols + 0.22)) + (rand() - 0.5) * 0.2;
        if (floor === 0 && c === door) {
          // Traditional double timber doors + stone threshold & drum piers (木门 + 石门槛门墩)
          m.box(wx, 0, 0.01, 1.38, 2.28, 0.1, timber, MAT.wood);
          m.box(wx, 0, 0.055, 1.08, 2.08, 0.06, tone(pillarCol, 0.88), MAT.wood);
          m.box(wx, 1.88, 0.08, 1.12, 0.24, 0.05, GLASS, MAT.glass); // warm upper transom lattice
          m.box(wx, -0.45, 0.34, 1.65, 0.5, 0.62, STONE, MAT.stone);
          m.box(wx, -0.75, 0.72, 1.95, 0.6, 0.48, STONE, MAT.stone);
          if (rand() < 0.72) pot(m, rand, wx - 1.05, 0, 0.38, 0.8 + rand() * 0.55);
          if (rand() < 0.55) pot(m, rand, wx + 1.05, 0, 0.38, 0.75 + rand() * 0.5);
          continue;
        }
        if (rand() < (face.front ? 0.1 : 0.45)) continue;
        const small = rand() < 0.15;
        latticeWindow(
          m,
          rand,
          wx,
          floor * fh + 0.95 + (small ? 0.26 : (rand() - 0.5) * 0.12),
          small ? { ...spec, w: spec.w * 0.7, h: spec.h * 0.62 } : spec,
        );
      }
    }
    m.pop();
  });

  // Waterfront Chinese features: wooden stilt balcony (吊脚木栏), hanging red lanterns, or indigo shop awning (青布茶檐)
  const front = d / 2;
  const extra = rand();
  if (floors > 1 && extra < 0.44) {
    const bw = w * (0.55 + rand() * 0.35), by = fh + 0.08, bx = (rand() - 0.5) * (w - bw) * 0.65;
    m.box(bx, by, front + 0.52, bw, 0.14, 1.06, timber, MAT.wood);
    for (const s of [-1, 1]) {
      m.rod([bx + (s * bw) * 0.42, by - 0.55, front + 0.05], [bx + (s * bw) * 0.42, by, front + 0.95], 0.11, timber, MAT.wood);
    }
    const posts = Math.max(3, Math.round(bw / 0.36));
    for (let i = 0; i <= posts; i++) {
      m.rod([bx - bw / 2 + (i * bw) / posts, by + 0.08, front + 0.98], [bx - bw / 2 + (i * bw) / posts, by + 0.96, front + 0.98], 0.055, pillarCol, MAT.wood);
    }
    m.rod([bx - bw / 2, by + 0.96, front + 0.98], [bx + bw / 2, by + 0.96, front + 0.98], 0.09, pillarCol, MAT.wood);
    for (let i = 0; i < 2; i++) if (rand() < 0.6) pot(m, rand, bx + (rand() - 0.5) * (bw - 0.6), by + 0.14, front + 0.56, 0.65);
    if (rand() < 0.35) laundry(m, rand, [bx - bw / 2 + 0.15, by + 0.98, front + 1.04], [bx + bw / 2 - 0.15, by + 0.98, front + 1.04]);
  } else if (extra < 0.72) {
    // Traditional Chinese solid indigo, vermilion, or tea-linen shopfront canopy on bamboo poles
    const canopy = pick(rand, [[0.10, 0.22, 0.36], [0.54, 0.10, 0.07], [0.68, 0.56, 0.38], [0.14, 0.30, 0.24]]);
    const aw = w * (0.52 + rand() * 0.32);
    m.face([[-aw / 2, 2.15, front + 1.35], [aw / 2, 2.15, front + 1.35], [aw / 2, 2.78, front + 0.05], [-aw / 2, 2.78, front + 0.05]], canopy, MAT.cloth);
    m.face([[-aw / 2, 1.98, front + 1.37], [aw / 2, 1.98, front + 1.37], [aw / 2, 2.15, front + 1.35], [-aw / 2, 2.15, front + 1.35]], tone(canopy, 0.8), MAT.cloth);
    for (const s of [-1, 1]) m.rod([s * (aw * 0.45), 0.1, front + 1.28], [s * (aw * 0.45), 2.15, front + 1.28], 0.07, timber, MAT.wood);
  } else if (extra < 0.84) {
    const ly = (floors > 1 ? fh : 0) + 2.35;
    laundry(m, rand, [-w / 2 + 0.25, ly, front + 0.5], [w / 2 - 0.25, ly, front + 0.5]);
  }

  // Hanging glowing red silk lanterns under front eaves (渔家屋檐大红灯笼)
  if (rand() < 0.78) {
    const ly = Math.min(h - 0.55, 2.65);
    const lz = front + 0.54;
    if (w > 6.2) {
      redLantern(m, -w * 0.3, ly, lz, 0.24);
      redLantern(m, w * 0.3, ly, lz, 0.24);
    } else {
      redLantern(m, (rand() < 0.5 ? -1 : 1) * w * 0.26, ly, lz, 0.23);
    }
  }

  if (rand() < 0.28) creeper(m, rand, (rand() < 0.5 ? -1 : 1) * (w / 2 - 0.45), h * (0.65 + rand() * 0.3), front, rand() < 0.65 ? BLOOMS[0] : GREEN);

  // Side timber/lime wing with small pitched Chinese tile roof
  if (rand() < 0.35) {
    const side = rand() < 0.5 ? -1 : 1;
    const aw = 1.9 + rand() * 1.8, ah = 2.4 + rand() * 1.0, ad = d * (0.52 + rand() * 0.36);
    const ax = side * (w / 2 + aw / 2 - 0.05), az = (rand() - 0.5) * (d - ad) + 0.1;
    const coat = rand() < 0.55 ? wall : tone(wall, 0.84 + rand() * 0.12);
    m.setWear(Math.min(1, age + 0.18), ah);
    m.box(ax, -5, az, aw, ah + 5, ad, coat, MAT.plaster);
    const inner = ax - (side * aw) / 2, outer = ax + side * (aw / 2 + 0.42);
    const pts = [[inner, ah + 0.92, az + ad / 2 + 0.32], [outer, ah + 0.02, az + ad / 2 + 0.32], [outer, ah + 0.02, az - ad / 2 - 0.32], [inner, ah + 0.92, az - ad / 2 - 0.32]];
    m.face(side > 0 ? pts : [pts[1], pts[0], pts[3], pts[2]], roofShade, MAT.tile);
    for (const s of [-1, 1]) m.face([[inner, ah, az + (s * ad) / 2], [outer - side * 0.42, ah, az + (s * ad) / 2], [inner, ah + 0.84, az + (s * ad) / 2]], coat, MAT.plaster);
    m.push([ax, 0, az + ad / 2 + 0.01], 0);
    latticeWindow(m, rand, 0, 0.95, { ...spec, w: 0.62, h: 0.72 });
    m.pop();
  }

  m.pop();
  m.setWear(0.3, 8);
}
