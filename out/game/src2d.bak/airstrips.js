// airstrips.js — lantern-lit grass strips where mail is delivered. Landing
// inside the flare = delivery complete. Each strip carves flat ground.

import { CONFIG } from './config.js';
import { PALETTE } from './palette.js';

// set each frame by main.js: the camera position + forward vector
export let camFwdRef = { x: 0, z: 0, fx: 0, fz: -1 };
export function setStripCamRef(x, z, yaw) {
  camFwdRef = { x, z, fx: Math.sin(yaw), fz: -Math.cos(yaw) };
}

export function makeAirstrips(terrain) {
  const strips = [
    { x: 120, z: -300, yaw: 0.1, length: 520, name: 'Lantern Field' },
    { x: -700, z: -1500, yaw: -0.5, length: 480, name: 'Amberwood Airdrome' },
    { x: 640, z: -2400, yaw: 0.35, length: 500, name: 'Vesper Post' },
  ];
  for (const s of strips) {
    s.height = terrain.height(s.x, s.z);
    terrain.airstrips.push(s);
  }
  return strips;
}

export function nearestStrip(strips, plane) {
  let best = null, bd = Infinity;
  for (const s of strips) {
    const d = Math.hypot(plane.x - s.x, plane.z - s.z);
    if (d < bd) { bd = d; best = s; }
  }
  return { strip: best, dist: bd };
}

export function drawAirstrip(ctx, project, s, terrain, t) {
  // skip strips behind or hugging the camera: their projection spans wildly
  const dx = s.x - camFwdRef.x, dz = s.z - camFwdRef.z;
  if (dx * camFwdRef.fx + dz * camFwdRef.fz < 120) return;
  // runway rectangle, sampled at both ends to sit on the settled ground
  const c = Math.cos(s.yaw), si = Math.sin(s.yaw);
  const half = 60;
  const corners = [
    [-s.length / 2, -half], [s.length / 2, -half],
    [s.length / 2, half], [-s.length / 2, half],
  ].map(([a, b]) => {
    const wx = s.x + a * c + b * si;
    const wz = s.z + a * si - b * c;
    const p = project(wx, terrain.settle(wx, wz) + 1, wz);
    return p;
  });
  if (corners.some((p) => !p)) return;
  ctx.fillStyle = PALETTE.runway;
  ctx.beginPath();
  ctx.moveTo(corners[0][0], corners[0][1]);
  for (let i = 1; i < 4; i++) ctx.lineTo(corners[i][0], corners[i][1]);
  ctx.closePath();
  ctx.fill();

  // centreline dashes
  ctx.strokeStyle = PALETTE.runwayLine;
  for (let a = -s.length / 2 + 30; a < s.length / 2 - 20; a += 60) {
    const wx1 = s.x + a * c, wz1 = s.z + a * si;
    const wx2 = s.x + (a + 26) * c, wz2 = s.z + (a + 26) * si;
    const p1 = project(wx1, terrain.settle(wx1, wz1) + 2, wz1);
    const p2 = project(wx2, terrain.settle(wx2, wz2) + 2, wz2);
    if (!p1 || !p2) continue;
    ctx.lineWidth = Math.max(1, 2 * p1[2]);
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
  }

  // lantern rows flanking the strip — the signature look at dusk
  for (let a = -s.length / 2; a <= s.length / 2; a += 52) {
    for (const side of [-1, 1]) {
      const wx = s.x + a * c + side * (half + 16) * si;
      const wz = s.z + a * si - side * (half + 16) * c;
      const wy = terrain.settle(wx, wz) + 5;
      const p = project(wx, wy, wz);
      if (!p) continue;
      const flicker = 0.7 + 0.3 * Math.sin(t * 4 + a * 0.1 + side * 3);
      const r = Math.max(1.5, Math.min(8, 260 * p[2]));
      if (!isFinite(r)) continue;
      const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r * 2.5);
      g.addColorStop(0, PALETTE.lanternHot);
      g.addColorStop(0.4, PALETTE.lantern);
      g.addColorStop(1, 'rgba(255,184,92,0)');
      ctx.globalAlpha = flicker;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p[0], p[1], r * 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // windsock mast at the approach end
  const wx = s.x + (s.length / 2 + 40) * c, wz = s.z + (s.length / 2 + 40) * si;
  const wy = terrain.settle(wx, wz);
  const pb = project(wx, wy, wz), pt = project(wx, wy + 26, wz);
  if (pb && pt) {
    ctx.strokeStyle = PALETTE.planeStrut;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pb[0], pb[1]); ctx.lineTo(pt[0], pt[1]); ctx.stroke();
    const sway = Math.sin(t * 1.6) * 6;
    ctx.fillStyle = PALETTE.planeBody;
    ctx.beginPath();
    ctx.moveTo(pt[0], pt[1]);
    ctx.lineTo(pt[0] + 22 + sway, pt[1] + 3);
    ctx.lineTo(pt[0] + 18 + sway, pt[1] + 9);
    ctx.closePath();
    ctx.fill();
  }
}
