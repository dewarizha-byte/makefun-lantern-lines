// input.js — keyboard axes for flight: pitch, roll, throttle, flaps. Held keys map
// straight to the state the physics step reads; blur releases everything.

const KEYS = {
  ArrowUp: 'pitchUp', KeyW: 'pitchUp',
  ArrowDown: 'pitchDown', KeyS: 'pitchDown',
  ArrowLeft: 'rollLeft', KeyA: 'rollLeft',
  ArrowRight: 'rollRight', KeyD: 'rollRight',
  ShiftLeft: 'throttleUp', ShiftRight: 'throttleUp', KeyE: 'throttleUp',
  ControlLeft: 'throttleDown', KeyQ: 'throttleDown',
  Space: 'flaps',
  Enter: 'confirm', KeyP: 'pause', Escape: 'pause', KeyR: 'restart', KeyM: 'mute',
};

export function createInput() {
  const held = {};
  let pressedOnce = {};

  const state = {
    pitchUp: false, pitchDown: false, rollLeft: false, rollRight: false,
    throttleUp: false, throttleDown: false, flaps: false,
    confirm: false, pause: false, restart: false, mute: false,
  };

  function sync() {
    for (const k of Object.keys(state)) state[k] = false;
    for (const a of Object.keys(held)) if (held[a]) state[a] = true;
    for (const k of Object.keys(pressedOnce)) {
      if (pressedOnce[k]) state[k] = true;
      delete pressedOnce[k];
    }
  }

  addEventListener('keydown', (e) => {
    const a = KEYS[e.code];
    if (!a) return;
    e.preventDefault();
    held[a] = true;
    pressedOnce[a] = true;   // one-shot for confirm/pause/restart/mute
  });
  addEventListener('keyup', (e) => {
    const a = KEYS[e.code];
    if (a) held[a] = false;
  });
  addEventListener('blur', () => { for (const k of Object.keys(held)) held[k] = false; });

  state.sync = sync;
  return state;
}
