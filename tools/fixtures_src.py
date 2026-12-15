"""Source of fixtures/lee-fixtures.json. Run: python3 tools/fixtures_src.py

Every maze used by the lesson page, lab, films, slides, challenges and Python practice. Expected values written
here were reasoned by hand (research/hand-fixtures.json in the December 15 pack, re-derived below) and are asserted
again by tests/domain.test.mjs against site/js/domain.js and by tests/test_python.py against the Python reference.
"""
import json
from pathlib import Path


def T(zh, en):
    return {"zh": zh, "en": en}


def maze(nx, ny, start, goal, title, blocked=(), rects=(), **more):
    d = {"title": title, "nx": nx, "ny": ny, "start": list(start), "goal": list(goal), "blocked": [list(c) for c in blocked]}
    if rects:
        d["rects"] = [list(r) for r in rects]
    d.update(more)
    return d


SRC_RECT = [(5, 2, 2, 2)]
mazes = {
    # the small fully worked example (lesson 03.3, concise film): 4 x 3, two-cell wall, a U-turn
    "tiny": maze(4, 3, (0, 0), (3, 0), T("小例子 4 × 3", "Tiny 4 × 3"), [(1, 0), (1, 1)],
                 expect={"steps": 7, "path": [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [3, 2], [3, 1], [3, 0]], "discovered": 10}),
    "open5": maze(5, 5, (0, 0), (4, 4), T("空网格 5 × 5", "Open 5 × 5"), expect={"steps": 8}),
    "wallGap": maze(5, 5, (0, 2), (4, 2), T("墙与缺口", "Wall with a gap"), [(2, 0), (2, 1), (2, 2), (2, 3)],
                    expect={"steps": 8, "manhattan": 4}),
    "srcStraight": maze(12, 8, (4, 1), (7, 1), T("源码例子：(4,1)→(7,1)", "Source example (4,1)→(7,1)"), rects=SRC_RECT,
                        expect={"steps": 3, "path": [[4, 1], [5, 1], [6, 1], [7, 1]]}),
    "srcDetour": maze(12, 8, (4, 2), (7, 2), T("真正的绕行：(4,2)→(7,2)", "A real detour (4,2)→(7,2)"), rects=SRC_RECT,
                      expect={"steps": 5, "path": [[4, 2], [4, 1], [5, 1], [6, 1], [7, 1], [7, 2]]}),
    "unreachable": maze(3, 3, (0, 1), (2, 1), T("无路可走", "No path"), [(1, 0), (1, 1), (1, 2)], expect={"steps": None}),
    "same": maze(3, 3, (1, 1), (1, 1), T("起点即终点", "Start = goal"), expect={"steps": 0, "path": [[1, 1]]}),
    "sameBlocked": maze(3, 3, (1, 1), (1, 1), T("被挡住的同一点", "Blocked start = goal"), [(1, 1)], expect={"status": "blocked-endpoint"}),
    "twoWays": maze(5, 3, (0, 1), (4, 1), T("两条最短路", "Two shortest routes"), [(2, 1)], expect={"steps": 6}),
    # source context: net E-F of tiny_dr.json after the source's pin nudging (E (5,3) -> (4,3), F (6,3) -> (7,3))
    "sourceEF": maze(12, 8, (4, 3), (7, 3), T("源码实例：线网 E–F（引脚已挪出）", "Source instance: net E–F (pins nudged)"), rects=SRC_RECT,
                     expect={"steps": 5}),
    # lab edits / challenges
    "repair": maze(6, 4, (0, 1), (5, 1), T("修路：移走一格", "Repair: remove one cell"), [(3, 0), (3, 1), (3, 2), (3, 3)], expect={"steps": None}),
    "layerQ": maze(6, 5, (1, 2), (5, 2), T("预测波前", "Predict the wavefront"), [(3, 1), (3, 2), (3, 3)], expect={"steps": 6}),
    "transfer": maze(7, 5, (0, 0), (6, 4), T("迁移：L 形障碍", "Transfer: L-shaped block"), [(2, 0), (2, 1), (2, 2), (2, 3), (3, 3), (4, 3), (5, 3)],
                     expect={"steps": 12}),
    "fresh": maze(8, 6, (0, 5), (7, 0), T("新迷宫", "Fresh maze"), [(1, 4), (2, 4), (3, 4), (4, 4), (5, 4), (6, 4), (6, 3), (6, 2), (1, 1), (2, 1), (3, 1), (4, 1), (5, 1)],
                  expect={"steps": 12}),
    # wide decorative maze for the story film (illustration only)
    "story": maze(16, 9, (1, 4), (14, 4), T("示意迷宫", "Illustrative maze"),
                  [(4, y) for y in range(0, 7)] + [(8, y) for y in range(2, 9)] + [(11, y) for y in range(0, 6)] + [(12, 7), (13, 7)],
                  expect={}),
}

