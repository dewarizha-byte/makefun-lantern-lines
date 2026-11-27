// missions.js — the delivery campaign: each mission = fly a chain of rings,
// then land at the named airstrip to deliver the mail. Escalating flavor.

import { CONFIG } from './config.js';
import { pushLog, addScore } from './state.js';

export const MISSIONS = [
  { name: 'First Round',   rings: 4, strip: 0, fuel: 100, blurb: 'Warm the engines, thread the beacons, land at Lantern Field.' },
  { name: 'Amberwood Run', rings: 5, strip: 1, fuel: 85,  blurb: 'Cross the woods. Amberwood Airdrome waits past the ridge.' },
  { name: 'Vesper Post',   rings: 6, strip: 2, fuel: 72,  blurb: 'Long haul to Vesper Post. Watch the fuel, trust the lanterns.' },
  { name: 'Night Rounds',  rings: 6, strip: 0, fuel: 62,  blurb: 'Last mail of the evening — home again before the dark.' },
];

export function startMission(state, rings, index) {
  const m = MISSIONS[Math.min(index, MISSIONS.length - 1)];
  state.missionName = m.name;
  state.currentMission = index;
  state.plane.fuel = m.fuel;
  pushLog(state, `Mission: ${m.name} — ${m.blurb}`);
}

export function missionDone(state) {
  const m = MISSIONS[Math.min(state.currentMission, MISSIONS.length - 1)];
  return state.missionRingsAllPassed && state.mailAtStrip;
}

export function onRingPassed(state, ringsLeft) {
  addScore(state, CONFIG.missionRingReward);
  if (ringsLeft === 0) {
    pushLog(state, 'Beacons cleared! Land at the lit strip to deliver.');
  }
}

export function onDelivery(state) {
  addScore(state, CONFIG.deliveryReward);
  state.mailDelivered += 1;
  state.missionsDone += 1;
  pushLog(state, `Mail delivered to ${MISSIONS[Math.min(state.currentMission, MISSIONS.length - 1)].name}!`);
}

export function onSoftLanding(state) {
  addScore(state, CONFIG.softLandingBonus);
  pushLog(state, 'Feather touch. The postmaster nods.');
}
