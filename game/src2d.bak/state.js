// state.js — the whole game's mutable state and its transitions:
// title → flying → delivery → crashed; score, mail, missions, log.

import { CONFIG } from './config.js';
import { makePlane } from './plane.js';

export function makeState() {
  return {
    screen: 'title',            // title | flying | crashed
    plane: makePlane(120, -180),
    score: 0,
    mailDelivered: 0,
    missionsDone: 0,
    currentMission: 0,
    missionName: 'First Round',
    log: [],                    // rolling event lines shown on the mission card
    t: 0,
    best: 0,
    muted: false,
    paused: false,
  };
}

export function resetFlight(state) {
  state.screen = 'flying';
  state.plane = makePlane(120, -180);
  state.score = 0;
  state.mailDelivered = 0;
  state.missionsDone = 0;
  state.currentMission = 0;
  state.missionName = 'First Round';
  state.log = ['The dusk mail leaves Lantern Field.'];
  state.t = 0;
}

export function addScore(state, points) { state.score += points; }

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 4) state.log.shift();
}
