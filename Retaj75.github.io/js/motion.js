/* Visual pacing only. Document scrolling, route scoring, and direct navigation
   remain independent. Speeds use maze cells/second, not frames or wheel ticks. */
(() => {
  'use strict';
  const defaults=Object.freeze({maxSpeed:6.5,followTime:.28,cameraTime:.26,cameraDeadzone:1.1});
  class Scrub {
    constructor(distance=0,options={}){
      this.options={...defaults,...options};
      this.distance=distance;this.target=distance;this.resetView=false;
    }
    snap(distance){
      // Only explicit section navigation or page restoration calls snap.
      this.distance=distance;this.target=distance;this.resetView=true;
    }
    setTarget(distance){
      if(!Number.isFinite(distance))return;
      this.target=distance;
    }
    advance(seconds){
      const dt=Math.min(.05,Math.max(0,Number.isFinite(seconds)?seconds:0));
      const o=this.options;
      const error=this.target-this.distance;
      const eased=error*(1-Math.exp(-dt/o.followTime));
      const limit=o.maxSpeed*dt;
      // A fling changes the destination, never the current route position.
      if(Math.abs(error)<.015&&Math.abs(error)<=limit)this.distance=this.target;
      else this.distance+=Math.max(-limit,Math.min(limit,eased));
      return this.distance;
    }
    consumeViewReset(){const reset=this.resetView;this.resetView=false;return reset;}
  }
  const followCamera=(camera,target,seconds,deadzone,response=defaults.cameraTime)=>{
    if(!camera)return {x:target.x,y:target.y};
    const dt=Math.min(.05,Math.max(0,seconds||0)),alpha=1-Math.exp(-dt/response);
    const result={};
    for(const axis of ['x','y']){
      const delta=target[axis]-camera[axis];
      const excess=Math.sign(delta)*Math.max(0,Math.abs(delta)-deadzone);
      result[axis]=camera[axis]+excess*alpha;
    }
    return result;
  };
  const followAngle=(current,target,seconds)=>{
    if(current===null||current===undefined)return target;
    const delta=Math.atan2(Math.sin(target-current),Math.cos(target-current));
    return current+delta*(1-Math.exp(-Math.min(.05,Math.max(0,seconds||0))/.10));
  };
  globalThis.MsPacMotion=Object.freeze({defaults,Scrub,followCamera,followAngle});
})();
