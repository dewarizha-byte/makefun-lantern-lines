// world.js — dressing the valley: landmarks (clock tower, stone bridge, lantern towns,
// terraced hills, farm), forest clumps, town lantern points, and the landing airstrip.
import * as THREE from '../vendor/three.module.min.js';
import { PAL } from './palette.js';

function M(color, opts = {}) { return new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts }); }
function mulberry(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// --- One glowing lantern: post + warm sphere + point light sprite (cheap: basic material). ---
export function makeLantern(x, y, z, scale = 1) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * scale, 0.16 * scale, 3.2 * scale, 6), M(0x4a3826));
  post.position.y = 1.6 * scale;
  g.add(post);
  const glass = new THREE.Mesh(new THREE.OctahedronGeometry(0.55 * scale, 0), new THREE.MeshBasicMaterial({ color: PAL.lanternCore }));
  glass.position.y = 3.4 * scale;
  g.add(glass);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.1 * scale, 8, 6), new THREE.MeshBasicMaterial({ color: PAL.lantern, transparent: true, opacity: 0.3, depthWrite: false }));
  halo.position.y = 3.4 * scale;
  g.add(halo);
  g.position.set(x, y, z);
  return g;
}

function makeHouse(rnd) {
  const g = new THREE.Group();
  const w = 3 + rnd() * 2.4, d = 3 + rnd() * 2.4, h = 2.6 + rnd() * 1.6;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(rnd() < 0.5 ? PAL.houseWall : PAL.houseWallB));
  wall.position.y = h / 2;
  g.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.4 + rnd(), 4), M(rnd() < 0.5 ? PAL.roof : PAL.roofB));
  roof.position.y = h + 1.2;
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  // Warm window glow on one face.
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshBasicMaterial({ color: PAL.lantern }));
  win.position.set(w / 2 + 0.02, h * 0.55, 0);
  win.rotation.y = Math.PI / 2;
  g.add(win);
  return g;
}

function makeTree(rnd) {
  const g = new THREE.Group();
  const h = 2.4 + rnd() * 2.6;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, h, 5), M(PAL.trunk));
  trunk.position.y = h / 2;
  g.add(trunk);
  const col = rnd() < 0.5 ? PAL.tree : PAL.treeDark;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5 + rnd(), h * 1.5, 6), M(col));
  cone.position.y = h + h * 0.6;
  g.add(cone);
  return g;
}

