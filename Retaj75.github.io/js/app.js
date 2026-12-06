/* Scroll is the controller. Native page content, navigation, and keyboard focus
   work independently of the scripted arcade run. Personal copy stays in HTML. */
(() => {
  'use strict';
  const config=globalThis.MS_PAC_CONFIG, model=globalThis.MsPacScroll;
  const run=model.buildRun(config.stages);
  const $=id=>document.getElementById(id);
  const sections=config.stages.map(stage=>$(stage.id));
  const hud=$('arcade-hud'), popup=$('arcade-popup');
  const renderer=new MsPacRenderer($('maze-canvas'),run);
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const motion=new MsPacMotion.Scrub(0,config.motion);
  let state=model.sample(run,0), frozen=state, paused=false, popups=true;
  let scheduled=false, animationId=0, lastFrame=0, currentStage=-1, hudHeight=0;
  let snapNext=false;
  let sound=false, audio=null;
  const seenEvents=new Set();

  const profile=`https://github.com/${encodeURIComponent(config.githubUsername)}`;
  const repository=`${profile}/${encodeURIComponent(config.websiteRepository)}`;
  document.querySelectorAll('[data-github-profile]').forEach(link=>{link.href=profile;});
  document.querySelectorAll('[data-github-repo]').forEach(link=>{link.href=repository;});
  document.querySelectorAll('[data-github-username]').forEach(label=>{label.textContent=config.githubUsername;});
  $('final-score').textContent=String(run.prefix[run.prefix.length-1].score).padStart(6,'0');
  $('dots-left').textContent=String(run.totalDots);

  const showEvent=index=>{
    const stage=config.stages[index], section=sections[index];
    const title=$(stage.source)?.textContent.trim()||stage.label;
    const explicit=section.querySelector('[id$="-summary"]');
    const copy=explicit||section.querySelector('.placeholder-copy')||section.querySelector('.finish-window h3');
    $('popup-kind').textContent=stage.points?`${stage.event} / +${stage.points}`:stage.event;
    $('popup-title').textContent=title;
    const text=copy?.textContent.trim()||stage.label;
    $('popup-copy').textContent=text.length>190?`${text.slice(0,187)}...`:text;
    $('popup-link').href=`#${stage.id}`;
    popup.dataset.kind=stage.kind; popup.hidden=false;
  };
  $('popup-close').addEventListener('click',()=>{popup.hidden=true;});
  $('event-reopen').addEventListener('click',()=>showEvent(state.stage));

  // Quiet, optional synthesized event sounds; never autoplay or load audio files.
  const playEvent=kind=>{
    if(!sound||!audio||audio.state!=='running')return;
    const now=audio.currentTime, osc=audio.createOscillator(), gain=audio.createGain();
    const frequency=kind==='ghost'?880:kind==='power'?620:kind==='clear'?1100:440;
    osc.type='square';osc.frequency.setValueAtTime(frequency,now);osc.frequency.exponentialRampToValueAtTime(frequency*.55,now+.12);
    gain.gain.setValueAtTime(.018,now);gain.gain.exponentialRampToValueAtTime(.001,now+.14);
    osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+.15);
  };
  $('sound-toggle').addEventListener('click',async event=>{
    const button=event.currentTarget;
    if(!audio){
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio){$('event-status').textContent='Sound is unavailable in this browser.';return;}
      try{audio=new Audio();}catch{$('event-status').textContent='Sound could not be enabled.';return;}
    }
    sound=!sound;
    if(sound){try{await audio.resume();}catch{sound=false;}}
    button.textContent=`Sound: ${sound?'on':'off'}`;button.setAttribute('aria-pressed',String(sound));
  });

  const draw=(time,seconds=0)=>{
    const still=reduced.matches||paused;
    const visual=still?(paused?frozen:model.sample(run,0)):model.sample(run,motion.distance);
    if(!still&&motion.consumeViewReset())renderer.resetCamera();
    const view=renderer.draw(visual,time,still,seconds);
    if(view) sections[state.stage].dataset.panelSide=view.cardSide;
    // Keep the score and ghost-event notification aligned with visible play.
    const display=still?state:visual;
    $('score').textContent=String(display.score).padStart(6,'0');
    $('dots-left').textContent=String(display.remaining).padStart(3,'0');
    if((still||visual.stage===state.stage)&&state.stage>0&&!seenEvents.has(state.stage)){
      const stage=config.stages[state.stage];seenEvents.add(state.stage);
      if(popups)showEvent(state.stage);playEvent(stage.kind);
      $('event-status').textContent=`${stage.event}. ${stage.label}.`;
    }
  };
  const animate=time=>{
    const seconds=lastFrame?Math.min(.05,(time-lastFrame)/1000):0;
    lastFrame=time;motion.advance(seconds);draw(time,seconds);
    animationId=requestAnimationFrame(animate);
  };
  const manageAnimation=()=>{
    cancelAnimationFrame(animationId);animationId=0;
    draw(performance.now());
    if(!paused&&!reduced.matches&&!document.hidden){lastFrame=0;animationId=requestAnimationFrame(animate);}
  };
  $('motion-toggle').addEventListener('click',event=>{
    paused=!paused;if(paused)frozen=model.sample(run,motion.distance);
    event.currentTarget.textContent=paused?'Resume motion':'Pause motion';
    event.currentTarget.setAttribute('aria-pressed',String(paused));
    document.body.classList.toggle('motion-paused',paused);manageAnimation();
  });
  $('popup-toggle').addEventListener('click',event=>{
    popups=!popups;event.currentTarget.textContent=`Event pop-ups: ${popups?'on':'off'}`;
    event.currentTarget.setAttribute('aria-pressed',String(popups));if(!popups)popup.hidden=true;
  });

  const update=()=>{
    scheduled=false;
    if(hud.offsetHeight!==hudHeight){hudHeight=hud.offsetHeight;document.documentElement.style.setProperty('--hud-height',`${hudHeight}px`);}
    const stops=sections.map(section=>section.getBoundingClientRect().top+window.scrollY-hudHeight);
    stops[0]=0;
    state=model.sample(run,model.distanceForScroll(run,window.scrollY,stops));
    const snapped=snapNext;snapNext=false;
    if(snapped)motion.snap(state.distance);else motion.setTarget(state.distance);
    const percent=Math.round(state.distance/(run.route.length-1)*100);
    $('run-progress').value=percent;$('run-progress').textContent=`${percent}%`;
    if(state.stage!==currentStage){
      currentStage=state.stage;const stage=config.stages[currentStage];
      document.body.dataset.color=stage.color;
      document.body.classList.toggle('level-complete',state.complete);
      $('current-event').textContent=stage.event;
      $('current-chapter').textContent=`${String(currentStage+1).padStart(2,'0')} / ${stage.label.toUpperCase()}`;
      sections.forEach((section,index)=>section.classList.toggle('is-active',index===currentStage));
      document.querySelectorAll('.main-nav a').forEach(link=>{
        const id=link.hash.slice(1);
        const selected=id===stage.id||(id==='about'&&currentStage>0&&currentStage<4)||(id==='projects'&&currentStage>=4&&currentStage<=6);
        if(selected)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
      });
    }
    if(snapped||paused||reduced.matches||document.hidden)draw(performance.now());
  };
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}

  const jumpTo=(id,push=true)=>{
    const target=$(id);if(!target)return;
    snapNext=true;
    const top=target.getBoundingClientRect().top+window.scrollY-hud.offsetHeight;
    window.scrollTo({top:Math.max(0,top),behavior:'auto'});
    if(push&&location.hash!==`#${id}`)history.pushState(null,'',`#${id}`);
    if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');
    target.focus({preventScroll:true});schedule();
  };
  document.addEventListener('click',event=>{
    const jump=event.target.closest('a[data-jump]');
    if(jump?.hash){
      const id=decodeURIComponent(jump.hash.slice(1));
      if($(id)){event.preventDefault();popup.hidden=true;if(jump.hasAttribute('data-replay'))seenEvents.clear();jumpTo(id);}
    }
    if(event.target.closest('[data-placeholder-link]')){
      event.preventDefault();$('link-status').textContent='Project URL placeholder. Add the real URL in index.html.';
    }
  });
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',()=>{renderer.resize();manageAnimation();schedule();},{passive:true});
  window.addEventListener('hashchange',()=>{snapNext=true;schedule();});
  window.addEventListener('pageshow',()=>{snapNext=true;schedule();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule();manageAnimation();});
  reduced.addEventListener('change',()=>{motion.snap(state.distance);renderer.resetCamera();manageAnimation();schedule();});
  if('ResizeObserver'in window){const observer=new ResizeObserver(schedule);observer.observe(hud);observer.observe($('main'));}
  if('IntersectionObserver'in window){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting)entry.target.classList.add('is-seen');}),{threshold:.2});
    sections.forEach(section=>observer.observe(section));
  }
  document.documentElement.classList.add('arcade-enhanced');schedule();manageAnimation();
  requestAnimationFrame(()=>{
    const id=decodeURIComponent(location.hash.slice(1)),entry=document.body.dataset.entry;
    const back=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
    if(id&&$(id)&&!back)jumpTo(id,false);else if(!id&&entry&&entry!=='home'&&!back)jumpTo(entry,false);
  });
})();
