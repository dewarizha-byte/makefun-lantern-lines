// camera.js — smooth chase camera: exponential smoothing (frame-rate independent),
// look-ahead, terrain clearance, subtle trauma-based shake offset (visual only).
import * as THREE from '../vendor/three.module.min.js';
import { CONFIG } from './config.js';

const CAM_BEHIND = new THREE.Vector3(0, 4.6, CONFIG.camDist);
const LOOK_AHEAD = new THREE.Vector3(0, 1.4, -14);

export class ChaseCamera {
  constructor(camera) {
    this.cam = camera;
    this.pos = new THREE.Vector3(0, 110, -1060);
    this.look = new THREE.Vector3();
    this.trauma = 0;
    this._t = 0;
    this.cockpit = false;
  }
  addTrauma(a) { this.trauma = Math.min(1, this.trauma + a); }
  toggleCockpit() { this.cockpit = !this.cockpit; }
  snap(st, heightAt) {
    this._apply(st, heightAt, 1e9);
    this.cam.position.copy(this.pos);
    this.cam.lookAt(this.look);
  }
  _apply(st, heightAt, dt) {
    const back = CAM_BEHIND.clone();
    if (this.cockpit) back.set(0, 1.7, -1.6).multiplyScalar(0.0); // handled below
    back.applyQuaternion(st.quat);
    const dist = this.cockpit ? 0.9 : CONFIG.camDist;
    const up = this.cockpit ? 1.5 : 4.6;
    const off = new THREE.Vector3(0, up, dist).applyQuaternion(st.quat);
    // Keep camera above terrain.
    const target = st.pos.clone().add(off);
    const gh = heightAt(target.x, target.z) + 2.5;
    if (target.y < gh) target.y = gh;
    // Exponential smoothing — same feel at any FPS (camera-systems skill).
    const rate = this.cockpit ? 14 : CONFIG.camRate;
    const k = 1 - Math.exp(-rate * dt);
    this.pos.lerp(target, k);
    const ahead = LOOK_AHEAD.clone().applyQuaternion(st.quat).multiplyScalar(this.cockpit ? 0.15 : 1);
    const lookT = st.pos.clone().add(ahead);
    this.look.lerp(lookT, 1 - Math.exp(-(rate + 3) * dt));
  }
  update(st, dt, heightAt) {
    this._apply(st, heightAt, dt);
    // Trauma shake: trauma^2, summed sines, decays in real time (game-feel skill).
    let sx = 0, sy = 0;
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - 1.4 * dt);
      const s = this.trauma * this.trauma;
      this._t += dt * 30;
      sx = 0.9 * s * Math.sin(this._t * 1.7);
      sy = 0.7 * s * Math.sin(this._t * 2.3);
    }
    this.cam.position.set(this.pos.x + sx, this.pos.y + sy, this.pos.z);
    this.cam.lookAt(this.look);
    // Subtle roll with the plane for chase immersion.
    if (!this.cockpit) {
      const e = new THREE.Euler().setFromQuaternion(st.quat, 'YXZ');
      this.cam.rotation.z += e.z * 0.22;
    }
  }
}
