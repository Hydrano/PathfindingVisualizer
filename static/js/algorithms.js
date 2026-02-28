/**
 * Pathfinding algorithms – 10 generator functions.
 *
 * Every algorithm is a generator that yields visualisation steps:
 *   { type: 'visit' | 'frontier' | 'path', row, col }
 *
 * Adding a new algorithm:
 *   1. Write a generator function* myAlgo(grid) { … }
 *   2. Export it.
 *   3. Add a matching key in ALGO_MAP (main.js).
 */

import { PriorityQueue } from './PriorityQueue.js';

/* ════════════════════════════════════════════════════════════
   Shared helpers
   ════════════════════════════════════════════════════════════ */

function key(r, c) { return `${r},${c}`; }
function parseKey(k) { return k.split(',').map(Number); }
function manhattan(r1, c1, r2, c2) { return Math.abs(r1 - r2) + Math.abs(c1 - c2); }

function* reconstructPath(cameFrom, endKey) {
    const path = [];
    let cur = endKey;
    while (cur != null) { path.push(parseKey(cur)); cur = cameFrom.get(cur); }
    path.reverse();
    for (const [r, c] of path) yield { type: 'path', row: r, col: c };
}

function* reconstructBidirectionalPath(cameFromF, cameFromB, meetKey) {
    const fwd = [];
    let cur = meetKey;
    while (cur != null) { fwd.push(parseKey(cur)); cur = cameFromF.get(cur); }
    fwd.reverse();
    const bwd = [];
    cur = cameFromB.get(meetKey);
    while (cur != null) { bwd.push(parseKey(cur)); cur = cameFromB.get(cur); }
    for (const [r, c] of [...fwd, ...bwd]) yield { type: 'path', row: r, col: c };
}

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

/* ═══════ 1. Dijkstra ═══════ */

export function* dijkstra(grid) {
    if (!grid.start || !grid.end) return;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const endK = key(er, ec);
    const dist = new Map(), cameFrom = new Map(), visited = new Set();
    const pq = new PriorityQueue();
    dist.set(key(sr, sc), 0);
    pq.insert(key(sr, sc), 0);

    while (!pq.isEmpty()) {
        const { key: curK, priority: curDist } = pq.extractMin();
        if (visited.has(curK)) continue;
        visited.add(curK);
        const [r, c] = parseKey(curK);
        yield { type: 'visit', row: r, col: c };
        if (curK === endK) { yield* reconstructPath(cameFrom, endK); return; }
        for (const [nr, nc] of grid.neighbours(r, c)) {
            const nk = key(nr, nc);
            if (visited.has(nk)) continue;
            const nd = curDist + 1;
            if (nd < (dist.get(nk) ?? Infinity)) {
                dist.set(nk, nd); cameFrom.set(nk, curK);
                pq.insert(nk, nd);
                yield { type: 'frontier', row: nr, col: nc };
            }
        }
    }
}

/* ═══════ 2. A* Search ═══════ */

export function* astar(grid) {
    if (!grid.start || !grid.end) return;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const endK = key(er, ec);
    const gScore = new Map(), cameFrom = new Map(), visited = new Set();
    const pq = new PriorityQueue();
    gScore.set(key(sr, sc), 0);
    pq.insert(key(sr, sc), manhattan(sr, sc, er, ec));

    while (!pq.isEmpty()) {
        const { key: curK } = pq.extractMin();
        if (visited.has(curK)) continue;
        visited.add(curK);
        const [r, c] = parseKey(curK);
        yield { type: 'visit', row: r, col: c };
        if (curK === endK) { yield* reconstructPath(cameFrom, endK); return; }
        const curG = gScore.get(curK);
        for (const [nr, nc] of grid.neighbours(r, c)) {
            const nk = key(nr, nc);
            if (visited.has(nk)) continue;
            const tg = curG + 1;
            if (tg < (gScore.get(nk) ?? Infinity)) {
                gScore.set(nk, tg); cameFrom.set(nk, curK);
                pq.insert(nk, tg + manhattan(nr, nc, er, ec));
                yield { type: 'frontier', row: nr, col: nc };
            }
        }
    }
}

