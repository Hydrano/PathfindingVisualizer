/**
 * Maze generation algorithms – 4 generator functions.
 *
 * Each yields steps for animated construction:
 *   { type: 'wall', row, col }    – place a wall
 *   { type: 'passage', row, col } – carve a passage (remove wall)
 *
 * The visualiser calls the generator with await-sleep between yields.
 * All generators accept (grid) and mutate it directly.
 */

import { CellType } from './Grid.js';

/* ═══════════ Helpers ═══════════ */

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function isStartOrEnd(grid, r, c) {
    if (grid.start && grid.start[0] === r && grid.start[1] === c) return true;
    if (grid.end   && grid.end[0]   === r && grid.end[1]   === c) return true;
    return false;
}

/* ═══════════════════════════════════════════════════════════
   1. Recursive Backtracker (DFS Maze)
   ════════════════════════════════════════════════════════════
   Starts with a grid full of walls and carves passages using DFS.
   Produces long, winding corridors.
*/

export function* recursiveBacktracker(grid) {
    const rows = grid.rows, cols = grid.cols;

    // Fill the entire grid with walls
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (!isStartOrEnd(grid, r, c)) {
                grid.setWall(r, c);
                yield { type: 'wall', row: r, col: c };
            }
        }
    }

    // Work on odd-indexed cells as maze cells (ensures walls between)
    const visited = new Set();
    const startR = 1, startC = 1;

    function cellKey(r, c) { return `${r},${c}`; }

    // Carve a cell
    function* carve(r, c) {
        if (!isStartOrEnd(grid, r, c)) {
            grid.clearWall(r, c);
        }
        yield { type: 'passage', row: r, col: c };
    }

    // DFS using explicit stack
    visited.add(cellKey(startR, startC));
    yield* carve(startR, startC);
    const stack = [[startR, startC]];

    const dirs = [[-2, 0], [2, 0], [0, -2], [0, 2]]; // step by 2

    while (stack.length > 0) {
        const [cr, cc] = stack[stack.length - 1];
        const unvisited = [];

        for (const [dr, dc] of dirs) {
            const nr = cr + dr, nc = cc + dc;
            if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && !visited.has(cellKey(nr, nc))) {
                unvisited.push([nr, nc, dr, dc]);
            }
        }

        if (unvisited.length === 0) {
            stack.pop(); // backtrack
            continue;
        }

        const [nr, nc, dr, dc] = unvisited[Math.floor(Math.random() * unvisited.length)];
        // Carve the wall between current and next
        const wallR = cr + dr / 2, wallC = cc + dc / 2;
        yield* carve(wallR, wallC);
        visited.add(cellKey(nr, nc));
        yield* carve(nr, nc);
        stack.push([nr, nc]);
    }

    // Ensure start and end cells are passages
    yield* ensureEndpoints(grid);
}

/* ═══════════════════════════════════════════════════════════
   2. Randomized Prim's Algorithm
   ════════════════════════════════════════════════════════════
   Grows outward from a starting cell by randomly picking wall edges.
   Creates a highly branched maze.
*/

export function* randomizedPrims(grid) {
    const rows = grid.rows, cols = grid.cols;

    // Fill with walls
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (!isStartOrEnd(grid, r, c)) {
                grid.setWall(r, c);
                yield { type: 'wall', row: r, col: c };
            }
        }
    }

    function cellKey(r, c) { return `${r},${c}`; }
    function* carve(r, c) {
        if (!isStartOrEnd(grid, r, c)) { grid.clearWall(r, c); }
        yield { type: 'passage', row: r, col: c };
    }

    const inMaze = new Set();
    const frontier = []; // [wallR, wallC, cellR, cellC]
    const dirs = [[-2, 0], [2, 0], [0, -2], [0, 2]];

    // Start from (1,1)
    const sr = 1, sc = 1;
    inMaze.add(cellKey(sr, sc));
    yield* carve(sr, sc);

    for (const [dr, dc] of dirs) {
        const nr = sr + dr, nc = sc + dc;
        if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1) {
            frontier.push([sr + dr / 2, sc + dc / 2, nr, nc]);
        }
    }

    while (frontier.length > 0) {
        const idx = Math.floor(Math.random() * frontier.length);
        const [wr, wc, cr, cc] = frontier[idx];
        frontier.splice(idx, 1);

        if (inMaze.has(cellKey(cr, cc))) continue;
        inMaze.add(cellKey(cr, cc));

        // Carve wall and cell
        yield* carve(wr, wc);
        yield* carve(cr, cc);

        for (const [dr, dc] of dirs) {
            const nr = cr + dr, nc = cc + dc;
            if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && !inMaze.has(cellKey(nr, nc))) {
                frontier.push([cr + dr / 2, cc + dc / 2, nr, nc]);
            }
        }
    }

    yield* ensureEndpoints(grid);
}