export function buildWorld(scene, terrain) {
  const rnd = mulberry(4242);
  const group = new THREE.Group();
  const lanternPoints = []; // {x,y,z} for HUD map + ambient glow
  const H = terrain.heightAt;

  // --- Clock Tower ---
  {
    const x = 40, z = 120, y = H(x, z);
    const t = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(7, 22, 7), M(PAL.stone));
    base.position.y = 11; t.add(base);
    const top = new THREE.Mesh(new THREE.BoxGeometry(8.4, 5, 8.4), M(PAL.stoneDark));
    top.position.y = 24.5; t.add(top);
    const face = new THREE.Mesh(new THREE.CircleGeometry(2.4, 12), new THREE.MeshBasicMaterial({ color: PAL.lanternCore }));
    face.position.set(0, 24.5, 4.25); t.add(face);
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.0, 0.06), M(0x222034));
    hand.position.set(0, 25.4, 4.3); t.add(hand);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 6, 4), M(PAL.roof));
    spire.position.y = 30; spire.rotation.y = Math.PI / 4; t.add(spire);
    t.position.set(x, y, z);
    group.add(t);
    lanternPoints.push({ x, y: y + 24, z, label: 'Clock Tower' });
  }

  // --- Stone Bridge across the river ---
  {
    const x = -130, z = 460, y = H(x, z);
    const b = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(64, 1.8, 9), M(PAL.stone));
    deck.position.y = 8; b.add(deck);
    for (let i = -2; i <= 2; i++) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(5, 12, 7), M(PAL.stoneDark));
      pier.position.set(i * 13, 3, 0); b.add(pier);
      if (i !== 0) {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(5.4, 1.1, 6, 10, Math.PI), M(PAL.stoneDark));
        arch.position.set(i * 13, 7.4, 0); arch.rotation.y = Math.PI / 2; b.add(arch);
      }
    }
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(64, 0.9, 0.7), M(PAL.stoneDark));
      rail.position.set(0, 9.2, s * 4.4); b.add(rail);
    }
    b.position.set(x, y, z);
    group.add(b);
    lanternPoints.push({ x, y: y + 9, z, label: 'Stone Bridge' });
    for (const s of [-1, 1]) lanternPoints.push({ x: x + s * 26, y: y + 10, z });
  }

  // --- Lantern Town cluster ---
  {
    const cx = 300, cz = 820;
    for (let i = 0; i < 16; i++) {
      const a = rnd() * Math.PI * 2, r = 8 + rnd() * 55;
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const house = makeHouse(rnd);
      house.position.set(x, H(x, z), z);
      house.rotation.y = rnd() * Math.PI * 2;
      group.add(house);
    }
    for (let i = 0; i < 7; i++) {
      const x = cx + (rnd() - 0.5) * 100, z = cz + (rnd() - 0.5) * 100;
      lanternPoints.push({ x, y: H(x, z) + 3.4, z });
      group.add(makeLantern(x, H(x, z), z, 1 + rnd() * 0.4));
    }
    lanternPoints.push({ x: cx, y: H(cx, cz) + 6, z: cz, label: 'Lantern Town' });
  }

  // --- Farm (Miller Field) ---
  {
    const cx = 640, cz = 420;
    const barn = new THREE.Group();
    const hall = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 14), M(PAL.roof));
    hall.position.y = 2.5; barn.add(hall);
    const gable = new THREE.Mesh(new THREE.ConeGeometry(6.6, 4, 4), M(0x8a4a3c));
    gable.position.y = 7; gable.rotation.y = Math.PI / 4; barn.add(gable);
    barn.position.set(cx, H(cx, cz), cz);
    group.add(barn);
    lanternPoints.push({ x: cx, y: H(cx, cz) + 8, z: cz, label: 'Miller Field' });
  }

  // --- Forest clumps (instanced-ish: shared geometries) ---
  const treeProto = makeTree(rnd);
  const forests = [
    { cx: 640, cz: -420, n: 60, r: 130 },
    { cx: -600, cz: -500, n: 50, r: 120 },
    { cx: 760, cz: 900, n: 46, r: 110 },
    { cx: -900, cz: 1300, n: 40, r: 100 },
  ];
  for (const f of forests) {
    for (let i = 0; i < f.n; i++) {
      const a = rnd() * Math.PI * 2, r = rnd() * f.r;
      const x = f.cx + Math.cos(a) * r, z = f.cz + Math.sin(a) * r;
      const t = makeTree(rnd);
      t.position.set(x, H(x, z) - 0.2, z);
      t.rotation.y = rnd() * Math.PI * 2;
      const s = 0.8 + rnd() * 0.8; t.scale.setScalar(s);
      group.add(t);
    }
  }
  lanternPoints.push({ x: 640, y: H(640, -420) + 8, z: -420, label: 'Pine Watch' });
  lanternPoints.push({ x: -520, y: H(-520, 900) + 6, z: 900, label: 'Terraced Hills' });

  // Terraced hills: a few lantern posts marking field edges.
  for (let i = 0; i < 5; i++) {
    const x = -520 + (rnd() - 0.5) * 140, z = 900 + (rnd() - 0.5) * 140;
    group.add(makeLantern(x, H(x, z), z, 0.9));
    lanternPoints.push({ x, y: H(x, z) + 3.4, z });
  }

  scene.add(group);
  return { group, lanternPoints };
}

