/* Original maze layout. No external game images, libraries, or API requests.
   Coordinates use columns (x) and rows (y), starting at zero. */
(() => {
  "use strict";
  const width = 25;
  const height = 23;
  const cells = Array.from({ length: height }, (_, y) =>
    Array.from({ length: width }, (_, x) => x === 0 || y === 0 || x === width - 1 || y === height - 1 ? 1 : 0)
  );
  const blocks = [
    [2, 2, 4, 2], [8, 2, 3, 2], [14, 2, 3, 2], [19, 2, 4, 2], [12, 1, 1, 3],
    [2, 6, 4, 1], [8, 6, 1, 4], [10, 6, 5, 1], [16, 6, 1, 4], [19, 6, 4, 1],
    [2, 9, 4, 4], [19, 9, 4, 4], [10, 10, 5, 3],
    [8, 12, 1, 4], [16, 12, 1, 4], [10, 15, 5, 1],
    [2, 15, 4, 1], [19, 15, 4, 1], [5, 15, 1, 4], [19, 15, 1, 4],
    [8, 18, 3, 1], [14, 18, 3, 1], [12, 17, 1, 4],
    [2, 20, 8, 1], [15, 20, 8, 1]
  ];
  for (const [left, top, w, h] of blocks) {
    for (let y = top; y < top + h; y++) {
      for (let x = left; x < left + w; x++) cells[y][x] = 1;
    }
  }
  const directions = Object.freeze({ up: { x: 0, y: -1, angle: -Math.PI / 2 }, left: { x: -1, y: 0, angle: Math.PI }, down: { x: 0, y: 1, angle: Math.PI / 2 }, right: { x: 1, y: 0, angle: 0 } });
  const key = (x, y) => `${x},${y}`;
  const isOpen = (x, y) => x >= 0 && y >= 0 && x < width && y < height && cells[y][x] === 0;
  const neighbors = (x, y) => Object.entries(directions).flatMap(([direction, d]) =>
    isOpen(x + d.x, y + d.y) ? [{ x: x + d.x, y: y + d.y, direction }] : []
  );
  // Breadth-first search gives ghosts actual navigable paths around walls.
  const nextStep = (start, target) => {
    const queue = [{ x: start.x, y: start.y, first: null }];
    const seen = new Set([key(start.x, start.y)]);
    for (let index = 0; index < queue.length; index++) {
      const current = queue[index];
      if (current.x === target.x && current.y === target.y) return current.first;
      for (const n of neighbors(current.x, current.y)) {
        const id = key(n.x, n.y);
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push({ x: n.x, y: n.y, first: current.first || n });
      }
    }
    return null;
  };
  globalThis.PortfolioMaze = Object.freeze({ width, height, cells, directions, key, isOpen, neighbors, nextStep });
})();
