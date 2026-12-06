/* Full-viewport, original vector arcade graphics. No sprite downloads.
   Camera follows Ms. Pac-Man; the repeating outer maze keeps every edge filled. */
(() => {
  'use strict';
  const maze = globalThis.PortfolioMaze;
  const model = globalThis.MsPacScroll;
  const palettes = {
    pink: {wall:'#f18bae',fill:'#201522',glow:'#f969a344'},
    cyan: {wall:'#6bdce8',fill:'#112127',glow:'#4bcfe444'},
    lilac: {wall:'#b8a0f2',fill:'#1b1831',glow:'#aa81f444'}
  };
  class Renderer {
    constructor(canvas,run) {
      this.canvas=canvas; this.ctx=canvas.getContext('2d'); this.run=run;
      this.resize();
    }
    resize() {
      this.width=window.innerWidth; this.height=window.innerHeight;
      this.dpr=Math.min(2,window.devicePixelRatio||1);
      this.canvas.width=Math.round(this.width*this.dpr);
      this.canvas.height=Math.round(this.height*this.dpr);
      this.resetCamera();
    }
    resetCamera() { this.camera=null;this.facing=null; }
    draw(state,time=0,still=false,seconds=0) {
      const ctx=this.ctx; if(!ctx) return;
      const w=this.width,h=this.height;
      // A wider view makes each corridor turn cover fewer screen pixels.
      const cell=Math.max(24,Math.min(54,Math.min(w,h)*.045));
      const targetX=w<=760?w*.5:w*.265;
      const targetY=w<=760?Math.min(235,h*.26):h*.57;
      const desired={x:(state.player.x+.5)*cell-targetX,y:(state.player.y+.5)*cell-targetY};
      const pacing={...MsPacMotion.defaults,...MS_PAC_CONFIG.motion};
      this.camera=still?desired:MsPacMotion.followCamera(this.camera,desired,seconds,cell*pacing.cameraDeadzone,pacing.cameraTime);
      this.facing=still?state.player.angle:MsPacMotion.followAngle(this.facing,state.player.angle,seconds);
      const cameraX=this.camera.x,cameraY=this.camera.y;
      const palette=palettes[this.run.stages[state.stage].color];
      const screen=(x,y)=>({x:(x+.5)*cell-cameraX,y:(y+.5)*cell-cameraY});
      const openAt=(x,y)=>maze.isOpen(model.positiveModulo(x,maze.width),model.positiveModulo(y,maze.height));
      const left=Math.floor(cameraX/cell)-1,right=Math.ceil((cameraX+w)/cell)+1;
      const top=Math.floor(cameraY/cell)-1,bottom=Math.ceil((cameraY+h)/cell)+1;
      ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
      ctx.fillStyle='#080a12'; ctx.fillRect(0,0,w,h);

      // Filled wall blocks and connected exterior outlines, never a framed widget.
      ctx.fillStyle=palette.fill;
      for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++) if(!openAt(x,y)) ctx.fillRect(x*cell-cameraX,y*cell-cameraY,cell+.5,cell+.5);
      ctx.strokeStyle=state.complete?'#e3c8ff':palette.wall;
      ctx.lineWidth=Math.max(1.4,cell*.045); ctx.lineCap='round'; ctx.shadowColor=palette.glow; ctx.shadowBlur=8;
      ctx.beginPath();
      for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++) {
        if(openAt(x,y)) continue;
        const px=x*cell-cameraX,py=y*cell-cameraY;
        if(openAt(x,y-1)){ctx.moveTo(px,py);ctx.lineTo(px+cell,py);}
        if(openAt(x,y+1)){ctx.moveTo(px,py+cell);ctx.lineTo(px+cell,py+cell);}
        if(openAt(x-1,y)){ctx.moveTo(px,py);ctx.lineTo(px,py+cell);}
        if(openAt(x+1,y)){ctx.moveTo(px+cell,py);ctx.lineTo(px+cell,py+cell);}
      }
      ctx.stroke(); ctx.shadowBlur=0;

      for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++) {
        if(!openAt(x,y)||state.complete) continue;
        const primary=x>=0&&x<maze.width&&y>=0&&y<maze.height;
        const mx=model.positiveModulo(x,maze.width),my=model.positiveModulo(y,maze.height);
        const id=maze.key(mx,my);
        if(primary&&(this.run.firstVisit.get(id)??Infinity)<=state.index) continue;
        const power=this.run.powers.has(id), p=screen(x,y);
        ctx.globalAlpha=primary?1:.27;
        ctx.fillStyle=power?'#ffe4ef':'#bdaeb9';
        ctx.beginPath();
        const pulse=still?1:.86+.14*Math.sin(time/230);
        ctx.arc(p.x,p.y,cell*(power?.18*pulse:.052),0,Math.PI*2);ctx.fill();
      }
      ctx.globalAlpha=1;

      // A faint trail makes corridor turns legible while you scroll.
      const start=Math.max(0,state.index-12);
      ctx.strokeStyle='#ffe0631b';ctx.lineWidth=cell*.10;ctx.lineJoin='round';ctx.beginPath();
      for(let i=start;i<=state.index;i++){const p=screen(this.run.route[i].x,this.run.route[i].y);if(i===start)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}
      const current=screen(state.player.x,state.player.y);ctx.lineTo(current.x,current.y);ctx.stroke();

      // Original center pen lettering, now matching the Ms. Pac-Man treatment.
      const pen=screen(12,11);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=palette.wall;
      ctx.font=`bold ${cell*.21}px monospace`;ctx.fillText('MS. PAC',pen.x,pen.y-cell*.22);
      ctx.font=`bold ${cell*.36}px monospace`;ctx.fillText('01',pen.x,pen.y+cell*.35);

      this.run.stages.forEach((stage,index)=>{
        if(stage.kind!=='fruit')return;
        const p=screen(stage.x,stage.y),at=this.run.anchors[index];
        if(state.distance<at)this.drawCherry(p.x,p.y,cell);
        else if(state.distance<at+5)this.drawPoints(p.x,p.y,stage.points,cell);
      });
      this.run.ghosts.forEach((ghost,index)=>{
        const actor=model.ghostAt(ghost,state),p=screen(actor.x,actor.y);
        this.drawGhost(p.x,p.y,cell,actor,index,time,still);
        if(state.distance>=ghost.catchAt&&state.distance<ghost.catchAt+5){const at=screen(ghost.x,ghost.y);this.drawPoints(at.x,at.y,this.run.stages[ghost.stage].points,cell);}
      });
      this.drawMsPacman(current.x,current.y,cell,this.facing,time,state.powered,still);
      return {cardSide:targetX<w*.5?'right':'left'};
    }
    drawMsPacman(x,y,cell,angle,time,powered,still) {
      const ctx=this.ctx,r=cell*.35;
      const mouth=(still?.20:.10+(Math.sin(time/75)+1)*.10)*Math.PI;
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      ctx.fillStyle='#ffdf4d';ctx.shadowColor=powered?'#ff8eb599':'#ffe25a55';ctx.shadowBlur=powered?17:8;
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,mouth,Math.PI*2-mouth);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
      // Eye, eyelashes, and red lips distinguish the Ms. Pac-Man silhouette.
      ctx.fillStyle='#25202a';ctx.beginPath();ctx.ellipse(r*.12,-r*.43,r*.085,r*.13,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#25202a';ctx.lineWidth=Math.max(1,r*.085);ctx.beginPath();ctx.moveTo(r*.04,-r*.53);ctx.lineTo(-r*.05,-r*.72);ctx.moveTo(r*.15,-r*.56);ctx.lineTo(r*.19,-r*.75);ctx.stroke();
      ctx.strokeStyle='#f76184';ctx.lineWidth=Math.max(1.5,r*.16);ctx.lineCap='round';
      for(const direction of [-1,1]){ctx.beginPath();ctx.moveTo(Math.cos(mouth)*r*.80,Math.sin(mouth)*r*direction*.80);ctx.lineTo(Math.cos(mouth)*r,Math.sin(mouth)*r*direction);ctx.stroke();}
      ctx.restore();
      // The bow stays on top of her head as the mouth turns through the maze.
      ctx.save();ctx.translate(x-r*.48,y-r*.86);ctx.rotate(-.35);
      const size=r*.38;ctx.fillStyle='#ff6e9c';ctx.strokeStyle='#5d263f';ctx.lineWidth=Math.max(.8,r*.05);
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-size,-size*.77);ctx.lineTo(-size*1.05,size*.7);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(size,-size*.77);ctx.lineTo(size*1.05,size*.7);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff4ef';for(const dx of [-.72,.72]){ctx.beginPath();ctx.arc(dx*size,-size*.18,size*.14,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle='#e84b79';ctx.beginPath();ctx.arc(0,0,size*.3,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    drawGhost(x,y,cell,actor,index,time,still) {
      const ctx=this.ctx,r=cell*.31;
      ctx.save();ctx.translate(x,y);
      if(!actor.eyes){
        ctx.fillStyle=actor.frightened?'#586fed':['#ff9bbd','#75e1e9','#ffb27b'][index%3];
        ctx.beginPath();ctx.arc(0,-r*.1,r,Math.PI,0);ctx.lineTo(r,r*.95);
        const shift=still?0:Math.sin(time/130)*r*.08;
        ctx.lineTo(r*.6,r*.67+shift);ctx.lineTo(r*.2,r*.95);ctx.lineTo(-r*.2,r*.67-shift);ctx.lineTo(-r*.6,r*.95);ctx.lineTo(-r,r*.67);ctx.closePath();ctx.fill();
      }
      for(const dx of [-.38,.38]){
        ctx.fillStyle='#fff7ed';ctx.beginPath();ctx.ellipse(dx*r,-r*.14,r*.27,r*.36,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=actor.frightened?'#253351':'#293860';ctx.beginPath();ctx.ellipse(dx*r+r*.05,-r*.08,r*.12,r*.18,0,0,Math.PI*2);ctx.fill();
      }
      if(actor.frightened&&!actor.eyes){ctx.strokeStyle='#fff2e5';ctx.lineWidth=Math.max(1,r*.08);ctx.beginPath();ctx.moveTo(-r*.5,r*.5);for(let i=0;i<5;i++)ctx.lineTo((-r*.5)+i*r*.25,r*(i%2?.55:.35));ctx.stroke();}
      ctx.restore();
    }
    drawCherry(x,y,cell) {
      const ctx=this.ctx;ctx.save();ctx.translate(x,y);ctx.strokeStyle='#72c786';ctx.lineWidth=Math.max(1.5,cell*.05);ctx.beginPath();ctx.moveTo(-cell*.15,cell*.10);ctx.quadraticCurveTo(cell*.06,-cell*.40,cell*.17,-cell*.26);ctx.moveTo(cell*.15,cell*.12);ctx.lineTo(cell*.11,-cell*.26);ctx.stroke();
      ctx.fillStyle='#ef6580';for(const dx of [-.15,.15]){ctx.beginPath();ctx.arc(cell*dx,cell*.12,cell*.12,0,Math.PI*2);ctx.fill();}ctx.restore();
    }
    drawPoints(x,y,value,cell) {
      const ctx=this.ctx;ctx.fillStyle='#fff0ce';ctx.font=`bold ${cell*.32}px monospace`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(value),x,y-cell*.45);
    }
  }
  globalThis.MsPacRenderer=Renderer;
})();
