# LETTERFORGE — forge words from falling letters before they cool

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tukiyatlampu/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/tukiyatlampu/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A small, complete, original word game: letter-ingots rain from real words onto a forge tray, and you forge words from them before they cool. Every letter is hot for 14 seconds — spend it while it glows, quench it in its last 3 seconds for a bonus, and ride the heat from EMBER (×1) to SOLAR (×5). Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No install, no network, no build step: `game/` is plain static files. `main.ts` (Node 22, standard library only) hands the game in by copying `game/` + `screenshots/` to `/output` and writing `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## The twist — HEAT

- Letters arrive hot and cool in 14 seconds, then turn to slag and leave the tray.
- Forging a word climbs the forge: EMBER ×1 → WARM ×1.5 → HOT ×2 → MOLTEN ×3 → SOLAR ×5. Stall 7 seconds and it cools a tier.
- A letter forged in its last 3 seconds pays QUENCH +50 × heat.
- Wrong words cool the forge a tier and break your streak; streaks add +5 per step.
- The letter rain is seeded from real words; if the tray ever strands with no word, the forge restokes it with a fresh word.

## Modes and halls

5 modes: FORGE (90s classic), BLITZ (60s, letters twice as fast), LADDER (each word must start with the last letter of the one before), DAILY (one seed for everyone each day), ZEN (no timer, forge 25 words). 4 forge halls — EMBER YARD, BRASS WORKS, MOLTEN CORE, STAR ANVIL — unlock every 8 forge points (a 6+ letter word counts triple, a 5-letter word double), each with its own palette, faster rain, and longer words. 1,551 words, 3–8 letters, validated by script.

## Controls

Type letters or click tiles to build a word · Enter forge · Backspace undo · Esc pause. Keyboard and mouse both work.

## Files

- `game/index.html` — the page and all styling (1280×720 stage, scaled to the window)
- `game/src/config.js` — modes, halls, heat tiers, scoring, palettes
- `game/src/words-3-4.js`, `words-5-6.js`, `words-7-8.js` — the 1,551-word list, by length
- `game/src/engine.js` — the rules as pure logic (no DOM; headlessly testable)
- `game/src/render.js` — HUD, tray, history, screens
- `game/src/input.js` — keyboard input · `game/src/audio.js` — synthesized sound effects
- `game/src/shots.js` — the `?shot=start|play|forge|end` screenshot scenes (seeded autopilot)
- `game/src/main.js` — boot, loop, screen state machine
- `main.ts` — the hand-in program · `serve.ts` — local static server
- `screenshots/` — 1-play (cover), 2-start, 3-forge, 4-end, real renders of the game
- `TEST_RESULTS.md` — the headless playtest log · `GATE-EVIDENCE.md` — gate checks

## Test

```sh
node /tmp/playtest.mjs   # full games through the real engine (see TEST_RESULTS.md)
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=tukiyat-99&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