/* ═══════ 3. BFS ═══════ */

export function* bfs(grid) {
    if (!grid.start || !grid.end) return;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const endK = key(er, ec);
    const visited = new Set(), cameFrom = new Map(), queue = [];
    visited.add(key(sr, sc)); queue.push(key(sr, sc));

    while (queue.length) {
        const curK = queue.shift();
        const [r, c] = parseKey(curK);
        yield { type: 'visit', row: r, col: c };
        if (curK === endK) { yield* reconstructPath(cameFrom, endK); return; }
        for (const [nr, nc] of grid.neighbours(r, c)) {
            const nk = key(nr, nc);
            if (visited.has(nk)) continue;
            visited.add(nk); cameFrom.set(nk, curK); queue.push(nk);
            yield { type: 'frontier', row: nr, col: nc };
        }
    }
}

/* ═══════ 4. DFS ═══════ */

export function* dfs(grid) {
    if (!grid.start || !grid.end) return;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const endK = key(er, ec);
    const visited = new Set(), cameFrom = new Map(), stack = [];
    stack.push(key(sr, sc));

    while (stack.length) {
        const curK = stack.pop();
        if (visited.has(curK)) continue;
        visited.add(curK);
        const [r, c] = parseKey(curK);
        yield { type: 'visit', row: r, col: c };
        if (curK === endK) { yield* reconstructPath(cameFrom, endK); return; }
        for (const [nr, nc] of shuffle([...grid.neighbours(r, c)])) {
            const nk = key(nr, nc);
            if (visited.has(nk)) continue;
            if (!cameFrom.has(nk)) cameFrom.set(nk, curK);
            stack.push(nk);
            yield { type: 'frontier', row: nr, col: nc };
        }
    }
}

/* ═══════ 5. Greedy Best-First ═══════ */

export function* greedyBestFirst(grid) {
    if (!grid.start || !grid.end) return;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const endK = key(er, ec);
    const visited = new Set(), cameFrom = new Map();
    const pq = new PriorityQueue();
    pq.insert(key(sr, sc), manhattan(sr, sc, er, ec));

    while (!pq.isEmpty()) {
        const { key: curK } = pq.extractMin();
        if (visited.has(curK)) continue;
        visited.add(curK);
        const [r, c] = parseKey(curK);
        yield { type: 'visit', row: r, col: c };
        if (curK === endK) { yield* reconstructPath(cameFrom, endK); return; }
        for (const [nr, nc] of grid.neighbours(r, c)) {
            const nk = key(nr, nc);
            if (visited.has(nk)) continue;
            if (!cameFrom.has(nk)) {
                cameFrom.set(nk, curK);
                pq.insert(nk, manhattan(nr, nc, er, ec));
                yield { type: 'frontier', row: nr, col: nc };
            }
        }
    }
}

/* ═══════ 6. Bidirectional BFS ═══════ */

export function* bidirectional(grid) {
    if (!grid.start || !grid.end) return;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const startK = key(sr, sc), endK = key(er, ec);

    const visitedF = new Set([startK]), cameFromF = new Map(), qF = [startK];
    const visitedB = new Set([endK]),   cameFromB = new Map(), qB = [endK];

    while (qF.length || qB.length) {
        // Forward level
        for (let i = 0, len = qF.length; i < len; i++) {
            const curK = qF.shift();
            const [r, c] = parseKey(curK);
            yield { type: 'visit', row: r, col: c };
            if (visitedB.has(curK)) { yield* reconstructBidirectionalPath(cameFromF, cameFromB, curK); return; }
            for (const [nr, nc] of grid.neighbours(r, c)) {
                const nk = key(nr, nc);
                if (visitedF.has(nk)) continue;
                visitedF.add(nk); cameFromF.set(nk, curK); qF.push(nk);
                yield { type: 'frontier', row: nr, col: nc };
                if (visitedB.has(nk)) { yield* reconstructBidirectionalPath(cameFromF, cameFromB, nk); return; }
            }
        }
        // Backward level
        for (let i = 0, len = qB.length; i < len; i++) {
            const curK = qB.shift();
            const [r, c] = parseKey(curK);
            yield { type: 'visit', row: r, col: c };
            if (visitedF.has(curK)) { yield* reconstructBidirectionalPath(cameFromF, cameFromB, curK); return; }
            for (const [nr, nc] of grid.neighbours(r, c)) {
                const nk = key(nr, nc);
                if (visitedB.has(nk)) continue;
                visitedB.add(nk); cameFromB.set(nk, curK); qB.push(nk);
                yield { type: 'frontier', row: nr, col: nc };
                if (visitedF.has(nk)) { yield* reconstructBidirectionalPath(cameFromF, cameFromB, nk); return; }
            }
        }
    }
}

