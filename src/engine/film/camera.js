// 60-Second Bold FPV Drone One-Take Choreography:
//  Act I  (0–15.5s):  High-speed dive & tight 360° banked FPV orbit around the Watch-Pagoda (-18, 108),
//                     slingshot over the emerald sea with a full 360° barrel roll, then blast through both
//                     the Outer Stone-Forest Gate Arch (288, 204) and Grand Tianmen Sky-Gate Arch (196, 113).
//  Act II (15.5–31s): Three-Cascade Rainbow Gorge vertical power-climb, falcon-dive into the sunbeam-pierced
//                     sea cave, burst into the Tiankeng emerald sinkhole, and blast straight up with a
//                     full 360° vertical helical corkscrew roll.
//  Act III(31–50.6s): Peak-Forest canyon slalom into dusk, low sweeping pass over the uncluttered fishing
//                     harbour's glowing boat lanterns & shimmering water reflections, thread the blazing
//                     Western Sunset Sea-Arch (-454, 118) with a 360° exit barrel roll, and skim the hero wave.
//  Act IV (50.6–60s): Exponential pull-back through the crystal glass wall onto the sunlit oak windowsill.
import * as THREE from 'three/webgpu';
import { spline, smoothstep, smoother, clamp, lerp, noise2 } from '../core/math.js';
import { SEA_SHIFT, PULL_START, PULL_END, SETTLE } from './script.js';

export { PULL_START, PULL_END };

export const KEYS = [
  // === ACT I: High-altitude dive & clean ~180° sweeping half-orbit plunge around the Watch-Pagoda Lighthouse (-18, 108) ===
  [0.0,  -84,  98,  86,  -18, 56, 108,   -8, 64],
  [1.6,  -46,  74,  70,  -18, 54, 108,  -22, 68],
  [3.2,   16,  56,  80,  -18, 50, 108,  -26, 70],
  [4.8,   26,  38, 134,   38, 32, 170,  -18, 70],
  // Smooth sea-skimming glide off the headland cliffs over WIDE-OPEN jade sea -> twin Sea-Arches
  [6.9,  112,  25, 244,  232, 22, 300,   10, 70],
  [9.2,  264,  24, 322,  336, 19, 286,   14, 70],
  [10.8, 336,  17, 256,  288, 12, 204,  -20, 70],
  [12.3, 288, 12.0, 204, 242, 10, 159,  -12, 71],
  [13.8, 242, 10.2, 159, 196, 10.5, 113, 14, 72],
  [15.2, 196, 10.0, 113, 168, 14.0, 93,  -8, 71],

  // === ACT II: Three-Cascade Rainbow Gorge vertical power-climb -> falcon-dive -> Sea Cave -> Tiankeng smooth helical rise ===
  [16.6, 170, 13.5, 90,  152, 34, 40,   -16, 70],
  [18.5, 146, 38.0, 62,  154, 42, 24,    18, 68],
  [20.2, 130, 12.0, 48,  106, 5.2, 36,  -22, 71],
  [21.6, 106, 4.8, 40,   101, 4.6, 22,    6, 68],
  [23.0, 100, 4.4, 24,    95, 4.4,  4,   -6, 70],
  [24.4,  93.5, 4.4, 6,   86, 4.8, -12,   6, 71],
  [25.6,  86, 4.8, -12,   66, 5.8, -30,  -6, 70],
  [26.9,  64, 6.2, -28,   42, 8.5, -46, -12, 71],
  [28.2,  42, 10.5, -42,  56, 18, -50,  -16, 69],
  [29.6,  54, 28.0, -48,  36, 48, -26,  -14, 70],
  [31.0,  44, 58.0, -28,  18, 60,  0,   -10, 70],

  // === ACT III: Peak-Forest canyon glide -> dusk fishing harbour glowing boats & reflections -> Western Sunset Arch + graceful sunset roll ===
  [32.6,  18, 64, 0,     -34, 56, -8,   -12, 69],
  [34.2, -34, 58, -8,   -112, 42, -36,  -10, 68],
  [35.8, -112, 44, -38, -188, 16, -28,   10, 66],
  [37.4, -172, 18, -14, -234, 7.0, 2,   14, 68],
  [39.0, -226, 11.5, 4, -276, 6.0, 32, -12, 68],

  // Western sunset spire corridor -> blazing Sunset Sea-Arch (-454, 118) -> graceful sunset barrel roll -> Hero Wave -> Pull-back
  ...[
    [27.6, -284, 10.5, 30, -356, 5.5, 72,   12, 66],
    [29.4, -346, 8.2, 78,  -430, 5.5, 110,  10, 66],
    [31.0, -400, 6.0, 103, -454, 6.5, 118,  -6, 70],
    [32.6, -454, 6.5, 118, -548, 6.0, 142, -10, 71],
    [34.0, -490, 5.5, 127, -586, 5.4, 150,   8, 71],
    [35.75, -516, 4.8, 133, -614, 5.6, 158, 18, 70],
    [36.8, -552, 5.4, 142, -648, 6.0, 167,   4, 66],
    [38.4, -604, 7.2, 156, -698, 9.0, 180,   0, 64],
    [40.0, -648, 22, 172,  -742, 20, 196,    0, 62],
  ].map(([t, ...rest]) => [t + SEA_SHIFT, ...rest]),
];

