/**
 * PriorityQueue – Binary Min-Heap implementation.
 *
 * Each element is { key, priority }.
 * Supports insert, extractMin, isEmpty, and size.
 *
 * Used by Dijkstra's and A* for efficient frontier management.
 */

export class PriorityQueue {
    /** @param {(a: number, b: number) => number} [comparator] – defaults to min-heap */
    constructor(comparator) {
        /** @type {Array<{key: any, priority: number}>} */
        this._heap = [];
        this._compare = comparator ?? ((a, b) => a - b);
    }

    /* ---------- Public API ---------- */

    /** Number of items in the queue. */
    get size() {
        return this._heap.length;
    }

    /** Whether the queue is empty. */
    isEmpty() {
        return this._heap.length === 0;
    }

    /** Peek at the minimum element without removing it. */
    peek() {
        return this._heap[0] ?? null;
    }

    /**
     * Insert a new element.
     * @param {*} key   – arbitrary data (e.g. "row,col" string or node ref)
     * @param {number} priority
     */
    insert(key, priority) {
        this._heap.push({ key, priority });
        this._bubbleUp(this._heap.length - 1);
    }

    /**
     * Remove and return the element with the smallest priority.
     * @returns {{key: any, priority: number} | null}
     */
    extractMin() {
        const heap = this._heap;
        if (heap.length === 0) return null;
        const min = heap[0];
        const last = heap.pop();
        if (heap.length > 0 && last) {
            heap[0] = last;
            this._sinkDown(0);
        }
        return min;
    }

    /* ---------- Internal helpers ---------- */

    /** @param {number} idx */
    _bubbleUp(idx) {
        const heap = this._heap;
        while (idx > 0) {
            const parentIdx = (idx - 1) >>> 1;
            if (this._compare(heap[idx].priority, heap[parentIdx].priority) >= 0) break;
            [heap[idx], heap[parentIdx]] = [heap[parentIdx], heap[idx]];
            idx = parentIdx;
        }
    }

    /** @param {number} idx */
    _sinkDown(idx) {
        const heap = this._heap;
        const length = heap.length;
        while (true) {
            let smallest = idx;
            const left = 2 * idx + 1;
            const right = 2 * idx + 2;

            if (left < length && this._compare(heap[left].priority, heap[smallest].priority) < 0) {
                smallest = left;
            }
            if (right < length && this._compare(heap[right].priority, heap[smallest].priority) < 0) {
                smallest = right;
            }
            if (smallest === idx) break;
            [heap[idx], heap[smallest]] = [heap[smallest], heap[idx]];
            idx = smallest;
        }
    }
}
