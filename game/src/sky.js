// sky.js — dusk gradient dome, sun glow, low-poly clouds, and lantern-colored fog setup.
import * as THREE from '../vendor/three.module.min.js';

export function buildSky(scene) {
  // Gradient dome via vertex colors on a big sphere.
  const geo = new THREE.SphereGeometry(3400, 24, 16);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const top = new THREE.Color(0x14173f), mid = new THREE.Color(0x3f3f7d), hor = new THREE.Color(0xf2a05c);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 3400; // -1..1
    if (y > 0.25) c.copy(mid).lerp(top, Math.min(1, (y - 0.25) / 0.6));
    else if (y > -0.05) c.copy(hor).lerp(mid, Math.max(0, (y + 0.05) / 0.3));
    else c.copy(hor).lerp(new THREE.Color(0x8a5a6e), Math.min(1, -y * 2));
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const dome = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  dome.name = 'sky';
  scene.add(dome);

  // Sun glow: warm sprite-like disc low near horizon.
  const sunGeo = new THREE.CircleGeometry(180, 24);
  const sun = new THREE.Mesh(sunGeo, new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false, transparent: true, opacity: 0.95 }));
  sun.position.set(-1500, 210, -2800);
  sun.lookAt(0, 200, 0);
  sun.name = 'sun';
  scene.add(sun);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(360, 24), new THREE.MeshBasicMaterial({ color: 0xff9d5c, fog: false, transparent: true, opacity: 0.35, depthWrite: false }));
  halo.position.copy(sun.position);
  halo.lookAt(0, 200, 0);
  scene.add(halo);

  // Low-poly clouds: clusters of flattened icosahedrons, drifting slowly.
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xc7b8d8, transparent: true, opacity: 0.85, flatShading: true });
  for (let i = 0; i < 14; i++) {
    const cl = new THREE.Group();
    const puffs = 3 + Math.floor(Math.random() * 4);
    for (let p = 0; p < puffs; p++) {
      const s = 14 + Math.random() * 26;
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), cloudMat);
      puff.position.set((Math.random() - 0.5) * 90, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 60);
      puff.scale.y = 0.45;
      cl.add(puff);
    }
    cl.position.set((Math.random() - 0.5) * 3400, 300 + Math.random() * 260, (Math.random() - 0.5) * 3400);
    clouds.add(cl);
  }
  clouds.name = 'clouds';
  scene.add(clouds);
  return { dome, sun, halo, clouds };
}

export function setupLights(scene) {
  scene.fog = new THREE.Fog(0x4c4480, 380, 2400);
  const hemi = new THREE.HemisphereLight(0x6f6ab8, 0x3c3352, 1.0);
  const sun = new THREE.DirectionalLight(0xffa060, 1.05);
  sun.position.set(-600, 160, -900);
  // Warm key from the front-right (lights the biplane's faces toward the chase cam)
  // plus a cool rim from behind-left so struts/wheels/prop edges pop against the dusk.
  const key = new THREE.DirectionalLight(0xffc890, 1.0);
  key.position.set(420, 260, 520);
  const rim = new THREE.DirectionalLight(0xaebcff, 0.85);
  rim.position.set(-520, 140, -420);
  scene.add(hemi, sun, key, rim);
  return { hemi, sun, key, rim };
}
