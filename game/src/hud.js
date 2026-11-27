// hud.js — dark-glass HUD: banner card, compass strip, mission card, instrument row,
// nav-chart minimap, landmark labels, key hints. One overlay canvas over WebGL.
import { LANDMARKS, CONFIG } from './config.js';
import { nextRing } from './rings.js';

const P = {
  panel: 'rgba(10,14,28,0.78)',
  panelEdge: 'rgba(150,170,220,0.28)',
  text: '#e9edf7',
  dim: '#9aa3bd',
  gold: '#ffc85e',
  warm: '#ffb35c',
  good: '#8fd694',
  warn: '#ff9d5c',
  bad: '#ff6b6b',
  font: '600 13px "Segoe UI", system-ui, sans-serif',
  mono: '11px "Cascadia Mono", "Consolas", monospace',
};

function panel(ctx, x, y, w, h, r = 10) {
  ctx.fillStyle = P.panel;
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function label(ctx, text, x, y, color = P.dim, font = P.mono, align = 'left') {
  ctx.fillStyle = color; ctx.font = font; ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function bar(ctx, x, y, w, h, frac, color, back = 'rgba(255,255,255,0.10)') {
  ctx.fillStyle = back; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, Math.max(2, w * Math.min(1, frac)), h, h / 2); ctx.fill();
}

// Draw the whole HUD. st = game state, fl = flight, cam = camera heading aid, world data.
export function drawHUD(ctx, st, fl, rings, lanternPoints, airstrip, timeSec) {
  const W = CONFIG.width, H = CONFIG.height;
  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  // ---------- Top-left banner card ----------
  panel(ctx, 16, 14, 292, 86, 12);
  label(ctx, 'LANTERN LINES', 30, 40, '#f5efe0', '800 21px "Segoe UI", system-ui, sans-serif');
  label(ctx, 'LANTERN POSTAL SERVICE', 30, 58, P.warm, '600 10px "Segoe UI", letter-spacing 1px');
  label(ctx, `SCORE ${String(st.score).padStart(5, '0')}`, 30, 82, P.text, P.mono);
  label(ctx, `${Math.floor(st.time / 60)}:${String(Math.floor(st.time % 60)).padStart(2, '0')}`, 290, 82, P.dim, P.mono, 'right');

  // ---------- Top-center compass strip ----------
  const e = _euler(fl);
  const hdgDeg = ((e.y * -180 / Math.PI) + 360 + 180) % 360;
  if (!st.cockpitView) {
  const cw = 300, cx0 = W / 2 - cw / 2;
  panel(ctx, cx0, 14, cw, 42, 10);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx0 + 8, 20, cw - 16, 30); ctx.clip();
  for (let d = -60; d <= 60; d += 5) {
    const val = Math.round((hdgDeg + d) / 5) * 5;
    const px = W / 2 + ((val - hdgDeg + 540) % 360 - 180) / 30 * (cw / 2 - 16);
    const major = val % 30 === 0;
    ctx.strokeStyle = major ? 'rgba(240,240,255,0.85)' : 'rgba(240,240,255,0.35)';
    ctx.beginPath(); ctx.moveTo(px, 30); ctx.lineTo(px, major ? 40 : 36); ctx.stroke();
    if (major) {
      const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
      label(ctx, names[val % 360] ?? String((val + 360) % 360), px, 28, P.text, P.mono, 'center');
    }
  }
  // Gold lubber line
  ctx.fillStyle = P.gold;
  ctx.beginPath(); ctx.moveTo(W / 2, 44); ctx.lineTo(W / 2 - 5, 52); ctx.lineTo(W / 2 + 5, 52); ctx.fill();
  label(ctx, `HDG ${String(Math.round(hdgDeg)).padStart(3, '0')}°`, W / 2, 74, P.text, '700 13px "Segoe UI"', 'center');
  ctx.restore();
  }

  // ---------- Top-right mission card ----------
  panel(ctx, W - 308, 14, 292, 96, 12);
  label(ctx, 'SORTIE 01 — BEACON ROUTE', W - 294, 34, P.warm, '700 12px "Segoe UI"');
  const nxt = nextRing(rings);
  const done = st.ringsPassed, total = rings.length;
  label(ctx, `BEACON ${Math.min(done + 1, total)} / ${total}`, W - 294, 54, P.text, '700 14px "Segoe UI"');
  // Ring progress dots
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i < done ? P.gold : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(W - 294 + i * 13, 66, 3.6, 0, 7); ctx.fill();
  }
  let distTxt = '—', distVal = 0;
  if (nxt) {
    distVal = Math.hypot(fl.pos.x - nxt.position.x, fl.pos.z - nxt.position.z);
    distTxt = `${(distVal / 100).toFixed(1)} DM`;
  } else { distTxt = 'STRIP'; distVal = Math.hypot(fl.pos.x - airstrip.center.x, fl.pos.z - airstrip.center.z); }
  label(ctx, `${distTxt} · NEXT WAYPOINT`, W - 294, 90, P.dim, P.mono);
  bar(ctx, W - 110, 84, 90, 7, 1 - distVal / 1400, P.gold);

  // ---------- Bottom instrument row (one dark glass panel) ----------
  const iy = H - 92, iw = W - 32;
  panel(ctx, 16, iy, iw, 78, 14);
  // Throttle
  label(ctx, 'THROTTLE', 34, iy + 22, P.dim, P.mono);
  label(ctx, `${Math.round(fl.throttle * 100)}%`, 150, iy + 22, P.text, P.mono, 'right');
  bar(ctx, 34, iy + 28, 116, 8, fl.throttle, P.warm);
  label(ctx, 'FUEL', 34, iy + 52, P.dim, P.mono);
  label(ctx, `${Math.round(fl.fuel)}%`, 150, iy + 52, fl.fuel < 25 ? P.bad : P.text, P.mono, 'right');
  bar(ctx, 34, iy + 58, 116, 8, fl.fuel / 100, fl.fuel < 25 ? P.bad : P.gold);
  // Airspeed
  ctx.strokeStyle = P.panelEdge; ctx.beginPath(); ctx.moveTo(174, iy + 8); ctx.lineTo(174, iy + 70); ctx.stroke();
  label(ctx, 'AIRSPEED', 190, iy + 22, P.dim, P.mono);
  label(ctx, `${Math.round(fl.speed * 1.9)}`, 190, iy + 48, '#f5efe0', '800 24px "Segoe UI"');
  label(ctx, 'KNOTS', 262, iy + 48, P.dim, P.mono);
  // Attitude indicator (small circle)
  const ax = 320, ay = iy + 40, ar = 26;
  ctx.save();
  ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 7); ctx.clip();
  ctx.fillStyle = '#7fb2d8'; ctx.fillRect(ax - ar, ay - ar, ar * 2, ar * 2);
  ctx.fillStyle = '#8a6a4a';
  ctx.save();
  ctx.translate(ax, ay); ctx.rotate(e.z); ctx.translate(0, e.x * 22);
  ctx.fillRect(-ar * 1.5, 0, ar * 3, ar * 1.5);
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = P.panelEdge; ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(ax - 12, ay); ctx.lineTo(ax + 12, ay); ctx.stroke();
  label(ctx, 'ATTITUDE', ax, iy + 74, P.dim, P.mono, 'center');
  // Altitude
  const alt = Math.max(0, fl.pos.y - _groundAt(fl));
  label(ctx, 'ALTITUDE', 392, iy + 22, P.dim, P.mono);
  label(ctx, `${Math.round(alt * 3.2)}`, 392, iy + 48, '#f5efe0', '800 22px "Segoe UI"');
  label(ctx, 'FEET', 470, iy + 48, P.dim, P.mono);
  // Vario
  const vario = _vario(fl);
  label(ctx, 'Vario', 508, iy + 22, P.dim, P.mono);
  label(ctx, `${vario >= 0 ? '+' : ''}${vario.toFixed(1)}`, 508, iy + 48, vario >= 0 ? P.good : P.warn, '700 18px "Segoe UI"');
  // Airframe
  ctx.strokeStyle = P.panelEdge; ctx.beginPath(); ctx.moveTo(580, iy + 8); ctx.lineTo(580, iy + 70); ctx.stroke();
  label(ctx, 'AIRFRAME', 596, iy + 22, P.dim, P.mono);
  label(ctx, `${Math.round(fl.condition)}%`, 596, iy + 48, fl.condition > 60 ? P.good : fl.condition > 30 ? P.warn : P.bad, '800 20px "Segoe UI"');
  label(ctx, fl.stalled ? 'STALL — LOWER NOSE' : 'MAIL ABOARD · DUSK RUN', 596, iy + 66, fl.stalled ? P.bad : P.dim, P.mono);
  // ---------- Nav-chart minimap ----------
  const mx = W - 268, my = iy + 6, mw = 250, mh = 66;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8); ctx.clip();
  ctx.fillStyle = 'rgba(16,22,44,0.9)'; ctx.fill();
  const mapX = (x) => mx + ((x + CONFIG.extentX) / (2 * CONFIG.extentX)) * mw;
  const mapZ = (z) => my + ((z + CONFIG.extentZ) / (2 * CONFIG.extentZ)) * mh;
  // Route trail
  ctx.strokeStyle = 'rgba(255,200,94,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  rings.forEach((r, i) => i === 0 ? ctx.moveTo(mapX(r.position.x), mapZ(r.position.z)) : ctx.lineTo(mapX(r.position.x), mapZ(r.position.z)));
  ctx.stroke();
  ctx.fillStyle = P.gold;
  for (const r of rings) { ctx.beginPath(); ctx.arc(mapX(r.position.x), mapZ(r.position.z), r.userData.passed ? 1.5 : 2.6, 0, 7); ctx.fill(); }
  // Airstrip
  ctx.fillStyle = '#8fd694';
  ctx.fillRect(mapX(airstrip.center.x) - 3, mapZ(airstrip.center.z) - 1.5, 6, 3);
  // Landmarks ticks
  ctx.fillStyle = 'rgba(200,210,235,0.6)';
  for (const lm of LANDMARKS) ctx.fillRect(mapX(lm.x) - 1, mapZ(lm.z) - 1, 2, 2);
  // Plane
  const px2 = mapX(fl.pos.x), pz2 = mapZ(fl.pos.z);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(px2, pz2 - 5); ctx.lineTo(px2 - 4, pz2 + 4); ctx.lineTo(px2 + 4, pz2 + 4); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = P.panelEdge; ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 8); ctx.stroke();
  label(ctx, 'NAV CHART', mx + 8, my + 14, P.dim, P.mono);
  label(ctx, 'VALLEY POST', mx + mw - 8, my + 14, P.gold, P.mono, 'right');

  // ---------- Key hints line ----------
  if (!st.cockpitView) panel(ctx, W / 2 - 310, iy - 30, 620, 22, 8);
  if (!st.cockpitView) label(ctx, 'W/S PITCH · A/D ROLL · SHIFT/CTRL THROTTLE · C CAMERA · R RESTART', W / 2, iy - 15, P.text, P.mono, 'center');

  // ---------- Cockpit overlay (instruments shot + live C-camera): window frame, ----------
  // windshield, glass HUD tapes, full analog instrument row under the dash.
  if (st.cockpitView) drawCockpitOverlay(ctx, st, fl);

  // ---------- Landmark labels in world space ----------
  drawLandmarkLabels(ctx, fl);

  // ---------- Message toast ----------
  if (st.message && st.messageT > 0) {
    const a = Math.min(1, st.messageT);
    ctx.globalAlpha = a;
    ctx.font = '700 17px "Segoe UI"';
    const tw = ctx.measureText(st.message).width + 44;
    panel(ctx, W / 2 - tw / 2, 120, tw, 34, 9);
    label(ctx, st.message, W / 2, 142, P.gold, '700 16px "Segoe UI"', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawLandmarkLabels(ctx, fl) {
  // Project world points with the same camera; done in main via callback injection.
  for (const item of _labelQueue) {
    const { x, y, name, onScreen } = item;
    if (!onScreen) continue;
    ctx.font = P.mono;
    const w = ctx.measureText(name).width + 16;
    ctx.fillStyle = 'rgba(10,14,28,0.7)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 9, w, 18, 5); ctx.fill();
    label(ctx, name, x, y + 4, '#e8dfc8', P.mono, 'center');
  }
}

// Queue filled by main.js each frame after projecting world positions.
let _labelQueue = [];
export function setLabelQueue(q) { _labelQueue = q; }

// Flight-derived helpers injected by main.js to avoid importing three here.
let _flHelpers = { euler: null, groundAt: () => 0, vario: () => 0 };
export function setHUDHelpers(h) { _flHelpers = h; }
function _euler(fl) { return _flHelpers.euler(fl); }
function _groundAt(fl) { return _flHelpers.groundAt(fl); }
function _vario(fl) { return _flHelpers.vario(fl); }

// ---------- Cockpit overlay ----------
// Full-frame cockpit: painted window frame + A-pillars around a windshield showing
// the dusk valley, HUD speed/altitude tapes projected on the glass, and a full-width
// instrument row below the dash. Matches the dark-glass panel style of the HUD.
function drawCockpitOverlay(ctx, st, fl) {
  const W = CONFIG.width, H = CONFIG.height;
  const e = _euler(fl);
  const alt = Math.max(0, fl.pos.y - _groundAt(fl));
  const knots = Math.round(fl.speed * 1.9);
  const feet = Math.round(alt * 3.2);
  const hdgDeg = ((e.y * -180 / Math.PI) + 360 + 180) % 360;

  const frameFill = '#241a14';
  const frameHi = 'rgba(120,96,70,0.5)';
  const glassEdge = 'rgba(150,170,220,0.22)';

  // Solid frame band: bottom (dash cowl), left/right pillars, top header — leaves an
  // open windshield window onto the valley.
  const winL = 118, winR = W - 118, winT = 96, winB = H - 208;
  ctx.fillStyle = frameFill;
  ctx.fillRect(0, 0, W, winT);                       // header
  ctx.fillRect(0, winB, W, H - winB);                // cowl below window
  ctx.fillRect(0, winT, winL, winB - winT);          // left pillar
  ctx.fillRect(winR, winT, W - winR, winB - winT);   // right pillar
  // Bevel highlight on the window edges + corner braces (biplane style).
  ctx.strokeStyle = frameHi; ctx.lineWidth = 3;
  ctx.strokeRect(winL, winT, winR - winL, winB - winT);
  ctx.fillStyle = 'rgba(16,12,10,0.9)';
  ctx.beginPath(); ctx.roundRect(winL - 6, winT - 6, 26, 26, 4); ctx.fill();
  ctx.beginPath(); ctx.roundRect(winR - 20, winT - 6, 26, 26, 4); ctx.fill();
  ctx.beginPath(); ctx.roundRect(winL - 6, winB - 20, 26, 26, 4); ctx.fill();
  ctx.beginPath(); ctx.roundRect(winR - 20, winB - 20, 26, 26, 4); ctx.fill();
  // Center windscreen divider strut (thin, semi-transparent wire).
  ctx.strokeStyle = 'rgba(20,16,12,0.30)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(W / 2, winT); ctx.lineTo(W / 2, winB); ctx.stroke();

  // ---------- Glass-projected HUD tapes (inside the windshield) ----------
  const glass = 'rgba(12,18,34,0.55)';
  const tick = 'rgba(233,237,247,0.85)';
  // Speed tape (left of glass)
  const sx = winL + 92, sy = winT + 130, sw = 96, sh = 128;
  ctx.fillStyle = glass; ctx.beginPath(); ctx.roundRect(sx - sw / 2, sy - sh / 2, sw, sh, 6); ctx.fill();
  ctx.strokeStyle = glassEdge; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(sx - sw / 2, sy - sh / 2, sw, sh); ctx.clip();
  const kBase = Math.round(knots / 10);
  for (let k = -3; k <= 3; k++) {
    const v = (kBase + k) * 10;
    const py = sy + ((knots - v) / 40) * sh;
    ctx.strokeStyle = tick; ctx.beginPath(); ctx.moveTo(sx - 6, py); ctx.lineTo(sx + 34, py); ctx.stroke();
    label(ctx, String(v), sx - 10, py + 3, tick, '10px "Cascadia Mono", monospace', 'right');
  }
  ctx.restore();
  ctx.fillStyle = P.gold; ctx.font = '800 15px "Segoe UI"'; ctx.textAlign = 'center';
  ctx.fillText(String(knots), sx, sy - sh / 2 - 8);
  label(ctx, 'KT', sx, sy + sh / 2 + 14, P.dim, P.mono, 'center');
  // Altitude tape (right of glass)
  const ax2 = winR - 122;
  ctx.fillStyle = glass; ctx.beginPath(); ctx.roundRect(ax2 - sw / 2, sy - sh / 2, sw, sh, 6); ctx.fill();
  ctx.strokeStyle = glassEdge; ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(ax2 - sw / 2, sy - sh / 2, sw, sh); ctx.clip();
  const aBase = Math.round(feet / 50);
  for (let k = -3; k <= 3; k++) {
    const v = (aBase + k) * 50;
    const py = sy + ((feet - v) / 200) * sh;
    ctx.strokeStyle = tick; ctx.beginPath(); ctx.moveTo(ax2 - 34, py); ctx.lineTo(ax2 + 6, py); ctx.stroke();
    label(ctx, String(v), ax2 + 10, py + 3, tick, '10px "Cascadia Mono", monospace', 'left');
  }
  ctx.restore();
  ctx.fillStyle = P.gold; ctx.font = '800 15px "Segoe UI"'; ctx.textAlign = 'center';
  ctx.fillText(String(feet), ax2, sy - sh / 2 - 8);
  label(ctx, 'FT', ax2, sy + sh / 2 + 14, P.dim, P.mono, 'center');
  // Pitch ladder + flight path marker (center glass)
  ctx.strokeStyle = 'rgba(233,237,247,0.5)'; ctx.lineWidth = 1.5;
  const pcx = W / 2, pcy = (winT + winB) / 2;
  for (let p = -20; p <= 20; p += 10) {
    const py = pcy + p * 2.2 + e.x * 44;
    const half = p === 0 ? 46 : 26;
    ctx.beginPath(); ctx.moveTo(pcx - half, py); ctx.lineTo(pcx - (p === 0 ? 14 : 10), py);
    ctx.moveTo(pcx + (p === 0 ? 14 : 10), py); ctx.lineTo(pcx + half, py); ctx.stroke();
    if (p !== 0) label(ctx, String(Math.abs(p)), pcx + half + 12, py + 3, 'rgba(233,237,247,0.6)', P.mono, 'center');
  }
  ctx.strokeStyle = P.gold; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(pcx, pcy, 7, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pcx - 13, pcy); ctx.lineTo(pcx - 7, pcy);
  ctx.moveTo(pcx + 7, pcy); ctx.lineTo(pcx + 13, pcy); ctx.stroke();
  // Lantern-ring bearing cue projected on glass
  const nxtRing = _flHelpers.nextRing ? _flHelpers.nextRing() : null;
  if (nxtRing) {
    const b = ((Math.atan2(nxtRing.position.x - fl.pos.x, -(nxtRing.position.z - fl.pos.z)) * 180 / Math.PI) - hdgDeg + 540) % 360 - 180;
    const bx = Math.max(winL + 40, Math.min(winR - 40, pcx + b * 3.2));
    ctx.fillStyle = P.gold; ctx.globalAlpha = 0.9;
    ctx.beginPath(); ctx.moveTo(bx, winT + 26); ctx.lineTo(bx - 6, winT + 38); ctx.lineTo(bx + 6, winT + 38); ctx.fill();
    ctx.globalAlpha = 1;
    label(ctx, `${(Math.hypot(nxtRing.position.x - fl.pos.x, nxtRing.position.z - fl.pos.z) / 100).toFixed(1)} DM`, bx, winT + 52, P.gold, P.mono, 'center');
  }

  // ---------- Header plate: identity + fuel/hull (Lantern Postal Service) ----------
  ctx.fillStyle = frameFill; ctx.beginPath(); ctx.roundRect(W / 2 - 250, 14, 500, 68, 10); ctx.fill();
  ctx.strokeStyle = frameHi; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#ffc85e';
  ctx.beginPath(); ctx.roundRect(W / 2 - 234, 26, 46, 20, 4); ctx.fill();
  label(ctx, 'LPS', W / 2 - 211, 40, '#241a14', '800 11px "Segoe UI"', 'center');
  label(ctx, 'LANTERN POSTAL SERVICE', W / 2 - 176, 40, '#f5efe0', '800 15px "Segoe UI"');
  label(ctx, `ROUTE ${st.ringsPassed}/${_flHelpers.ringTotal ?? '?'} · ${String(Math.round(hdgDeg)).padStart(3, '0')}°`, W / 2 - 176, 58, '#9aa3bd', P.mono);
  label(ctx, 'SORTIE 01', W / 2 + 220, 40, '#ffc85e', P.mono, 'right');
  label(ctx, `FUEL ${Math.round(fl.fuel)}%  ·  HULL ${Math.round(fl.condition)}%`, W / 2 + 220, 58, '#e9edf7', P.mono, 'right');

  // ---------- Instrument row on the cowl ----------
  const iy = winB + 16, ih = H - winB - 34;
  ctx.fillStyle = 'rgba(14,16,26,0.92)';
  ctx.beginPath(); ctx.roundRect(24, iy, W - 48, ih, 12); ctx.fill();
  ctx.strokeStyle = glassEdge; ctx.lineWidth = 1.5; ctx.stroke();
  const cy = iy + ih / 2 + 4;
  const gauge = (cx, r, name, drawFace) => {
    ctx.fillStyle = '#10121e';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    drawFace(cx, cy, r);
    ctx.strokeStyle = 'rgba(150,170,220,0.4)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    label(ctx, name, cx, iy + ih - 8, '#9aa3bd', '10px "Cascadia Mono", monospace', 'center');
  };
  const needle = (cx, cyy, r, ang, color = '#e9edf7') => {
    ctx.save(); ctx.translate(cx, cyy); ctx.rotate(ang);
    ctx.strokeStyle = color; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-r * 0.15, 0); ctx.lineTo(r * 0.82, 0); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill();
    ctx.restore();
  };
  const dialTicks = (cx, cyy, r, n, major = 0) => {
    ctx.strokeStyle = 'rgba(233,237,247,0.55)'; ctx.lineWidth = 1;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const inner = i % major === 0 ? r * 0.72 : r * 0.82;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * inner, cyy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * r * 0.9, cyy + Math.sin(a) * r * 0.9); ctx.stroke();
    }
  };
  let gx = 96; const gr = 42;
  // 1) Status panel: FUEL / HULL / TRIM bars
  ctx.fillStyle = 'rgba(16,22,44,0.9)'; ctx.beginPath(); ctx.roundRect(40, iy + 10, 128, ih - 24, 8); ctx.fill();
  ctx.strokeStyle = glassEdge; ctx.stroke();
  const statBar = (yy, txt, frac, col) => {
    label(ctx, txt, 52, yy, '#9aa3bd', P.mono);
    ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.roundRect(52, yy + 4, 100, 7, 3.5); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(52, yy + 4, Math.max(3, 100 * frac), 7, 3.5); ctx.fill();
    label(ctx, `${Math.round(frac * 100)}%`, 158, yy, '#e9edf7', P.mono, 'right');
  };
  statBar(iy + 26, 'FUEL', fl.fuel / 100, fl.fuel < 25 ? P.bad : P.gold);
  statBar(iy + 46, 'HULL', fl.condition / 100, fl.condition > 60 ? P.good : fl.condition > 30 ? P.warn : P.bad);
  statBar(iy + 66, 'TRIM', 0.62, '#9fc4ff');
  // 2) Airspeed analog gauge with needle
  gx = 236;
  gauge(gx, gr, 'AIRSPEED KT', (cx, cyy, r) => {
    dialTicks(cx, cyy, r, 10, 5);
    label(ctx, '0', cx - r * 0.62, cyy + r * 0.68, '#9aa3bd', P.mono, 'center');
    label(ctx, '180', cx + r * 0.62, cyy + r * 0.68, '#9aa3bd', P.mono, 'center');
    needle(cx, cyy, r - 6, (Math.min(knots, 180) / 180) * Math.PI - Math.PI / 2);
  });
  // 3) Attitude indicator ball (sky/ground)
  gx = 340; const ar2 = gr + 6;
  ctx.fillStyle = '#10121e'; ctx.beginPath(); ctx.arc(gx, cy, ar2, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(gx, cy, ar2 - 4, 0, 7); ctx.clip();
  const horizY = cy + e.x * 26;
  ctx.fillStyle = '#6fa8d8'; ctx.fillRect(gx - ar2, horizY - ar2 * 2, ar2 * 2, ar2 * 2);
  ctx.fillStyle = '#8a6a4a';
  ctx.save(); ctx.translate(gx, horizY); ctx.rotate(e.z); ctx.fillRect(-ar2 * 1.5, 0, ar2 * 3, ar2 * 2); ctx.restore();
  ctx.strokeStyle = '#f5efe0'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(gx - ar2 * 0.6, horizY); ctx.lineTo(gx + ar2 * 0.6, horizY); ctx.stroke();
  ctx.fillStyle = '#ffc85e'; ctx.beginPath(); ctx.moveTo(gx, cy - 9); ctx.lineTo(gx - 6, cy + 3); ctx.lineTo(gx + 6, cy + 3); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(150,170,220,0.4)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(gx, cy, ar2, 0, 7); ctx.stroke();
  label(ctx, 'ATTITUDE', gx, iy + ih - 8, '#9aa3bd', '10px "Cascadia Mono", monospace', 'center');
  // 4) Altitude gauge
  gx = 452;
  gauge(gx, gr, 'ALTITUDE FT', (cx, cyy, r) => {
    dialTicks(cx, cyy, r, 10, 5);
    label(ctx, '0', cx - r * 0.62, cyy + r * 0.68, '#9aa3bd', P.mono, 'center');
    label(ctx, '3k', cx + r * 0.62, cyy + r * 0.68, '#9aa3bd', P.mono, 'center');
    needle(cx, cyy, r - 6, (Math.min(feet, 3000) / 3000) * Math.PI - Math.PI / 2);
  });
  // 5) Heading compass dial (gold)
  gx = 568;
  gauge(gx, gr, 'HEADING', (cx, cyy, r) => {
    const names = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
    for (let d = 0; d < 360; d += 15) {
      const a = (d - hdgDeg) * Math.PI / 180 - Math.PI / 2;
      const major = d % 90 === 0;
      ctx.strokeStyle = major ? '#ffc85e' : 'rgba(233,237,247,0.5)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * (major ? 0.68 : 0.8), cyy + Math.sin(a) * r * (major ? 0.68 : 0.8));
      ctx.lineTo(cx + Math.cos(a) * r * 0.88, cyy + Math.sin(a) * r * 0.88); ctx.stroke();
      if (major) label(ctx, names[d % 360] ?? String(d / 10), cx + Math.cos(a) * r * 0.55, cyy + Math.sin(a) * r * 0.55 + 3, '#ffc85e', P.mono, 'center');
    }
    ctx.fillStyle = '#f5efe0'; ctx.beginPath();
    ctx.moveTo(cx, cyy - r * 0.34); ctx.lineTo(cx - 5, cyy + 4); ctx.lineTo(cx + 5, cyy + 4); ctx.fill();
    label(ctx, `${String(Math.round(hdgDeg)).padStart(3, '0')}°`, cx, cyy + r * 0.3, '#f5efe0', '700 10px "Segoe UI"', 'center');
  });
  // 6) Systems checklist panel (OIL PRESS / FUEL FLOW / FLAPS)
  ctx.fillStyle = 'rgba(16,22,44,0.9)'; ctx.beginPath(); ctx.roundRect(636, iy + 10, 190, ih - 24, 8); ctx.fill();
  ctx.strokeStyle = glassEdge; ctx.stroke();
  label(ctx, 'SYSTEMS', 650, iy + 26, '#ffc85e', '700 11px "Segoe UI"');
  const check = (yy, txt, ok, val) => {
    ctx.fillStyle = ok ? '#8fd694' : '#ff9d5c';
    ctx.beginPath(); ctx.roundRect(650, yy - 7, 8, 8, 2); ctx.fill();
    label(ctx, txt, 664, yy, '#e9edf7', P.mono);
    label(ctx, val, 812, yy, '#9aa3bd', P.mono, 'right');
  };
  check(iy + 42, 'OIL PRESS', true, 'NOM');
  check(iy + 60, 'FUEL FLOW', fl.fuel > 10, `${(fl.throttle * 42).toFixed(0)} GPH`);
  check(iy + 78, 'FLAPS', true, 'UP');
  // 7) Right side: mail plate + throttle + nav strip
  ctx.fillStyle = '#ffc85e'; ctx.beginPath(); ctx.roundRect(842, iy + 14, 132, 22, 4); ctx.fill();
  label(ctx, 'LANTERN POSTAL', 908, iy + 29, '#241a14', '800 11px "Segoe UI"', 'center');
  label(ctx, `MAIL ABOARD · SCORE ${String(st.score).padStart(5, '0')}`, 908, iy + 52, '#e9edf7', P.mono, 'center');
  label(ctx, `THROTTLE ${Math.round(fl.throttle * 100)}%`, 908, iy + 68, '#9aa3bd', P.mono, 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.roundRect(850, iy + 74, 116, 7, 3.5); ctx.fill();
  ctx.fillStyle = '#ffb35c'; ctx.beginPath(); ctx.roundRect(850, iy + 74, Math.max(3, 116 * fl.throttle), 7, 3.5); ctx.fill();
  // 8) Small nav chart on the far right (reuse mini-map style)
  const mx = 1000, mw = 230, mh = ih - 24;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, iy + 10, mw, mh, 8); ctx.clip();
  ctx.fillStyle = 'rgba(16,22,44,0.9)'; ctx.fill();
  const mapX = (x) => mx + ((x + CONFIG.extentX) / (2 * CONFIG.extentX)) * mw;
  const mapZ = (z) => iy + 10 + ((z + CONFIG.extentZ) / (2 * CONFIG.extentZ)) * mh;
  ctx.strokeStyle = 'rgba(255,200,94,0.75)'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < (_flHelpers.ringList?.length ?? 0); i++) {
    const r = _flHelpers.ringList[i];
    i === 0 ? ctx.moveTo(mapX(r.position.x), mapZ(r.position.z)) : ctx.lineTo(mapX(r.position.x), mapZ(r.position.z));
  }
  ctx.stroke();
  ctx.fillStyle = P.gold;
  for (const r of _flHelpers.ringList ?? []) { ctx.beginPath(); ctx.arc(mapX(r.position.x), mapZ(r.position.z), r.userData.passed ? 1.5 : 2.6, 0, 7); ctx.fill(); }
  const px3 = mapX(fl.pos.x), pz3 = mapZ(fl.pos.z);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(px3, pz3 - 5); ctx.lineTo(px3 - 4, pz3 + 4); ctx.lineTo(px3 + 4, pz3 + 4); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = glassEdge; ctx.beginPath(); ctx.roundRect(mx, iy + 10, mw, mh, 8); ctx.stroke();
  label(ctx, 'NAV CHART', mx + 8, iy + 24, '#9aa3bd', P.mono);
  label(ctx, 'VALLEY POST', mx + mw - 8, iy + 24, '#ffc85e', P.mono, 'right');
  ctx.textAlign = 'left';
}
