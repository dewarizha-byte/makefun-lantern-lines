// camera.js — chase camera that never fights the pilot: smoothed follow, look-ahead,
// shake written as a visual-only offset (game-feel pattern, decaying trauma).

import { CONFIG } from './config.js';
import { headingVec } from './plane.js';

export class ChaseCamera {
  constructor() {
    this.x = 0; this.y = 300; this.z = 0;
    this.yaw = 0;
    this.trauma = 0;       // 0..1, shake = trauma²
    this.t = 0;
    this.shakeX = 0; this.shakeY = 0;
  }

  addTrauma(a) { this.trauma = Math.min(1, this.trauma + a); }

  follow(p, dt) {
    this.t += dt;
    const back = headingVec(p.yaw);
    const tx = p.x - back.x * CONFIG.camBack;
    const tz = p.z - back.z * CONFIG.camBack;
    // camera height rides the plane but stays above terrain
    const ty = p.y + CONFIG.camUp - p.pitch * 6;
    const k = Math.min(1, CONFIG.camLag * dt);
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;
    this.z += (tz - this.z) * k;
    this.yaw += (p.yaw - this.yaw) * Math.min(1, 4.5 * dt);

    // decay trauma in REAL seconds so shake still settles during hit-stop
    this.trauma = Math.max(0, this.trauma - 1.3 * dt);
    const s = this.trauma * this.trauma;
    this.shakeX = 14 * s * Math.sin(this.t * 41);
    this.shakeY = 9 * s * Math.sin(this.t * 53 + 1.7);
  }

  // project a world point; returns [sx, sy, depthScale] or null when behind/clipped.
  project(ctx, wx, wy, wz) {
    const f = headingVec(this.yaw);
    const r = { x: -f.z, z: f.x };
    const dx = wx - this.x, dy = wy - this.y, dz = wz - this.z;
    const fwd = dx * f.x + dz * f.z;
    const side = dx * r.x + dz * r.z;
    if (fwd < CONFIG.near) return null;
    const focal = CONFIG.height * CONFIG.focal;
    const sc = focal / fwd;
    if (!isFinite(sc)) return null;
    const sx = CONFIG.width / 2 + side * sc + this.shakeX;
    const sy = CONFIG.height / 2 - dy * sc + this.shakeY;
    if (!isFinite(sx) || !isFinite(sy)) return null;
    return [sx, sy, sc, fwd];
  }

  // horizon screen-Y for this frame (sky/terrain split)
  horizonY() {
    return CONFIG.height / 2 + this.shakeY;
  }
}
