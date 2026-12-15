# Content licence

Code (`site/js`, `scripts`, `tests`, `exercises/python/*.py`) is under the MIT licence in `LICENSE`.

The lesson content written for this project (captions and transcripts, page text, slides, challenge and quiz
text, the rendered films, figures) is licensed under
[Creative Commons Attribution 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/),
© 2026 Su3037.

Exceptions:

- Fonts in `site/fonts/` are under the SIL Open Font License 1.1 (texts beside them).
- The music in `site/media/story.{zh,en}.mp4` is “We Never (Remix)（若如初见）” by Hi Noise / 秋成. It is credited, is
  not covered by CC BY 4.0, and the recording is not in this repository.
- The narration in `media-source/voice/` and in the narrated films is synthesised with Qwen3-TTS (zh) and VoxCPM2
  (en), both Apache-2.0; the narration text is this project's CC BY 4.0 content.
- The source instance in `fixtures/lee-fixtures.json` (`source`: the 12 × 8 grid, blockage (5, 2, 2, 2), cells A–F
  and nets of `tiny_dr.json`) and the module structure and examples are adapted from the open course
  `yongfu-li/eda-learning` (CC BY 4.0, `courses/learn_routing` @ 003bcd4; see `docs/source-audit.md`). Changes: one
  explicit obstacle model, validation before the start = goal shortcut, a corrected detour example, explicit pin
  nudging, a parent map with an efficient FIFO, no fallback paths, new small fixtures and new teaching text.
