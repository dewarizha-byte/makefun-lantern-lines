// instruments.js — the cockpit panel across the bottom of the screen: lit gauges
// in warm amber glass at dusk. Drawn over everything; purely visual + informative.

import { CONFIG } from './config.js';
import { PALETTE } from './palette.js';

const FONT = 'Georgia, serif';

function dial(ctx, cx, cy, r, value, max, label, color, ticks = 8) {
  ctx.save();
  // glass face
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, 'rgba(60,44,30,0.95)');
  g.addColorStop(1, 'rgba(24,16,14,0.95)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // tick arc
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  for (let i = 0; i <= ticks; i++) {
    const a = a0 + (a1 - a0) * (i / ticks);
    ctx.strokeStyle = PALETTE.hudAmberDim;
    ctx.lineWidth = i % 2 ? 1 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }

  // needle
  const a = a0 + (a1 - a0) * Math.max(0, Math.min(1, value / max));
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(a) * r * 0.15, cy - Math.sin(a) * r * 0.15);
  ctx.lineTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();

  // label
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = PALETTE.hudAmberDim;
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + r * 0.55);
  ctx.restore();
}

export function drawInstruments(ctx, state) {
  const p = state.plane;
  const H = CONFIG.height, W = CONFIG.width;
  const ph = 118;
  const y0 = H - ph;

  // wooden dash
  ctx.fillStyle = 'rgba(30,20,16,0.94)';
  ctx.beginPath();
  ctx.moveTo(0, y0 + 26);
  ctx.quadraticCurveTo(W / 2, y0 - 12, W, y0 + 26);
  ctx.lineTo(W, H); ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(233,193,118,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const cy = y0 + 62;
  const gap = 118;
  const cx0 = W / 2 - gap * 2.2;

  dial(ctx, cx0, cy, 34, p.speed, CONFIG.maxSpeed, 'AIRSPEED', PALETTE.hudGreen);
  dial(ctx, cx0 + gap, cy, 30, p.throttle, 1, 'THROTTLE', PALETTE.hudAmber);
  dial(ctx, cx0 + gap * 2, cy, 34, p.fuel, CONFIG.fuelMax, 'FUEL', p.fuel < 25 ? PALETTE.hudRed : PALETTE.hudAmber);
  dial(ctx, cx0 + gap * 3, cy, 30, 1 - p.damage / CONFIG.damageMax, 1, 'HULL', p.damage > 60 ? PALETTE.hudRed : PALETTE.hudGreen);
  dial(ctx, cx0 + gap * 4, cy, 34, ((p.yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), Math.PI * 2, 'COMPASS', PALETTE.hudAmber, 12);
  dial(ctx, cx0 + gap * 4.5, cy, 26, p.verticalSpeed + 30, 60, 'VARIOMTR', PALETTE.hudGreen, 6);

  // small amber lamp strip: lit when systems alive
  const lamps = [
    { on: p.alive, c: PALETTE.hudGreen, label: 'ENG' },
    { on: p.fuel > 25, c: PALETTE.hudAmber, label: 'FUEL' },
    { on: p.damage < 30, c: PALETTE.hudGreen, label: 'HULL' },
    { on: !p.stalled, c: PALETTE.hudAmber, label: 'LIFT' },
  ];
  lamps.forEach((l, i) => {
    const lx = W / 2 + 160 + i * 58;
    const ly = y0 + 30;
    ctx.globalAlpha = l.on ? 1 : 0.25;
    ctx.fillStyle = l.on ? l.c : '#555';
    ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = PALETTE.hudAmberDim;
    ctx.textAlign = 'center';
    ctx.fillText(l.label, lx, ly + 20);
  });
}
