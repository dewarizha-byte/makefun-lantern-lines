// state.js — game state, mission tracking, event log, and the fixed-step reset.
import { CONFIG } from './config.js';

export function makeState() {
  return {
    mode: 'title',        // title | fly | done
    score: 0,
    time: 0,
    ringsPassed: 0,
    message: null,
    messageT: 0,
    log: [],
    combo: 0,
  };
}

export function resetRun(state, flight) {
  state.mode = 'fly';
  state.score = 0;
  state.time = 0;
  state.ringsPassed = 0;
  state.message = null;
  state.combo = 0;
}

export function pushLog(state, text) {
  state.log.unshift({ t: state.time, text });
  if (state.log.length > 4) state.log.pop();
}

export function showMessage(state, text, dur = 2.6) {
  state.message = text;
  state.messageT = dur;
}
