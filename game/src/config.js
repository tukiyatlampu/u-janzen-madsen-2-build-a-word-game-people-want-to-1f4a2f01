// LETTERFORGE — every tuning number, mode, hall and colour in one place.
// The game is a fixed 1280x720 logical stage; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const STAGE = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many letter-ingots the forge tray holds at most. */
export const TRAY_MAX = 12;

/** Seconds a fresh letter stays hot before it cools to slag and leaves the tray. */
export const LETTER_LIFE = 14;
/** Seconds of life left at which a letter counts as cooling (QUENCH bonus when forged). */
export const COOLING_AT = 3;

/** Points for a forged word: length squared times this, before the heat multiplier. */
export const POINTS_PER_LETTER_SQ = 10;
/** Flat bonus for each cooling letter spent in a forged word. */
export const QUENCH_BONUS = 50;
/** Bonus per step of the current streak, added to every forged word. */
export const STREAK_BONUS = 5;
/** Invalid words (3 strikes) cool the forge one tier and reset the streak. */
export const MAX_STRIKES = 3;

/** Heat tiers: name, multiplier, and how many forged words it takes to climb one tier. */
export const HEAT = [
  { name: 'EMBER', mult: 1, climb: 1 },
  { name: 'WARM', mult: 1.5, climb: 1 },
  { name: 'HOT', mult: 2, climb: 2 },
  { name: 'MOLTEN', mult: 3, climb: 2 },
  { name: 'SOLAR', mult: 5, climb: 3 },
];
/** Seconds without forging a word before the forge cools one tier. */
export const HEAT_DECAY_SECONDS = 7;

/** The five modes on the select screen. duration 0 means no timer. */
export const MODES = [
  {
    id: 'forge', name: 'FORGE', tag: 'THE CLASSIC', duration: 90, spawnEvery: 1.15,
    desc: '90 seconds. Letters rain in; forge as many words as you can before they cool.',
    goal: 'Best score in 90 seconds',
  },
  {
    id: 'blitz', name: 'BLITZ', tag: 'FAST & HOT', duration: 60, spawnEvery: 0.58,
    desc: '60 seconds, letters fall twice as fast. Short words, fast fingers, big heat.',
    goal: 'Best score in 60 seconds',
  },
  {
    id: 'ladder', name: 'LADDER', tag: 'CHAIN RULE', duration: 90, spawnEvery: 1.15,
    desc: 'Every word must start with the last letter of the word before it. Break the chain, lose the streak.',
    goal: 'Longest chain in 90 seconds',
  },
  {
    id: 'daily', name: 'DAILY', tag: 'ONE SEED', duration: 90, spawnEvery: 1.15,
    desc: 'Same letters for everyone today, same seed, same rain. Beat the day, not the dice.',
    goal: 'Best score on today’s seed',
  },
  {
    id: 'zen', name: 'ZEN', tag: 'NO TIMER', duration: 0, spawnEvery: 1.6,
    desc: 'No clock. Forge 25 words at your own pace; the forge only cools when you stall.',
    goal: 'Forge 25 words, any pace',
  },
];
export const ZEN_TARGET_WORDS = 25;

/** The four forge halls: advance every HALL_EVERY forge points. Each hall has its own
 *  palette, letter speed and the word lengths its rain favours. */
export const HALL_EVERY = 8;
export const HALLS = [
  {
    name: 'EMBER YARD', minLen: 3, maxLen: 5, spawnScale: 1.0,
    accent: '#ff8c2e', accentSoft: '#ffb36b', bg: '#17110c', panel: '#241a12',
  },
  {
    name: 'BRASS WORKS', minLen: 3, maxLen: 5, spawnScale: 0.92,
    accent: '#f2c94c', accentSoft: '#ffe08a', bg: '#171208', panel: '#26200f',
  },
  {
    name: 'MOLTEN CORE', minLen: 4, maxLen: 6, spawnScale: 0.84,
    accent: '#ff5a3c', accentSoft: '#ff8a70', bg: '#1a0d0a', panel: '#2a130e',
  },
  {
    name: 'STAR ANVIL', minLen: 5, maxLen: 8, spawnScale: 0.76,
    accent: '#8ab4ff', accentSoft: '#b9d0ff', bg: '#0d1020', panel: '#171c33',
  },
];

/** Rank stamps on the debrief screen, by final score. */
export const RANKS = [
  { min: 0, name: 'APPRENTICE', line: 'The forge remembers your first sparks.' },
  { min: 3000, name: 'JOURNEYMAN', line: 'Steady hands, warm iron, real words.' },
  { min: 8000, name: 'MASTER SMITH', line: 'The anvil rings when you walk in.' },
  { min: 15000, name: 'GRAND FORGEMASTER', line: 'Words bend to your hammer. Legendary.' },
];

export const PALETTE = {
  text: '#f5efe6',
  muted: '#b8a894',
  dim: '#7d7264',
  danger: '#ff5a3c',
  good: '#7dd87d',
  cool: '#7fb8ff',
  tile: '#2e2620',
  tileHot: '#4a2c14',
  slot: '#201914',
  line: '#3a2f24',
};

/** Where the best score per mode is kept between visits (this browser only). */
export const BEST_KEY = 'letterforge.best.v1';
export const DAILY_KEY = 'letterforge.daily.v1';

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_DISPLAY = '"Arial Black", "Segoe UI", system-ui, sans-serif';
