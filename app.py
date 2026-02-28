"""
Pathfinding Algorithm Visualizer – Flask Web Application
Visualize how 10 different search algorithms explore a 2-D grid.
"""

from flask import Flask, render_template

app = Flask(__name__)


@app.route("/")
def index():
    """Serve the main visualizer page."""
    algorithms = [
        {
            "id": "dijkstra",
            "name": "Dijkstra's Algorithm",
            "time": "O(V + E log V)",
            "space": "O(V)",
            "description": (
                "Explores nodes in order of increasing distance from the start. "
                "Guarantees the shortest path on weighted and unweighted graphs."
            ),
        },
        {
            "id": "astar",
            "name": "A* Search",
            "time": "O(E log V)",
            "space": "O(V)",
            "description": (
                "Uses Manhattan distance heuristic to guide the search toward "
                "the goal, visiting far fewer nodes than Dijkstra while still "
                "guaranteeing the shortest path."
            ),
        },
        {
            "id": "bfs",
            "name": "Breadth-First Search",
            "time": "O(V + E)",
            "space": "O(V)",
            "description": (
                "Explores equally in all directions. Guarantees the shortest "
                "path on unweighted grids. Expands in a perfect diamond shape."
            ),
        },
        {
            "id": "dfs",
            "name": "Depth-First Search",
            "time": "O(V + E)",
            "space": "O(V)",
            "description": (
                "Explores as far as possible down one path before backtracking. "
                "Does NOT guarantee the shortest path. Creates a snake-like, "
                "erratic exploration pattern."
            ),
        },
        {
            "id": "greedyBestFirst",
            "name": "Greedy Best-First",
            "time": "O(E log V)",
            "space": "O(V)",
            "description": (
                "Uses only the heuristic (Manhattan distance) to evaluate nodes, "
                "ignoring distance traveled. Shoots toward the target but easily "
                "gets trapped by concave walls."
            ),
        },
        {
            "id": "bidirectional",
            "name": "Bidirectional BFS",
            "time": "O(V + E)",
            "space": "O(V)",
            "description": (
                "Runs two simultaneous BFS searches — one from Start, one from "
                "End — until they meet in the middle. Two expanding frontiers "
                "that collide."
            ),
        },
        {
            "id": "jps",
            "name": "Jump Point Search",
            "time": "O(E log V)",
            "space": "O(V)",
            "description": (
                "An optimised A* for uniform grids. Skips symmetric paths by "
                "'jumping' over straight lines until hitting a forced neighbour. "
                "Very few nodes are added to the open set."
            ),
        },
        {
            "id": "idaStar",
            "name": "IDA* (Iterative Deepening)",
            "time": "O(b^d)",
            "space": "O(d)",
            "description": (
                "Uses DFS bounded by f-cost. If the target isn't found, increases "
                "the bound and restarts. Uses far less memory than A*. "
                "Repeatedly re-explores areas, reaching further each time."
            ),
        },
        {
            "id": "swarm",
            "name": "Swarm (Weighted A*)",
            "time": "O(E log V)",
            "space": "O(V)",
            "description": (
                "A* with a heuristic weight W=2.5. Sacrifices the optimal shortest "
                "path guarantee for extreme speed. Aggressively swarms around "
                "walls toward the target."
            ),
        },
        {
            "id": "randomWalk",
            "name": "Random Walk (Bogo)",
            "time": "O(∞)",
            "space": "O(V)",
            "description": (
                "Randomly picks adjacent nodes until it accidentally hits the "
                "target. A drunken walk showing worst-case pathfinding. "
                "Does NOT guarantee the shortest path (or any path quickly)."
            ),
        },
    ]

    mazes = [
        {
            "id": "recursiveBacktracker",
            "name": "Recursive Backtracker (DFS)",
        },
        {
            "id": "randomizedPrims",
            "name": "Randomized Prim's",
        },
        {
            "id": "recursiveDivision",
            "name": "Recursive Division",
        },
        {
            "id": "cellularAutomata",
            "name": "Cellular Automata (Caves)",
        },
    ]

    return render_template("index.html", algorithms=algorithms, mazes=mazes)


if __name__ == "__main__":
    app.run(debug=True, port=5051)
