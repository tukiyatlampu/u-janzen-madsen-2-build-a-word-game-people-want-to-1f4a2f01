// Boot and the one loop: input is read every frame, the engine advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the letter rain. ?shot=start|play|forge|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { BEST_KEY, HALLS, MODES, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_FORGED, EVENT_HALL, EVENT_HEAT_UP, EVENT_INVALID, EVENT_OVER, createEngine,
} from './engine.js';
import {
  ACTION_BACKSPACE, ACTION_CONFIRM, ACTION_FORGE, ACTION_PAUSE, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, createRenderer,
} from './render.js';
import { stageShot, todaySeed } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

// Console-error collector the headless browser test reads: any uncaught error lands here.
window.__errors = [];
window.addEventListener('error', (event) => {
  window.__errors.push(String(event.message ?? event.error ?? 'unknown error'));
});
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

let engine = createEngine(createRandom(seed));
const renderer = createRenderer();
const input = createInput();
const audio = createAudio();
const status = document.getElementById('status');

let screen = SCREEN_TITLE;
let selectedModeId = 'forge';
let bests = readBests();

function readBests() {
  try {
    return JSON.parse(window.localStorage.getItem(BEST_KEY) ?? '{}') || {};
  } catch {
    return {};
  }
}

function saveBests() {
  try {
    window.localStorage.setItem(BEST_KEY, JSON.stringify(bests));
  } catch {
    // Storage can be off (private windows): bests then last this visit only.
  }
}

function bestFor(modeId) {
  return bests[modeId] ?? 0;
}

function modeById(id) {
  return MODES.find((mode) => mode.id === id) ?? MODES[0];
}

function announce(message) {
  status.textContent = message;
}

function drawAll() {
  renderer.setAccent(HALLS[engine.state.hallIndex]);
  renderer.drawTray(engine.state);
  renderer.drawCurrentWord(engine.state);
  renderer.drawHud(engine.state, bestFor(engine.state.mode.id), engine.state.peakHeat);
}

function selectMode(id) {
  selectedModeId = id;
  audio.click();
  renderer.buildModeCards(bests, selectedModeId, selectMode);
}

function toTitle() {
  screen = SCREEN_TITLE;
  engine = createEngine(createRandom(seed));
  engine.reset(modeById(selectedModeId));
  renderer.buildModeCards(bests, selectedModeId, selectMode);
  renderer.showScreen(SCREEN_TITLE);
  drawAll();
  announce('LETTERFORGE. Pick a mode and press Start.');
}

function startGame(modeId) {
  const mode = modeById(modeId);
  const gameSeed = mode.id === 'daily' ? todaySeed() : Math.floor(Math.random() * 4294967296);
  engine = createEngine(createRandom(gameSeed));
  engine.reset(mode);
  renderer.bindPick((id) => {
    audio.unlock();
    engine.pickLetter(id);
    audio.click();
  });
  screen = SCREEN_PLAY;
  renderer.showScreen(SCREEN_PLAY);
  drawAll();
  announce(`Playing ${mode.name}. ${mode.duration ? `${mode.duration} seconds.` : 'Forge 25 words.'}`);
}

function endGame() {
  screen = SCREEN_OVER;
  const modeId = engine.state.mode.id;
  const best = bestFor(modeId);
  if (engine.state.score > best) {
    bests[modeId] = engine.state.score;
    saveBests();
  }
  renderer.drawOver(engine.state, best);
  renderer.showScreen(SCREEN_OVER);
  audio.over();
  announce(`Game over. Score ${engine.state.score}. Best ${Math.max(best, engine.state.score)}.`);
}

function doForge() {
  const events = engine.forge();
  if (events & EVENT_FORGED) {
    audio.forge(engine.state.history[0]?.points ?? 0);
    if (events & EVENT_HEAT_UP) audio.heatUp();
    if (events & EVENT_HALL) audio.hall();
  } else if (events & EVENT_INVALID) {
    audio.invalid();
  }
  if (events & EVENT_OVER) endGame();
}

function runShot(name) {
  const scene = stageShot(name, engine);
  renderer.bindPick(() => {});
  if (scene.screen === SCREEN_TITLE) {
    renderer.buildModeCards(bests, selectedModeId, () => {});
    const today = new Date();
    document.getElementById('daily-line').textContent = `DAILY SEED — ${today.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase()} · THE SAME LETTERS FOR EVERYONE TODAY`;
  }
  if (scene.screen === SCREEN_OVER) renderer.drawOver(engine.state, scene.best);
  renderer.showScreen(scene.screen);
  let painted = 0;
  function paint() {
    drawAll();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();

  document.getElementById('btn-start').addEventListener('click', () => {
    audio.unlock();
    startGame(selectedModeId);
  });
  document.getElementById('btn-forge').addEventListener('click', () => {
    audio.unlock();
    if (screen === SCREEN_PLAY) doForge();
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    engine.clearCurrent();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    audio.unlock();
    startGame(engine.state.mode.id);
  });
  document.getElementById('btn-modes').addEventListener('click', () => toTitle());
  document.getElementById('btn-resume').addEventListener('click', () => {
    screen = SCREEN_PLAY;
    renderer.showScreen(SCREEN_PLAY);
    announce('Playing.');
  });
  document.getElementById('btn-quit').addEventListener('click', () => toTitle());

  const today = new Date();
  document.getElementById('daily-line').textContent = `DAILY SEED — ${today.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase()} · THE SAME LETTERS FOR EVERYONE TODAY`;

  function handleActions() {
    const actions = input.takeActions();
    const typed = input.takeTyped();
    if (screen === SCREEN_TITLE) {
      if (actions & ACTION_CONFIRM) startGame(selectedModeId);
      return;
    }
    if (screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame(engine.state.mode.id);
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_PLAY;
        renderer.showScreen(SCREEN_PLAY);
        announce('Playing.');
      }
      return;
    }
    // SCREEN_PLAY
    for (const ch of typed) engine.typeLetter(ch);
    if (actions & ACTION_FORGE) doForge();
    else if (actions & ACTION_BACKSPACE) engine.backspace();
    else if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      renderer.showScreen(SCREEN_PAUSED);
      announce('Paused.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // Attract mode: letters rain behind the title overlay.
      engine.step(STEP);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const events = engine.step(STEP);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HALL) audio.hall();
    else if (events & EVENT_HEAT_UP) audio.heatUp();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
      step();
      accumulator -= STEP;
    }
    if (screen !== SCREEN_TITLE && screen !== SCREEN_PLAY) accumulator = 0;
    drawAll();
  }

  // Leaving the tab pauses a running game rather than letting letters cool unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      renderer.showScreen(SCREEN_PAUSED);
      announce('Paused.');
    }
  });

  toTitle();
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
