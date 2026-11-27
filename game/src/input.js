// input.js — keyboard: WASD/arrows pitch+roll, Shift/Ctrl throttle, C camera, R restart.
export function createInput() {
  const keys = new Set();
  const listen = window.addEventListener.bind(window);
  listen('keydown', (e) => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ControlLeft',' '].includes(e.code)) e.preventDefault();
    keys.add(e.code);
  });
  listen('keyup', (e) => keys.delete(e.code));
  listen('blur', () => keys.clear());
  return {
    pitch: () => (keys.has('KeyW') || keys.has('ArrowUp') ? -1 : 0) + (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0),
    roll: () => (keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0) + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0),
    throttleUp: () => keys.has('ShiftLeft') || keys.has('ShiftRight'),
    throttleDown: () => keys.has('ControlLeft') || keys.has('ControlRight'),
    camToggle: () => keys.has('KeyC'),
    restart: () => keys.has('KeyR'),
  };
}
