// rings.js — the golden beacon route: glowing rings + a lantern dot trail between them.
import * as THREE from '../vendor/three.module.min.js';
import { CONFIG } from './config.js';
import { PAL } from './palette.js';

const GLOW = 0xffc85e, CORE = 0xfff3c4;

const ringMatCache = [];
export function spawnRingChain(scene, terrain, airstrip) {
  const rings = [];
  const H = terrain.heightAt;
  // Route: from spawn (south) winding north over landmarks to the airstrip.
  const path = [
    [0, -880], [140, -640], [-80, -420], [-160, -180], [40, 60],
    [220, 320], [340, 560], [140, 780], [-40, 980], [-160, 1120],
  ];
  for (let i = 0; i < path.length; i++) {
    const [x, z] = path[i];
    const ground = H(x, z);
    const y = Math.max(ground + 26, ground + 40 - i * 2.4);
    const g = new THREE.Group();
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(CONFIG.ringRadius, 0.5, 8, 40),
      new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.92 })
    );
    g.add(torus);
    const inner = new THREE.Mesh(
      new THREE.TorusGeometry(CONFIG.ringRadius * 0.72, 0.16, 6, 32),
      new THREE.MeshBasicMaterial({ color: CORE, transparent: true, opacity: 0.7 })
    );
    g.add(inner);
    // Tick dots around the ring like the reference beacon.
    for (let d = 0; d < 8; d++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(1.3, 6, 6), new THREE.MeshBasicMaterial({ color: CORE }));
      const a = (d / 8) * Math.PI * 2;
      dot.position.set(Math.cos(a) * (CONFIG.ringRadius + 2.6), Math.sin(a) * (CONFIG.ringRadius + 2.6), 0);
      g.add(dot);
    }
    // Face along the route (toward the next ring).
    const nx = path[Math.min(i + 1, path.length - 1)][0] - x;
    const nz = path[Math.min(i + 1, path.length - 1)][1] - z;
    g.position.set(x, y, z);
    g.lookAt(x + nx, y, z + nz);
    g.userData = { passed: false, index: i };
    scene.add(g);
    rings.push(g);
    // Lantern trail segment toward the next ring: dots descending to the ground.
    if (i < path.length - 1) {
      const [x2, z2] = path[i + 1];
      for (let s = 1; s <= 5; s++) {
        const t = s / 6;
        const lx = x + (x2 - x) * t, lz = z + (z2 - z) * t;
        const ly = y * (1 - t) + (H(lx, lz) + 3.5) * t;
        const bead = new THREE.Mesh(
          new THREE.SphereGeometry(1.5, 6, 6),
          new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.8 })
        );
        bead.position.set(lx, ly, lz);
        scene.add(bead);
      }
      // Ground lantern posts too.
      const gx = x + (x2 - x) * 0.5, gz = z + (z2 - z) * 0.5;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 3.2, 6), new THREE.MeshLambertMaterial({ color: 0x4a3826 }));
      post.position.set(gx, H(gx, gz) + 1.6, gz);
      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(1.0, 0), new THREE.MeshBasicMaterial({ color: CORE }));
      bulb.position.set(gx, H(gx, gz) + 3.4, gz);
      scene.add(post, bulb);
    }
  }
  return rings;
}

export function updateRings(rings, dt, tSec) {
  for (const r of rings) {
    r.rotation.z = tSec * 0.4;
    const passed = r.userData.passed;
    r.children[0].material.opacity = passed ? 0.28 : 0.92;
    const pulse = 1 + (passed ? 0 : 0.05 * Math.sin(tSec * 3 + r.userData.index));
    r.scale.setScalar(pulse * (passed ? 1 : 1.45));
  }
}

// Returns event 'ring' when the plane passes through the nearest un-passed ring.
export function checkRings(rings, pos, radius, onEvent) {
  for (const r of rings) {
    if (r.userData.passed) continue;
    const d = pos.distanceTo(r.position);
    if (d < CONFIG.ringRadius + 2.5) {
      r.userData.passed = true;
      onEvent('ring', r.userData.index);
      return true;
    }
  }
  return false;
}

export function nextRing(rings) {
  for (const r of rings) if (!r.userData.passed) return r;
  return null;
}
