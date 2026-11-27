// plane.js — the mail biplane: builds its painted shape and draws it in chase view.
// State only here lives on the plane; flight math lives in physics.js.

import { PALETTE } from './palette.js';

export function makePlane(x, z) {
  return {
    x, z,
    y: 260,                 // altitude above sea level (world units)
    pitch: 0,               // + = nose up
    roll: 0,                // radians, + = bank right
    yaw: 0,                 // heading, radians; 0 = -Z (into the screen)
    speed: 70,
    throttle: 0.65,
    verticalSpeed: 0,
    stalled: false,
    fuel: 100,
    damage: 0,
    onGround: false,
    groundRoll: 0,
    propSpin: 0,
    alive: true,
    crashed: false,
  };
}

// forward vector from yaw (0 faces -Z)
export function headingVec(yaw) {
  return { x: Math.sin(yaw), z: -Math.cos(yaw) };
}

export function headingDeg(yaw) {
  let d = (yaw * 180 / Math.PI) % 360;
  if (d < 0) d += 360;
  return d;
}

// Draw the biplane at screen position with size scaled by projected depth.
// bank tilts it; pitch tips the silhouette; prop is a translucent disc.
export function drawPlane(ctx, sx, sy, scale, roll, pitch, propSpin, damage) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(scale, scale);
  ctx.rotate(-roll * 0.9);            // visual bank
  const tip = Math.max(-0.35, Math.min(0.35, pitch * 0.5));
  ctx.rotate(tip * 0.4);

  const P = PALETTE;
  // wing damage: darken panels as damage climbs
  const wear = Math.min(0.5, damage / 200);

  // far wing (behind fuselage)
  ctx.fillStyle = P.planeWing;
  ctx.save(); ctx.transform(1, 0, 0.18, 0.55, 0, 0);
  ctx.fillRect(-95, -30, 190, 26);
  ctx.fillStyle = shade(P.planeWing, wear);
  ctx.fillRect(-95, -10, 190, 8);
  ctx.restore();

  // struts
  ctx.strokeStyle = P.planeStrut;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-70, -18); ctx.lineTo(-38, 8);
  ctx.moveTo(70, -18); ctx.lineTo(38, 8);
  ctx.moveTo(-60, -44); ctx.lineTo(-30, -18);
  ctx.moveTo(60, -44); ctx.lineTo(30, -18);
  ctx.stroke();

  // fuselage: gilded-age mail boat, cream band + red body
  ctx.fillStyle = P.planeBody;
  ctx.beginPath();
  ctx.moveTo(-52, 2);
  ctx.quadraticCurveTo(-20, -16, 40, -8);
  ctx.quadraticCurveTo(62, -5, 66, 0);
  ctx.quadraticCurveTo(60, 10, 30, 12);
  ctx.quadraticCurveTo(-10, 16, -52, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade(P.planeBody, wear * 0.6);
  ctx.beginPath();
  ctx.moveTo(-52, 8); ctx.quadraticCurveTo(0, 16, 40, 12); ctx.lineTo(40, 16);
  ctx.quadraticCurveTo(-10, 20, -52, 12);
  ctx.closePath();
  ctx.fill();

  // cream livery band + gold stripe
  ctx.fillStyle = P.planeWing;
  ctx.fillRect(-46, -6, 26, 16);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-46, 2, 26, 3);

  // tail: rudder + horizontal stabiliser
  ctx.fillStyle = P.planeWing;
  ctx.beginPath();
  ctx.moveTo(-50, -2); ctx.lineTo(-78, -26); ctx.lineTo(-84, -8); ctx.lineTo(-66, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.planeDark;
  ctx.beginPath();
  ctx.moveTo(-50, 0); ctx.lineTo(-80, -18); ctx.lineTo(-84, -12); ctx.lineTo(-64, 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.planeWing;
  ctx.beginPath();
  ctx.moveTo(-52, 4); ctx.lineTo(-86, 12); ctx.lineTo(-86, 18); ctx.lineTo(-52, 14);
  ctx.closePath(); ctx.fill();

  // cockpit + pilot
  ctx.fillStyle = '#241d20';
  ctx.beginPath();
  ctx.ellipse(-8, -10, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a4638';
  ctx.beginPath(); ctx.arc(-6, -13, 5, 0, Math.PI * 2); ctx.fill();   // helmet head
  ctx.fillStyle = '#2c2320';
  ctx.fillRect(-12, -15, 12, 3);                                       // goggles

  // near wing (in front, over fuselage)
  ctx.fillStyle = shade(P.planeWing, -0.06);
  ctx.save(); ctx.transform(1, 0, -0.14, 0.6, 0, 0);
  ctx.fillRect(-92, -2, 186, 26);
  ctx.fillStyle = shade(P.planeWing, wear - 0.02);
  ctx.fillRect(-92, 12, 186, 8);
  ctx.fillStyle = PALETTE.planeBody;
  ctx.fillRect(-60, 0, 16, 26); ctx.fillRect(46, 0, 16, 26);          // red wing tips
  ctx.restore();

  // engine cowling + spinning prop disc
  ctx.fillStyle = P.planeDark;
  ctx.beginPath();
  ctx.ellipse(64, 0, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = P.planeProp;
  ctx.beginPath(); ctx.ellipse(72, 0, 4, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = P.planeProp;
  ctx.lineWidth = 3;
  const pa = propSpin;
  ctx.beginPath();
  ctx.moveTo(72 - Math.cos(pa) * 4, -Math.sin(pa) * 30);
  ctx.lineTo(72 + Math.cos(pa) * 4, Math.sin(pa) * 30);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.restore();
}

function shade(hex, amt) {
  const a = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((a >> 16) & 255) + amt * 255));
  const g = Math.max(0, Math.min(255, ((a >> 8) & 255) + amt * 255));
  const b = Math.max(0, Math.min(255, (a & 255) + amt * 255));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

// smoke puffs when damaged; a thin contrail always. Drawn in world space.
export function drawPlaneTrail(ctx, trail) {
  for (const p of trail) {
    ctx.globalAlpha = p.a;
    ctx.fillStyle = p.dark ? '#4a4448' : '#d8d2c4';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
