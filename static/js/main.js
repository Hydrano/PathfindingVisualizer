/**
 * Main entry point – wires up all modules, handles user interaction, and
 * manages application state (AbortController, drawing mode, etc.).
 */

import { Grid, CellType } from './Grid.js';
import {
    dijkstra, astar, bfs, dfs, greedyBestFirst,
    bidirectional, jps, idaStar, swarm, randomWalk,
} from './algorithms.js';
import {
    recursiveBacktracker, randomizedPrims,
    recursiveDivision, cellularAutomata,
} from './mazes.js';
import { runVisualizer, runMazeVisualizer } from './visualizer.js';
import { ensureAudioCtx, setVolume, toggleMute } from './audio.js';

/* ═══════════ Constants ═══════════ */

const GRID_ROWS = 25;
const GRID_COLS = 51; // odd helps carving mazes

/* ═══════════ DOM refs ═══════════ */

const $grid          = document.getElementById('grid');
const $algoSelect    = document.getElementById('algorithm-select');
const $mazeSelect    = document.getElementById('maze-select');
const $speedSlider   = document.getElementById('speed-slider');
const $speedValue    = document.getElementById('speed-value');
const $volumeSlider  = document.getElementById('volume-slider');
const $btnMute       = document.getElementById('btn-mute');
const $iconUnmuted   = document.getElementById('icon-unmuted');
const $iconMuted     = document.getElementById('icon-muted');
const $btnVisualize  = document.getElementById('btn-visualize');
const $btnStop       = document.getElementById('btn-stop');
const $btnClearWalls = document.getElementById('btn-clear-walls');
const $btnReset      = document.getElementById('btn-reset');
const $btnMaze       = document.getElementById('btn-generate-maze');
const $statVisited   = document.getElementById('stat-visited');
const $statPath      = document.getElementById('stat-path');
const $statTime      = document.getElementById('stat-time');

const $infoName  = document.getElementById('info-name');
const $infoTime  = document.getElementById('info-time');
const $infoSpace = document.getElementById('info-space');
const $infoDesc  = document.getElementById('info-desc');

/* ═══════════ App State ═══════════ */

const grid = new Grid($grid, GRID_ROWS, GRID_COLS);

/** @type {AbortController | null} */
let abortCtrl = null;
let isRunning = false;

/* ═══════════ Algorithm & Maze maps ═══════════ */

const ALGO_MAP = {
    dijkstra, astar, bfs, dfs, greedyBestFirst,
    bidirectional, jps, idaStar, swarm, randomWalk,
};

const MAZE_MAP = {
    recursiveBacktracker,
    randomizedPrims,
    recursiveDivision,
    cellularAutomata,
};

/* ═══════════ Drawing (mouse interaction) ═══════════ */

let drawMode  = null;
let isDrawing = false;

function cellFromEvent(e) {
    const el = e.target.closest('.cell');
    if (!el) return null;
    return { row: +el.dataset.row, col: +el.dataset.col, el };
}

$grid.addEventListener('pointerdown', (e) => {
    if (isRunning) return;
    ensureAudioCtx();
    const hit = cellFromEvent(e);
    if (!hit) return;
    isDrawing = true;
    $grid.setPointerCapture(e.pointerId);

    const cell = grid.getCell(hit.row, hit.col);
    if (cell.type === CellType.START)      drawMode = 'moveStart';
    else if (cell.type === CellType.END)   drawMode = 'moveEnd';
    else if (cell.type === CellType.WALL)  { drawMode = 'erase'; grid.clearWall(hit.row, hit.col); }
    else                                   { drawMode = 'wall';  grid.setWall(hit.row, hit.col); }
});

$grid.addEventListener('pointermove', (e) => {
    if (!isDrawing) return;
    const hit = cellFromEvent(e);
    if (!hit) return;
    if (drawMode === 'wall')           grid.setWall(hit.row, hit.col);
    else if (drawMode === 'erase')     grid.clearWall(hit.row, hit.col);
    else if (drawMode === 'moveStart') { grid.clearVisualTags(); grid.setCell(hit.row, hit.col, CellType.START); }
    else if (drawMode === 'moveEnd')   { grid.clearVisualTags(); grid.setCell(hit.row, hit.col, CellType.END); }
});