// One well-spaced, silky 360° sunset exit roll over the open horizon (no back-to-back spin fatigue)
const ROLL_MANEUVERS = [
  [45.5, 48.7, 360],  // Act III: graceful 3.2s 360° sunset barrel roll bursting out of the Western Sea-Arch
];

// === TRACK 2 ('island'): 60-Second Cinema Speed-Ramped Over-the-Island Aerial Flight ===
// Crisp fast-slow rhythm with comfortable horizon banking (<=28°), natural 60°–72° FOV,
// and a single sweeping twilight half-orbit dive around the Fishing Harbour Lighthouse!
export const ISLAND_KEYS = [
  // Beat 1: SLOW summit poise (0–2.6s) -> brisk peak-forest dive to Waterfall lip (2.6–7.6s)
  [0.0,   430, 152,   44,   250, 74,  -38,   -4, 60],
  [2.6,   402, 144,   18,   235, 74,  -64,   -6, 62],
  [4.3,   312, 134,  -72,   200, 78,  -66,  -22, 71],
  [6.0,   216, 128,  -56,   152, 54,   18,   20, 72],
  [7.6,   158,  80,   14,   149, 26,   52,    8, 66],

  // Beat 2: SLOW cliff-lip suspense hang over Three-Cascade Waterfall (7.6–11.0s) -> crisp bank surge to Tiankeng rim (11.0–13.8s)
  [11.0,  147,  75,   42,   149, 16,   64,    0, 60],
  [12.3,  104,  74,   12,    62, 18,  -30,  -24, 70],
  [13.8,   72,  71,  -12,    48,  6,  -40,  -12, 65],

  // Beat 3: SLOW hypnotic Tiankeng crater-rim orbit (13.8–19.6s) -> brisk boost across Yangshuo wall (19.6–24.5s)
  [16.8,   28,  70,  -16,    48,  6,  -40,   -8, 62],
  [19.6,   20,  76,  -54,    48,  8,  -40,   -6, 63],
  [21.3,   36, 114,  -74,   -60, 62,  -84,  -22, 72],
  [22.9,  -72, 108,  -76,  -192, 40,  -92,   20, 72],
  [24.5, -186,  94,  -94,  -228, 22,  -46,   12, 68],

  // Beat 4: SLOW panoramic village overlook (24.5–27.2s) -> CLEAN ~180° twilight half-orbit dive around the Lighthouse (-18, 108)
  [27.2, -214,  82,  -82,  -195, 18,  -24,    2, 61],
  [29.2, -112,  92,   28,   -18, 58,  108,  -14, 67],
  [31.2,   12,  74,   80,   -18, 54,  108,  -24, 70],
  [33.0,   16,  52,  138,   -18, 48,  108,  -24, 70],
  [34.8,  -54,  46,  138,  -142, 22,   56,  -14, 68],
  [36.8, -142,  38,  108,  -226, 10,    6,   10, 66],

  // Beat 5: SLOW poetic dusk harbour lantern glide (36.8–42.0s) -> FINAL sunset sprint + graceful 360° roll over Sea-Arch!
  [39.3, -198,  32,   24,  -248,  8,    4,    4, 62],
  [42.0, -230,  30,   16,  -320, 10,   42,    2, 61],
  [44.0, -356,  58,   80,  -475, 24,  124,   22, 72],
  [46.2, -504,  66,  134,  -625, 22,  166,  -16, 72],
  [50.6, -648,  34,  172,  -742, 22,  196,    0, 62],
];

// Single graceful high-altitude 360° sunset barrel roll over the open western horizon
const ISLAND_ROLL_MANEUVERS = [
  [43.4, 46.6, 360],  // Beat 5: smooth 3.2s 360° sunset roll gliding high over the Western Sea-Arch
];

const tmp = new THREE.Vector3();

function flight(t, track = 'fpv') {
  const isIsland = track === 'island';
  const keys = isIsland ? ISLAND_KEYS : KEYS;
  const rolls = isIsland ? ISLAND_ROLL_MANEUVERS : ROLL_MANEUVERS;
  const k = spline(keys, t, 8);
  let roll = k[6];
  for (let i = 0; i < rolls.length; i++) {
    const [t0, t1, deg] = rolls[i];
    if (t > t0) {
      roll += deg * smoother(clamp((t - t0) / (t1 - t0)));
    }
  }
  return {
    pos: new THREE.Vector3(k[0], k[1], k[2]),
    look: new THREE.Vector3(k[3], k[4], k[5]),
    roll,
    fov: k[7],
  };
}

