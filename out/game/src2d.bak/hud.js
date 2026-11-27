// hud.js — the flight HUD drawn over the world: alt / speed / heading readouts,
// throttle & fuel & damage bars, stall warning, mission card with the event log.

import { CONFIG } from './config.js';
import { PALETTE } from './palette.js';
import { headingDeg } from './plane.js';
import { MISSIONS } from './missions.js';

const FONT = 'Georgia, "Times New Roman", serif';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, align = 'left') {
  ctx.font = `${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

export function drawHUD(ctx, state, strips) {
  const p = state.plane;
  const W = CONFIG.width;

  // --- compass ribbon (heading) ---
  const hdg = headingDeg(p.yaw);
  ctx.save();
  panel(ctx, W / 2 - 150, 16, 300, 44);
  ctx.beginPath();
  ctx.rect(W / 2 - 146, 16, 292, 44);
  ctx.clip();
  for (let d = -60; d <= 60; d += 10) {
    const deg = (hdg + d + 360) % 360;
    const x = W / 2 + d * 4.4;
    const major = deg % 30 === 0;
    ctx.strokeStyle = PALETTE.hudAmberDim;
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x, 44); ctx.lineTo(x, major ? 30 : 37);
    ctx.stroke();
    if (major) {
      const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
      label(ctx, names[deg] ?? String(deg), x, 26, 13, PALETTE.hudAmber, 'center');
    }
  }
  ctx.restore();
  // lubber line + digital readout
  ctx.strokeStyle = PALETTE.hudGreen;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W / 2, 18); ctx.lineTo(W / 2, 48); ctx.stroke();
  label(ctx, `${Math.round(hdg).toString().padStart(3, '0')}°`, W / 2, 76, 17, PALETTE.hudAmber, 'center');

  // --- left: airspeed + throttle ---
  panel(ctx, 18, 16, 190, 96);
  label(ctx, 'AIR SPD', 30, 38, 13, PALETTE.hudAmberDim);
  label(ctx, `${Math.round(p.speed * 2.2)}`, 30, 66, 26, PALETTE.hudGreen);
  label(ctx, 'kts', 108, 66, 13, PALETTE.hudAmberDim);
  // throttle bar
  label(ctx, 'THR', 30, 92, 12, PALETTE.hudAmberDim);
  ctx.fillStyle = 'rgba(255,201,122,0.15)';
  ctx.fillRect(62, 80, 110, 12);
  ctx.fillStyle = p.throttle > 0.85 ? PALETTE.hudRed : PALETTE.hudAmber;
  ctx.fillRect(62, 80, 110 * p.throttle, 12);
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.strokeRect(62, 80, 110, 12);

  // --- right: altitude + vertical speed ---
  const agl = Math.round(p.y);
  panel(ctx, W - 208, 16, 190, 96);
  label(ctx, 'ALT', W - 196, 38, 13, PALETTE.hudAmberDim);
  label(ctx, `${agl}`, W - 196, 66, 26, PALETTE.hudGreen);
  label(ctx, 'ft', W - 110, 66, 13, PALETTE.hudAmberDim);
  label(ctx, `V/S ${p.verticalSpeed >= 0 ? '+' : ''}${Math.round(p.verticalSpeed * 8)}`, W - 196, 90, 13,
    p.verticalSpeed < -12 ? PALETTE.hudRed : PALETTE.hudAmber);

  // --- fuel & damage bars (left, under speed) ---
  panel(ctx, 18, 122, 190, 74);
  label(ctx, 'FUEL', 30, 144, 12, PALETTE.hudAmberDim);
  ctx.fillStyle = 'rgba(255,201,122,0.15)';
  ctx.fillRect(70, 132, 126, 12);
  ctx.fillStyle = p.fuel < 25 ? PALETTE.hudRed : PALETTE.hudAmber;
  ctx.fillRect(70, 132, 126 * (p.fuel / CONFIG.fuelMax), 12);
  ctx.strokeRect(70, 132, 126, 12);
  label(ctx, 'HULL', 30, 174, 12, PALETTE.hudAmberDim);
  ctx.fillStyle = 'rgba(255,201,122,0.15)';
  ctx.fillRect(70, 162, 126, 12);
  ctx.fillStyle = p.damage > 60 ? PALETTE.hudRed : p.damage > 25 ? PALETTE.gold : PALETTE.hudGreen;
  ctx.fillRect(70, 162, 126 * (1 - p.damage / CONFIG.damageMax), 12);
  ctx.strokeRect(70, 162, 126, 12);

  // --- stall & warnings ---
  if (!p.onGround && p.speed < CONFIG.stallSpeed + 8 && p.alive) {
    const blink = Math.sin(state.t * 10) > 0;
    if (blink) {
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillStyle = PALETTE.hudRed;
      ctx.textAlign = 'center';
      ctx.fillText('STALL', W / 2, 130);
    }
  }
  if (p.fuel < 20) {
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = PALETTE.hudRed;
    ctx.textAlign = 'center';
    ctx.fillText('LOW FUEL', W / 2, 152);
  }

  // --- mission card (right side) ---
  const m = MISSIONS[Math.min(state.currentMission, MISSIONS.length - 1)];
  panel(ctx, W - 268, 208, 250, 128);
  label(ctx, `${state.currentMission + 1} · ${m.name}`, W - 256, 232, 16, PALETTE.gold);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = PALETTE.textWarm;
  ctx.textAlign = 'left';
  wrapText(ctx, m.blurb, W - 256, 252, 230, 16);
  label(ctx, `SCORE ${state.score}`, W - 256, 322, 15, PALETTE.hudAmber);

  // --- event log (bottom left) ---
  panel(ctx, 18, CONFIG.height - 118, 340, 100);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = PALETTE.textWarm;
  ctx.textAlign = 'left';
  state.log.forEach((line, i) => {
    ctx.globalAlpha = 0.4 + 0.6 * (i / Math.max(1, state.log.length - 1));
    ctx.fillText(line, 30, CONFIG.height - 96 + i * 20);
  });
  ctx.globalAlpha = 1;
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW) { ctx.fillText(line, x, yy); line = w; yy += lh; }
    else line = test;
  }
  ctx.fillText(line, x, yy);
}
