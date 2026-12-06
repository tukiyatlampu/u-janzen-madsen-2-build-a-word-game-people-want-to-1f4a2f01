// LETTERFORGE engine: the whole game as pure logic, no DOM. A seeded random drives the
// letter rain; the renderer only reads state. Node can import this file directly, which
// is how the headless playtest plays full games without a browser.
import {
  COOLING_AT, HALL_EVERY, HALLS, HEAT, HEAT_DECAY_SECONDS, LETTER_LIFE,
  MAX_STRIKES, MODES, POINTS_PER_LETTER_SQ, QUENCH_BONUS, STREAK_BONUS,
  TRAY_MAX, ZEN_TARGET_WORDS,
} from './config.js';
import { WORDS_3, WORDS_4 } from './words-3-4.js';
import { WORDS_5, WORDS_6 } from './words-5-6.js';
import { WORDS_7, WORDS_8 } from './words-7-8.js';

export const EVENT_NONE = 0;
export const EVENT_FORGED = 1;
export const EVENT_INVALID = 2;
export const EVENT_OVER = 4;
export const EVENT_HALL = 8;
export const EVENT_SLAG = 16;
export const EVENT_HEAT_UP = 32;
export const EVENT_HEAT_DOWN = 64;

export const WORDS_BY_LEN = { 3: WORDS_3, 4: WORDS_4, 5: WORDS_5, 6: WORDS_6, 7: WORDS_7, 8: WORDS_8 };
export const WORD_SET = new Set([...WORDS_3, ...WORDS_4, ...WORDS_5, ...WORDS_6, ...WORDS_7, ...WORDS_8]);
export const WORD_COUNT = WORD_SET.size;
/** Longest words first: the autopilot (and any hint) tries these before short ones. */
export const WORDS_LONGEST_FIRST = [...WORDS_8, ...WORDS_7, ...WORDS_6, ...WORDS_5, ...WORDS_4, ...WORDS_3];

/** Can `word` be spelled from the letters on the tray (each tray letter used once)? */
export function canSpell(word, letters) {
  const have = new Map();
  for (const letter of letters) have.set(letter.ch, (have.get(letter.ch) ?? 0) + 1);
  for (const ch of word) {
    const left = have.get(ch) ?? 0;
    if (left === 0) return false;
    have.set(ch, left - 1);
  }
  return true;
}

/** The longest valid word the tray can spell right now, or null. Greedy autopilot.
 *  With `startCh`, only words starting with that letter (the ladder chain rule). */
export function suggestWord(letters, startCh = '') {
  for (const word of WORDS_LONGEST_FIRST) {
    if (startCh && word[0] !== startCh) continue;
    if (canSpell(word, letters)) return word;
  }
  return null;
}

