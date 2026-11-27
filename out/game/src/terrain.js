// terrain.js — seeded low-poly heightfield valley: river, terraces, ridges, snowcaps,
// plus the height query every system (plane, trees, towns, rings) shares.
import * as THREE from '../vendor/three.module.min.js';

function mulberry(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// River path: gentle S-curve down the valley centre; distance from path carves the valley.
function riverCenter(z) {
  return 60 * Math.sin(z * 0.0022) + 40 * Math.sin(z * 0.0007 + 1.7) - 20;
}
function riverHalf(z) { return 34 + 10 * Math.sin(z * 0.003); }

// Shared analytic height. Cheap enough to call per object placement.
// Airfield plateau: the strip sits on a dry bench east of the river at z≈-450.
// A smoothed flatten keeps the pad, apron and approaches on one gentle plane.
const FIELD = { x: 0, z: -450, y: 7.0 };
export function fieldHeight(x, z) {
  // Bilinear falloff: full plateau inside the pad, blending to natural terrain.
  const rx = Math.abs(x - FIELD.x), rz = Math.abs(z - FIELD.z);
  const tx = Math.min(1, Math.max(0, (rx - 90) / 160));
  const tz = Math.min(1, Math.max(0, (rz - 150) / 220));
  const w = tx * tx * (3 - 2 * tx) * tz * tz * (3 - 2 * tz);
  return FIELD.y * (1 - w) + valleyHeight(x, z) * w;
}

export function valleyHeight(x, z, E = 1400) {
  const riverDist = Math.abs(x - riverCenter(z));
  const half = riverHalf(z);
  // Valley cross-section: flat banks, rising walls, ridges near edges.
  const t = Math.min(1, Math.max(0, (riverDist - half) / 620));
  const wall = 150 * (t * t * (3 - 2 * t)) + 8 * Math.sin(x * 0.01 + z * 0.013);
  const ridgeSide = Math.pow(Math.max(0, (Math.abs(x) - 900) / 500), 1.6) * 190;
  const endRise = Math.pow(Math.max(0, (Math.abs(z) - 1300) / 300), 2) * 200;
  const detail = 6 * Math.sin(x * 0.02 + 3.1) * Math.cos(z * 0.017) + 3.5 * Math.sin(x * 0.043) * Math.sin(z * 0.05 + 1);
  const riverCarve = -10 * Math.exp(-Math.pow((riverDist - half * 0.2) / (half * 0.9), 2));
  let h = wall + ridgeSide + endRise + detail + riverCarve;
  // Flatten terraces + aires on gentle slopes near known spots.
  return h;
}

export function buildTerrain() {
  const E = 1400, EZ = 1600, N = 110, NZ = 126;
  const geo = new THREE.PlaneGeometry(2 * E, 2 * EZ, N, NZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const rnd = mulberry(20261127);
  const col = new THREE.Color();
  const PALC = { water: 0x2a6a8f, sand: 0xc7ab7e, grass: 0x5e8f5a, grassDark: 0x4a7748, field: 0xa8b060, fieldAlt: 0xc2a55e, rock: 0x8b8078, rockHigh: 0xa89a90, snow: 0xefe9e4 };
  const heights = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let h = fieldHeight(x, z);
    // Terraces: stepped fields on the west-facing slope band.
    if (x < -300 && x > -760 && z > 550 && h > 12 && h < 90) h = Math.floor(h / 9) * 9 + 1.5;
    heights[i] = h;
    pos.setY(i, h);
    // Colour by height + slope + river proximity.
    const riverDist = Math.abs(x - riverCenter(z));
    const half = riverHalf(z);
    if (h < -1.5) col.setHex(PALC.water);
    else if (riverDist < half + 6) col.setHex(PALC.sand);
    else if (h > 210) col.setHex(PALC.snow);
    else if (h > 130) col.setHex(rnd() < 0.5 ? PALC.rockHigh : PALC.rock);
    else if (h > 60) col.setHex(rnd() < 0.55 ? PALC.grassDark : PALC.grass);
    else col.setHex(rnd() < 0.4 ? PALC.field : (rnd() < 0.5 ? PALC.grass : PALC.fieldAlt));
    // Terraced fields get striped hue shifts.
    if (x < -300 && x > -760 && z > 550 && h > 10 && h < 92 && Math.floor(h / 9) % 2 === 0) col.offsetHSL(0, 0.02, 0.05);
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  mesh.name = 'terrain';

  // Water plane in the river channel.
  const waterGeo = new THREE.PlaneGeometry(2 * E, 2 * EZ, 40, 48);
  waterGeo.rotateX(-Math.PI / 2);
  const wpos = waterGeo.attributes.position;
  for (let i = 0; i < wpos.count; i++) {
    const x = wpos.getX(i), z = wpos.getZ(i);
    wpos.setY(i, -2.4 + 0.35 * Math.sin(x * 0.05 + z * 0.04));
  }
  const water = new THREE.Mesh(waterGeo, new THREE.MeshLambertMaterial({ color: 0x2f6f96, transparent: true, opacity: 0.88, flatShading: true }));
  water.name = 'water';

  return { mesh, water, heightAt: fieldHeight, valleyHeight, riverCenter, riverHalf };
}

// ---- Distant ridge backdrop silhouettes (2 rings of low-poly peaks) ----
export function buildBackdrop() {
  const group = new THREE.Group();
  group.name = 'backdrop';
  const rnd = mulberry(99);
  const make = (dist, height, color, n) => {
    const geo = new THREE.BufferGeometry();
    const verts = [];
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const h0 = height * (0.5 + rnd() * 0.8), h1 = height * (0.5 + rnd() * 0.8);
      const x0 = Math.cos(a0) * dist, z0 = Math.sin(a0) * dist;
      const x1 = Math.cos(a1) * dist, z1 = Math.sin(a1) * dist;
      verts.push(x0, 0, z0, x1, 0, z1, x1, h1, z1);
      verts.push(x0, 0, z0, x1, h1, z1, x0, h0, z0);
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, fog: false }));
    group.add(m);
    return m;
  };
  make(2600, 340, 0x544e7d, 26);
  make(3100, 460, 0x3e3a63, 22);
  return group;
}