$grid.addEventListener('pointerup', () => { isDrawing = false; drawMode = null; });

/* ═══════════ Controls ═══════════ */

$speedSlider.addEventListener('input', () => { $speedValue.textContent = $speedSlider.value; });
$volumeSlider.addEventListener('input', () => { setVolume(+$volumeSlider.value); });

$btnMute.addEventListener('click', () => {
    ensureAudioCtx();
    const muted = toggleMute();
    $iconUnmuted.style.display = muted ? 'none' : '';
    $iconMuted.style.display   = muted ? ''     : 'none';
});

/* ── Algorithm info card ── */
function updateInfoCard() {
    const opt = $algoSelect.selectedOptions[0];
    $infoName.textContent  = opt.textContent.trim();
    $infoTime.textContent  = `Time: ${opt.dataset.time}`;
    $infoSpace.textContent = `Space: ${opt.dataset.space}`;
    $infoDesc.textContent  = opt.dataset.description;
}
$algoSelect.addEventListener('change', updateInfoCard);
updateInfoCard();

/* ── Visualize pathfinding ── */
$btnVisualize.addEventListener('click', startVisualization);

async function startVisualization() {
    if (isRunning) return;
    ensureAudioCtx();
    if (abortCtrl) abortCtrl.abort();
    abortCtrl = new AbortController();

    grid.clearVisualTags();
    resetStats();

    const genFn = ALGO_MAP[$algoSelect.value];
    if (!genFn) return;

    const gen   = genFn(grid);
    const speed = +$speedSlider.value;

    setRunning(true);
    try {
        await runVisualizer(gen, grid, {
            speed,
            signal: abortCtrl.signal,
            onStep({ visited }) { $statVisited.textContent = visited; },
            onDone({ visited, pathLen, timeMs }) {
                $statVisited.textContent = visited;
                $statPath.textContent    = pathLen > 0 ? pathLen : 'No path';
                $statTime.textContent    = `${timeMs.toFixed(0)} ms`;
            },
        });
    } catch (err) {
        if (err.name !== 'AbortError') throw err;
    } finally {
        setRunning(false);
    }
}

/* ── Stop ── */
$btnStop.addEventListener('click', () => { if (abortCtrl) abortCtrl.abort(); });

/* ── Clear walls ── */
$btnClearWalls.addEventListener('click', () => {
    if (isRunning) return;
    grid.clearVisualTags();
    grid.clearWalls();
    resetStats();
});

/* ── Reset grid ── */
$btnReset.addEventListener('click', () => {
    if (isRunning) abortCtrl?.abort();
    setRunning(false);
    grid.reset();
    resetStats();
});

/* ── Generate maze ── */
$btnMaze.addEventListener('click', startMaze);

async function startMaze() {
    if (isRunning) return;
    ensureAudioCtx();
    if (abortCtrl) abortCtrl.abort();
    abortCtrl = new AbortController();

    // Clear everything before generating
    grid.clearVisualTags();
    grid.clearWalls();
    resetStats();

    const mazeId = $mazeSelect.value;
    const mazeFn = MAZE_MAP[mazeId];
    if (!mazeFn) return;

    const gen   = mazeFn(grid);
    const speed = +$speedSlider.value;

    setRunning(true);
    try {
        await runMazeVisualizer(gen, grid, {
            speed,
            signal: abortCtrl.signal,
        });
    } catch (err) {
        if (err.name !== 'AbortError') throw err;
    } finally {
        setRunning(false);
    }
}

/* ═══════════ Helpers ═══════════ */

function setRunning(state) {
    isRunning = state;
    $btnVisualize.disabled  = state;
    $btnStop.disabled       = !state;
    $btnClearWalls.disabled = state;
    $btnReset.disabled      = false;
    $btnMaze.disabled       = state;
}

function resetStats() {
    $statVisited.textContent = '0';
    $statPath.textContent    = '–';
    $statTime.textContent    = '–';
}
