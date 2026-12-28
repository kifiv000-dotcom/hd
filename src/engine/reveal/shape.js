// The upright wide-belly Crystal Terrarium Globe on the sunlit sill: centered at (-20, 125, 0) with a flat
// polished optical base resting at y = -222 and a flared wide-mouth glass collar on top (y = 490..565).
// Both the world (to clip itself during reveal) and the glass shader share this exact SDF.
import { wgslFn } from 'three/tsl';

export const BOTTLE = {
  axisY: 125,
  radius: 415,
  baseX: -685,
  neckEnd: 645,
  neckRadius: 166,
  center: [-20, 125, 0],
  /** Where the crystal globe rests: flush with the top of the oak sill. */
  floorY: -226,
};

export const bottleLib = wgslFn(/* wgsl */`
fn bottleAnchor() -> f32 { return 0.0; }

fn sdBox2r(q: vec2f, b: vec2f, rad: f32) -> f32 {
  let d = abs(q) - b + rad;
  return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0) - rad;
}

fn sminB(a: f32, b: f32, k: f32) -> f32 {
  let h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

fn smaxB(a: f32, b: f32, k: f32) -> f32 {
  return -sminB(-a, -b, k);
}

fn sdEllipsoidB(p: vec3f, r: vec3f) -> f32 {
  let k0 = length(p / r);
  let k1 = length(p / (r * r));
  return k0 * (k0 - 1.0) / max(k1, 1e-5);
}

// Outer surface of the upright wide-belly crystal terrarium globe
fn bottleSDF(p: vec3f) -> f32 {
  let q = p - vec3f(-20.0, 125.0, 0.0);
  // Broad crystal terrarium dome cradling the entire karst archipelago & jade bay
  let dome = sdEllipsoidB(q, vec3f(665.0, 355.0, 415.0));
  // Smoothly flattened thick crystal resting foot flush on the sunlit sill (y = -222)
  let body = smaxB(dome, -(p.y + 222.0), 48.0);
  // Sculpted wide-mouth crystal collar & flared rim at the top of the globe
  let rTop = length(vec2f(p.x + 20.0, p.z));
  let neck = sdBox2r(vec2f(p.y - 498.0, rTop), vec2f(58.0, 148.0), 16.0);
  var d = sminB(body, neck, 82.0);
  let lip = sdBox2r(vec2f(p.y - 548.0, rTop), vec2f(17.0, 166.0), 13.0);
  d = sminB(d, lip, 14.0);
  return d;
}

// True when a point of the sea or island falls outside the crystal terrarium scaled by k about its centre
fn bottleOutside(p: vec3f, k: f32) -> bool {
  if (k > 40.0) { return false; }
  let c = vec3f(-20.0, 125.0, 0.0);
  let q = c + (p - c) / k;
  return bottleSDF(q) > -14.0;
}
`);