/* ═══════════════════════════════════════════════════════════
   3. Recursive Division
   ════════════════════════════════════════════════════════════
   Starts empty, recursively adds walls with gaps.
   Creates rectangular rooms.
*/

export function* recursiveDivision(grid) {
    const rows = grid.rows, cols = grid.cols;

    // Clear interior (start with empty grid)
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const cell = grid.getCell(r, c);
            if (cell && cell.type === CellType.WALL && !isStartOrEnd(grid, r, c)) {
                grid.clearWall(r, c);
            }
        }
    }

    // Build outer border
    for (let r = 0; r < rows; r++) {
        if (!isStartOrEnd(grid, r, 0))        { grid.setWall(r, 0);        yield { type: 'wall', row: r, col: 0 }; }
        if (!isStartOrEnd(grid, r, cols - 1))  { grid.setWall(r, cols - 1); yield { type: 'wall', row: r, col: cols - 1 }; }
    }
    for (let c = 0; c < cols; c++) {
        if (!isStartOrEnd(grid, 0, c))        { grid.setWall(0, c);        yield { type: 'wall', row: 0, col: c }; }
        if (!isStartOrEnd(grid, rows - 1, c))  { grid.setWall(rows - 1, c); yield { type: 'wall', row: rows - 1, col: c }; }
    }

    function chooseOrientation(w, h) {
        if (w < h) return 'H';
        if (h < w) return 'V';
        return Math.random() < 0.5 ? 'H' : 'V';
    }

    function randEven(lo, hi) {
        // Even offset within [lo, hi]
        const range = hi - lo + 1;
        if (range <= 0) return lo;
        let v = lo + Math.floor(Math.random() * (range / 2)) * 2;
        if (v > hi) v = hi - (hi % 2 === lo % 2 ? 0 : 1);
        return v;
    }

    function randOdd(lo, hi) {
        const range = hi - lo + 1;
        if (range <= 0) return lo;
        let v = lo + Math.floor(Math.random() * (range / 2)) * 2 + 1;
        if (v > hi) v = hi - (hi % 2 !== lo % 2 ? 0 : 1);
        return v;
    }

    // Stack-based iteration to avoid deep recursion
    const divStack = [{ x: 1, y: 1, w: cols - 2, h: rows - 2 }];

    while (divStack.length > 0) {
        const { x, y, w, h } = divStack.pop();
        if (w < 2 || h < 2) continue;

        const horiz = chooseOrientation(w, h) === 'H';

        if (horiz) {
            // Wall row
            const wy = randEven(y, y + h - 1);
            // Gap
            const gx = randOdd(x, x + w - 1);
            for (let cx = x; cx < x + w; cx++) {
                if (cx === gx) continue;
                if (!isStartOrEnd(grid, wy, cx)) {
                    grid.setWall(wy, cx);
                    yield { type: 'wall', row: wy, col: cx };
                }
            }
            divStack.push({ x, y, w, h: wy - y });
            divStack.push({ x, y: wy + 1, w, h: y + h - wy - 1 });
        } else {
            const wx = randEven(x, x + w - 1);
            const gy = randOdd(y, y + h - 1);
            for (let cy = y; cy < y + h; cy++) {
                if (cy === gy) continue;
                if (!isStartOrEnd(grid, cy, wx)) {
                    grid.setWall(cy, wx);
                    yield { type: 'wall', row: cy, col: wx };
                }
            }
            divStack.push({ x, y, w: wx - x, h });
            divStack.push({ x: wx + 1, y, w: x + w - wx - 1, h });
        }
    }

    yield* ensureEndpoints(grid);
}

