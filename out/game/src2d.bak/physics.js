// physics.js — the flight model: throttle→speed, bank→turn, pitch→climb,
// stall, fuel burn, damage from hard landings and terrain scrapes.
// Gentle and readable on purpose: every number lives in config.js.

import { CONFIG } from './config.js';
import { headingVec } from './plane.js';

export function stepPlane(p, input, terrain, dt, fx) {
  if (!p.alive) return;

  // --- throttle & speed ---
  if (input.throttleUp) p.throttle = Math.min(CONFIG.throttleMax, p.throttle + CONFIG.throttleRate * dt);
  if (input.throttleDown) p.throttle = Math.max(CONFIG.throttleMin, p.throttle - CONFIG.throttleRate * dt);

  const drag = CONFIG.dragFactor * (1 + Math.abs(p.roll) * 0.35);   // banking bleeds speed
  const thrust = p.throttle * CONFIG.maxSpeed;
  p.speed += (thrust - p.speed) * CONFIG.dragFactor * dt - drag * dt * 2;
  p.speed = Math.max(12, p.speed);

  // --- attitude ---
  const auth = p.stalled ? 0.35 : 1;   // stalled wings answer sluggishly
  if (input.pitchUp) p.pitch = Math.min(0.8, p.pitch + CONFIG.pitchRate * dt * auth);
  else if (input.pitchDown) p.pitch = Math.max(-0.7, p.pitch - CONFIG.pitchRate * dt * auth);
  else p.pitch *= (1 - 1.6 * dt);      // elevator self-centers

  if (input.rollLeft) p.roll = Math.max(-1.15, p.roll - CONFIG.rollRate * dt * auth);
  else if (input.rollRight) p.roll = Math.min(1.15, p.roll + CONFIG.rollRate * dt * auth);
  else p.roll *= (1 - 2.2 * dt);       // wings seek level like a stable mail plane

  p.yaw += p.roll * CONFIG.yawFromBank * dt;

  // --- stall ---
  p.stalled = p.speed < CONFIG.stallSpeed && !p.onGround;

  // --- vertical: lift from speed & pitch above cruise trim; gravity when slow ---
  const trimPitch = 0.1;   // slight nose-up cruise attitude holds altitude
  const lift = (p.speed - CONFIG.minFlySpeed) * CONFIG.climbPerSpeed * (Math.sin(p.pitch * 1.4) - Math.sin(trimPitch * 1.4)) * 2.4;
  let vy = lift * (p.throttle * 0.6 + 0.4);
  if (p.stalled) vy -= CONFIG.stallPitchDrop * (1 - p.speed / CONFIG.stallSpeed);
  vy -= CONFIG.gravity * Math.max(0, 1 - p.speed / CONFIG.minFlySpeed) * 2.2;
  p.verticalSpeed += (vy - p.verticalSpeed) * Math.min(1, 3 * dt);
  if (p.stalled) p.pitch -= 0.5 * dt;  // nose drops through a stall

  // --- integrate ---
  const f = headingVec(p.yaw);
  const bankSlip = -Math.sin(p.yaw) * 0; // (kept simple: yaw drives everything)
  p.x += f.x * p.speed * dt;
  p.z += f.z * p.speed * dt;
  p.y += p.verticalSpeed * dt * (p.onGround ? 0 : 1);
  p.propSpin += dt * (10 + p.throttle * 40);

  // --- fuel ---
  p.fuel = Math.max(0, p.fuel - p.throttle * CONFIG.fuelBurnPerThrottle * dt);
  if (p.fuel <= 0) { p.throttle = CONFIG.throttleMin; }   // gliding home on fumes

  // --- ground contact ---
  const gh = terrain.settle(p.x, p.z);
  if (p.y <= gh + 2.2) {
    const vs = p.verticalSpeed;
    p.y = gh + 2.2;
    if (vs > CONFIG.crashVs) {
      p.alive = false; p.crashed = true;
      fx?.crash?.();
    } else {
      if (vs > CONFIG.hardLandingVs) {
        p.damage = Math.min(CONFIG.damageMax, p.damage + (vs - CONFIG.hardLandingVs) * 4);
        fx?.hardLanding?.(vs);
      } else if (vs < -1 || Math.abs(vs) <= CONFIG.hardLandingVs) {
        fx?.touchdown?.(vs);
      }
      p.onGround = true;
      p.verticalSpeed = 0;
      p.pitch = Math.min(p.pitch, 0.05);
      p.roll *= (1 - 6 * dt);
      p.speed *= (1 - 0.5 * dt);      // rolling friction
      p.groundRoll += p.speed * dt;
    }
  } else if (p.y > gh + 6) {
    p.onGround = false;
  }

  // --- terrain scrape (flying into hillsides) ---
  if (!p.onGround && p.y < gh + 6 && p.alive) {
    p.damage = Math.min(CONFIG.damageMax, p.damage + CONFIG.wingClipDamage * dt * 4);
    fx?.scrape?.();
    p.verticalSpeed = Math.max(p.verticalSpeed, 4);  // bounce off treetops
    p.y = gh + 6;
  }

  if (p.damage >= CONFIG.damageMax && p.alive) {
    p.alive = false; p.crashed = true;
    fx?.crash?.();
  }
}

// AoA-ish readout used by the HUD stall warning
export function stallMargin(p) {
  return (p.speed - CONFIG.stallSpeed) / CONFIG.stallSpeed;
}