/* ═══════ 7. Jump Point Search (JPS) ═══════ */

export function* jps(grid) {
    if (!grid.start || !grid.end) return;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const endK = key(er, ec);
    const gScore = new Map(), cameFrom = new Map(), visited = new Set();
    const pq = new PriorityQueue();

    function walkable(r, c) {
        const cell = grid.getCell(r, c);
        return cell != null && cell.type !== 'wall';
    }

    function jump(r, c, dr, dc) {
        const nr = r + dr, nc = c + dc;
        if (!walkable(nr, nc)) return null;
        if (key(nr, nc) === endK) return [nr, nc];
        if (dr !== 0) {
            if ((!walkable(nr, nc - 1) && walkable(nr + dr, nc - 1)) ||
                (!walkable(nr, nc + 1) && walkable(nr + dr, nc + 1))) return [nr, nc];
        }
        if (dc !== 0) {
            if ((!walkable(nr - 1, nc) && walkable(nr - 1, nc + dc)) ||
                (!walkable(nr + 1, nc) && walkable(nr + 1, nc + dc))) return [nr, nc];
        }
        return jump(nr, nc, dr, dc);
    }

    function* successors(r, c) {
        const pk = cameFrom.get(key(r, c));
        let dirs;
        if (pk) {
            const [pr, pc] = parseKey(pk);
            const dr = Math.sign(r - pr), dc = Math.sign(c - pc);
            dirs = [[dr, dc]];
            if (dr !== 0 && dc === 0) {
                dirs.push([0, -1], [0, 1]);
                if (!walkable(r, c - 1)) dirs.push([dr, -1]);
                if (!walkable(r, c + 1)) dirs.push([dr, 1]);
            } else if (dc !== 0 && dr === 0) {
                dirs.push([-1, 0], [1, 0]);
                if (!walkable(r - 1, c)) dirs.push([-1, dc]);
                if (!walkable(r + 1, c)) dirs.push([1, dc]);
            }
        } else {
            dirs = [[-1,0],[1,0],[0,-1],[0,1]];
        }
        for (const [dr, dc] of dirs) {
            const jp = jump(r, c, dr, dc);
            if (jp) yield jp;
        }
    }

    gScore.set(key(sr, sc), 0);
    pq.insert(key(sr, sc), manhattan(sr, sc, er, ec));

    while (!pq.isEmpty()) {
        const { key: curK } = pq.extractMin();
        if (visited.has(curK)) continue;
        visited.add(curK);
        const [r, c] = parseKey(curK);
        yield { type: 'visit', row: r, col: c };
        if (curK === endK) { yield* reconstructPath(cameFrom, endK); return; }
        const curG = gScore.get(curK);
        for (const [jr, jc] of successors(r, c)) {
            const jk = key(jr, jc);
            if (visited.has(jk)) continue;
            const tg = curG + manhattan(r, c, jr, jc);
            if (tg < (gScore.get(jk) ?? Infinity)) {
                gScore.set(jk, tg); cameFrom.set(jk, curK);
                pq.insert(jk, tg + manhattan(jr, jc, er, ec));
                yield { type: 'frontier', row: jr, col: jc };
            }
        }
    }
}

/* ═══════ 8. IDA* ═══════ */

