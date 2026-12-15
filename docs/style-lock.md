# Style lock · Detail Routing Lesson 04

Baselines (house style and mechanisms): **Su3037/cts-lesson07-tapping-points @ `cf5c06b`** (primary) and
Su3037/buffering-lesson03-slew-budget @ `bd29731`, which share one shell (itself from congestion-lesson04-rudy @
`f03945f`). The page shell, CSS, player, checkpoints and Python lab were carried over; the lesson content, the
drawing code (maze board), the lab and the films were replaced.

## Retained tokens and components

| Token / component | Baseline | This lesson | Measured on the rendered page (zh, 1440 / 1024 / 390 px) |
|---|---|---|---|
| Paper background | `#f4f0e7` | same | `rgb(244, 240, 231)` at all three widths, both sites |
| Dark film / lab sections | `#0d2025` | same | `rgb(13, 32, 37)` at all three widths, both sites |
| Display / heading face | Newsreader (+ Noto Serif SC via the "Newsreader Han" stack) | same | `h1` family "Newsreader Han", both sites |
| Body face | Noto Sans SC | same | `body` family "Noto Sans SC", both sites |
| Code / numbers | JetBrains Mono | same | tables, pseudocode, lab readouts |
| Top bar, brand mark + subtitle, zh/EN switch | yes | same layout; new brand glyph | screenshots |
| Numbered module nav `01 … 10` and section heads `NN / name` | yes | same ten sections in the same order | `tests/browser.mjs` "ten sections in order" |
| Hero with eyebrow, serif title, subtitle, byline and fact box | yes | same | screenshots |
| Lesson layout: sticky numbered table of contents + prose with `03.N` parts | yes | same | screenshots |
| Film block: four film cards, player, chapter list, transcript, "Try this frame" | yes | same component (`site/js/player.js`) | screenshots |
| Dark lab: controls row, board left, readout + table right, step-through code panel | yes | same grid; maze controls, queue strip and neighbour verdicts are new | screenshots |
| Challenge cards with tags, two-level hints, answer, progress badge | yes | same | page |
| Python lab (editor, Run / Test / Stop, results, offline download) | yes | same component (`site/python-lab/`) | screenshots |
| Films: 1920×1080, dark frame, small brand line top left, chapter title centre, film type top right, bilingual captions bottom | yes | same scene shell (`site/js/scene.js`, `site/css/film.css`) | film stills |

## Screenshot comparisons

Left: CTS Lesson 07 baseline (`cf5c06b`, served from a local checkout), right: this lesson; same viewport, zh, sections
hero, lesson, films, lab, Python. Measured on both: paper `rgb(244, 240, 231)`, film/lab band `rgb(13, 32, 37)`,
`h1` "Newsreader Han", body "Noto Sans SC", no horizontal overflow, at all three widths (measurement
script output recorded in `docs/verification.md`).

- [1440 px](style-lock/compare-1440.jpg)
- [1024 px](style-lock/compare-1024.jpg)
- [390 px (phone)](style-lock/compare-390.jpg)

## Justified exceptions

- **Fonts were re-subset** for this lesson's text (`scripts/subset_fonts.py`); a glyph check found 159 Chinese characters
  (迷、宫、墙、障、队、溯 …) that the baseline subset did not contain. After re-subsetting, every CJK character in the
  page, captions and data is covered. Typeface, weights and family names are unchanged.
- **Lab controls**: the lesson's own maze controls replace the baseline's graph controls (see `docs/model-spec.md`); number inputs are given a
  fixed width so the control row wraps tidily at 1024 px.
- **Status colours** in the lab and figures are always paired with a text label (found / no path / blocked endpoint / invalid input; in queue / expanded; legal / shortest), so status is never colour-only.
