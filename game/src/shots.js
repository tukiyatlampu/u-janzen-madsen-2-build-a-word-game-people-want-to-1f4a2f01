// The screenshot scenes behind ?shot=start|play|forge|end. Each one plays the real rules
// forward from a fresh engine for a fixed time, steered by a simple autopilot (forge the
// longest word the tray can spell, about once a second), so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { MODES, STEP } from './config.js';
import { dailySeed } from './random.js';
import {
  EVENT_FORGED, EVENT_HEAT_UP, EVENT_OVER, suggestWord,
} from './engine.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 26;
const FORGE_LIMIT_SECONDS = 75;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
/** Seconds of sim time between the autopilot's forges: it reads, then strikes. */
const FORGE_EVERY = 1.1;

/** The autopilot only strikes early for a long word; short words wait until a letter
 *  is about to cool or the tray is nearly full. */
const LONG_WORD = 6;
const TRAY_FULL = 10;
const URGENT_LIFE = 4;

/** Forge `word` with the engine: pick its letters from the tray, then forge. */
function forgeWord(engine, word) {
  const used = new Set();
  for (const ch of word) {
    const letter = engine.state.letters.find((item) => item.ch === ch && !used.has(item.id));
    if (!letter) return 0;
    used.add(letter.id);
    engine.pickLetter(letter.id);
  }
  return engine.forge();
}

/**
 * Run the autopilot for `seconds` of sim time (or until the game ends). Returns the
 * event mask of the last step. `stopAt` may end the run early when it returns true.
 */
function autopilot(engine, seconds, stopAt) {
  let sinceForge = FORGE_EVERY;
  let lastEvent = 0;
  for (let t = 0; t < seconds; t += SAMPLE) {
    lastEvent = engine.step(SAMPLE);
    if (lastEvent & EVENT_OVER) break;
    sinceForge += SAMPLE;
    if (sinceForge >= FORGE_EVERY) {
      const letters = engine.state.letters;
      const word = suggestWord(letters);
      if (!word) continue;
      const urgent = letters.some((letter) => letter.life <= URGENT_LIFE);
      const ready = word.length >= LONG_WORD || urgent || letters.length >= TRAY_FULL;
      if (!ready) continue;
      if (word) {
        const event = forgeWord(engine, word);
        if (event & EVENT_FORGED) sinceForge = 0;
        if (stopAt && stopAt(engine, event)) break;
      }
    }
  }
  return lastEvent;
}

/** Leave the first letters of the next word selected, so the play shot shows a word being built. */
function preselectNext(engine) {
  const word = suggestWord(engine.state.letters);
  if (!word) return;
  const used = new Set();
  let count = 0;
  for (const ch of word) {
    if (count >= 2) break;
    const letter = engine.state.letters.find((item) => item.ch === ch && !used.has(item.id));
    if (!letter) break;
    used.add(letter.id);
    engine.pickLetter(letter.id);
    count += 1;
  }
}

/**
 * Set `engine` to the named scene (start, play, forge or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, engine) {
  const forgeMode = MODES.find((mode) => mode.id === 'forge');
  if (name !== 'play' && name !== 'forge' && name !== 'end') {
    engine.reset(forgeMode);
    for (let t = 0; t < START_SECONDS; t += STEP) engine.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    engine.reset(forgeMode);
    autopilot(engine, END_LIMIT_SECONDS);
    return { screen: SCREEN_OVER, best: engine.state.score };
  }
  if (name === 'forge') {
    const blitz = MODES.find((mode) => mode.id === 'blitz');
    engine.reset(blitz);
    // Stop the moment the forge hits MOLTEN on a 6+ letter word: the shot shows the
    // hottest tier, a long word, and the banner that announced it. (Any forged word
    // counts, not only a tier-climbing one: once the forge is SOLAR it never climbs.)
    autopilot(engine, FORGE_LIMIT_SECONDS, (next, event) => {
      const last = next.state.history[0];
      return Boolean((event & EVENT_FORGED) && next.state.heatTier >= 3 && last && last.word.length >= 6);
    });
    preselectNext(engine);
    return { screen: SCREEN_PLAY, best: engine.state.score };
  }
  engine.reset(forgeMode);
  autopilot(engine, PLAY_SECONDS);
  preselectNext(engine);
  return { screen: SCREEN_PLAY, best: engine.state.score };
}

/** The seed the daily mode uses today (UTC date), shared by every player. */
export function todaySeed() {
  return dailySeed(new Date());
}
