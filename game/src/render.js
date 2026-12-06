// LETTERFORGE renderer: reads engine state and paints the DOM. It never changes the
// rules — every number on screen comes from the engine or the config.
import { COOLING_AT, HALL_EVERY, HALLS, HEAT, LETTER_LIFE, MODES, RANKS, STAGE, TRAY_MAX, ZEN_TARGET_WORDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function $(id) {
  return document.getElementById(id);
}

export function createRenderer() {
  const stage = $('stage');
  const trayEl = $('tray');
  const tiles = new Map();
  let pickFn = null;

  function fitStage() {
    const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
    stage.style.transform = `scale(${scale})`;
  }
  window.addEventListener('resize', fitStage);
  fitStage();

  function setAccent(hall) {
    stage.style.setProperty('--accent', hall.accent);
    stage.style.setProperty('--accent-soft', hall.accentSoft);
    stage.style.background = `radial-gradient(1100px 500px at 50% -10%, ${hall.panel} 0%, ${hall.bg} 55%, #100c09 100%)`;
  }

  function drawTray(state) {
    const seen = new Set();
    for (const letter of state.letters) {
      seen.add(letter.id);
      let tile = tiles.get(letter.id);
      if (!tile) {
        tile = document.createElement('div');
        tile.className = 'tile';
        tile.innerHTML = '<span class="ch"></span><span class="secs"></span><span class="pick"></span><span class="life"><i></i></span>';
        tile.addEventListener('click', () => pickFn && pickFn(letter.id));
        tiles.set(letter.id, tile);
        trayEl.appendChild(tile);
      }
      tile.querySelector('.ch').textContent = letter.ch.toUpperCase();
      tile.querySelector('.secs').textContent = `${Math.ceil(letter.life)}s`;
      // The pick-order badge: selection and the word buffer above the tray are drawn
      // from the same ordered list, so they can never disagree.
      const pickIndex = state.current.indexOf(letter.id);
      tile.querySelector('.pick').textContent = pickIndex >= 0 ? String(pickIndex + 1) : '';
      tile.querySelector('.life i').style.width = `${Math.max(0, (letter.life / LETTER_LIFE) * 100)}%`;
      tile.classList.toggle('cooling', letter.life <= COOLING_AT);
      tile.classList.toggle('sel', state.current.includes(letter.id));
    }
    for (const [id, tile] of [...tiles]) {
      if (!seen.has(id)) {
        tile.remove();
        tiles.delete(id);
      }
    }
    for (let i = state.letters.length; i < TRAY_MAX; i += 1) {
      let slot = trayEl.querySelector(`[data-slot="${i}"]`);
      if (!slot) {
        slot = document.createElement('div');
        slot.className = 'tile slot';
        slot.dataset.slot = String(i);
        slot.innerHTML = '<span class="ch">·</span>';
        trayEl.appendChild(slot);
      }
    }
    for (const slot of [...trayEl.querySelectorAll('[data-slot]')]) {
      if (Number(slot.dataset.slot) < state.letters.length) slot.remove();
    }
    // Keep tray order: letters first (in state order), then empty slots.
    const order = [...state.letters.map((letter) => tiles.get(letter.id)), ...[...trayEl.querySelectorAll('[data-slot]')]];
    order.forEach((el) => el && trayEl.appendChild(el));
  }

  function drawCurrentWord(state) {
    const el = $('current-word');
    if (state.current.length === 0) {
      el.innerHTML = '<span class="cw-empty">CLICK LETTERS OR TYPE TO BUILD A WORD</span>';
      return;
    }
    el.innerHTML = state.current.map((id) => {
      const letter = state.letters.find((item) => item.id === id);
      return `<span class="cw-letter">${letter ? letter.ch.toUpperCase() : ''}</span>`;
    }).join('');
  }

  function drawHud(state, best, peakHeat) {
    const mode = state.mode;
    $('hud-mode').textContent = mode.name;
    $('hud-score-num').textContent = String(state.score);
    $('hud-best').textContent = String(best);
    const heat = HEAT[state.heatTier];
    $('heat-name').textContent = heat.name;
    $('heat-mult').textContent = `×${heat.mult}`;
    const segs = $('heat-segs').querySelectorAll('i');
    segs.forEach((seg, i) => seg.classList.toggle('on', i <= state.heatTier));
    $('hud-hall').textContent = HALLS[state.hallIndex].name;
    const dots = $('hall-dots').querySelectorAll('i');
    dots.forEach((dot, i) => dot.classList.toggle('on', i <= state.hallIndex));
    $('hud-streak').textContent = String(state.streak);
    $('hud-words').textContent = String(state.wordsForged);
    $('hud-longest').textContent = state.longestWord ? state.longestWord.toUpperCase() : '—';
    $('hud-accuracy').textContent = `${state.correct + state.invalid === 0 ? 100 : Math.round((state.correct / (state.correct + state.invalid)) * 100)}%`;
    if (mode.duration > 0) {
      $('timer-name').textContent = 'TIME LEFT';
      $('timer-text').textContent = `${Math.ceil(state.timeLeft)}s`;
      $('timer-fill').style.width = `${(state.timeLeft / mode.duration) * 100}%`;
    } else {
      $('timer-name').textContent = 'WORDS TO GO';
      $('timer-text').textContent = `${state.wordsForged}/${ZEN_TARGET_WORDS}`;
      $('timer-fill').style.width = `${(state.wordsForged / ZEN_TARGET_WORDS) * 100}%`;
    }
    $('stat-words').textContent = String(state.wordsForged);
    $('stat-longest').textContent = state.longestWord ? `${state.longestWord.toUpperCase()} (${state.longestWord.length})` : '—';
    $('stat-streak').textContent = String(state.bestStreak);
    $('stat-heat').textContent = `${HEAT[peakHeat].name} ×${HEAT[peakHeat].mult}`;
    $('stat-slag').textContent = String(state.slag);
    $('stat-restokes').textContent = String(state.restokes);
    const list = $('history-list');
    if (state.history.length === 0) {
      list.innerHTML = '<li class="empty">No words forged yet — the anvil is waiting.</li>';
    } else {
      list.innerHTML = state.history.map((item) => (
        `<li><b>${item.word.toUpperCase()}</b><span>+${item.points} · ×${item.mult}${item.quench > 0 ? ' · QUENCH' : ''}</span></li>`
      )).join('');
    }
    $('mode-goal').innerHTML = `<b>GOAL — ${mode.name}:</b> ${mode.goal}.<br>Hall ${state.hallIndex + 1} of ${HALLS.length}: ${HALLS[state.hallIndex].name}, rain favours ${HALLS[state.hallIndex].minLen}–${HALLS[state.hallIndex].maxLen}-letter words. Next hall in ${HALL_EVERY - state.hallProgress} forge point${HALL_EVERY - state.hallProgress === 1 ? '' : 's'} — 6+ letter words count triple, 5-letter words double.`;
    const banner = $('banner');
    banner.textContent = state.banner;
    banner.className = state.bannerKind || 'info';
  }

  function buildModeCards(bests, selectedId, onSelect) {
    const wrap = $('mode-cards');
    wrap.innerHTML = '';
    for (const mode of MODES) {
      const card = document.createElement('div');
      card.className = `mode-card${mode.id === selectedId ? ' sel' : ''}`;
      card.innerHTML = `<div class="mc-tag">${mode.tag}</div><div class="mc-name">${mode.name}</div><div class="mc-desc">${mode.desc}</div><div class="mc-best">BEST ${bests[mode.id] ?? 0} · ${mode.duration ? `${mode.duration}s` : 'ENDLESS'}</div>`;
      card.addEventListener('click', () => onSelect(mode.id));
      wrap.appendChild(card);
    }
  }

  function drawOver(state, best) {
    const rank = [...RANKS].reverse().find((item) => state.score >= item.min) ?? RANKS[0];
    $('over-rank').textContent = rank.name;
    $('over-rank-line').textContent = rank.line;
    $('over-score').textContent = String(state.score);
    const accuracy = state.correct + state.invalid === 0 ? 100 : Math.round((state.correct / (state.correct + state.invalid)) * 100);
    const cells = [
      [String(state.wordsForged), 'WORDS FORGED'],
      [state.longestWord ? state.longestWord.toUpperCase() : '—', 'LONGEST WORD'],
      [String(state.bestStreak), 'BEST STREAK'],
      [`${HEAT[state.peakHeat ?? 0].name} ×${HEAT[state.peakHeat ?? 0].mult}`, 'PEAK HEAT'],
      [`${accuracy}%`, 'ACCURACY'],
      [HALLS[state.hallIndex].name, 'HALL REACHED'],
    ];
    $('over-stats').innerHTML = cells.map(([v, k]) => `<div class="cell"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('');
    const bestLine = state.score >= best && state.score > 0 ? ' · NEW BEST!' : '';
    $('over-score-lbl').textContent = `FINAL SCORE · BEST ${Math.max(best, state.score)}${bestLine}`;
  }

  function showScreen(name) {
    $('screen-title').classList.toggle('hidden', name !== SCREEN_TITLE);
    $('screen-over').classList.toggle('hidden', name !== SCREEN_OVER);
    $('screen-paused').classList.toggle('hidden', name !== SCREEN_PAUSED);
  }

  return {
    drawTray,
    drawCurrentWord,
    drawHud,
    buildModeCards,
    drawOver,
    showScreen,
    setAccent,
    fitStage,
    /** Wire a tile's click to the engine's pickLetter. */
    bindPick(pick) {
      pickFn = pick;
    },
  };
}