/* ═══════════════════════════════════════════════════════════
   4. Cellular Automata (Cave Generation)
   ════════════════════════════════════════════════════════════
   Random noise → smooth with B678/S345678 rules → flood-fill
   to guarantee connectivity.
*/

export function* cellularAutomata(grid) {
    const rows = grid.rows, cols = grid.cols;
    const FILL_CHANCE = 0.42;
    const SMOOTH_PASSES = 5;

    // Create binary map: true = wall
    const map = Array.from({ length: rows }, () =>
        Array.from({ length: cols }, () => Math.random() < FILL_CHANCE)
    );

    // Border is always wall
    for (let r = 0; r < rows; r++) { map[r][0] = true; map[r][cols - 1] = true; }
    for (let c = 0; c < cols; c++) { map[0][c] = true; map[rows - 1][c] = true; }

    // Ensure start/end are open
    if (grid.start) map[grid.start[0]][grid.start[1]] = false;
    if (grid.end)   map[grid.end[0]][grid.end[1]]     = false;

    // Smoothing passes
    for (let pass = 0; pass < SMOOTH_PASSES; pass++) {
        const next = map.map(row => [...row]);
        for (let r = 1; r < rows - 1; r++) {
            for (let c = 1; c < cols - 1; c++) {
                let walls = 0;
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        if (dr === 0 && dc === 0) continue;
                        if (map[r + dr][c + dc]) walls++;
                    }
                }
                next[r][c] = walls >= 5;
            }
        }
        // Keep start/end open
        if (grid.start) next[grid.start[0]][grid.start[1]] = false;
        if (grid.end)   next[grid.end[0]][grid.end[1]]     = false;

        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) map[r][c] = next[r][c];
    }

    // Flood-fill from start to find reachable region
    const startR = grid.start ? grid.start[0] : 1;
    const startC = grid.start ? grid.start[1] : 1;
    const endR   = grid.end   ? grid.end[0]   : rows - 2;
    const endC   = grid.end   ? grid.end[1]   : cols - 2;

    const reachable = new Set();
    const ffQueue = [[startR, startC]];
    reachable.add(`${startR},${startC}`);

    while (ffQueue.length) {
        const [r, c] = ffQueue.shift();
        for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
            const nr = r + dr, nc = c + dc;
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            const k = `${nr},${nc}`;
            if (reachable.has(k) || map[nr][nc]) continue;
            reachable.add(k);
            ffQueue.push([nr, nc]);
        }
    }

    // If end is not reachable, carve a tunnel to connect it
    if (!reachable.has(`${endR},${endC}`)) {
        // Simple L-shaped tunnel from start to end
        let r = startR, c = startC;
        while (c !== endC) {
            c += (endC > c) ? 1 : -1;
            map[r][c] = false;
        }
        while (r !== endR) {
            r += (endR > r) ? 1 : -1;
            map[r][c] = false;
        }
    }

    // Apply to grid with animation
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (isStartOrEnd(grid, r, c)) continue;
            if (map[r][c]) {
                grid.setWall(r, c);
                yield { type: 'wall', row: r, col: c };
            } else {
                const cell = grid.getCell(r, c);
                if (cell && cell.type === CellType.WALL) {
                    grid.clearWall(r, c);
                    yield { type: 'passage', row: r, col: c };
                }
            }
        }
    }
}

/* ═══════════════════════════════════════════════════════════
   Shared: ensure start/end and their neighbours are passable
   ════════════════════════════════════════════════════════════ */

function* ensureEndpoints(grid) {
    for (const pos of [grid.start, grid.end]) {
        if (!pos) continue;
        const [r, c] = pos;
        // Clear immediate neighbours if all are walls (trapped)
        const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
        const allWalled = dirs.every(([dr, dc]) => {
            const cell = grid.getCell(r + dr, c + dc);
            return !cell || cell.type === CellType.WALL;
        });
        if (allWalled) {
            for (const [dr, dc] of dirs) {
                const nr = r + dr, nc = c + dc;
                const cell = grid.getCell(nr, nc);
                if (cell && cell.type === CellType.WALL && !isStartOrEnd(grid, nr, nc)) {
                    grid.clearWall(nr, nc);
                    yield { type: 'passage', row: nr, col: nc };
                    break; // one exit is enough
                }
            }
        }
    }
}