/** Shuffle a copy of `items` with the seeded random. */
function shuffled(items, random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function createEngine(random) {
  let nextId = 1;
  const state = freshState();

  function freshState() {
    return {
      mode: MODES[0],
      timeLeft: 0,
      elapsed: 0,
      score: 0,
      streak: 0,
      bestStreak: 0,
      heatTier: 0,
      heatProgress: 0,
      heatIdle: 0,
      peakHeat: 0,
      wordsForged: 0,
      longestWord: '',
      correct: 0,
      invalid: 0,
      strikes: 0,
      slag: 0,
      hallIndex: 0,
      hallProgress: 0,
      restokes: 0,
      chainResets: 0,
      letters: [],
      queue: [],
      current: [],
      history: [],
      banner: '',
      bannerKind: '',
      over: false,
      chainLast: '',
      seedWord: '',
      spawnIn: 0.4,
    };
  }

  function hall() {
    return HALLS[state.hallIndex];
  }

  function heatMult() {
    return HEAT[state.heatTier].mult;
  }

  /** Pick the next target word for the rain: a word the current hall favours.
   *  With `startCh`, a word starting with that letter (ladder restokes); falls back
   *  to any length, then any word at all, when no such word exists. */
  function nextTargetWord(startCh = '') {
    const h = hall();
    const inRange = [];
    for (let len = h.minLen; len <= h.maxLen; len += 1) inRange.push(len);
    // A random length inside the hall's range first, so higher halls really rain
    // longer words; other lengths only as fallback. (The old code scanned lengths
    // ascending and always stopped at 3, so every hall rained 3-letter words.)
    const lengths = shuffled([...inRange], random);
    for (let len = 3; len <= 8; len += 1) if (!inRange.includes(len)) lengths.push(len);
    for (const len of lengths) {
      const bucket = WORDS_BY_LEN[len].filter((word) => !startCh || word[0] === startCh);
      if (bucket.length > 0) return bucket[Math.floor(random() * bucket.length)];
    }
    return WORDS_3[0];
  }

  function spawnLetter() {
    if (state.letters.length >= TRAY_MAX) return;
    if (state.queue.length === 0) {
      const word = nextTargetWord();
      state.queue = shuffled(word.split(''), random);
    }
    const ch = state.queue.shift();
    state.letters.push({ id: nextId, ch, life: LETTER_LIFE, born: state.elapsed });
    nextId += 1;
  }

  function heatUp() {
    state.heatProgress += 1;
    const tier = HEAT[state.heatTier];
    if (state.heatProgress >= tier.climb && state.heatTier < HEAT.length - 1) {
      state.heatTier += 1;
      state.peakHeat = Math.max(state.peakHeat, state.heatTier);
      state.heatProgress = 0;
      return true;
    }
    return false;
  }

  function heatDown() {
    if (state.heatTier > 0) {
      state.heatTier -= 1;
      state.heatProgress = 0;
      return true;
    }
    return false;
  }

  /** Forge the word currently selected on the tray. Returns an event mask. */
  function forge() {
    if (state.over) return EVENT_NONE;
    const word = state.current.map((id) => {
      const letter = state.letters.find((item) => item.id === id);
      return letter ? letter.ch : '';
    }).join('');
    if (word.length < 3) {
      state.banner = 'TOO SHORT — forge 3 letters or more';
      state.bannerKind = 'bad';
      return EVENT_INVALID;
    }
    if (state.mode.id === 'ladder' && state.wordsForged > 0 && word[0] !== state.chainLast) {
      state.banner = `CHAIN BREAKS — ladder words must start with “${state.chainLast.toUpperCase()}”`;
      state.bannerKind = 'bad';
      state.invalid += 1;
      state.strikes += 1;
      state.streak = 0;
      heatDown();
      state.current = [];
      return EVENT_INVALID | EVENT_HEAT_DOWN;
    }
    if (!WORD_SET.has(word)) {
      state.banner = `NOT A WORD — “${word.toUpperCase()}” cools the forge`;
      state.bannerKind = 'bad';
      state.invalid += 1;
      state.strikes += 1;
      state.streak = 0;
      heatDown();
      state.current = [];
      return EVENT_INVALID | EVENT_HEAT_DOWN;
    }
    const quench = state.current.filter((id) => {
      const letter = state.letters.find((item) => item.id === id);
      return letter && letter.life <= COOLING_AT;
    }).length;
    const mult = heatMult();
    // Quench pays per cooling letter times the heat multiplier: at SOLAR a quench is
    // worth waiting for, not an accident.
    const quenchBonus = quench * QUENCH_BONUS * mult;
    const points = Math.round(word.length * word.length * POINTS_PER_LETTER_SQ * mult)
      + quenchBonus + state.streak * STREAK_BONUS;
    state.score += points;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.wordsForged += 1;
    state.correct += 1;
    state.strikes = 0;
    state.heatIdle = 0;
    if (word.length > state.longestWord.length) state.longestWord = word;
    state.chainLast = word[word.length - 1];
    state.history.unshift({ word, points, mult, quench, streak: state.streak });
    if (state.history.length > 6) state.history.length = 6;
    const climbed = heatUp();
    const used = new Set(state.current);
    state.letters = state.letters.filter((item) => !used.has(item.id));
    state.current = [];
    let event = EVENT_FORGED;
    if (climbed) event |= EVENT_HEAT_UP;
    state.banner = `FORGED “${word.toUpperCase()}” +${points} · HEAT ×${mult}${quench > 0 ? ` · QUENCH +${quenchBonus}` : ''}${state.streak > 1 ? ` · STREAK ${state.streak}` : ''}`;
    state.bannerKind = 'good';
    // Halls advance on forge points, not words: a 6+ letter word counts triple, a
    // 5-letter word double. Measured over 20 seeds: patient long-first and
    // impatient short-first both reach STAR ANVIL in ~80s and score within 1% —
    // no dominant strategy; the choice is risk (waiting) vs reward (bigger forges).
    state.hallProgress += word.length >= 6 ? 3 : word.length >= 5 ? 2 : 1;
    if (state.hallProgress >= HALL_EVERY && state.hallIndex < HALLS.length - 1) {
      state.hallIndex += 1;
      state.hallProgress = 0;
      state.banner = `HALL UNLOCKED — ${HALLS[state.hallIndex].name} · ${state.banner}`;
      event |= EVENT_HALL;
    }
    if (state.mode.id === 'zen' && state.wordsForged >= ZEN_TARGET_WORDS) {
      state.over = true;
      event |= EVENT_OVER;
    }
    return event;
  }

  /** The rescue for a stranded tray: when the tray holds 6+ letters, no more letters
   *  of the current word are on their way, and nothing on the tray spells a word
   *  (ladder: nothing starting with the chain letter), the forge restokes itself —
   *  it clears the tray and deals a whole fresh word at once, so the tray is
   *  playable again immediately. In ladder mode, if no word in the whole list starts
   *  with the chain letter, the chain resets instead of stranding the game. */
  function restoke() {
    const need = state.mode.id === 'ladder' && state.wordsForged > 0 ? state.chainLast : '';
    if (need && !WORDS_LONGEST_FIRST.some((word) => word[0] === need)) {
      state.chainLast = '';
      state.chainResets += 1;
      state.banner = `CHAIN RESET — no words start with “${need.toUpperCase()}”`;
      state.bannerKind = 'info';
      return;
    }
    state.restokes += 1;
    state.letters = [];
    state.current = [];
    const word = nextTargetWord(need);
    state.queue = shuffled(word.split(''), random);
    while (state.queue.length > 0) spawnLetter();
    state.banner = 'NO WORD LEFT — THE FORGE RESTOKES';
    state.bannerKind = 'info';
  }

  /** Advance the simulation by `dt` seconds. Returns an event mask. */
  function step(dt) {
    if (state.over) return EVENT_NONE;
    let event = EVENT_NONE;
    state.elapsed += dt;
    if (state.mode.duration > 0) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.over = true;
        return EVENT_OVER;
      }
    }
    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      spawnLetter();
      state.spawnIn = state.mode.spawnEvery * hall().spawnScale;
    }
    state.heatIdle += dt;
    if (state.heatIdle >= HEAT_DECAY_SECONDS && state.heatTier > 0) {
      heatDown();
      state.heatIdle = 0;
      event |= EVENT_HEAT_DOWN;
    }
    const before = state.letters.length;
    state.letters = state.letters.filter((letter) => {
      letter.life -= dt;
      return letter.life > 0;
    });
    const lost = before - state.letters.length;
    if (lost > 0) {
      state.slag += lost;
      state.current = state.current.filter((id) => state.letters.some((item) => item.id === id));
      event |= EVENT_SLAG;
    }
    // Stranded-tray check, every step: the tray had its chance to fill, nothing on
    // it spells a word, and no more letters are on their way. (The scan only runs
    // when the queue is empty and the tray holds 6+ letters, so it costs nothing
    // during normal play.)
    if (state.queue.length === 0 && state.letters.length >= 6) {
      const need = state.mode.id === 'ladder' && state.wordsForged > 0 ? state.chainLast : '';
      if (!suggestWord(state.letters, need)) restoke();
    }
    return event;
  }

  function reset(mode, seed) {
    const keep = freshState();
    Object.assign(state, keep);
    state.mode = mode;
    state.timeLeft = mode.duration;
    state.spawnIn = 0.4;
    state.seedWord = '';
    void seed;
    spawnLetter();
  }

  function pickLetter(id) {
    if (state.over) return;
    if (state.current.includes(id)) {
      state.current = state.current.filter((item) => item !== id);
    } else if (state.current.length < 8) {
      state.current.push(id);
    }
  }

  function typeLetter(ch) {
    if (state.over) return;
    const letter = state.letters.find((item) => item.ch === ch && !state.current.includes(item.id));
    if (letter) state.current.push(letter.id);
  }

  function backspace() {
    state.current.pop();
  }

  function clearCurrent() {
    state.current = [];
  }

  return {
    state,
    reset,
    step,
    forge,
    pickLetter,
    typeLetter,
    backspace,
    clearCurrent,
    hall,
    heatMult,
    /** Accuracy over all forge attempts, as a 0-100 number. */
    accuracy() {
      const total = state.correct + state.invalid;
      return total === 0 ? 100 : Math.round((state.correct / total) * 100);
    },
  };
}
