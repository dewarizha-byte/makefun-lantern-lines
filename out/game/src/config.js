// config.js — tuning constants and the fixed world seed.
export const CONFIG = {
  width: 1280,
  height: 720,
  seed: 20261127,
  // Terrain valley spans x in [-1400,1400], z in [-1600,1600].
  extentX: 1400,
  extentZ: 1600,
  ridgeHeight: 260,
  // Flight
  gravity: 14,
  liftFactor: 26,
  dragFactor: 0.0042,
  stallSpeed: 24,
  maxThrottle: 52,
  throttleRate: 0.35,
  pitchRate: 1.5,
  rollRate: 2.4,
  yawFromRoll: 1.15,
  fuelBurn: 0.055,
  // Camera
  camDist: 13.5,
  camRate: 5.0,
  // Fuel / damage
  fuelMax: 100,
  hardLandImpact: 9.5,
  // Rings
  ringCount: 10,
  ringRadius: 15,
};
export const LANDMARKS = [
  { name: 'Clock Tower', x: 40, z: 120, kind: 'clocktower' },
  { name: 'Stone Bridge', x: -130, z: 460, kind: 'bridge' },
  { name: 'Lantern Town', x: 300, z: 820, kind: 'town' },
  { name: 'Terraced Hills', x: -520, z: 900, kind: 'terrace' },
  { name: 'Miller Field', x: 640, z: 420, kind: 'farm' },
  { name: 'River Bend', x: -60, z: 1180, kind: 'river' },
  { name: 'Pine Watch', x: 640, z: -420, kind: 'forest' },
  { name: 'Solvang Altiport', x: 20, z: -450, kind: 'airstrip' },
];
