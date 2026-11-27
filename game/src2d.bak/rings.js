// rings.js — glowing delivery rings hanging over the valley. Fly through them
// for mail bonus and mission progress. Rings pulse; passed rings burst.

import { CONFIG } from './config.js';
import { PALETTE } from './palette.js';
import { headingVec } from './plane.js';

export function spawnRingChain(terrain, startPlane, count = CONFIG.ringCountPerMission) {
  const rings = [];
  let x = startPlane.x, z = startPlane.z - 260;
  let yaw = startPlane.yaw;
  let h = startPlane.y;
  for (let i = 0; i < count; i++) {
    yaw += (Math.sin(i * 2.7) + (Math.random() - 0.5)) * 0.3;
    const f = headingVec(yaw);
    const dist = 320 + Math.random() * 160;
    x += f.x * dist; z += f.z * dist;
    const ground = terrain.settle(x, z);
    h = Math.max(ground + 70, Math.min(ground + 240, h + (Math.random() - 0.45) * 120));
    rings.push({ x, y: h, z, yaw, passed: false, t: Math.random() * 6, burst: 0 });
  }
  return rings;
}

export function updateRings(rings, plane, fx, dt) {
  for (const r of rings) {
    r.t += dt;
    if (r.burst > 0) r.burst = Math.max(0, r.burst - dt * 2);
    if (r.passed) continue;
    const dx = plane.x - r.x, dy = plane.y - r.y, dz = plane.z - r.z;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < CONFIG.ringRadius * CONFIG.ringRadius) {
      r.passed = true;
      r.burst = 1;
      fx?.ringPass?.();
    }
  }
}

// draw all rings in view; the NEXT unpassed ring glows brighter with an arrow beacon.
export function drawRings(ctx, project, rings, t) {
  const next = rings.find((r) => !r.passed);
  const sorted = [...rings].sort((a, b) => (project(b.x, b.y, b.z)?.[3] ?? 0) - (project(a.x, a.y, a.z)?.[3] ?? 0));
  for (const r of sorted) {
    const pr = project(r.x, r.y, r.z);
    if (!pr) continue;
    const [sx, sy, sc] = pr;
    if (pr[3] < 70) continue;   // ring hugging the camera: skip, its glow would flood the frame
    const R = CONFIG.ringRadius * sc;
    if (R < 1 || !isFinite(sx) || !isFinite(sy) || !isFinite(R)) continue;
    const isNext = r === next;
    const pulse = 1 + 0.06 * Math.sin(r.t * 3);

    const alpha = r.passed ? 0.18 * r.burst : isNext ? 0.95 : 0.55;
    const col = r.passed ? PALETTE.hudAmberDim : isNext ? PALETTE.lanternHot : PALETTE.lantern;
    const glow = ctx.createRadialGradient(sx, sy, R * 0.6, sx, sy, R * 2.2 * pulse);
    glow.addColorStop(0, 'rgba(255,200,120,0)');
    glow.addColorStop(0.7, `rgba(255,184,92,${0.25 * alpha})`);
    glow.addColorStop(1, 'rgba(255,184,92,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, R * 2.2 * pulse, 0, Math.PI * 2); ctx.fill();

    ctx.globalAlpha = alpha;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1.5, R * 0.08);
    ctx.beginPath();
    // elliptical ring: vertical squash sells perspective
    ctx.ellipse(sx, sy, R, R * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
    // inner hatch marks
    ctx.lineWidth = Math.max(1, R * 0.04);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + r.t * (isNext ? 0.8 : 0.2);
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * R * 0.86, sy + Math.sin(a) * R * 0.3);
      ctx.lineTo(sx + Math.cos(a) * R * 1.02, sy + Math.sin(a) * R * 0.36);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
