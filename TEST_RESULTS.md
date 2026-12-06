# LETTERFORGE — Test Results

**Competition:** `u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01` — "Build a Word Game People Want to Play", $100, FREE, closes 2026-12-06T20:00:00Z (07 Dec 03:00 WIB).
**Package:** `~/workspace/makefun-bounty/submissions/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/`
**Date:** 2026-12-06 (final verification run 07:05–07:20 WIB)

## Judge (gpt-6.1-sol, Mode MAX, 2-pass)

| Pass | Score | Verdict |
|---|---|---|
| 1 (~06:50 WIB) | **76/100** | 5 fixable weaknesses found |
| 2 (~07:05 WIB) | **88/100** | All 5 fixed and proven; below mid-90s only on unproven sustained strategic variety + the hall economy question — see Balance below, which now answers it |

Pass 2 was a text-only re-judge (prompt `/tmp/judge2.txt`, output `/tmp/judge2-out.json`, 5,250 in / 3,826 out tokens): the judge verified the fix arithmetic and the test evidence, but did not inspect screenshots or source itself. Its per-criterion verdicts: (1) complete game — PASS; (2) fun/depth — STRONG, modes mostly reframe the core; (3) feel/polish — interaction fixes pass; (4) look — coherent concept, visual execution unverified by the judge (screenshots were visually verified by the builder instead — see below); (5) structure — naming fix passes.

## Headless playtest — 21/21 PASS (`/tmp/playtest.mjs`, engine-only, 1/60s steps)

- FORGE ends over — score 13,500, 26 words, peak heat SOLAR (tier 4), hall 3, deterministic same-seed (13,500 vs 13,500)
- BLITZ ends over — score 20,635, 33 words
- LADDER: first word forged; wrong start rejected (events=66 = INVALID+HEAT_DOWN); chain word accepted after 'cat' → 'tide'
- Invalid word rejected; too-short word rejected; expired letter becomes slag (slag=1)
- ZEN ends at exactly 25 words; DAILY seed deterministic (13,375 vs 13,375)
- suggestWord never returns an unspellable or invalid word
- QUENCH × heat multiplier: SOLAR + 3 cooling letters for "cat" = exactly 1,200 (9×10×5 + 3×50×5)
- Hall progress +3 for a 6-letter word ("carpet")
- **Restoke (adversarial): 30 chaotic seeds, all 3 timed modes, random wrong forges — 0 stranded steps after any step, 86 restokes fired**

## Browser interaction test — 14/14 PASS (`/tmp/cdp-test.mjs`, real CDP keyboard + pointer events)

Title screen visible on load; 5 mode cards rendered; START hides title; HUD mode FORGE; tray fills and spells a word from the live DOM; typed letters appear in current word; selection badges spell the word in pick order; Enter forges (score > 0, history = 1); click selects a tile; Backspace undoes; Esc pauses; Esc resumes; 0 uncaught JS errors.

## Balance — no dominant strategy (`/tmp/balance.mjs`, 20 seeds, FORGE 90s)

| Strategy | Avg score | Avg words | Time to STAR ANVIL |
|---|---|---|---|
| Short-first (impatient, grab shortest word) | 13,179 | 26.8 | 80.3s |
| Long-first (patient, wait for 5+ letters) | 13,205 | 19.6 | 80.1s |

Both strategies reach the final hall in ~80s and score within 1% — the choice is risk (waiting, letters cooling) vs reward (bigger forges), not a solved optimum. Hall progress pays +3 for 6+ letters, +2 for 5 letters, +1 otherwise; halls unlock every 8 forge points.

## Balance bug found and fixed during this run

`nextTargetWord` scanned lengths ascending and always stopped at length 3, so **every hall rained 3-letter words** regardless of the hall's min/max lengths — the "rain favours N–M-letter words" copy was false in the engine. Fixed: a random length inside the hall's range is picked first (fallback to other lengths). Verified by the balance run changing (scores moved) and by the re-captured cover screenshot showing "rain favours 3–5-letter words" in EMBER YARD / BRASS WORKS.

## Wordlist — script-verified (`/tmp/check-words2.mjs`)

1,551 unique words, zero duplicates: WORDS_3 = 353, WORDS_4 = 825, WORDS_5 = 167, WORDS_6 = 128, WORDS_7 = 47, WORDS_8 = 31. All exactly their bucket length, all lowercase a–z.

## Screenshots — visually verified (read as images)

| File | Bytes | Shows |
|---|---|---|
| `screenshots/1-play.jpg` (cover) | 94,061 | FORGE mid-game: score 1,420, HOT ×2, BRASS WORKS, streak 5, "HALL UNLOCKED — BRASS WORKS · FORGED BUMP +340", history BUMP/ALLOW/ARM/PAW/BORDER, goal line "rain favours 3–5-letter words · Next hall in 8 forge points — 6+ letter words count triple" |
| `screenshots/2-start.jpg` | 115,294 | Title + twist/rules/controls panels + 5 mode cards + START FORGING |
| `screenshots/3-forge.jpg` | 92,170 | BLITZ, SOLAR ×5, MOLTEN CORE, forged "CARPET" +1,865 |
| `screenshots/4-end.jpg` | 48,214 | Debrief: GRAND FORGEMASTER 15,350, stats grid, PLAY AGAIN |

All ≤ 256 KiB, long side 1280, short side 720. Selection badges (numbered pick order) and muted life bars visible in 1-play.jpg.

## Dossier / entrypoint (`main.ts`)

`MAKEFUN_OUTPUT_DIR=/tmp/wg-out node main.ts` — exit 0. Dossier 543,334 B; dossier text 74,447 B (cap 163,840); 4 images, cover index 0; 12 source files included fully. No network references in `game/` (all `data:` or in-game files); `game/` total under 48 MiB.

## Zero-fail QA

No build step (Node 22 stdlib only, no dependencies). `node main.ts` exit 0; playtest exit 0 (21/21); browser test exit 0 (14/14); wordlist check ALL-OK; balance script exit 0. No errors in any run.
