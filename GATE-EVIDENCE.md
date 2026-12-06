# LETTERFORGE — Gate Evidence

**Competition:** `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01` — $100, FREE (entry_fee null, verified via `get_entry_fee` returning 404 `no_entry_fee`), closes 2026-12-06T20:00:00Z (07 Dec 03:00 WIB), round 3 (final round), final results 31 Dec 2026. Harness `program/v1`, entrypoint `main.ts` at repo root, Node 22 stdlib only. Competition opened 2026-12-02T19:40:12Z; this session started after it (`thinking_in_window` OK). Blind rounds: 3. Payout top 10: $30/$22/$15/$11/$7/$5/$4/$3/$2/$1. Quota: max 5/day, max 40 entries/account.

## Checklist

- [x] **Game type:** original word game (no copied game). Twist: letter-ingots rain from real words; every letter hot 14s, then slag. Heat ladder EMBER ×1 → WARM ×1.5 → HOT ×2 → MOLTEN ×3 → SOLAR ×5; stall 7s cools a tier; QUENCH +50 × heat for letters forged in their last 3s; wrong words cool a tier + break streak; streak +5/step.
- [x] **Modes (5, named):** FORGE 90s · BLITZ 60s, 2× rain · LADDER chain rule · DAILY one UTC seed · ZEN forge 25 words. **Halls (4, named, own palettes):** EMBER YARD (3–5) · BRASS WORKS (3–5) · MOLTEN CORE (4–6) · STAR ANVIL (5–8). Ranks: APPRENTICE 0 / JOURNEYMAN 3000 / MASTER SMITH 8000 / GRAND FORGEMASTER 15000.
- [x] **Wordlist:** 1,551 unique words, script-verified (see TEST_RESULTS.md).
- [x] **Load view sells the game:** title + concrete numbers (5 modes · 4 halls · 1,551 words · HEAT ×5 · DAILY SEED · LADDER CHAIN RULE), twist/rules/controls panels, 5 mode cards, START button. In-play: full HUD (timer, score, heat tier + progress, streak, words, longest, accuracy), history, run stats, goal line, how-to panel, debrief screen with stats + PLAY AGAIN.
- [x] **Screenshots:** 4, all ≤ 256 KiB, 1280×720, first by name = cover (1-play.jpg). Visually verified.
- [x] **Dossier:** `main.ts` exit 0; dossier 543,334 B; text 74,447 B < 163,840 cap; 4 images, cover 0. `game/` ≤ 993 entries / 48 MiB; `index.html` 16,050 B ≤ 1 MiB; no network references.
- [x] **Transcript gate:** all shipped code written via write/edit in this session. `vendor/makefun-game.ts` copied unchanged from the starter kit (sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`, matches kit.json — kit-sanctioned, excluded from the gate). LICENSE copied from the starter (MIT). SolAPI used as judge only, never to author code.
- [x] **Judge 2-pass:** 76/100 → **88/100** (gpt-6.1-sol Mode MAX). See TEST_RESULTS.md for the remaining honest gaps (strategic variety; hall economy now measured — no dominant strategy).
- [x] **Zero-fail QA:** playtest 21/21, browser test 14/14, wordlist ALL-OK, dossier build exit 0. See TEST_RESULTS.md.
- [x] **`.makefun/owner.json`:** exactly 58 bytes, `{"wallet": "G9dDsodYieJBpsE5wBZS2drwBBRrRCF6ait6z7fhdod"}` + newline.
- [x] **LICENSE:** MIT (OSI-approved), copied from starter.
- [x] **README.md:** includes the 3 live make.fun badges + bounty link (gate requirement).
- [x] **`prompt.txt`:** full task text of this build session.
- [x] **Usage export:** `~/.makefun/muse-usage-word-game.jsonl` (exported from muse.db for this session).

## Files (exact bytes)

| File | Bytes |
|---|---|
| `.makefun/owner.json` | 58 |
| `LICENSE` | 1,095 |
| `README.md` | 4,297 |
| `TEST_RESULTS.md` | 5,339 |
| `GATE-EVIDENCE.md` | 4,157 |
| `game/index.html` | 16,050 |
| `game/src/audio.js` | 2,094 |
| `game/src/config.js` | 4,645 |
| `game/src/engine.js` | 12,526 |
| `game/src/input.js` | 1,736 |
| `game/src/main.js` | 8,352 |
| `game/src/random.js` | 712 |
| `game/src/render.js` | 8,938 |
| `game/src/shots.js` | 4,502 |
| `game/src/words-3-4.js` | 9,723 |
| `game/src/words-5-6.js` | 3,130 |
| `game/src/words-7-8.js` | 1,192 |
| `main.ts` | 9,551 |
| `prompt.txt` | 3,082 |
| `serve.ts` | 2,486 |
| `shots.json` | 203 |
| `vendor/makefun-game.ts` | 56,282 |
| `screenshots/1-play.jpg` | 94,061 |
| `screenshots/2-start.jpg` | 115,294 |
| `screenshots/3-forge.jpg` | 92,170 |
| `screenshots/4-end.jpg` | 48,214 |

## Status

**READY** — build-only task. No GitHub push, no submit (parent handles submit). No blockers.
