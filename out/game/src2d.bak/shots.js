// shots.js — screenshot staging behind ?shot=name. Returns a fresh flying state;
// the scene composition lives in shotScenes.js.

import { makeState, resetFlight } from './state.js';

export function stageShot(name) {
  const state = makeState();
  resetFlight(state);
  return state;
}
