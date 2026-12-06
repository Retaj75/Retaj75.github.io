const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const context = vm.createContext({});
for(const file of ['maze.js','config.js','scroll-model.js','motion.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js',file),'utf8'),context);
const maze = context.PortfolioMaze, model = context.MsPacScroll;
const stages = context.MS_PAC_CONFIG.stages, run = model.buildRun(stages);
const key = p => `${p.x},${p.y}`;

test('the run covers every open maze cell and ends with zero dots',()=>{
  const visited = new Set(run.route.map(key));
  assert.equal(visited.size,run.open.length);
  for(const point of run.open) assert.ok(visited.has(key(point)));
  const final = model.sample(run,run.route.length-1);
  assert.equal(final.remaining,0);assert.equal(final.eaten,run.totalDots);assert.ok(final.complete);
});
test('every player movement follows an actual corridor without teleporting',()=>{
  for(let i=0;i<run.route.length;i++){
    const p=run.route[i];assert.ok(maze.isOpen(p.x,p.y));
    if(i)assert.equal(Math.abs(p.x-run.route[i-1].x)+Math.abs(p.y-run.route[i-1].y),1);
  }
});
test('event cells are reserved until their corresponding portfolio sections',()=>{
  assert.equal(run.anchors.length,stages.length);
  for(let i=0;i<stages.length;i++){
    assert.equal(key(run.route[run.anchors[i]]),key(stages[i]));
    assert.equal(run.firstVisit.get(key(stages[i])),run.anchors[i]);
  }
});
test('power pellets are consumed exactly once and precede ghost catches',()=>{
  assert.equal(run.powerEvents.length,4);
  assert.equal(new Set(run.powerEvents).size,4);
  assert.equal(run.firstVisit.get('1,21'),run.anchors[1]);
  for(const ghost of run.ghosts)assert.ok(model.sample(run,ghost.catchAt).powered);
});
test('ghosts share the player tile at the catch, then return through corridors as eyes',()=>{
  for(const ghost of run.ghosts){
    const before = model.ghostAt(ghost,model.sample(run,ghost.catchAt-.1));
    assert.ok(!before.eyes&&before.frightened);
    const caught = model.ghostAt(ghost,model.sample(run,ghost.catchAt));
    assert.ok(caught.eyes);assert.equal(caught.x,ghost.x);assert.equal(caught.y,ghost.y);
    for(let i=0;i<ghost.returnPath.length;i++){
      const p=ghost.returnPath[i];assert.ok(maze.isOpen(p.x,p.y));
      if(i)assert.equal(Math.abs(p.x-ghost.returnPath[i-1].x)+Math.abs(p.y-ghost.returnPath[i-1].y),1);
    }
  }
});
test('score counts unique dots, four power pellets, and the visible event bonuses',()=>{
  const bonus = stages.reduce((sum,stage)=>sum+(stage.points||0),0);
  const expected = (run.totalDots-4)*10+4*50+bonus;
  assert.equal(model.sample(run,run.route.length-1).score,expected);
  assert.equal(expected,5660);
  assert.equal(model.sample(run,0).score,0);
});
test('returning across an already cleared cell does not award another dot',()=>{
  const seen = new Set([key(run.route[0])]);
  const bonuses = new Map(stages.map((stage,i)=>[run.anchors[i],stage.points||0]));
  for(let i=1;i<run.route.length;i++){
    const id=key(run.route[i]);
    const change=run.prefix[i].score-run.prefix[i-1].score;
    if(seen.has(id))assert.equal(change,bonuses.get(i)||0);
    seen.add(id);
  }
});
test('scrolling to a navbar anchor fast-forwards to the exact matching encounter',()=>{
  const stops=stages.map((_,i)=>i*1100);
  for(let i=0;i<stages.length;i++){
    const distance=model.distanceForScroll(run,stops[i],stops);
    assert.equal(distance,run.anchors[i]);
    assert.equal(model.sample(run,distance).stage,i);
  }
});
test('scrolling backwards deterministically restores pellets and earlier scores',()=>{
  const first = model.sample(run,135.25);
  model.sample(run,470);
  const rewound = model.sample(run,135.25);
  assert.deepEqual(first,rewound);
  assert.ok(rewound.remaining>0);assert.ok(rewound.score<model.sample(run,470).score);
});
test('route interpolation stays on corridor edges and has finite coordinates',()=>{
  for(let d=0;d<run.route.length-1;d+=.25){
    const state=model.sample(run,d),a=run.route[Math.floor(d)],b=run.route[Math.floor(d)+1];
    assert.ok(Number.isFinite(state.player.x)&&Number.isFinite(state.player.y)&&Number.isFinite(state.player.angle));
    assert.ok(state.player.x>=Math.min(a.x,b.x)&&state.player.x<=Math.max(a.x,b.x));
    assert.ok(state.player.y>=Math.min(a.y,b.y)&&state.player.y<=Math.max(a.y,b.y));
  }
});
test('out-of-range scroll values are safely clamped',()=>{
  const stops=stages.map((_,i)=>i*1000);
  assert.equal(model.distanceForScroll(run,-100,stops),0);
  assert.equal(model.distanceForScroll(run,100000,stops),run.route.length-1);
  assert.equal(model.sample(run,NaN).index,0);
  assert.equal(model.sample(run,1e9).index,run.route.length-1);
});
test('outer maze repetition handles negative camera coordinates correctly',()=>{
  assert.equal(model.positiveModulo(-1,25),24);
  assert.equal(model.positiveModulo(25,25),0);
  assert.equal(model.positiveModulo(-25,25),0);
  assert.equal(model.positiveModulo(51,25),1);
});

