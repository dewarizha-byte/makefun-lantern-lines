// sky.js — the dusk sky: banded gradient, setting sun, first stars, distant haze.
// Painted once per frame; everything above the terrain horizon line.

import { PALETTE } from './palette.js';

export function drawSky(ctx, w, h, horizonY, t) {
  const g = ctx.createLinearGradient(0, 0, 0, horizonY);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.42, PALETTE.skyMid);
  g.addColorStop(0.72, PALETTE.skyLow);
  g.addColorStop(0.94, PALETTE.horizonWarm);
  g.addColorStop(1, PALETTE.horizonGlow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, horizonY + 1);

  // stars: fixed field, fading toward the horizon, gentle twinkle
  const n = 90;
  for (let i = 0; i < n; i++) {
    const sx = ((i * 9301 + 49297) % 233280) / 233280 * w;
    const sy = ((i * 4177 + 12345) % 233280) / 233280 * horizonY * 0.55;
    const tw = 0.35 + 0.3 * Math.sin(t * 1.7 + i * 2.1);
    ctx.globalAlpha = tw * (1 - sy / (horizonY * 0.6)) * 0.8;
    ctx.fillStyle = PALETTE.stars;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // setting sun sinking into the warm band
  const sunX = w * 0.72;
  const sunY = horizonY - h * 0.05 + Math.sin(t * 0.02) * 4;
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, h * 0.5);
  glow.addColorStop(0, 'rgba(255,210,140,0.55)');
  glow.addColorStop(0.3, 'rgba(240,150,90,0.22)');
  glow.addColorStop(1, 'rgba(240,150,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, horizonY + 1);
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, h * 0.045, 0, Math.PI * 2);
  ctx.fill();

  // a few painted cloud streaks catching the last light
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = '#f2b077';
  for (let i = 0; i < 5; i++) {
    const cy = horizonY * (0.25 + i * 0.13);
    const drift = t * (2 + i);
    const cx = ((i * 700 + drift) % (w + 900)) - 450;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 190 + i * 30, 9 + i * 2, -0.03, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// haze band sitting on the horizon so terrain strips melt into the sky
export function drawHaze(ctx, w, horizonY, strength) {
  const g = ctx.createLinearGradient(0, horizonY - strength, 0, horizonY + strength * 0.3);
  g.addColorStop(0, 'rgba(90,63,99,0)');
  g.addColorStop(1, PALETTE.fog);
  ctx.fillStyle = g;
  ctx.fillRect(0, horizonY - strength, w, strength * 1.3);
}