# Hand reasoning, written out so a reader can check it (also asserted by the tests):
#  tiny: free cells 12 - 2 = 10; the wall at x = 1 (rows 0-1) forces the route over row 2: 0,0 -> 0,2 (2) -> 3,2 (5)
#        -> 3,0 (7). Both final descents (via 3,1 or via 2,1 / 2,0) take 7; with +x,-x,+y,-y the parent of 3,0 is 3,1.
#  wallGap: the only opening is (2,4): 0,2 -> 0,4 (2) -> 2,4 (4) -> 4,4 (6) -> 4,2 (8); Manhattan bound 4 is impossible.
#  srcStraight: the rectangle covers x 5-6, y 2-3, so row y = 1 is free: three moves straight.
#  srcDetour: row y = 2 is blocked at x = 5, 6. Below: (4,1) ... (7,1) then (7,2) = 5 moves; above: rows 4 = 7 moves.
#  twoWays: around (2,1) above or below, each 6 moves: 4 horizontal + 2 vertical.
#  sourceEF: E and F rounded into the rectangle and were nudged to (4,3) and (7,3); over the top (y = 4) is 5 moves.
#  repair: removing (3,1) gives 5 moves, (3,0) or (3,2) give 7, (3,3) gives 9.
#  layerQ: the wall at x = 3 (rows 1-3) forces the route through row 0 or row 4. Over the top:
#          1,2 -> 2,2 (1) -> 2,4 (3) -> 3,4 (4) -> 5,4 (6) -> 5,2 (8); under the bottom is also 8. Manhattan bound 4.
mazes["layerQ"]["expect"]["steps"] = 8
#  transfer: the L (x = 2 rows 0-3, then row 3 for x 2-5) leaves row 4 as the only way past x = 2, and row 4 then
#            runs straight to (6,4): 4 up + 6 right = 10 moves, equal to the Manhattan bound, so many routes tie.
mazes["transfer"]["expect"]["steps"] = 10
#  fresh: the top wall (row 4, x 1-6), the column x = 6 (rows 2-4) and the lower wall (row 1, x 1-5) still leave the
#         border route 0,5 -> 7,5 -> 7,0: 7 + 5 = 12 moves = the Manhattan bound.
mazes["fresh"]["expect"]["steps"] = 12

source_fixture = {
    "chip": {"W": 12, "H": 8}, "grid": {"nx": 12, "ny": 8}, "track_capacity": 1,
    "placement": {"A": {"x": 1, "y": 1}, "B": {"x": 8, "y": 1}, "C": {"x": 1, "y": 5}, "D": {"x": 8, "y": 5}, "E": {"x": 5, "y": 3}, "F": {"x": 6, "y": 3}},
    "blockages": [{"x": 5, "y": 2, "w": 2, "h": 2}],
    "nets": [["A", "B"], ["C", "D"], ["A", "C"], ["B", "D"], ["A", "B", "C", "D"], ["E", "F"]],
    "provenance": "courses/learn_routing/common/tiny_dr.json at yongfu-li/eda-learning@003bcd49e3794e6cfd2680181cdbd347d673ad07 (CC BY 4.0)",
}

out = {"schema": 1, "neighbourOrder": ["+x", "-x", "+y", "-y"], "mazes": mazes, "source": source_fixture}
dest = Path(__file__).resolve().parents[1] / "fixtures" / "lee-fixtures.json"
dest.parent.mkdir(parents=True, exist_ok=True)
dest.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print("wrote", dest.name, len(mazes), "mazes")
