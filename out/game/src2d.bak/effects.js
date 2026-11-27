// effects.js — game-feel juice: decaying-shake bundles, burst particles, eased
// flashes and big center messages. Feedback never touches the simulation.

import { CONFIG } from './config.js';
import { PALETTE } from './palette.js';

let particles = [];
let flash = 0;
let message = { text: '', sub: '', t: 0 };
let hitStop = 0;
let hitStopOwner = 0;
let owner = 0;

export function getHitStop() { return hitStop > 0; }

export function hitStopSeconds(dur = 0.06, slowLeft = 0.08) {
  owner += 1;
  hitStop = dur;
  hitStopOwner = owner;
}

export function updateEffects(dt, cam) {
  if (hitStop > 0) {
    hitStop -= dt;
    if (hitStop <= 0 && hitStopOwner === owner) hitStop = 0;
  }
  flash = Math.max(0, flash - dt * 2.5);
  if (message.t > 0) message.t -= dt;
  particles = particles.filter((p) => {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 40 * dt;
    return p.life > 0;
  });
}

export function burst(ctx, project, x, y, z, n, color) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y, z,
      vx: (Math.random() - 0.5) * 60, vy: Math.random() * 60, vz: (Math.random() - 0.5) * 60,
      life: 0.6 + Math.random() * 0.6, max: 1.2,
      r: 2 + Math.random() * 4, color,
    });
  }
}

export function drawParticles(ctx, project) {
  for (const p of particles) {
    const pr = project(p.x, p.y, p.z);
    if (!pr) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(pr[0], pr[1], Math.max(1, p.r * pr[2] * 6), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function setFlash(a = 0.5) { flash = a; }

export function showMessage(text, sub = '') {
  message = { text, sub, t: 2.4 };
}

// eased center message + flash overlay; drawn last.
export function drawEffects(ctx) {
  const W = CONFIG.width, H = CONFIG.height;
  if (flash > 0) {
    ctx.fillStyle = `rgba(255,214,150,${flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (message.t > 0) {
    // ease-out settle + fade
    const age = 2.4 - message.t;
    const k = Math.min(1, age / 0.35);
    const eased = 1 - Math.pow(1 - k, 3);
    const scale = 0.8 + eased * 0.2;
    const alpha = Math.min(1, message.t / 0.6);
    ctx.save();
    ctx.translate(W / 2, H * 0.3);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    ctx.font = `bold 44px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.strokeStyle = 'rgba(20,12,24,0.8)';
    ctx.lineWidth = 6;
    ctx.strokeText(message.text, 0, 0);
    ctx.fillText(message.text, 0, 0);
    if (message.sub) {
      ctx.font = `20px Georgia, serif`;
      ctx.fillStyle = PALETTE.textWarm;
      ctx.fillText(message.sub, 0, 34);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

// feedback dispatcher: one tier bundle per event (game-feel tiers)
export function makeFeedback(cam) {
  return {
    ringPass() {
      cam.addTrauma(0.2);
      setFlash(0.35);
      showMessage('RING!', '+120 mail bonus');
    },
    touchdown(vs) {
      cam.addTrauma(Math.min(0.35, Math.abs(vs) * 0.03));
    },
    hardLanding(vs) {
      cam.addTrauma(0.55);
      setFlash(0.5);
      hitStopSeconds(0.05);
      showMessage('HARD LANDING', `hull damaged`);
    },
    scrape() {
      cam.addTrauma(0.3);
    },
    crash() {
      cam.addTrauma(1);
      setFlash(0.8);
      hitStopSeconds(0.14);
      showMessage('CRASHED', 'press R to take off again');
    },
    delivery() {
      setFlash(0.4);
      showMessage('MAIL DELIVERED', 'the valley sleeps a little warmer');
    },
  };
}
