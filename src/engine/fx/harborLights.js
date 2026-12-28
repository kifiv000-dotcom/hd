// Miniature fishing-harbour night navigation lighting:
//  - Instanced warm fishing-boat masthead lanterns, port/starboard navigation pinpoint halos,
//    stone quay lamps, pulsing breakwater red/green maritime beacons, and Watch-Pagoda beacon halo
//  - Rotating volumetric Watch-Pagoda light cone sweeping gently across the cove & cliffs
//  - Compact 32x2 HalfFloat DataTexture synced every frame so the ocean water shader renders
//    dancing, wave-broken fishing-firelight reflections across the harbour water.
import * as THREE from 'three/webgpu';
import {
  wgslFn,
  attribute,
  varying,
  uniform,
  positionWorld,
  cameraViewMatrix,
  cameraProjectionMatrix,
} from 'three/tsl';
import { U } from '../core/uniforms.js';
import { bottleLib } from '../reveal/shape.js';
import { LIGHTHOUSE } from '../world/lighthouse.js';

export const MAX_HARBOR_LIGHTS = 32;

const haloVertex = wgslFn(/* wgsl */`
fn haloVertex(corner: vec3f, posSize: vec4f, colPulse: vec4f, time: f32, nightGlow: f32,
              view: mat4x4f, proj: mat4x4f) -> vec4f {
  if (posSize.w <= 0.001 || nightGlow <= 0.01) {
    return vec4f(3.0, 3.0, 3.0, 1.0);
  }
  let phase = colPulse.w;
  var pulse = 0.9 + 0.1 * sin(time * 2.8 + phase * 6.2831);
  if (phase > 50.0) {
    // maritime navigation beacon flash rhythm (breakwater red / starboard green)
    let cyc = fract(time * 0.42 + (phase - 50.0) * 0.37);
    let flash = smoothstep(0.0, 0.08, cyc) * (1.0 - smoothstep(0.24, 0.48, cyc));
    pulse = 0.35 + 1.15 * flash;
  }
  let size = posSize.w * (0.48 + 0.58 * nightGlow) * (0.85 + 0.25 * pulse);
  var vp = view * vec4f(posSize.xyz, 1.0);
  vp.x += corner.x * size;
  vp.y += corner.y * size;
  return proj * vp;
}
`);

const haloFragment = wgslFn(/* wgsl */`
fn haloFragment(corner: vec3f, posSize: vec4f, colPulse: vec4f, cam: vec3f, time: f32,
                nightGlow: f32, clip: f32) -> vec4f {
  if (bottleOutside(posSize.xyz, clip)) { discard; }
  let uv = corner.xy * 2.0;
  let r = length(uv);
  if (r > 1.0) { discard; }

  let phase = colPulse.w;
  var pulse = 0.88 + 0.12 * sin(time * 2.8 + phase * 6.2831) + 0.06 * sin(time * 6.3 + phase * 11.7);
  if (phase > 50.0) {
    let cyc = fract(time * 0.42 + (phase - 50.0) * 0.37);
    let flash = smoothstep(0.0, 0.08, cyc) * (1.0 - smoothstep(0.24, 0.48, cyc));
    pulse = 0.25 + 1.55 * flash;
  }

  // Crisp glowing filament core + soft exponential aureole + delicate cross diffraction glint
  let core = exp(-r * r * 26.0);
  let glow = exp(-r * 4.4) * 0.62;
  let crossH = exp(-abs(uv.y) * 18.0) * exp(-abs(uv.x) * 3.6);
  let crossV = exp(-abs(uv.x) * 18.0) * exp(-abs(uv.y) * 3.6);
  let star = (crossH + crossV) * 0.24;

  let dist = length(cam - posSize.xyz);
  let fadeNear = smoothstep(1.2, 4.5, dist);
  let intensity = (core * 2.2 + glow + star) * pulse * nightGlow * fadeNear * (1.0 - smoothstep(0.75, 1.0, r));
  let col = colPulse.rgb * intensity;
  return vec4f(col, 0.0);
}
`, [bottleLib]);

const beamFragment = wgslFn(/* wgsl */`
fn beamFragment(wp: vec3f, bInfo: vec2f, cam: vec3f, time: f32, nightGlow: f32, clip: f32) -> vec4f {
  if (bottleOutside(wp, clip) || nightGlow <= 0.04) { discard; }
  // bInfo.x = 0 at lantern tip -> 1 at far cone end; bInfo.y = radial rim falloff
  let along = bInfo.x;
  let axial = smoothstep(0.0, 0.07, along) * pow(max(1.0 - along, 0.0), 1.65);
  let nrm = normalize(cross(dpdx(wp), dpdy(wp)));
  let V = normalize(cam - wp);
  let softEdge = pow(abs(dot(nrm, V)), 1.45);
  let shimmer = 0.92 + 0.08 * sin(time * 1.9 + along * 5.0);
  let strength = axial * softEdge * shimmer * nightGlow * 0.34;
  let col = vec3f(1.25, 0.88, 0.42) * strength;
  return vec4f(col, 0.0);
}
`, [bottleLib]);

