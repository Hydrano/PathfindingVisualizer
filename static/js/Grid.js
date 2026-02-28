/**
 * Grid – manages the logical state of every cell in the 2-D grid.
 *
 * Cell types:  'empty' | 'wall' | 'start' | 'end'
 * Visual tags: 'visited' | 'frontier' | 'path'  (layered on top of type)
 *
 * The Grid owns the DOM <div id="grid"> and creates / destroys cell elements.
 */

// ── Cell types ──
export const CellType = Object.freeze({
    EMPTY: 'empty',
    WALL:  'wall',
    START: 'start',
    END:   'end',
});

// ── Visual tags applied during animation ──
export const VisualTag = Object.freeze({
    VISITED:  'visited',
    FRONTIER: 'frontier',
    PATH:     'path',
});

export class Grid {
    /**
     * @param {HTMLElement} container – #grid element
     * @param {number} rows
     * @param {number} cols
     */
    constructor(container, rows, cols) {
        /** @type {HTMLElement} */
        this.el = container;
        this.rows = rows;
        this.cols = cols;

        /**
         * Flat 2-D storage: cells[row][col] = { type, element }
         * @type {Array<Array<{type: string, el: HTMLElement}>>}
         */
        this.cells = [];

        /** Positions of start/end nodes ([row, col] or null). */
        this.start = null;
        this.end   = null;

        this._build();
    }

    /* ────────── Grid construction ────────── */

    /** Build DOM cells and internal data. */
    _build() {
        this.el.innerHTML = '';
        this.el.style.gridTemplateColumns = `repeat(${this.cols}, var(--cell-size))`;
        this.el.style.gridTemplateRows    = `repeat(${this.rows}, var(--cell-size))`;

        this.cells = [];
        for (let r = 0; r < this.rows; r++) {
            const row = [];
            for (let c = 0; c < this.cols; c++) {
                const div = document.createElement('div');
                div.className = 'cell';
                div.dataset.row = r;
                div.dataset.col = c;
                this.el.appendChild(div);
                row.push({ type: CellType.EMPTY, el: div });
            }
            this.cells.push(row);
        }

        // Default start / end positions
        const midRow = Math.floor(this.rows / 2);
        this.setCell(midRow, Math.floor(this.cols * 0.25), CellType.START);
        this.setCell(midRow, Math.floor(this.cols * 0.75), CellType.END);
    }

    /* ────────── Cell accessors ────────── */

    /** @returns {{type: string, el: HTMLElement} | null} */
    getCell(row, col) {
        return this.cells[row]?.[col] ?? null;
    }

    /**
     * Set the logical type of a cell and update its DOM class.
     * Enforces only one start and one end node.
     */
    setCell(row, col, type) {
        const cell = this.getCell(row, col);
        if (!cell) return;

        // Remove previous start/end if we're overwriting
        if (type === CellType.START && this.start) {
            const [sr, sc] = this.start;
            const prev = this.getCell(sr, sc);
            if (prev) { prev.type = CellType.EMPTY; this._applyClass(prev); }
        }
        if (type === CellType.END && this.end) {
            const [er, ec] = this.end;
            const prev = this.getCell(er, ec);
            if (prev) { prev.type = CellType.EMPTY; this._applyClass(prev); }
        }

        cell.type = type;
        this._applyClass(cell);

        if (type === CellType.START)     this.start = [row, col];
        else if (type === CellType.END)  this.end   = [row, col];
    }

    /** Toggle wall on an empty cell. */
    toggleWall(row, col) {
        const cell = this.getCell(row, col);
        if (!cell) return;
        if (cell.type === CellType.START || cell.type === CellType.END) return;
        cell.type = cell.type === CellType.WALL ? CellType.EMPTY : CellType.WALL;
        this._applyClass(cell);
    }

    /** Force a cell to be a wall (used during drag-drawing). */
    setWall(row, col) {
        const cell = this.getCell(row, col);
        if (!cell) return;
        if (cell.type === CellType.START || cell.type === CellType.END) return;
        cell.type = CellType.WALL;
        this._applyClass(cell);
    }

    /** Force a cell to be empty (used during drag-erasing). */
    clearWall(row, col) {
        const cell = this.getCell(row, col);
        if (!cell) return;
        if (cell.type === CellType.START || cell.type === CellType.END) return;
        if (cell.type !== CellType.WALL) return;
        cell.type = CellType.EMPTY;
        this._applyClass(cell);
    }

    /** Force a cell to be empty regardless of current type (for maze generators). */
    forceEmpty(row, col) {
        const cell = this.getCell(row, col);
        if (!cell) return;
        if (cell.type === CellType.START || cell.type === CellType.END) return;
        cell.type = CellType.EMPTY;
        this._applyClass(cell);
    }

    /* ────────── Visual tags (animation layer) ────────── */

    /** Add a visual class without changing the logical type. */
    addVisualTag(row, col, tag) {
        const cell = this.getCell(row, col);
        if (!cell) return;
        cell.el.classList.add(tag);
    }

    /** Clear all visual animation classes from every cell. */
    clearVisualTags() {
        const tags = Object.values(VisualTag);
        for (const row of this.cells) {
            for (const cell of row) {
                cell.el.classList.remove(...tags);
            }
        }
    }

    /* ────────── Bulk operations ────────── */

    /** Remove all walls, keep start/end. */
    clearWalls() {
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const cell = this.cells[r][c];
                if (cell.type === CellType.WALL) {
                    cell.type = CellType.EMPTY;
                    this._applyClass(cell);
                }
            }
        }
    }

    /** Full reset: remove walls + visual tags, recentre start/end. */
    reset() {
        this._build();
    }

    /**
     * Get walkable 4-connected neighbours of (row, col).
     * @returns {Array<[number, number]>}
     */
    neighbours(row, col) {
        const dirs = [[-1,0],[1,0],[0,-1],[0,1]];
        const result = [];
        for (const [dr, dc] of dirs) {
            const nr = row + dr;
            const nc = col + dc;
            const cell = this.getCell(nr, nc);
            if (cell && cell.type !== CellType.WALL) {
                result.push([nr, nc]);
            }
        }
        return result;
    }

    /* ────────── Private helpers ────────── */

    /** Sync a cell's DOM classes with its logical type. */
    _applyClass(cell) {
        cell.el.className = 'cell';
        if (cell.type !== CellType.EMPTY) {
            cell.el.classList.add(cell.type);
        }
    }
}