// --- Landing airstrip: dark asphalt strip on a dry bench, dashed white centreline,
// threshold stripes, bright edge lights, flat apron, altiport depot with lit windows. ---
export function buildAirstrip(scene, terrain) {
  const cx = 0, cz = -450;
  const y = terrain.heightAt(cx, cz);
  const H = terrain.heightAt;
  const RW_W = 38, RW_L = 480;

  // Grassy/brown flat shoulder around the strip (the flat field the strip sits on).
  const field = new THREE.Mesh(new THREE.BoxGeometry(180, 0.5, 700), M(0x6f7a48));
  field.position.set(cx, y - 0.15, cz);
  field.receiveShadow = true;
  scene.add(field);

  // Dark asphalt runway — strong contrast against the terrain.
  const asphalt = new THREE.MeshLambertMaterial({ color: 0x1b1b21 });
  const runway = new THREE.Mesh(new THREE.BoxGeometry(RW_W, 0.7, RW_L), asphalt);
  runway.position.set(cx, y + 0.2, cz);
  runway.receiveShadow = true;
  scene.add(runway);

  // Dashed white centreline (runs the length of the strip).
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf5f2ea });
  for (let i = 0; i < 18; i++) {
    const st = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 16), lineMat);
    st.rotation.x = -Math.PI / 2;
    st.position.set(cx, y + 0.57, cz - RW_L / 2 + 14 + i * 26);
    scene.add(st);
  }

  // Threshold stripes: piano keys at both runway ends.
  for (const end of [-1, 1]) {
    for (let s = -3; s <= 3; s++) {
      if (s === 0) continue;
      const th = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 18), lineMat);
      th.rotation.x = -Math.PI / 2;
      th.position.set(cx + s * 5.6, y + 0.57, cz + end * (RW_L / 2 - 16));
      scene.add(th);
    }
  }

  // Flat apron beside the strip (lighter worn concrete), with the altiport on it.
  const apron = new THREE.Mesh(new THREE.BoxGeometry(60, 0.5, 70), M(0x8a8578));
  apron.position.set(cx + 62, y + 0.1, cz + 40);
  scene.add(apron);

  // Bright edge lights in a clean row both sides — white bulbs on short posts.
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x3a3a40 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const x = cx + s * (RW_W / 2 + 2.2), z = cz - RW_L / 2 + 4 + i * 26;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.8, 5), postMat);
      post.position.set(x, y + 1.0, z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 7, 6), edgeMat);
      bulb.position.set(x, y + 2.1, z);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(2.3, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.42, depthWrite: false }));
      halo.position.set(x, y + 2.1, z);
      scene.add(post, bulb, halo);
    }
  }
  // Green threshold lights at the south end, red at the far (north) end.
  for (let i = -2; i <= 2; i++) {
    const mk = (color, z) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.9, 7, 6), new THREE.MeshBasicMaterial({ color }));
      b.position.set(cx + i * 6, y + 1.4, z);
      scene.add(b);
    };
    mk(0x4dff88, cz + RW_L / 2 + 3);
    mk(0xff5a4d, cz - RW_L / 2 - 3);
  }

  // Altiport building on the apron: walls, roof, warm lit windows, windsock.
  const depot = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 10), M(PAL.houseWallB));
  depot.position.set(cx + 66, y + 3.3, cz + 30);
  const droof = new THREE.Mesh(new THREE.ConeGeometry(11.5, 3.6, 4), M(PAL.roof));
  droof.position.set(cx + 66, y + 8.2, cz + 30); droof.rotation.y = Math.PI / 4;
  scene.add(depot, droof);
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffd98a });
  for (let w = 0; w < 4; w++) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.6), winMat);
    win.position.set(cx + 57.9, y + 3.6, cz + 25 + w * 3.4);
    win.rotation.y = -Math.PI / 2;
    scene.add(win);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 8, 5), M(0x4a3826));
  pole.position.set(cx + 46, y + 4, cz + 62);
  const sock = new THREE.Mesh(new THREE.ConeGeometry(1.2, 5, 6), M(0xd8b04a));
  sock.rotation.z = Math.PI / 2;
  sock.position.set(cx + 49, y + 7, cz + 62);
  scene.add(pole, sock);
  return { center: new THREE.Vector3(cx, y + 1, cz), heading: 0 };
}
