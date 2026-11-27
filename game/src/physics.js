// physics.js — gentle arcade flight: pitch/roll/yaw rates, lift vs stall, fuel, damage.
import { CONFIG } from './config.js';
import * as THREE from '../vendor/three.module.min.js';

export function makeFlightState() {
  return {
    pos: new THREE.Vector3(0, 95, -1100),
    quat: new THREE.Quaternion(),
    speed: 42,
    throttle: 0.72,
    fuel: CONFIG.fuelMax,
    condition: 100,
    stalled: false,
    grounded: false,
    landed: false,
    crashed: false,
    propSpin: 0,
  };
}

const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const tmpQ = new THREE.Quaternion();
const tmpV = new THREE.Vector3();
const FWD = new THREE.Vector3();

export function eulerOf(q) {
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  return e;
}

// input: {pitch:-1..1, roll:-1..1, thrUp, thrDown}; dt fixed step.
export function stepFlight(st, input, dt, heightAt, onEvent) {
  const C = CONFIG;
  // Throttle & fuel.
  if (st.fuel > 0) {
    if (input.throttleUp()) st.throttle = Math.min(1, st.throttle + C.throttleRate * dt);
    if (input.throttleDown()) st.throttle = Math.max(0.15, st.throttle - C.throttleRate * dt);
    st.fuel = Math.max(0, st.fuel - C.fuelBurn * (0.4 + st.throttle) * dt);
  } else st.throttle = Math.max(0.1, st.throttle - 0.15 * dt);

  const e = eulerOf(st.quat);
  const inverted = Math.abs(Math.PI - Math.abs(e.x)) > 0; // handled implicitly by local axes

  // Rotation in local space (pitch around X, roll around Z), yaw induced by bank.
  tmpQ.setFromAxisAngle(AXIS_X, input.pitch() * C.pitchRate * dt);
  st.quat.multiply(tmpQ);
  tmpQ.setFromAxisAngle(AXIS_Z, -input.roll() * C.rollRate * dt);
  st.quat.multiply(tmpQ);
  // Yaw from bank (coordinated turn): world-Y rotation scaled by bank angle & speed.
  const bank = eulerOf(st.quat).z;
  const yawRate = -Math.sin(bank) * C.yawFromRoll * Math.min(1, st.speed / 50);
  tmpQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawRate * dt);
  st.quat.premultiply(tmpQ);

  // Speed: thrust vs drag + gravity component along heading.
  FWD.set(0, 0, -1).applyQuaternion(st.quat);
  const thrust = st.throttle * C.maxThrottle;
  const climb = FWD.y; // + climbing
  st.speed += (thrust * (0.55 + 0.45 * Math.abs(1 - Math.abs(climb))) - C.dragFactor * st.speed * st.speed - C.gravity * climb * 0.85) * dt;
  st.speed = Math.max(8, st.speed);

  // Stall: too slow to hold level flight — nose drops.
  st.stalled = st.speed < C.stallSpeed;
  if (st.stalled) {
    tmpQ.setFromAxisAngle(AXIS_X, 0.5 * dt);
    st.quat.multiply(tmpQ);
  }

  // Lift vs gravity: buoyancy proportional to speed, decayed when stalling.
  const lift = Math.min(1, st.speed / (C.stallSpeed * 1.4)) * C.liftFactor;
  tmpV.copy(FWD).multiplyScalar(st.speed * dt);
  st.pos.add(tmpV);
  st.pos.y += (lift - C.gravity) * dt * (st.stalled ? 0.25 : 1);

  st.propSpin += (6 + st.throttle * 55) * dt;

  // Ground interaction.
  const ground = heightAt(st.pos.x, st.pos.z);
  const minAlt = ground + 1.6;
  if (st.pos.y <= minAlt) {
    const impact = Math.abs(st.speed * Math.sin(e.x)) + Math.abs(lift - C.gravity) * 0.2;
    const gentle = st.speed < 30 && Math.abs(e.x) < 0.18 && Math.abs(bank) < 0.22;
    st.pos.y = minAlt;
    if (gentle && impact < 6) {
      st.grounded = true;
      st.speed *= Math.max(0, 1 - 2.2 * dt);
      st.landed = st.speed < 6;
      if (st.landed && onEvent) onEvent('landed');
    } else {
      const dmg = Math.min(45, impact * 3.2);
      st.condition = Math.max(0, st.condition - dmg);
      st.speed *= 0.4;
      st.grounded = true;
      if (st.condition <= 0 && onEvent) onEvent('crashed');
      else if (onEvent) onEvent('bump');
    }
  } else {
    st.grounded = false;
    st.landed = false;
  }
  return st;
}
