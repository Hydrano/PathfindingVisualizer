/**
 * Visualizer – orchestrates step-by-step animation of pathfinding
 * algorithm generators AND maze generation generators.
 *
 * Uses AbortController so any in-progress run can be cancelled cleanly.
 */

import { VisualTag } from './Grid.js';
import { heuristicDistance } from './algorithms.js';
import { ensureAudioCtx, playExploreTone, playPathSweep, playMazeTone } from './audio.js';

/* ════════════════════════════════════════════════════════════
   Pathfinding visualiser
   ════════════════════════════════════════════════════════════ */

/**
 * Run a pathfinding algorithm generator, animating each step.
 *
 * @param {Generator} gen
 * @param {import('./Grid.js').Grid} grid
 * @param {object}  opts
 * @param {number}  opts.speed       – 1 (slow) – 100 (fast)
 * @param {AbortSignal} opts.signal
 * @param {function} opts.onStep
 * @param {function} opts.onDone
 */
export async function runVisualizer(gen, grid, { speed, signal, onStep, onDone }) {
    ensureAudioCtx();
    grid.clearVisualTags();

    const maxH = grid.rows + grid.cols;
    let visitedCount = 0;
    let pathLen      = 0;
    const t0         = performance.now();
    const delay = () => Math.max(1, 120 - (speed / 100) * 119);

    for (const step of gen) {
        if (signal.aborted) return;
        const { type, row, col } = step;

        if (type === 'visit') {
            grid.addVisualTag(row, col, VisualTag.VISITED);
            visitedCount++;
            const h = heuristicDistance(row, col, grid);
            playExploreTone(h / maxH);
            if (onStep) onStep({ visited: visitedCount });
            await _sleep(delay(), signal);

        } else if (type === 'frontier') {
            grid.addVisualTag(row, col, VisualTag.FRONTIER);

        } else if (type === 'path') {
            grid.addVisualTag(row, col, VisualTag.PATH);
            pathLen++;
            if (pathLen === 1) playPathSweep();
            await _sleep(Math.max(20, delay() * 0.6), signal);
        }
    }

    const elapsed = performance.now() - t0;
    if (onDone) onDone({ visited: visitedCount, pathLen, timeMs: elapsed });
}

/* ════════════════════════════════════════════════════════════
   Maze generation visualiser
   ════════════════════════════════════════════════════════════ */

/**
 * Run a maze generator, animating wall/passage placement.
 *
 * @param {Generator} gen
 * @param {import('./Grid.js').Grid} grid
 * @param {object}  opts
 * @param {number}  opts.speed
 * @param {AbortSignal} opts.signal
 */
export async function runMazeVisualizer(gen, grid, { speed, signal }) {
    ensureAudioCtx();

    // Maze generation is typically faster than pathfinding —
    // use a reduced delay (roughly 3× faster).
    const delay = () => Math.max(0, Math.floor((120 - (speed / 100) * 119) * 0.3));

    let stepCount = 0;
    for (const step of gen) {
        if (signal.aborted) return;
        stepCount++;

        // Audio every Nth step to keep it pleasant
        if (stepCount % 3 === 0) {
            const norm = (step.row + step.col) / (grid.rows + grid.cols);
            playMazeTone(norm);
        }

        // Only sleep every few steps to keep it fluid
        if (stepCount % 2 === 0) {
            await _sleep(delay(), signal);
        }
    }
}

/* ══════════ Helpers ══════════ */

function _sleep(ms, signal) {
    if (ms <= 0) return Promise.resolve();
    return new Promise((resolve, reject) => {
        if (signal.aborted) return reject(new DOMException('Aborted', 'AbortError'));
        const id = setTimeout(resolve, ms);
        signal.addEventListener('abort', () => {
            clearTimeout(id);
            reject(new DOMException('Aborted', 'AbortError'));
        }, { once: true });
    });
}