// Balanced portrait framing of the upright Crystal Terrarium Globe & turned cork/walnut finial on the sunlit oak sill
export const FINAL = { target: new THREE.Vector3(-12, 145, 0), dist: 2320, yaw: 0.085, pitch: 0.145, fov: 36 };

// subtle cinema-gimbal air breathing (steady horizon, zero dizzy micro-roll wobble)
function restless(p, t) {
  p.pos.x += (noise2(t * 1.4, 3.1) - 0.5) * 0.22;
  p.pos.y += (noise2(t * 1.6, 9.4) - 0.5) * 0.18;
  p.pos.z += (noise2(t * 1.2, 17.8) - 0.5) * 0.22;
  p.roll += (noise2(t * 0.9, 31.0) - 0.5) * 0.65;
  return p;
}

// how long the drone's own momentum takes to hand over to the pull-back
const HANDOVER = 2.1;

/** Camera pose at film time t. `aspect` widens the end framing on tall screens. `track` is 'fpv' or 'island'. */
export function cameraAt(t, aspect = 16 / 9, track = 'fpv') {
  if (t < PULL_START) return fit(restless(flight(t, track), t), aspect);
  const x = clamp((t - PULL_START) / (PULL_END - PULL_START));
  const out = pullFrom(flight(PULL_START, track), x, Math.max(0, t - SETTLE), aspect);
  const w = smoothstep(0, 1, (t - PULL_START) / HANDOVER);
  if (w < 1) {
    // still flying forward as the pull-back takes hold; level smoothly to the nearest upright multiple of 360°
    const f = fit(restless(flight(t, track), t), aspect);
    const uprightRoll = Math.round(f.roll / 360) * 360;
    out.pos.lerpVectors(f.pos, out.pos, w);
    out.pos.y += 11 * Math.sin(Math.PI * w) ** 2;
    out.look.lerpVectors(f.look, out.look, w);
    out.roll = lerp(f.roll, uprightRoll, w);
    out.fov = lerp(f.fov, out.fov, w);
  }
  return out;
}

/** The pull-back out of the bottle from pose `a`: x 0..1 along the move, `drift` seconds since it arrived. */
export function pullFrom(a, x, drift = 0, aspect = 16 / 9) {
  const u = smoother(x);
  const off = tmp.copy(a.pos).sub(a.look);
  const d0 = off.length();
  const yaw0 = Math.atan2(off.x, off.z);
  const pitch0 = Math.asin(off.y / d0);

  // on tall screens step back a little and open the lens until the whole bottle fits
  const narrow = aspect < 1.6;
  const final = FINAL.dist * (narrow ? Math.min(1.5, (1.6 / aspect) ** 0.4) : 1);
  const finalFov = narrow ? Math.max(FINAL.fov, (Math.atan(1120 / final / aspect) * 360) / Math.PI) : FINAL.fov;
  // distance grows exponentially so the speed feels constant to the eye
  // once there, a slow push back in toward the bottle and a slight swing round it, so the room never freezes
  const push = (narrow ? 0.03 : 0.115) * (1 - Math.exp(-(drift * drift) / 11));
  const dist = d0 * Math.pow(final / d0, smoothstep(0, 1, Math.pow(x, 0.9))) * (1 - push);
  const yawU = smoother(clamp(x * 1.12));
  let dyaw = FINAL.yaw - yaw0;
  dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
  const yaw = yaw0 + dyaw * yawU - drift * 0.011;
  // rise high over the coast mid-way, then settle toward the level of the sill
  const pitch = lerp(pitch0, FINAL.pitch, u) + Math.sin(Math.PI * clamp(x * 1.05)) * 0.34;
  const look = a.look.clone().lerp(FINAL.target, smoother(clamp(x * 1.55)));
  const pos = new THREE.Vector3(
    Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch),
  ).multiplyScalar(dist).add(look);
  // never dip through the sea while the move gets going
  pos.y = Math.max(pos.y, 6.5 + x * 30);
  return { pos, look, roll: 0, fov: lerp(a.fov, finalFov, smoother(clamp(x * 1.2))) };
}

export function fit(p, aspect) {
  if (aspect < 1.2) {
    const h = Math.tan((p.fov * Math.PI) / 360) * 1.25;
    p.fov = Math.min(100, (Math.atan(h / Math.max(aspect, 0.45)) * 360) / Math.PI);
  }
  return p;
}

export function placeCamera(camera, pose) {
  camera.position.copy(pose.pos);
  camera.up.set(0, 1, 0);
  camera.lookAt(pose.look);
  camera.rotateZ((pose.roll * Math.PI) / 180);
  camera.fov = pose.fov;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