const motion=context.MsPacMotion;
test('small wheel movements ease in and never exceed the maze speed limit',()=>{
  const scrub=new motion.Scrub(0);scrub.setTarget(5);
  for(let i=0;i<180;i++){
    const previous=scrub.distance;scrub.advance(1/60);
    assert.ok(scrub.distance>=previous&&scrub.distance<=5);
    assert.ok(scrub.distance-previous<=motion.defaults.maxSpeed/60+1e-9);
  }
  assert.equal(scrub.distance,5);
});
test('reversing the scroll remains bounded and settles at the earlier position',()=>{
  const scrub=new motion.Scrub(8);scrub.setTarget(0);
  for(let i=0;i<240;i++){
    const previous=scrub.distance;scrub.advance(1/60);
    assert.ok(scrub.distance<=previous&&scrub.distance>=0);
    assert.ok(previous-scrub.distance<=motion.defaults.maxSpeed/60+1e-9);
  }
  assert.equal(scrub.distance,0);
});
test('pacing is consistent across 30, 60, and 120 Hz displays',()=>{
  const result=[];
  for(const fps of [30,60,120]){
    const scrub=new motion.Scrub(0);scrub.setTarget(8);
    for(let i=0;i<fps*2;i++)scrub.advance(1/fps);
    result.push(scrub.distance);
  }
  assert.ok(Math.max(...result)-Math.min(...result)<.04);
});
test('a large fling traverses continuously without an automatic position reset',()=>{
  const scrub=new motion.Scrub(0);scrub.setTarget(200);
  for(let i=0;i<2100;i++){
    const before=scrub.distance;scrub.advance(1/60);
    assert.ok(!scrub.consumeViewReset());
    assert.ok(scrub.distance>=before&&scrub.distance<=200);
    assert.ok(scrub.distance-before<=motion.defaults.maxSpeed/60+1e-9);
    if(i===119)assert.ok(scrub.distance<=13+1e-8);
  }
  assert.equal(scrub.distance,200);
});
test('continuous fast scrolling updates the target while movement stays speed-limited',()=>{
  const scrub=new motion.Scrub(0);
  for(let i=0;i<60;i++){
    const before=scrub.distance;
    scrub.setTarget(200+i*5);
    assert.equal(scrub.distance,before);
    scrub.advance(1/60);
    assert.ok(scrub.distance-before<=motion.defaults.maxSpeed/60+1e-9);
    assert.ok(!scrub.consumeViewReset());
  }
  assert.ok(scrub.distance<=6.5+1e-8);
  assert.equal(scrub.target,495);
});
test('navbar jumps remain explicit and immediate while cancelling catch-up motion',()=>{
  const scrub=new motion.Scrub(0);scrub.setTarget(200);scrub.advance(.03);
  scrub.snap(125);
  assert.equal(scrub.distance,125);assert.equal(scrub.target,125);
  assert.ok(scrub.consumeViewReset());assert.ok(!scrub.consumeViewReset());
  scrub.snap(0);scrub.advance(1/60);assert.equal(scrub.distance,0);
});
test('camera stays inside its dead zone and eases toward larger corridor turns',()=>{
  const still=motion.followCamera({x:0,y:0},{x:20,y:-20},1/60,30);
  assert.equal(still.x,0);assert.equal(still.y,0);
  const following=motion.followCamera({x:0,y:0},{x:100,y:100},1/60,30);
  assert.ok(following.x>0&&following.x<10);assert.ok(following.y>0&&following.y<10);
  const cut=motion.followCamera(null,{x:100,y:100},0,30);
  assert.equal(cut.x,100);assert.equal(cut.y,100);
});
test('turn smoothing takes the short path across the angle wrap boundary',()=>{
  const start=Math.PI-.1,target=-Math.PI+.1;
  const next=motion.followAngle(start,target,1/60);
  assert.ok(next>start&&next<Math.PI+.1);
  assert.equal(motion.followAngle(null,target,0),target);
});
test('suspended or invalid frame durations cannot create a movement spike',()=>{
  const scrub=new motion.Scrub(0);scrub.setTarget(5);
  scrub.advance(NaN);assert.equal(scrub.distance,0);
  scrub.advance(-1);assert.equal(scrub.distance,0);
  scrub.advance(30);assert.ok(scrub.distance<=motion.defaults.maxSpeed*.05);
});
