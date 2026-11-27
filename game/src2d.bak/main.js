// main.js — boot, the fixed-step loop, screen transitions, and shot staging.
// LANTERN LINES: dusk mail service over a painted valley.

import { CONFIG } from './config.js';
import { PALETTE } from './palette.js';
import { Terrain, drawTerrain, drawLanterns } from './terrain.js';
import { drawSky, drawHaze } from './sky.js';
import { makePlane, drawPlane, headingVec } from './plane.js';
import { stepPlane } from './physics.js';
import { ChaseCamera } from './camera.js';
import { createInput } from './input.js';
import { makeState, resetFlight, pushLog } from './state.js';
import { MISSIONS, startMission, onRingPassed, onDelivery, onSoftLanding } from './missions.js';
import { spawnRingChain, updateRings, drawRings } from './rings.js';
import { makeAirstrips, nearestStrip, drawAirstrip, setStripCamRef } from './airstrips.js';
import { drawHUD } from './hud.js';
import { drawInstruments } from './instruments.js';
import { makeFeedback, updateEffects, drawEffects, burst, showMessage, setFlash } from './effects.js';
import { GameAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;
const ctx = canvas.getContext('2d');

const terrain = new Terrain();
const strips = makeAirstrips(terrain);
const state = makeState();
const cam = new ChaseCamera();
const input = createInput();
const fx = makeFeedback(cam);
const audio = new GameAudio();

let rings = [];
let titleT = 0;
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

function beginFlight() {
  resetFlight(state);
  const m = MISSIONS[0];
  const p = state.plane;
  p.y = terrain.settle(p.x, p.z) + 60;
  p.yaw = Math.PI;                       // face back over the valley
  cam.x = p.x; cam.y = p.y + CONFIG.camUp; cam.z = p.z + CONFIG.camBack; cam.yaw = p.yaw;
  rings = spawnRingChain(terrain, p, m.rings);
  startMission(state, rings, 0);
  audio.resume();
}

function checkDelivery() {
  const p = state.plane;
  if (!p.onGround || p.speed > 30) return;
  const { strip, dist } = nearestStrip(strips, p);
  if (dist < 260) {
    const ringsLeft = rings.filter((r) => !r.passed).length;
    if (ringsLeft === 0 && state.currentMission < MISSIONS.length) {
      onDelivery(state);
      fx.delivery();
      audio.deliveryBells();
      const vs = Math.abs(p.verticalSpeed);
      if (vs < 4) onSoftLanding(state);
      state.currentMission += 1;
      if (state.currentMission >= MISSIONS.length) {
        state.screen = 'crashed';   // reuse the end screen with a victory message
        showMessage('ALL MAIL DELIVERED', `final score ${state.score} — press R to fly again`);
        state.allDone = true;
      } else {
        const m = MISSIONS[state.currentMission];
        rings = spawnRingChain(terrain, p, m.rings);
        startMission(state, rings, state.currentMission);
      }
    } else if (ringsLeft > 0 && !state.warnedStrip) {
      pushLog(state, `Clear the beacons first — ${ringsLeft} to go.`);
      state.warnedStrip = true;
    }
  }
}

function gameOver() {
  state.screen = 'crashed';
  audio.crashSound();
}

function step(dt) {
  state.t += dt;
  const p = state.plane;
  if (state.screen === 'flying') {
    stepPlane(p, input, terrain, dt, {
      ringPass: () => {},   // handled below via updateRings
      touchdown: (vs) => { fx.touchdown(vs); audio.thud(); },
      hardLanding: (vs) => { fx.hardLanding(vs); audio.thud(); },
      scrape: () => fx.scrape(),
      crash: () => { fx.crash(); gameOver(); },
    });
    const before = rings.filter((r) => !r.passed).length;
    updateRings(rings, p, null, dt);
    const after = rings.filter((r) => !r.passed).length;
    if (after < before) {
      const left = after;
      onRingPassed(state, left);
      fx.ringPass();
      audio.chime();
      burst(ctx, (x, y, z) => cam.project(ctx, x, y, z), rings.find((r) => r.passed && r.burst === 1)?.x ?? p.x, p.y, p.z, 14, PALETTE.lanternHot);
    }
    state.warnedStrip = p.speed > 30 ? false : state.warnedStrip;
    checkDelivery();
    if (state.screen === 'flying' && p.fuel <= 0 && !p.onGround) {
      // out of fuel: glide and hope
    }
    cam.follow(p, dt);
  } else {
    titleT += dt;
    if (state.screen === 'crashed') cam.follow(p, dt);
    else {
      // title: slow drifting camera over the valley
      cam.x = 120 + Math.sin(titleT * 0.1) * 80;
      cam.y = 320;
      cam.z = -80 + titleT * 12;
      cam.yaw = 0;
    }
  }
  updateEffects(dt, cam);
  audio.frame(p.throttle, p.speed, dt);
}

function worldRender() {
  const W = CONFIG.width, H = CONFIG.height;
  const project = (x, y, z) => cam.project(ctx, x, y, z);
  const horizonY = cam.horizonY();

  drawSky(ctx, W, H, horizonY, state.t);

  // base ground under the strips: quads whose corners fall behind the camera leave
  // nothing painted down here, so lay a dark valley floor first.
  const gnd = ctx.createLinearGradient(0, horizonY, 0, H);
  gnd.addColorStop(0, PALETTE.fog);
  gnd.addColorStop(0.35, '#5a6349');
  gnd.addColorStop(1, '#44513c');
  ctx.fillStyle = gnd;
  ctx.fillRect(0, horizonY, W, H - horizonY);

  const far = CONFIG.drawDistance;
  drawTerrain(ctx, terrain, { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw }, project, far, 20);
  drawHaze(ctx, W, horizonY, 46);

  // world-space objects far to near
  setStripCamRef(cam.x, cam.z, cam.yaw);
  for (const s of strips) {
    const d = Math.hypot(s.x - cam.x, s.z - cam.z);
    if (d < far) drawAirstrip(ctx, project, s, terrain, state.t);
  }
  drawLanterns(ctx, terrain, { x: cam.x, z: cam.z, drawFar: 900 }, project, state.t);
  drawRings(ctx, project, rings, state.t);

  // the plane: fixed chase-view size, gentle growth with pitch closeness
  const p = state.plane;
  const pp = project(p.x, p.y, p.z);
  if (pp) {
    const [sx, sy] = pp;
    const scale = 1.0;   // chase cam: the hero ship is a constant, well-framed size
    drawPlane(ctx, sx, sy - 26, scale, p.roll, p.pitch, p.propSpin, p.damage);
  }

  // crosshair reticle at the horizon center (subtle)
  ctx.strokeStyle = 'rgba(255,201,122,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 10, horizonY); ctx.lineTo(W / 2 + 10, horizonY);
  ctx.moveTo(W / 2, horizonY - 10); ctx.lineTo(W / 2, horizonY + 10);
  ctx.stroke();
}

function overlayRender() {
  if (state.screen === 'title') drawTitle();
  else {
    drawHUD(ctx, state, strips);
    drawInstruments(ctx, state);
  }
  drawEffects(ctx);
  if (state.screen === 'crashed') drawEnd();
}

function drawTitle() {
  const W = CONFIG.width, H = CONFIG.height;
  ctx.fillStyle = 'rgba(16,10,26,0.35)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.strokeStyle = 'rgba(16,10,26,0.9)';
  ctx.lineWidth = 8;
  ctx.strokeText('LANTERN LINES', W / 2, H * 0.34);
  ctx.fillText('LANTERN LINES', W / 2, H * 0.34);
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillStyle = PALETTE.textWarm;
  ctx.fillText('The Dusk Mail Service of the Vesper Valley — est. 1897', W / 2, H * 0.34 + 44);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.fillText('Arrow keys / WASD — pitch & bank      Shift / Ctrl (or E / Q) — throttle', W / 2, H * 0.62);
  ctx.fillText('Fly the lantern rings, land at the lit strips, deliver the mail.', W / 2, H * 0.62 + 30);
  const blink = Math.sin(titleT * 3) > -0.2;
  if (blink) {
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText('Press ENTER to take the evening post', W / 2, H * 0.78);
  }
}

function drawEnd() {
  const W = CONFIG.width, H = CONFIG.height;
  ctx.fillStyle = 'rgba(16,10,26,0.55)';
  ctx.fillRect(0, H * 0.2, W, H * 0.42);
  ctx.textAlign = 'center';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillStyle = state.allDone ? PALETTE.gold : PALETTE.hudRed;
  ctx.fillText(state.allDone ? 'EVERY LETTER DELIVERED' : 'THE MAIL PLANE IS DOWN', W / 2, H * 0.32);
  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = PALETTE.textWarm;
  ctx.fillText(`Letters delivered: ${state.mailDelivered}    Score: ${state.score}`, W / 2, H * 0.4);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = PALETTE.hudAmber;
  ctx.fillText('Press R to fly the post again', W / 2, H * 0.5);
}

// --- screenshot staging: play the real sim, then compose the frame ---
async function runShot(name) {
  const scene = stageShot(name);
  // runShotScene composes state/rings to a memorable frame using the real renderer
  const { setupShotScene } = await import('./shotScenes.js');
  setupShotScene(name, { state, ringsRef: (r) => { rings = r; window.__rings = r; }, terrain, strips, cam, CONFIG, spawnRingChain, beginFlight });
  window.__dbg = { get rings() { return rings; }, get cam() { return cam; }, get plane() { return state.plane; } };
  let painted = 0;
  function paint() {
    worldRender();
    overlayRender();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last ?? now)) / 1000);
  frame.last = now;
  input.sync();

  if (input.confirm && state.screen === 'title') beginFlight();
  if (input.restart) { beginFlight(); state.allDone = false; }
  if (input.mute) audio.setMuted(!audio.muted);
  if (state.screen === 'flying' || state.screen === 'crashed') {
    for (let i = 0; i < 2; i++) step(dt / 2);   // two sub-steps: smoother feel
  } else {
    step(dt);
  }
  worldRender();
  overlayRender();
}

if (shotName) runShot(shotName);
else requestAnimationFrame(frame);
