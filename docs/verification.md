# Verification · 验证记录

Every result below was produced by running the command shown, in the cloud work environment on 2026-12-07
(Node 22.23.5, Playwright 1.63.0 / Chromium headless shell 1243, FFmpeg 6.1.1, Python 3.13; voice in a Python 3.12
venv). Nothing was skipped unless it says so. Reports: `build/*.json` (not committed; regenerate with the commands).

## Summary

| Command | Result |
|---|---|
| `node --test tests/*.test.mjs` | **36 / 36** pass: domain goldens (T, chain, bend, source fork, crossing, duplicate edge, label-only tap, cycle, example MMM tree T1–T5, degree sum 22), validation, grading of all 8 challenges (right answer passes, typical wrong answer fails, c6 brute-force proves several valid repairs), content parity zh/en, JS vs Python reference on 300 seeded random graphs plus metamorphic checks (reverse, shuffle, move, duplicated edge), upstream-helper comparison views against the recorded probes |
| `python3 -m pytest -q tests/` | **4 / 4** pass: the reference passes all 29 cases, the untouched starter is all TODO, the browser bundle equals the sources, hand goldens |
| `node tests/browser.mjs` (local server under `/cts-lesson07-tapping-points/`) | **18 / 18** pass: zh 1440, en 1024, zh 390 load with no errors and no horizontal overflow, ten sections in order; example tree; moving never changes degrees; adding an edge makes a cycle and undo restores; include-source switch; c4 and c6 graded from the lab graph; c5 wrong answer explained; film frame → lab → back to the same time; language switch keeps the lab graph |
| `node tests/browser-python.mjs` | **6 / 6** pass: starter TODO; a wrong threshold (> 3) fails and the picture shows the missing branch; reference 29 / 29 and the picture matches; traceback; infinite loop stopped by the timeout, then Python recovers; draft survives reload and language switch |
| `node scripts/check-media.mjs` | **151 / 151** pass: for each of the 8 films, codec, frame count = round(clock × 30), duration, full decode, render record and source hashes, clock hash and kind, soundtrack present and audible, every voice take in the mix, caption and chapter VTT; decoded frames vs a fresh `renderAt(t)` (PSNR ≥ 32 dB, measured 36–43 dB); exact frame map; slide PDFs with page numbers |

## Films

| Film | Kind | zh | en | Audio |
|---|---|---|---|---|
| 科普 story | music | 3:09.8 (5695 frames) | 3:09.8 (5695) | "We Never (Remix)", Hi Noise / 秋成 (private file, not committed) |
| 精讲 concise | voice | 2:56.4 (5292) | 2:39.4 (4781) | Qwen3-TTS serena / VoxCPM2 over the ducked original score |
| 进阶 advanced | reading | 2:41.7 (4851) | 2:41.7 (4851) | original score |
| 实验演示 lab | voice | 1:22.7 (2480) | 1:11.4 (2141) | same voices; screenshots of the real page (`scripts/record-walk.mjs`) |

## Issues found and fixed during verification

- The font subsets inherited from the baseline lacked about 120 characters used here (叶, 删, 拐, 弧 …), so text fell
  back to a system font. Fonts were re-subset; the lab walkthrough was re-recorded and all eight films and both slide
  decks were rebuilt afterwards.
- The local test server did not serve `.wasm` with `application/wasm`, so Pyodide failed to start in tests; fixed in
  `scripts/serve.mjs`.
- A language switch lost the lab graph, because the lab's first change event overwrote the saved state; the saved
  state is now read before the lab is created.
- The browser Python test could read the result of the previous run; it now resets the state before each run.

## Not done / not claimed

Byte-identical MP4 across machines; a listening review of the narration (an automatic Whisper round trip is
provided in `scripts/voice/asr_check.py`; see `docs/voice-casting.md`); rebuilding the story soundtrack from the
repository alone (the track is not committed); screen-reader testing with real assistive technology; a learner study.
Live-site checks are recorded in `docs/handoff-state.md` after deployment.

## Revision 2026-12-08: open-lesson wording and film polish

- Wording: films, narration, captions, slides, site text and docs now present the material as an open lesson built on the source course; the worked net/chip is "the example". Changed narration lines were re-voiced.
- Film layout: boards frame the net bounding box at a larger font; every board label goes through a greedy placer that avoids wires, nodes and other labels; panel text is 28 px.
- Lab walkthrough: recorded at 2× pixel density and zoomed per step to the part of the page being used; the Python step now runs the reference solution so the result cards are visible.
- Encoding: libx264 CRF 18.
- Checks: `npm run check:frames` reports 86 frames with 0 issues (text overlap, text below 16.5 px, text outside the board, panel overflow); `scripts/check-media.mjs` 151/151; browser and Pyodide tests pass; node unit tests and pytest pass.

## Revision 2026-12-08 (later): in-film checkpoints and Try it panel

- Each film stops at 2–3 key moments (11 per lesson) with a multiple-choice question placed at the end of the cue just before the film gives the answer. The film continues only after a correct answer; a wrong choice shows a hint. Seeking past an unanswered checkpoint returns to it. A "Pause for questions" switch turns this off.
- Beside the video, a "Try it" panel holds a small interactive model for the current question; all its numbers come from `site/js/domain.js`, the same code as the lab.
- `tests/checkpoints.test.mjs` checks every checkpoint's cue, answer index and zh/en text, and recomputes each stated answer with the domain code. `tests/browser.mjs` checks stop → wrong → right → continue, and the return to an unanswered checkpoint.