function buildBeaconConeGeometry(length = 145, rStart = 0.65, rEnd = 16.5, segs = 20) {
  const pos = [];
  const info = [];
  const idx = [];
  const rings = 10;
  // Twin opposing beams rotating around the pagoda lantern hall (+Z and -Z)
  for (const dir of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= rings; i++) {
      const f = i / rings;
      const z = dir * (1.1 + f * length);
      const yDrop = -f * length * 0.19; // gentle downward sweep toward harbour & sea
      const r = rStart + (rEnd - rStart) * Math.pow(f, 0.92);
      for (let j = 0; j <= segs; j++) {
        const a = (j / segs) * Math.PI * 2;
        pos.push(Math.cos(a) * r, Math.sin(a) * r + yDrop, z);
        info.push(f, 1.0);
      }
    }
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < segs; j++) {
        const a = base + i * (segs + 1) + j;
        const b = a + segs + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aBeam', new THREE.Float32BufferAttribute(info, 2));
  g.setIndex(idx);
  return g;
}

export function buildHarborLights(staticLights = []) {
  // Static harbor lights: quay lamp posts, breakwater red beacon, channel green buoy, pagoda lantern, drum tower
  const pagodaY = LIGHTHOUSE.top ?? 59;
  const fixed = [
    // Watch-Pagoda brass beacon lantern (望云古塔航标主灯)
    { x: LIGHTHOUSE.x, y: pagodaY, z: LIGHTHOUSE.z, r: 1.55, g: 1.08, b: 0.48, size: 7.4, water: 2.3, phase: 0.2 },
    // Breakwater tip hexagonal stone channel beacon — ruby-red harbour entrance beacon (防波堤红航标灯)
    { x: -272, y: 6.1, z: 38, r: 1.85, g: 0.24, b: 0.14, size: 4.8, water: 1.9, phase: 51.0 },
    // East harbour mouth starboard green channel marker buoy (航道绿航标灯)
    { x: -116, y: 2.3, z: 12, r: 0.18, g: 1.65, b: 0.72, size: 3.8, water: 1.5, phase: 52.3 },
    // Waterside Drum Tower glowing eaves (鼓楼暖灯)
    { x: -209.5, y: 24.5, z: -95, r: 1.35, g: 0.82, b: 0.34, size: 5.2, water: 1.0, phase: 1.9 },
    ...staticLights,
  ];

  // Instanced halo billboard mesh (up to 48 halos: fixed lights + boat mastheads + red/green sidelights)
  const MAX_HALOS = 48;
  const posSizeArr = new Float32Array(MAX_HALOS * 4);
  const colPulseArr = new Float32Array(MAX_HALOS * 4);
  const posSizeAttr = new THREE.InstancedBufferAttribute(posSizeArr, 4);
  const colPulseAttr = new THREE.InstancedBufferAttribute(colPulseArr, 4);
  posSizeAttr.setUsage(THREE.DynamicDrawUsage);
  colPulseAttr.setUsage(THREE.DynamicDrawUsage);

  const quad = new THREE.PlaneGeometry(1, 1);
  const haloGeo = new THREE.InstancedBufferGeometry();
  haloGeo.setIndex(quad.index);
  haloGeo.setAttribute('position', quad.attributes.position);
  haloGeo.setAttribute('aPosSize', posSizeAttr);
  haloGeo.setAttribute('aColPulse', colPulseAttr);
  haloGeo.instanceCount = MAX_HALOS;

  const haloMat = new THREE.NodeMaterial();
  haloMat.transparent = true;
  haloMat.depthWrite = false;
  haloMat.side = THREE.DoubleSide;
  haloMat.blending = THREE.CustomBlending;
  haloMat.blendSrc = THREE.OneFactor;
  haloMat.blendDst = THREE.OneFactor;
  haloMat.blendSrcAlpha = THREE.ZeroFactor;
  haloMat.blendDstAlpha = THREE.OneFactor;

  const corner = attribute('position', 'vec3');
  const aPosSize = attribute('aPosSize', 'vec4');
  const aColPulse = attribute('aColPulse', 'vec4');
  haloMat.vertexNode = haloVertex({
    corner,
    posSize: aPosSize,
    colPulse: aColPulse,
    time: U.time,
    nightGlow: U.nightGlow,
    view: cameraViewMatrix,
    proj: cameraProjectionMatrix,
  });
  haloMat.fragmentNode = haloFragment({
    corner: varying(corner, 'vHCorner'),
    posSize: varying(aPosSize, 'vHPosSize'),
    colPulse: varying(aColPulse, 'vHColPulse'),
    cam: U.camPos,
    time: U.time,
    nightGlow: U.nightGlow,
    clip: U.clip,
  });

  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.frustumCulled = false;
  haloMesh.renderOrder = 24;

  // Rotating volumetric Watch-Pagoda beacon cone
  const beamGeo = buildBeaconConeGeometry(155, 0.75, 17.5, 20);
  const beamMat = new THREE.NodeMaterial();
  beamMat.transparent = true;
  beamMat.depthWrite = false;
  beamMat.side = THREE.DoubleSide;
  beamMat.blending = THREE.CustomBlending;
  beamMat.blendSrc = THREE.OneFactor;
  beamMat.blendDst = THREE.OneFactor;
  beamMat.blendSrcAlpha = THREE.ZeroFactor;
  beamMat.blendDstAlpha = THREE.OneFactor;
  beamMat.fragmentNode = beamFragment({
    wp: positionWorld,
    bInfo: varying(attribute('aBeam', 'vec2'), 'vBeam'),
    cam: U.camPos,
    time: U.time,
    nightGlow: U.nightGlow,
    clip: U.clip,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(LIGHTHOUSE.x, pagodaY, LIGHTHOUSE.z);
  beamMesh.frustumCulled = false;
  beamMesh.renderOrder = 23;

  // 32x2 HalfFloat DataTexture passed to the ocean surface shader for live shimmering water reflections
  const texData = new Uint16Array(MAX_HARBOR_LIGHTS * 2 * 4);
  const lightTex = new THREE.DataTexture(texData, MAX_HARBOR_LIGHTS, 2, THREE.RGBAFormat, THREE.HalfFloatType);
  lightTex.minFilter = THREE.NearestFilter;
  lightTex.magFilter = THREE.NearestFilter;
  lightTex.generateMipmaps = false;
  lightTex.needsUpdate = true;

  const countUniform = uniform(0);
  const toHalf = THREE.DataUtils.toHalfFloat;

  const setTexLight = (idx, x, y, z, strength, r, g, b, phase) => {
    const o0 = idx * 4;
    texData[o0] = toHalf(x);
    texData[o0 + 1] = toHalf(y);
    texData[o0 + 2] = toHalf(z);
    texData[o0 + 3] = toHalf(strength);
    const o1 = (MAX_HARBOR_LIGHTS + idx) * 4;
    texData[o1] = toHalf(r);
    texData[o1 + 1] = toHalf(g);
    texData[o1 + 2] = toHalf(b);
    texData[o1 + 3] = toHalf(phase);
  };

  const group = new THREE.Group();
  group.add(haloMesh, beamMesh);

  const update = (t, boats) => {
    // Rotate Watch-Pagoda beacon smoothly across the bay & fishing harbour
    beamMesh.rotation.y = t * 0.48 + 0.7;
    beamMesh.visible = U.nightGlow.value > 0.05;
    beamMesh.updateMatrixWorld();

    let hIdx = 0;
    let wIdx = 0;

    const pushHalo = (x, y, z, size, r, g, b, phase) => {
      if (hIdx >= MAX_HALOS) return;
      const o = hIdx * 4;
      posSizeArr[o] = x;
      posSizeArr[o + 1] = y;
      posSizeArr[o + 2] = z;
      posSizeArr[o + 3] = size;
      colPulseArr[o] = r;
      colPulseArr[o + 1] = g;
      colPulseArr[o + 2] = b;
      colPulseArr[o + 3] = phase;
      hIdx++;
    };

    // 1. Live moving & bobbing fishing boats (halos for all; prioritize bright masthead lanterns in water reflections)
    const boatLights = boats?.lights || [];
    for (let i = 0; i < boatLights.length; i++) {
      const L = boatLights[i];
      if (!L.active) continue;
      pushHalo(L.x, L.y, L.z, L.size, L.r, L.g, L.b, L.phase);
      if (L.water >= 0.6 && wIdx < MAX_HARBOR_LIGHTS) {
        setTexLight(wIdx++, L.x, L.y, L.z, L.water, L.r, L.g, L.b, L.phase);
      }
    }

    // 2. Fixed harbour beacons, Paifang lanterns, quay palace lamps, Watch-Pagoda lantern & Drum Tower
    for (let i = 0; i < fixed.length; i++) {
      const L = fixed[i];
      pushHalo(L.x, L.y, L.z, L.size, L.r, L.g, L.b, L.phase);
      if (L.water > 0.01 && wIdx < MAX_HARBOR_LIGHTS) {
        setTexLight(wIdx++, L.x, L.y, L.z, L.water, L.r, L.g, L.b, L.phase);
      }
    }

    // 3. Remaining dim boat nav sidelights into any leftover water reflection slots
    for (let i = 0; i < boatLights.length && wIdx < MAX_HARBOR_LIGHTS; i++) {
      const L = boatLights[i];
      if (L.active && L.water > 0.01 && L.water < 0.6) {
        setTexLight(wIdx++, L.x, L.y, L.z, L.water, L.r, L.g, L.b, L.phase);
      }
    }

    // Clear unused halo instances
    for (let i = hIdx; i < MAX_HALOS; i++) {
      posSizeArr[i * 4 + 3] = 0;
    }
    posSizeAttr.needsUpdate = true;
    colPulseAttr.needsUpdate = true;

    countUniform.value = wIdx;
    lightTex.needsUpdate = true;
  };

  return { group, texture: lightTex, countUniform, update };
}
