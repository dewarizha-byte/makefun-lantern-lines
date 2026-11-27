// plane.js — the mail biplane built from primitives: fuselage, two bay wings, struts,
// spinning prop, tail, landing gear, warm vermilion + cream paint. Pivots on its origin.
import * as THREE from '../vendor/three.module.min.js';
import { PAL } from './palette.js';

function M(color) { return new THREE.MeshLambertMaterial({ color, flatShading: true }); }

export function buildPlane() {
  const g = new THREE.Group();
  const body = M(PAL.planeBody), wing = M(PAL.planeWing), accent = M(PAL.planeAccent), wood = M(0x6e5233);

  // Fuselage: tapered box + rounded nose (cylinder).
  const fus = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 6.4), body);
  fus.position.z = -0.4;
  g.add(fus);
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.75, 1.6, 10), accent);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = -4.0;
  g.add(nose);
  // Cowling ring.
  const cowl = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 6, 14), wood);
  cowl.position.z = -4.7;
  g.add(cowl);

  // Two-bay wings (upper + lower), slight dihedral, aileron accents.
  const wingGeo = new THREE.BoxGeometry(11, 0.16, 2.1);
  const upL = new THREE.Mesh(wingGeo, wing); upL.position.set(0, 1.75, -1.2); upL.rotation.z = 0.045; g.add(upL);
  const loL = new THREE.Mesh(wingGeo, wing); loL.position.set(0, 0.15, -0.9); loL.rotation.z = 0.03; g.add(loL);
  // Wingtip accent stripes.
  for (const y of [1.75, 0.15]) {
    for (const s of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 2.15), body);
      tip.position.set(s * 4.85, y, y > 1 ? -1.2 : -0.9);
      g.add(tip);
    }
  }
  // Struts (N shape both sides) + cabane struts.
  const strutMat = wood;
  const strutGeo = new THREE.BoxGeometry(0.11, 0.11, 1.8);
  for (const s of [-1, 1]) {
    for (const [x1, z1] of [[3.4, -1.25], [3.4, -0.55], [-3.4, -1.25], [-3.4, -0.55]]) {
      const st = new THREE.Mesh(strutGeo, strutMat);
      st.position.set(s * 3.4, 0.95, z1);
      st.rotation.x = z1 < -1 ? 0.12 : -0.12;
      g.add(st);
    }
    const cab = new THREE.Mesh(strutGeo, strutMat);
    cab.position.set(s * 0.55, 0.95, -1.3); cab.rotation.x = 0.1; g.add(cab);
  }

  // Tail: fin, rudder, stabilizer, elevator.
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 1.4), body);
  fin.position.set(0, 1.0, 3.0); g.add(fin);
  const rud = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 0.6), accent);
  rud.position.set(0, 1.0, 3.8); g.add(rud);
  const stab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.3), wing);
  stab.position.set(0, 0.45, 3.1); g.add(stab);
  const elev = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 0.5), accent);
  elev.position.set(0, 0.45, 3.8); g.add(elev);
  // Tail skid.
  const skid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), wood);
  skid.position.set(0, -0.35, 3.6); skid.rotation.x = 0.4; g.add(skid);

  // Landing gear: two legs + wheels + axle, taildragger stance.
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.14), wood);
    leg.position.set(s * 1.05, -0.95, -1.6); leg.rotation.z = s * 0.32; g.add(leg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.22, 12), accent);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(s * 1.5, -1.6, -1.6);
    g.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 8), wood);
    hub.rotation.z = Math.PI / 2; hub.position.copy(wheel.position); g.add(hub);
  }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.1, 8), wood);
  axle.rotation.z = Math.PI / 2; axle.position.set(0, -1.6, -1.6); g.add(axle);

  // Spinner + propeller (spins in update).
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 10), wood);
  spinner.rotation.x = -Math.PI / 2; spinner.position.z = -5.25; g.add(spinner);
  const prop = new THREE.Group();
  const bladeGeo = new THREE.BoxGeometry(0.16, 3.4, 0.06);
  const b1 = new THREE.Mesh(bladeGeo, accent);
  const b2 = new THREE.Mesh(bladeGeo, accent);
  b2.rotation.z = Math.PI / 2;
  prop.add(b1, b2);
  prop.position.z = -5.05;
  g.add(prop);
  g.userData.prop = prop;

  // Cockpit windshield + open cockpit hint + pilot head.
  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.5, 0.06), new THREE.MeshLambertMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.6 }));
  shield.position.set(0, 0.95, -1.5); g.add(shield);
  const pilot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), M(0x6b4a2f));
  pilot.position.set(0, 0.85, -0.7); g.add(pilot);
  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.12), M(0xd8b04a));
  scarf.position.set(0.12, 0.7, -0.3); scarf.rotation.z = 0.5; g.add(scarf);

  // Navigation lights (glow dots on wingtips).
  const lightMat = () => new THREE.MeshBasicMaterial({ color: 0xffe9a8 });
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 6), lightMat());
    l.position.set(s * 5.55, 1.75, -1.2); g.add(l);
  }

  g.scale.setScalar(1.15);

  // Cockpit interior for the close camera: wooden dash with lit gauges + stick.
  const interior = new THREE.Group();
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.16), M(0x5a4530));
  dash.position.set(0, 0.55, -2.05);
  interior.add(dash);
  const gaugeGeo = new THREE.CircleGeometry(0.16, 14);
  const gaugeCol = [0xffe9a8, 0xa8ffd8, 0xffc85e, 0x9fc4ff, 0xffb0a0];
  for (let i = 0; i < 5; i++) {
    const gm = new THREE.Mesh(gaugeGeo, new THREE.MeshBasicMaterial({ color: gaugeCol[i] }));
    gm.position.set(-0.52 + i * 0.26, 0.62, -1.96);
    interior.add(gm);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 5, 12), M(0x2c2a3e));
    rim.position.copy(gm.position);
    interior.add(rim);
    // Needle so each gauge reads like a lit dial.
    const needle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.01), M(0x2c2a3e));
    needle.geometry.translate(0, 0.06, 0);
    needle.position.set(gm.position.x, gm.position.y, gm.position.z + 0.02);
    needle.rotation.z = -0.4 - i * 0.55;
    interior.add(needle);
  }
  const stickBall = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), M(0x2c2a3e));
  stickBall.position.set(0, 0.35, -1.7);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 6), M(0x3a2f22));
  stick.position.set(0, 0.15, -1.7);
  interior.add(stickBall, stick);
  interior.name = 'interior';
  interior.visible = false;
  g.add(interior);
  g.userData.interior = interior;
  return g;
}
