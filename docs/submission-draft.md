# Submission draft (not posted)

> Draft for yongfu-li/eda-learning #72 "Detail Routing - Lesson 04". **Not posted.** Posting, closing the issue or
> contacting anyone is a separate step the author takes (or asks for) explicitly.

---

Hi, my Lesson 04 (Lee maze routing, `module02-01-lee-maze`) is ready:

- Website: https://su3037.github.io/detail-routing-lesson04-lee-maze/ (English: `?lang=en`)
- Repository: https://github.com/Su3037/detail-routing-lesson04-lee-maze
- Online Python practice: https://su3037.github.io/detail-routing-lesson04-lee-maze/#python

What it covers: Lee's algorithm as BFS on a four-neighbour grid, with an input/output contract, explained
pseudocode, a hand-checked 4 × 3 example with a live execution table, the correctness and termination argument,
O(V + E) cost and what it depends on, and the four result statuses. It has four films (zh + en) with in-film
questions, a step-by-step lab, 8 challenges, a quiz, 12 slides (PDF/PPTX), and in-browser Python practice with an
independent path checker.

While reading the module I found a few issues in the source, documented in `docs/source-audit.md`: the
(4,1)→(7,1) "detour" example is actually a straight 3-step path (a real detour is (4,2)→(7,2), 5 steps); the
start == goal shortcut runs before the blockage check; the browser and Python helpers use different obstacle sets;
and some wrappers fall back to a direct line when Lee fails. The lesson uses corrected behaviour and shows the
original only for comparison.

Thanks!
