// main.js — boot, fixed-step loop, screen transitions, screenshot staging.
// LANTERN LINES: dusk mail service over a painted valley (true 3D, three.js).
import * as THREE from '../vendor/three.module.min.js';
import { CONFIG, LANDMARKS } from './config.js';
import { buildTerrain, buildBackdrop } from './terrain.js';
import { buildSky, setupLights } from './sky.js';
import { buildPlane } from './plane.js';
import { makeFlightState, stepFlight, eulerOf } from './physics.js';
import { ChaseCamera } from './camera.js';
import { createInput } from './input.js';
import { makeState, resetRun, showMessage, pushLog } from './state.js';
import { spawnRingChain, updateRings, checkRings, nextRing } from './rings.js';
import { buildWorld, buildAirstrip } from './world.js';
import { drawHUD, setLabelQueue, setHUDHelpers } from './hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(CONFIG.width, CONFIG.height, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, CONFIG.width / CONFIG.height, 0.5, 7000);

const terrain = buildTerrain();
scene.add(terrain.mesh, terrain.water);
scene.add(buildBackdrop());
const world = buildWorld(scene, terrain);
const airstrip = buildAirstrip(scene, terrain);
const lights = setupLights(scene);
buildSky(scene);
const planeMesh = buildPlane();
scene.add(planeMesh);

const rings = spawnRingChain(scene, terrain, airstrip);
const fl = makeFlightState();
const state = makeState();
const cam = new ChaseCamera(camera);
const input = createInput();

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
let shotHold = 0, shotT = 0;
const _isShot = !!shotName;

// HUD helper bindings (avoids three.js imports inside hud.js).
setHUDHelpers({
  euler: (f) => eulerOf(f.quat),
  groundAt: (f) => terrain.heightAt(f.pos.x, f.pos.z),
  vario: () => _vario,
  nextRing: () => nextRing(rings),
  ringTotal: rings.length,
  ringList: rings,
});

// Fixed-step loop with accumulator.
const STEP = 1 / 60;
let acc = 0, last = performance.now();
let _vario = 0;
let camToggleLatch = false;

function onFlightEvent(kind, data) {
  if (kind === 'ring') {
    state.ringsPassed++;
    state.score += 500 + Math.round(fl.speed);
    state.combo++;
    showMessage(state, `BEACON ${state.ringsPassed} CLEARED · +${500 + Math.round(fl.speed)}`);
    cam.addTrauma(0.18);
    if (state.ringsPassed >= rings.length) {
      state.score += 2500;
      showMessage(state, 'ROUTE COMPLETE — LAND AT THE LANTERN STRIP', 4);
    }
  } else if (kind === 'landed') {
    state.score += 3000;
    showMessage(state, 'MAIL DELIVERED · +3000', 4);
    state.mode = 'done';
    cam.addTrauma(0.1);
  } else if (kind === 'bump') {
    cam.addTrauma(0.55);
    showMessage(state, 'HARD CONTACT — AIRFRAME DAMAGED');
  } else if (kind === 'crashed') {
    cam.addTrauma(1.0);
    showMessage(state, 'AIRFRAME LOST — PRESS R TO RETRY', 6);
    state.mode = 'done';
  }
}

function startRun() {
  Object.assign(fl, makeFlightState());
  for (const r of rings) r.userData.passed = false;
  resetRun(state, fl);
  cam.cockpit = false;
  cam.snap(fl, terrain.heightAt);
}

function frame(now) {
  requestAnimationFrame(frame);
  if (_shotMode) { render(1 / 60); return; } // frozen staging for screenshots
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let stepped = false;
  while (acc >= STEP) {
    acc -= STEP;
    step(STEP);
    stepped = true;
  }
  render(dt, stepped);
}

function step(dt) {
  if (input.camToggle()) {
    if (!camToggleLatch) { cam.toggleCockpit();
 state.cockpitView = cam.cockpit; camToggleLatch = true; }
  } else camToggleLatch = false;
  if (input.restart() && state.mode !== 'title') startRun();

  if (state.mode !== 'title') state.time += dt;
  if (state.messageT > 0) state.messageT -= dt;

  if (state.mode === 'fly') {
    stepFlight(fl, input, dt, terrain.heightAt, onFlightEvent);
    checkRings(rings, fl.pos, CONFIG.ringRadius, onFlightEvent);
    // Vario (climb rate) for HUD.
    _vario = _vario * 0.9 + ((fl.pos.y - (_prevY ?? fl.pos.y)) / dt) * 0.1;
    _prevY = fl.pos.y;
  }
  updateRings(rings, dt, state.time);
  // Gentle water shimmer + cloud drift.
  terrain.water.position.y = Math.sin(state.time * 0.6) * 0.2;
}

let _prevY = fl.pos.y;
let _shotMode = false;

function render(dt) {
  // Plane transform follows flight state; prop spins.
  planeMesh.position.copy(fl.pos);
  planeMesh.quaternion.copy(fl.quat);
  planeMesh.userData.prop.rotation.z = fl.propSpin;

  cam.update(fl, dt, terrain.heightAt);

  // Project landmark labels for HUD.
  const q = [];
  const v = new THREE.Vector3();
  for (const lm of LANDMARKS) {
    v.set(lm.x, terrain.heightAt(lm.x, lm.z) + 26, lm.z);
    v.project(camera);
    if (v.z < 1 && Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.9) {
      q.push({ x: (v.x * 0.5 + 0.5) * CONFIG.width, y: (-v.y * 0.5 + 0.5) * CONFIG.height - 6, name: lm.name, onScreen: true });
    }
  }
  setLabelQueue(q);

  renderer.render(scene, camera);
  // HUD overlay on the same canvas (2D context over WebGL is not possible — use second canvas).
  const hudCtx = document.getElementById('hud').getContext('2d');
  drawHUD(hudCtx, state, fl, rings, world.lanternPoints, airstrip, state.time);
}

// --- Screenshot staging: ?shot=name freezes a composed scene ---
if (shotName) {
  // Let the scene build one frame, then stage deterministically and hold.
  requestAnimationFrame(() => {
    shotHold = stageShot(shotName, null, fl, state, cam, rings, world, { heightAt: terrain.heightAt, planeMesh, airstrip, lights, renderer, cam, scene });
    window.__shotDebug = { cam, fl, state, rings, renderer, lights };
    if (state.mode === 'title') state.mode = 'fly';
    shotT = 0;
    _shotMode = true; // freeze the sim so staged poses never drift
  });
}

// Title screen: press any key to start.
showMessage(state, 'LANTERN LINES — PRESS ANY KEY TO FLY THE DUSK RUN', 1e9);
if (_isShot) state.messageT = 0; // screenshots never show the title toast
window.addEventListener('keydown', () => {
  if (state.mode === 'title' && !shotName) { startRun(); state.messageT = 0; }
});

requestAnimationFrame(frame);
