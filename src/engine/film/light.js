// The light of the 60-second FPV film as a function of time:
//  - Crisp Guilin jade morning mist for the Watch-Pagoda orbit & double sea-arches
//  - Sun swinging behind the drone for the waterfall rainbow, high overhead for the sea cave & Tiankeng sinkhole
//  - Deepening golden dusk & twilight blue-hour over the fishing harbour so night navigation lights & water
//    lantern reflections come alive, then soft morning light of the sunlit room outside the crystal globe.
import * as THREE from 'three/webgpu';
import { track, smoothstep, lerp } from '../core/math.js';
import { seaClock } from './script.js';

const v = (x, y, z) => new THREE.Vector3(x, y, z);
const mix3 = (a, b, t) => a.clone().lerp(b, t);

export function sunDirection(azimuthDeg, elevationDeg, out = new THREE.Vector3()) {
  const a = (azimuthDeg * Math.PI) / 180, e = (elevationDeg * Math.PI) / 180;
  return out.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

// Poetic Guilin Jade Morning Mist: cool celadon-blue sky, silver-jade horizon veil, warm sunlit rim on karst spires
const DAY = {
  sun: v(3.85, 3.45, 2.75), zen: v(0.075, 0.23, 0.46), hor: v(0.64, 0.78, 0.79), glow: v(0.56, 0.49, 0.34),
  amb: v(0.36, 0.50, 0.68), gnd: v(0.32, 0.29, 0.20),
};
const GOLD = {
  sun: v(4.2, 2.25, 0.96), zen: v(0.085, 0.145, 0.32), hor: v(0.76, 0.50, 0.34), glow: v(1.25, 0.64, 0.24),
  amb: v(0.24, 0.27, 0.44), gnd: v(0.24, 0.16, 0.10),
};
// out over the fishing harbour & breakwater the sun sinks into twilight amber so harbour fishing lanterns sparkle
const SUNSET = {
  sun: v(4.9, 1.95, 0.52), zen: v(0.07, 0.10, 0.24), hor: v(0.92, 0.42, 0.18), glow: v(1.75, 0.68, 0.16),
  amb: v(0.26, 0.22, 0.30), gnd: v(0.22, 0.13, 0.08),
};
const MORNING = {
  sun: v(3.9, 3.2, 2.35), zen: v(0.12, 0.28, 0.6), hor: v(0.74, 0.74, 0.76), glow: v(0.6, 0.48, 0.3),
  amb: v(0.38, 0.48, 0.68), gnd: v(0.36, 0.28, 0.18),
};

export function lightingAt(t) {
  const golden = smoothstep(31.0, 41.0, t);
  const r = seaClock(t);
  const morning = smoothstep(40.2, 44.5, r);
  // Sun swings behind us for the waterfall (15..20s), high overhead in cave/lagoon (21..30s), sinking into twilight over harbour & sunset arch (34..50s)
  let el = track([[0, 26], [6, 28], [13, 29], [19, 29], [21.5, 56], [29.5, 56], [33.5, 22], [37.5, 11], [42.5, 6.2], [47.5, 4.4], [52, 4.4]], t);
  let az = track([[0, 244], [6, 232], [13, 196], [19, 196], [21.5, 235], [30, 236], [35, 246], [44, 256], [52, 256]], t);
  const back = smoothstep(40, 45, r);
  el = lerp(el, 27, back);
  az = lerp(az, 222, back);
  const dusk = smoothstep(36.5, 44.5, t);
  const pick = (k) => mix3(mix3(mix3(DAY[k], GOLD[k], golden), SUNSET[k], dusk), MORNING[k], morning);
  // Harbour night lanterns ignite warmly during Act III dusk/sunset and remain delicately lit inside the crystal globe
  const nightGlow = lerp(lerp(0.22, 0.88, smoothstep(32.0, 39.5, t)), 0.46, morning);
  return {
    golden: golden * (1 - morning * 0.8),
    nightGlow,
    sunDir: sunDirection(az, el),
    sunColor: pick('sun'),
    zenith: pick('zen'),
    horizon: pick('hor'),
    glow: pick('glow'),
    skyAmb: pick('amb'),
    gndAmb: pick('gnd'),
    // stop down a little for the sunlit rock round the waterfall
    exposure: lerp(lerp(lerp(0.92, 0.9, golden), 0.94, dusk) * (1 - 0.08 * smoothstep(14, 16, t) * (1 - smoothstep(19, 21, t))), 0.86, morning),
    fog: lerp(lerp(0.00044, 0.00038, golden), 0.00002, morning),
  };
}

export function blendLighting(a, b, k) {
  const out = {};
  for (const key of Object.keys(a)) {
    out[key] = typeof a[key] === 'number' ? lerp(a[key], b[key], k) : a[key].clone().lerp(b[key], k);
  }
  out.sunDir.normalize();
  return out;
}

// In free flight every place keeps the light it was filmed in: [x, z, radius, film time].
const PLACES = [
  [48, -40, 75, 27],     // lagoon and cave: high sun
  [150, 60, 110, 17],    // waterfall: sun behind you, rainbow
  [-215, -45, 195, 38.5],// fishing harbour: dusk with glowing boats & lantern reflections
  [-540, 145, 230, 47],  // open sea to the west: sunset
];

export function freeLighting(pos) {
  let L = lightingAt(2);
  for (const [x, z, radius, t] of PLACES) {
    const k = 1 - smoothstep(radius * 0.6, radius * 1.25, Math.hypot(pos.x - x, pos.z - z));
    if (k > 0.001) L = blendLighting(L, lightingAt(t), k);
  }
  return L;
}

const MIST_MORNING = {
  sun: v(3.6, 3.3, 2.8), zen: v(0.11, 0.27, 0.48), hor: v(0.68, 0.78, 0.80), glow: v(0.55, 0.50, 0.38),
  amb: v(0.42, 0.56, 0.68), gnd: v(0.32, 0.34, 0.28),
};
const MOON_NIGHT = {
  sun: v(0.68, 0.96, 1.58), zen: v(0.010, 0.024, 0.075), hor: v(0.045, 0.095, 0.19), glow: v(0.12, 0.19, 0.34),
  amb: v(0.065, 0.12, 0.23), gnd: v(0.032, 0.052, 0.082),
};

/** Live lighting with optional user atmosphere override ('auto' | 'morning' | 'sunset' | 'night'). */
export function lightingForPreset(t, preset = 'auto') {
  const base = lightingAt(t);
  if (preset === 'auto') return base;
  const r = seaClock(t);
  const roomOut = smoothstep(40.5, 44.8, r);
  let target;
  if (preset === 'morning') {
    target = {
      golden: 0.05,
      nightGlow: 0.24,
      sunDir: sunDirection(212, 29),
      sunColor: MIST_MORNING.sun.clone(),
      zenith: MIST_MORNING.zen.clone(),
      horizon: MIST_MORNING.hor.clone(),
      glow: MIST_MORNING.glow.clone(),
      skyAmb: MIST_MORNING.amb.clone(),
      gndAmb: MIST_MORNING.gnd.clone(),
      exposure: 0.94,
      fog: 0.00056,
    };
  } else if (preset === 'sunset') {
    target = {
      golden: 0.95,
      nightGlow: 0.88,
      sunDir: sunDirection(254, 6.2),
      sunColor: SUNSET.sun.clone(),
      zenith: SUNSET.zen.clone(),
      horizon: SUNSET.hor.clone(),
      glow: SUNSET.glow.clone(),
      skyAmb: SUNSET.amb.clone(),
      gndAmb: SUNSET.gnd.clone(),
      exposure: 0.93,
      fog: 0.00036,
    };
  } else {
    target = {
      golden: 0.0,
      nightGlow: 1.0,
      sunDir: sunDirection(225, 42),
      sunColor: MOON_NIGHT.sun.clone(),
      zenith: MOON_NIGHT.zen.clone(),
      horizon: MOON_NIGHT.hor.clone(),
      glow: MOON_NIGHT.glow.clone(),
      skyAmb: MOON_NIGHT.amb.clone(),
      gndAmb: MOON_NIGHT.gnd.clone(),
      exposure: 1.06,
      fog: 0.00044,
    };
  }
  return roomOut > 0.001 ? blendLighting(target, base, roomOut * 0.58) : target;
}

export function applyLighting(U, L) {
  U.golden.value = L.golden;
  U.nightGlow.value = L.nightGlow ?? 0.25;
  U.sunDir.value.copy(L.sunDir);
  U.sunColor.value.copy(L.sunColor);
  U.zenith.value.copy(L.zenith);
  U.horizon.value.copy(L.horizon);
  U.glow.value.copy(L.glow);
  U.skyAmb.value.copy(L.skyAmb);
  U.gndAmb.value.copy(L.gndAmb);
  U.fog.value = L.fog;
}
