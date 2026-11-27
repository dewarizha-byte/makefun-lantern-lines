// config.js — every tunable number in one place. Nothing else does the tuning.

export const CONFIG = {
  width: 1280,
  height: 720,

  // flight model
  throttleRate: 0.55,        // throttle units per second of key hold
  throttleMin: 0.12,         // idle throttle, engine never quite dies
  throttleMax: 1.0,
  maxSpeed: 110,             // world units / second at full throttle
  minFlySpeed: 34,           // below this: stall
  stallSpeed: 30,
  gravity: 14,
  liftFactor: 1.0,
  dragFactor: 0.55,
  pitchRate: 0.9,            // rad/s at full elevator
  rollRate: 1.9,
  yawFromBank: 0.85,         // rad/s at full bank — bank turns the nose
  climbPerSpeed: 0.34,       // climb = (speed - minFlySpeed) * this * pitch
  stallPitchDrop: 26,        // m/s downward when stalled

  // fuel & damage
  fuelMax: 100,
  fuelBurnPerThrottle: 1.55, // % per second at full throttle, scales with setting
  damageMax: 100,
  hardLandingVs: 9,          // vertical speed (m/s) where damage begins
  crashVs: 22,               // vertical speed that destroys the plane
  wingClipDamage: 18,        // damage from scraping terrain

  // camera
  camBack: 24,               // distance behind the plane
  camUp: 7.5,
  camLag: 3.2,               // smoothing (higher = stiffer)
  focal: 1.05,               // focal length as a multiple of screen height
  near: 1.2,
  drawDistance: 1500,

  // world
  worldSeed: 20261127,
  terrainStep: 26,           // world units between terrain sample rows
  terrainCols: 11,           // sample columns across
  terrainHalfWidth: 620,

  ringRadius: 42,
  ringCountPerMission: 5,

  lanternChance: 0.22,       // chance a town cell lights a lantern cluster

  // mission pacing
  missionRingReward: 120,
  deliveryReward: 400,
  softLandingBonus: 150,
};
