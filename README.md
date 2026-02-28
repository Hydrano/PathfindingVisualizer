# Pathfinding Visualizer

An interactive pathfinding algorithm visualizer built with vanilla JavaScript and Flask.

![Pathfinding Visualizer](https://img.shields.io/badge/Algorithms-10-8b5cf6) ![Mazes](https://img.shields.io/badge/Maze%20Generators-4-38bdf8) ![License](https://img.shields.io/badge/License-MIT-22c55e)

## Features

### 10 Pathfinding Algorithms
| Algorithm | Guarantees Shortest Path | Description |
|---|---|---|
| **Dijkstra's** | ✅ | Explores by increasing distance from start |
| **A\* Search** | ✅ | Uses Manhattan heuristic to guide search |
| **BFS** | ✅ | Level-by-level exploration (diamond pattern) |
| **DFS** | ❌ | Deep exploration before backtracking (snake pattern) |
| **Greedy Best-First** | ❌ | Heuristic-only, shoots toward the goal |
| **Bidirectional BFS** | ✅ | Two frontiers expanding from start and end |
| **Jump Point Search** | ✅ | Optimized A\* that skips symmetric paths |
| **IDA\*** | ✅ | Iterative deepening with f-cost bound |
| **Swarm (Weighted A\*)** | ❌ | Trades optimality for speed (W=2.5) |
| **Random Walk** | ❌ | Drunken walk — worst-case demonstration |

### 4 Maze Generation Algorithms
- **Recursive Backtracker** — DFS-based, long winding corridors
- **Randomized Prim's** — Crystal-like growth, many short dead ends
- **Recursive Division** — Fractal room-based structures
- **Cellular Automata** — Organic cave systems with flood-fill connectivity

### Interactive Features
- Click & drag to draw/erase walls
- Drag start/end nodes to reposition
- Animated maze generation and pathfinding
- Procedural audio (Web Audio API) — pitch modulated by heuristic distance
- AbortController-based clean cancellation
- Speed control for animations

## Tech Stack
- **Frontend:** Vanilla JavaScript (ES6 Modules), HTML5, CSS3
- **Backend:** Flask (Python) for local serving
- **Audio:** Web Audio API with oscillator pooling

## Architecture
```
static/js/
├── PriorityQueue.js  — Binary min-heap (from scratch)
├── Grid.js           — 2D grid state + DOM management
├── algorithms.js     — 10 pathfinding generator functions
├── mazes.js          — 4 maze generation generator functions
├── audio.js          — Web Audio oscillator pool + tones
├── visualizer.js     — Animation orchestrator (path + maze)
└── main.js           — Entry point, events, state management
```

## Getting Started

```bash
pip install flask
cd PathfindingVisualizer
python app.py
```

Open http://localhost:5051 in your browser.

## License

MIT
