/* A deterministic maze run that can be scrubbed in either direction.
   Every movement is a real corridor step. All dots are cleared at the finale. */
(() => {
  'use strict';
  const maze = globalThis.PortfolioMaze;
  const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));
  const same = (a, b) => a.x === b.x && a.y === b.y;
  const key = p => maze.key(p.x, p.y);

  // Return the shortest path, excluding the starting cell. Future event cells
  // stay reserved so a pellet/ghost event happens at its own content section.
  const pathTo = (start, target, blocked = new Set()) => {
    const queue = [start], parents = new Map([[key(start), null]]);
    for (let i = 0; i < queue.length; i++) {
      const point = queue[i];
      if (same(point, target)) {
        const path = [];
        let current = point;
        while (!same(current, start)) { path.push({x:current.x,y:current.y}); current = parents.get(key(current)); }
        return path.reverse();
      }
      for (const next of maze.neighbors(point.x, point.y)) {
        if (parents.has(key(next)) || (blocked.has(key(next)) && !same(next, target))) continue;
        parents.set(key(next), point); queue.push(next);
      }
    }
    return null;
  };
  const nearestUnvisited = (start, visited, blocked) => {
    const queue = [start], seen = new Set([key(start)]);
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i];
      if (!visited.has(key(p)) && !blocked.has(key(p))) return p;
      for (const n of maze.neighbors(p.x, p.y)) {
        if (!seen.has(key(n)) && !blocked.has(key(n))) { seen.add(key(n)); queue.push(n); }
      }
    }
    return null;
  };

  const buildRun = stages => {
    const open = [];
    for (let y=0;y<maze.height;y++) for (let x=0;x<maze.width;x++) if (maze.isOpen(x,y)) open.push({x,y});
    const route = [{x:stages[0].x,y:stages[0].y}], visited = new Set([key(route[0])]);
    const anchors = [0];
    const add = path => {
      if (!path) throw new Error('No corridor route to an event.');
      path.forEach(p => { route.push({x:p.x,y:p.y}); visited.add(key(p)); });
    };
    for (let i=1;i<stages.length;i++) {
      const reserved = new Set(stages.slice(i).map(key));
      const quota = i === stages.length-1 ? open.length-1 : Math.floor(open.length * i / (stages.length-1));
      let guard = open.length + 10;
      while (visited.size < quota && --guard > 0) {
        const target = nearestUnvisited(route[route.length-1], visited, reserved);
        if (!target) break;
        add(pathTo(route[route.length-1], target, reserved));
      }
      reserved.delete(key(stages[i]));
      add(pathTo(route[route.length-1], stages[i], reserved));
      anchors.push(route.length-1);
    }
    if (visited.size !== open.length) throw new Error(`Uncleared maze cells: ${open.length-visited.size}`);
    const powers = new Set(['1,1','23,1','1,21','23,21']);
    const firstVisit = new Map([[key(route[0]), 0]]);
    const prefix = [{ score:0, dots:0 }];
    const powerEvents = [];
    const seen = new Set([key(route[0])]);
    const bonuses = new Map();
    stages.forEach((stage, i) => { if (stage.points) bonuses.set(anchors[i], stage.points); });
    for (let i=1;i<route.length;i++) {
      const id = key(route[i]);
      let score = prefix[i-1].score, dots = prefix[i-1].dots;
      if (!seen.has(id)) {
        seen.add(id); firstVisit.set(id, i); dots++;
        score += powers.has(id) ? 50 : 10;
        if (powers.has(id)) powerEvents.push(i);
      }
      score += bonuses.get(i) || 0;
      prefix.push({score,dots});
    }
    const ghosts = stages.flatMap((stage, i) => stage.kind === 'ghost' ? [{
      stage:i, catchAt:anchors[i], x:stage.x, y:stage.y,
      home:{x:11+(i%3),y:9},
      returnPath:[{x:stage.x,y:stage.y}, ...pathTo(stage, {x:11+(i%3),y:9})]
    }] : []);
    return { stages, route, anchors, open, firstVisit, powers, prefix, powerEvents, ghosts, totalDots:open.length-1 };
  };

  const pointAt = (path, value) => {
    const d = clamp(value, 0, path.length-1), i = Math.floor(d), t = d-i;
    const a = path[i], b = path[Math.min(i+1,path.length-1)];
    let direction = {x:b.x-a.x,y:b.y-a.y};
    if (!direction.x && !direction.y && i>0) direction = {x:a.x-path[i-1].x,y:a.y-path[i-1].y};
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,angle:Math.atan2(direction.y,direction.x)};
  };
  const sample = (run, distance) => {
    const d = clamp(distance,0,run.route.length-1), index = Math.floor(d);
    let stage = 0;
    for (let i=0;i<run.anchors.length;i++) if (d>=run.anchors[i]) stage=i;
    const lastGhost = Math.max(...run.ghosts.map(g=>g.catchAt));
    // Choreography is measured in scroll distance, so stopping to read pauses it.
    const powered = d >= run.powerEvents[0] && d <= lastGhost+7;
    return {distance:d,index,stage,player:pointAt(run.route,d),score:run.prefix[index].score,
      eaten:run.prefix[index].dots,remaining:run.totalDots-run.prefix[index].dots,powered,
      complete:index===run.route.length-1};
  };
  const distanceForScroll = (run, scrollY, stops) => {
    if (scrollY<=stops[0]) return 0;
    for (let i=0;i<stops.length-1;i++) {
      if (scrollY<=stops[i+1]) {
        const t = clamp((scrollY-stops[i])/Math.max(1,stops[i+1]-stops[i]));
        return run.anchors[i] + (run.anchors[i+1]-run.anchors[i])*t;
      }
    }
    return run.route.length-1;
  };
  const ghostAt = (ghost, state) => {
    if (state.distance < ghost.catchAt) return {x:ghost.x,y:ghost.y,eyes:false,frightened:state.powered};
    const travel = (state.distance-ghost.catchAt)/1.7;
    return {...pointAt(ghost.returnPath,travel),eyes:true,frightened:false};
  };
  const positiveModulo = (n,m) => ((n%m)+m)%m;
  globalThis.MsPacScroll = Object.freeze({clamp,pathTo,buildRun,pointAt,sample,distanceForScroll,ghostAt,positiveModulo});
})();