export function* idaStar(grid) {
    if (!grid.start || !grid.end) return;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const endK = key(er, ec);
    const FOUND = -1, NOT_FOUND = Infinity;

    let bound = manhattan(sr, sc, er, ec);
    const path = [[sr, sc]];
    const pathSet = new Set([key(sr, sc)]);

    function* search(g, limit, res) {
        const [r, c] = path[path.length - 1];
        const f = g + manhattan(r, c, er, ec);
        if (f > limit) { res.v = f; return; }
        yield { type: 'visit', row: r, col: c };
        if (key(r, c) === endK) { res.v = FOUND; return; }
        let min = NOT_FOUND;
        for (const [nr, nc] of grid.neighbours(r, c)) {
            const nk = key(nr, nc);
            if (pathSet.has(nk)) continue;
            path.push([nr, nc]); pathSet.add(nk);
            yield { type: 'frontier', row: nr, col: nc };
            const child = { v: NOT_FOUND };
            yield* search(g + 1, limit, child);
            if (child.v === FOUND) { res.v = FOUND; return; }
            if (child.v < min) min = child.v;
            path.pop(); pathSet.delete(nk);
        }
        res.v = min;
    }

    for (let iter = 0; iter < 300; iter++) {
        const res = { v: NOT_FOUND };
        yield* search(0, bound, res);
        if (res.v === FOUND) {
            for (const [r, c] of path) yield { type: 'path', row: r, col: c };
            return;
        }
        if (res.v === NOT_FOUND) return;
        bound = res.v;
    }
}

/* ═══════ 9. Swarm (Weighted A*, W=2.5) ═══════ */

export function* swarm(grid) {
    if (!grid.start || !grid.end) return;
    const W = 2.5;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const endK = key(er, ec);
    const gScore = new Map(), cameFrom = new Map(), visited = new Set();
    const pq = new PriorityQueue();
    gScore.set(key(sr, sc), 0);
    pq.insert(key(sr, sc), W * manhattan(sr, sc, er, ec));

    while (!pq.isEmpty()) {
        const { key: curK } = pq.extractMin();
        if (visited.has(curK)) continue;
        visited.add(curK);
        const [r, c] = parseKey(curK);
        yield { type: 'visit', row: r, col: c };
        if (curK === endK) { yield* reconstructPath(cameFrom, endK); return; }
        const curG = gScore.get(curK);
        for (const [nr, nc] of grid.neighbours(r, c)) {
            const nk = key(nr, nc);
            if (visited.has(nk)) continue;
            const tg = curG + 1;
            if (tg < (gScore.get(nk) ?? Infinity)) {
                gScore.set(nk, tg); cameFrom.set(nk, curK);
                pq.insert(nk, tg + W * manhattan(nr, nc, er, ec));
                yield { type: 'frontier', row: nr, col: nc };
            }
        }
    }
}

/* ═══════ 10. Random Walk (Bogo Pathing) ═══════ */

export function* randomWalk(grid) {
    if (!grid.start || !grid.end) return;
    const [sr, sc] = grid.start;
    const [er, ec] = grid.end;
    const endK = key(er, ec);
    const visited = new Set(), cameFrom = new Map();
    let r = sr, c = sc;
    visited.add(key(r, c));
    const MAX = grid.rows * grid.cols * 4;

    for (let step = 0; step < MAX; step++) {
        yield { type: 'visit', row: r, col: c };
        if (key(r, c) === endK) { yield* reconstructPath(cameFrom, endK); return; }
        const nb = grid.neighbours(r, c);
        if (!nb.length) break;
        const unvis = nb.filter(([nr, nc]) => !visited.has(key(nr, nc)));
        const choices = unvis.length ? unvis : nb;
        const [nr, nc] = choices[Math.floor(Math.random() * choices.length)];
        const nk = key(nr, nc);
        if (!visited.has(nk)) cameFrom.set(nk, key(r, c));
        visited.add(nk);
        yield { type: 'frontier', row: nr, col: nc };
        r = nr; c = nc;
    }
}

/* ════════════════════════════════════════════════════════════
   Heuristic helper (used by audio engine)
   ════════════════════════════════════════════════════════════ */

export function heuristicDistance(row, col, grid) {
    if (!grid.end) return 0;
    const [er, ec] = grid.end;
    return manhattan(row, col, er, ec);
}
