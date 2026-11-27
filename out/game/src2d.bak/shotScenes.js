// shotScenes.js — composes each named screenshot scene by playing the REAL
// simulation to a memorable state, then placing the camera. Keeps shots.js pure.

import { CONFIG } from './config.js';
import { spawnRingChain } from './rings.js';
import { stepPlane } from './physics.js';

function simTo(env, seconds, target) {
  const { state, terrain } = env;
  const dt = 1 / 60;
  const p = state.plane;
  for (let i = 0; i < seconds / dt; i++) {
    const inp = {
      pitchUp: false, pitchDown: false, rollLeft: false, rollRight: false,
      throttleUp: false, throttleDown: false, flaps: false,
    };
    if (target) {
      const dx = target.x - p.x, dz = target.z - p.z;
      const want = Math.atan2(dx, -dz) + (target.yawOffset ?? 0);
      let err = want - p.yaw;
      while (err > Math.PI) err -= Math.PI * 2;
      while (err < -Math.PI) err += Math.PI * 2;
      if (err > 0.03) inp.rollRight = true; else if (err < -0.03) inp.rollLeft = true;
      const dh = (target.y ?? p.y) - p.y;
      if (dh > 8) inp.pitchUp = true; else if (dh < -8) inp.pitchDown = true;
    }
    if (p.speed < 78) inp.throttleUp = true;
    stepPlane(p, inp, terrain, dt, null);
    if (!p.alive) break;
  }
}

export function setupShotScene(name, env) {
  const { state, ringsRef, terrain, strips, cam, spawnRingChain: src, beginFlight } = env;
  beginFlight();
  const m = state;

  if (name === 'instruments') {
    // climb a bit then frame the panel
    simTo(env, 12, null);
    state.plane.throttle = 0.8;
    state.plane.damage = 18;
    snapCam(env);
  } else if (name === 'mission') {
    // approach the first airstrip low and slow
    const p = state.plane;
    const s = strips[0];
    p.x = s.x + Math.sin(s.yaw) * 620;
    p.z = s.z - Math.cos(s.yaw) * 620;
    p.y = s.height + 55;
    p.yaw = s.yaw;
    p.speed = 48;
    p.throttle = 0.4;
    p.verticalSpeed = -1.5;
    ringsRef(spawnRingChain(terrain, p, 5));
    snapCam(env);
  } else if (name === 'landscape') {
   // golden-hour panorama: posed high over a patchwork valley
   const p = state.plane;
   p.x = 120; p.z = -600;
   p.yaw = 0;                       // face north, into the valley
   p.y = terrain.settle(p.x, p.z) + 300;
   p.onGround = false;
   p.verticalSpeed = 0.5;
   p.pitch = -0.06;
   p.roll = 0.16;
   p.speed = 80;
   p.throttle = 0.75;
   const rr = spawnRingChain(terrain, p, 6);
   ringsRef(rr);
   snapCam(env);
  } else {
   // default 'cover': posed wide chase view, ring dead ahead, town lanterns below
   const p = state.plane;
   p.x = 120; p.z = -700;
   p.yaw = 0;
   p.y = terrain.settle(p.x, p.z) + 170;
   p.onGround = false;
   p.pitch = 0.08;
   p.roll = 0.1;
   p.speed = 76;
   p.throttle = 0.72;
   p.verticalSpeed = 1;
   p.damage = 8;
   state.fuel = 72;
   // ring dead ahead of the nose
   const f = { x: Math.sin(p.yaw), z: -Math.cos(p.yaw) };
   const r1x = p.x + f.x * 300, r1z = p.z + f.z * 300;
   const rr = [{ x: r1x, y: p.y - 10, z: r1z, yaw: p.yaw, passed: false, t: 1.2, burst: 0 }];
   const more = spawnRingChain(terrain, { x: r1x, y: p.y, z: r1z, yaw: p.yaw }, 4);
   ringsRef(rr.concat(more));
   snapCam(env);
  }
}

// put the camera exactly where the chase cam would settle
function snapCam(env) {
  const { state, cam } = env;
  const p = state.plane;
  const f = { x: Math.sin(p.yaw), z: -Math.cos(p.yaw) };
  cam.x = p.x - f.x * CONFIG.camBack;
  cam.z = p.z - f.z * CONFIG.camBack;
  cam.y = p.y + CONFIG.camUp;
  cam.yaw = p.yaw;
  cam.t = 3.1;   // fixed so flicker looks natural, not mid-blink
}
