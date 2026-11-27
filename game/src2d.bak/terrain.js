// terrain.js — the hand-painted valley: deterministic value-noise heightfield plus
// land-use zones (fields, forests, towns, water). Draws itself in far-to-near strips.

import { CONFIG } from './config.js';
import { PALETTE, fogged } from './palette.js';

// --- deterministic noise -------------------------------------------------
function hash2(ix, iz, seed) {
  let h = (ix * 374761393 + iz * 668265263 + seed * 1442695040) | 0;
  h = (h ^ (h >> 13)) | 0;
  h = Math.imul(h, 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
function smooth(t) { return t * t * (3 - 2 * t); }
function valueNoise(x, z, seed) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = smooth(x - ix), fz = smooth(z - iz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
}

export class Terrain {
  constructor(seed = CONFIG.worldSeed) {
    this.seed = seed;
    this.airstrips = []; // filled by airstrips.js and folded into height
  }

  // valley profile: rolling hills that rise toward the map edges
  height(x, z) {
    const s = this.seed;
    let h = 0;
    h += valueNoise(x * 0.0016, z * 0.0016, s) * 210;          // broad hills
    h += valueNoise(x * 0.006, z * 0.006, s + 7) * 60;         // rolling
    h += valueNoise(x * 0.02, z * 0.02, s + 13) * 9;           // texture
    const edge = Math.max(0, (Math.abs(x) - 900) / 1400);      // valley walls
    h += edge * edge * 420;
    return h;
  }

  // land use: 0 field, 1 forest, 2 town, 3 water, 4 rock — with patchwork variation
  zone(x, z) {
    const f = valueNoise(x * 0.004 + 40, z * 0.004 + 40, this.seed + 31);
    const w = valueNoise(x * 0.0025 + 90, z * 0.0025 + 90, this.seed + 57);
    const h = this.height(x, z);
    if (w > 0.78 && h < 90) return 3;                 // lakes in low ground
    if (f > 0.55 && h < 260) return 1;                // forests
    if (f < 0.2 && h < 160) return 2;                 // towns in the valleys
    if (h > 240) return 4;
    return 0;
  }

  // farm-patch tint: deterministic per ~60-unit patch, applied over the base color
  patch(x, z) {
    const px = Math.floor(x / 60), pz = Math.floor(z / 60);
    return hash2(px, pz, this.seed + 71);
  }

  // flat carving for runways: blend terrain toward strip height near an airstrip
  settle(x, z) {
    let h = this.height(x, z);
    for (const s of this.airstrips) {
      const dx = x - s.x, dz = z - s.z;
      const along = Math.abs(dx * Math.cos(s.yaw) + dz * Math.sin(s.yaw));
      const across = Math.abs(-dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw));
      if (along < s.length / 2 + 120 && across < 140) {
        const t = Math.max(0, 1 - Math.max(along / (s.length / 2 + 120), across / 140));
        h = h * (1 - t) + s.height * t;
      }
    }
    return h;
  }

  colorAt(x, z, zone, h) {
    if (zone === 3) return PALETTE.water;
    if (zone === 4) return h > 300 ? PALETTE.hillHigh : PALETTE.hill;
    if (zone === 1) return valueNoise(x * 0.03, z * 0.03, 5) > 0.5 ? PALETTE.forest : PALETTE.forestDark;
    if (zone === 2) return PALETTE.town;
    const n = valueNoise(x * 0.02, z * 0.02, 11);
    return n > 0.6 ? PALETTE.fieldB : n > 0.3 ? PALETTE.fieldA : PALETTE.fieldC;
  }
}

// draws terrain strips far -> near, plus glowing lantern clusters and tree silhouettes.
export function drawTerrain(ctx, terrain, cam, project, far, near) {
  const step = CONFIG.terrainStep;
  const cols = CONFIG.terrainCols;
  const halfW = CONFIG.terrainHalfWidth;
  // clamp projector: pull points that fall behind the camera forward so quads
  // stay whole instead of being skipped (they hug the screen bottom = ground).
  const f = { x: Math.sin(cam.yaw ?? 0), z: -Math.cos(cam.yaw ?? 0) };
  const r = { x: -f.z, z: f.x };   // right vector
  // sample rows by FORWARD DISTANCE from the camera (not absolute z), so the
  // terrain always fills the view no matter which way the pilot faces.
  const fwdAt = (wx, wz) => (wx - cam.x) * f.x + (wz - cam.z) * f.z;

  for (let d = far; d > near; d -= step) {
    const nd = Math.max(near, d - step);
    // rows widen with distance so near rows always flank the far row: no gaps
    const widen = (df) => 0.25 + (df / far) * 1.55;
    const row = [], nrow = [], rowZ = [], nrowZ = [];
    for (let i = 0; i <= cols; i++) {
      const lat = (i / cols - 0.5) * 2 * halfW * widen(d);
      const wx = cam.x + f.x * d + r.x * lat;
      const wz = cam.z + f.z * d + r.z * lat;
      row.push([wx, terrain.settle(wx, wz)]);
      rowZ.push(wz);
      const nlat = (i / cols - 0.5) * 2 * halfW * widen(nd);
      const nx = cam.x + f.x * nd + r.x * nlat;
      const nz = cam.z + f.z * nd + r.z * nlat;
      nrow.push([nx, terrain.settle(nx, nz)]);
      nrowZ.push(nz);
    }
    for (let i = 0; i < cols; i++) {
      const [x1, h1] = row[i], [x2, h2] = row[i + 1];
      const [x3, h3] = nrow[i + 1], [x4, h4] = nrow[i];
      const [wz1, wz2, wz3, wz4] = [rowZ[i], rowZ[i + 1], nrowZ[i + 1], nrowZ[i]];
      // quad centre in world space, for zone/patch/fog lookups
      const wxm = (x1 + x2 + x3 + x4) / 4;
      const wzm = (wz1 + wz2 + wz3 + wz4) / 4;
      const zone = terrain.zone(wxm, wzm);
      const mh = terrain.settle(wxm, wzm);
      let col = terrain.colorAt(wxm, wzm, zone, mh);
      // farm-patch tint: alternate field lightness so the valley reads as patchwork
      if (zone === 0 || zone === 1) {
        const pv = terrain.patch(wxm, wzm);
        col = tint(col, (pv - 0.5) * 0.55);
      }
      // haze: only the far edge fades — mid ground keeps its painted color
      const d = fwdAt(wxm, wzm);
      const fogT = Math.pow(Math.max(0, (d - near)) / (far - near), 3);
      col = mix(col, PALETTE.fog, fogT * 0.85);
      const quad = [
        project(x1, h1, wz1), project(x2, h2, wz2),
        project(x3, h3, wz3), project(x4, h4, wz4),
      ];
      if (quad.some((q) => !q)) continue;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(quad[0][0], quad[0][1]); ctx.lineTo(quad[1][0], quad[1][1]);
      ctx.lineTo(quad[2][0], quad[2][1]); ctx.lineTo(quad[3][0], quad[3][1]);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// parse '#rrggbb' OR 'rgb(r,g,b)' into [r,g,b]
function parseColor(c) {
  if (c.startsWith('#')) {
    const a = parseInt(c.slice(1), 16);
    return [(a >> 16) & 255, (a >> 8) & 255, a & 255];
  }
  const m = c.match(/rgb\((\d+),(\d+),(\d+)\)/);
  return m ? [+m[1], +m[2], +m[3]] : [0, 0, 0];
}

// lighten/darken a color by amt (-0.5..0.5): negative darkens
function tint(c, amt) {
  const [r0, g0, b0] = parseColor(c);
  const r = Math.max(0, Math.min(255, Math.round(r0 * (1 + amt))));
  const g = Math.max(0, Math.min(255, Math.round(g0 * (1 + amt))));
  const b = Math.max(0, Math.min(255, Math.round(b0 * (1 + amt))));
  return `rgb(${r},${g},${b})`;
}

// blend two colors by t (0..1)
function mix(c1, c2, t) {
  const a = parseColor(c1), b = parseColor(c2);
  const r = Math.round(a[0] * (1 - t) + b[0] * t);
  const g = Math.round(a[1] * (1 - t) + b[1] * t);
  const bl = Math.round(a[2] * (1 - t) + b[2] * t);
  return `rgb(${r},${g},${bl})`;
}

// lantern clusters in town zones: a scatter of warm glowing dots, deterministic per cell.
// Scans cells in a square around the camera, keeping only those ahead of it.
export function drawLanterns(ctx, terrain, cam, project, t) {
  const step = 60;
  const far = Math.min(cam.drawFar ?? 900, 900);
  const yaw = cam.yaw ?? 0;
  const f = { x: Math.sin(yaw), z: -Math.cos(yaw) };
  for (let gz = Math.floor((cam.z - far) / step) * step; gz <= cam.z + far; gz += step) {
    for (let gx = Math.floor((cam.x - far) / step) * step; gx <= cam.x + far; gx += step) {
      const dx = gx - cam.x, dz = gz - cam.z;
      if (dx * f.x + dz * f.z < 160 || dx * dx + dz * dz > far * far) continue;  // ahead, never hugs the lens
      const r = hash2(gx, gz, terrain.seed + 99);
      if (terrain.zone(gx, gz) !== 2 || r > CONFIG.lanternChance) continue;
      for (let k = 0; k < 4; k++) {
        const lx = gx + hash2(gx + k, gz, 3) * step;
        const lz = gz + hash2(gx, gz + k, 4) * step;
        const lh = terrain.settle(lx, lz) + 6 + hash2(gx + k, gz + k, 5) * 14;
        const p = project(lx, lh, lz);
        if (!p) continue;
        const flicker = 0.75 + 0.25 * Math.sin(t * 3 + k * 2.4 + gx);
        const sz = Math.max(1, Math.min(2.5, p[2] * 8));   // small warm dots, never blobs
        if (!isFinite(sz)) continue;
        const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], sz * 3.2);
        g.addColorStop(0, PALETTE.lanternHot);
        g.addColorStop(0.35, PALETTE.lantern);
        g.addColorStop(1, 'rgba(255,184,92,0)');
        ctx.globalAlpha = flicker;
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p[0], p[1], sz * 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }
}
