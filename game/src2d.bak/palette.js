// palette.js — the single dusk palette everything paints from. One style, no exceptions.

export const PALETTE = {
  // sky bands, top to horizon
  skyTop: '#141643',
  skyMid: '#2b2a5e',
  skyLow: '#6e3f68',
  horizonWarm: '#e8965a',
  horizonGlow: '#f7c06a',
  sunCore: '#ffe3a1',

  stars: '#cdd6ff',

  // terrain by height band — dusk-lit, still readable as green fields
  fieldA: '#6a7452',
  fieldB: '#78805a',
  fieldC: '#5a6349',
  forest: '#44543f',
  forestDark: '#39473a',
  hill: '#7a6a58',
  hillHigh: '#8d7a63',
  water: '#33456e',
  sand: '#9a8465',

  // towns & airstrips
  town: '#4c4249',
  roof: '#5d4b47',
  lantern: '#ffb85c',
  lanternHot: '#ffe2a0',
  runway: '#544a4e',
  runwayLine: '#c9b48f',

  // aircraft
  planeBody: '#b04a3a',      // weathered gilded-age red
  planeWing: '#c8b28a',      // aged canvas cream
  planeStrut: '#3a2f2a',
  planeDark: '#7a3028',
  planeProp: '#2c2320',

  // HUD ink on amber glass
  hudAmber: '#ffc97a',
  hudAmberDim: '#9a7443',
  hudGreen: '#9fd08a',
  hudRed: '#e26a55',
  hudPanel: 'rgba(24,18,32,0.72)',
  hudLine: 'rgba(255,201,122,0.35)',
  textWarm: '#f4e3c2',

  fog: '#5a3f63',            // everything fades toward this with distance

  missionCard: 'rgba(24,18,32,0.82)',
  gold: '#e9c176',
};

// blend a hex color toward PALETTE.fog by t (0..1) — the distance haze.
export function fogged(hex, t) {
  const f = PALETTE.fog;
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(f.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return `rgb(${r},${g},${bl})`;
}
