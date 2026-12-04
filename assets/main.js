(() => {
  for(const [button,nav] of [['.ld-menu','.ld-nav'],['.menu-toggle','.nav']]){
    const b=document.querySelector(button),n=document.querySelector(nav);if(!b||!n)continue;
    const close=()=>{n.classList.remove('open');b.setAttribute('aria-expanded','false')};
    b.addEventListener('click',()=>{const open=n.classList.toggle('open');b.setAttribute('aria-expanded',String(open))});
    n.querySelectorAll('a').forEach(a=>a.addEventListener('click',close));
    document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();b.focus()}});
  }
  document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const targets=document.querySelectorAll('.ld-reveal');const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('ld-visible');io.unobserve(e.target)}}),{threshold:.12});document.documentElement.classList.add('ld-motion');targets.forEach(t=>io.observe(t));
  }
  // Book preview works on touch, pointer and keyboard; plain anchors remain as fallback.
  const dialog=document.getElementById('book-preview');
  if(dialog&&typeof dialog.showModal==='function'){
    const close=dialog.querySelector('.ld-preview-close');
    let lastBook=null,opening=false;
    document.querySelectorAll('.ld-book').forEach(book=>book.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
      e.preventDefault();if(opening||dialog.open)return;opening=true;lastBook=book;book.classList.add('is-selected');
      const style=getComputedStyle(book),cover=document.getElementById('preview-cover');
      cover.style.setProperty('--preview-color',style.getPropertyValue('--cover').trim()||'#bf3d2b');
      cover.style.setProperty('--preview-ink',style.getPropertyValue('--book-ink').trim()||'#29252d');
      document.getElementById('preview-volume').textContent=book.querySelector('.book-number').textContent;
      document.getElementById('preview-cover-title').textContent=book.querySelector('strong').textContent;
      document.getElementById('preview-icon').replaceChildren(book.querySelector('.book-symbol svg').cloneNode(true));
      document.getElementById('preview-category').textContent=book.querySelector('.book-meta').textContent;
      document.getElementById('preview-title').textContent=book.getAttribute('aria-label');
      document.getElementById('preview-link').href=book.href;
      const open=()=>{opening=false;dialog.showModal();close.focus()};if(matchMedia('(prefers-reduced-motion: reduce)').matches||e.detail===0)open();else setTimeout(open,220);
    }));
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    dialog.addEventListener('close',()=>{if(lastBook){lastBook.classList.remove('is-selected');lastBook.focus({preventScroll:true})}});
  }
  // Pinned fluid stage, ported from the tested standalone motion study.
  // Scroll sets the target; the frame loop continues to ease toward it.
  if(document.body.classList.contains('ld-home')){
    const track=document.querySelector('.ld-fluid-track'),stage=document.querySelector('.ld-fluid-stage');
    const header=document.querySelector('.ld-header');
    const hero=stage.querySelector('.ld-fluid-hero'),incoming=stage.querySelector('.ld-fluid-incoming');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let off=reduce.matches,active=false,frame=0,current=0,target=0,last=0;
    const clamp=x=>Math.max(0,Math.min(1,x));
    function apply(p){
      stage.style.setProperty('--incoming-y',((1-p)*100).toFixed(3)+'%');
      stage.style.setProperty('--hero-scale',(1-p*.075).toFixed(4));
      stage.style.setProperty('--hero-shift',(-p*26).toFixed(2)+'px');
      stage.style.setProperty('--name-shift',(-p*44).toFixed(2)+'px');
      stage.style.setProperty('--photo-shift',(p*40).toFixed(2)+'px');
      stage.style.setProperty('--copy-shift',((1-p)*65).toFixed(2)+'px');
      stage.dataset.progress=p.toFixed(4);
      // Never hide a currently focused link; its keyboard focus can escape.
      if(active){
        hero.inert=p>.92&&!hero.contains(document.activeElement);
        incoming.setAttribute('aria-hidden',String(p<.03));
      }else{hero.inert=false;incoming.removeAttribute('aria-hidden')}
    }
    function tick(t){
      frame=0;if(!active)return;
      const dt=last?Math.min(50,t-last):16;last=t;
      current+=(target-current)*(1-Math.exp(-dt/85));
      if(Math.abs(target-current)<.001)current=target;
      apply(current);
      if(current!==target)frame=requestAnimationFrame(tick);else last=0;
    }
    function update(){
      if(!active)return;
      target=clamp((header.offsetHeight-track.getBoundingClientRect().top)/Math.max(1,track.offsetHeight-stage.offsetHeight));
      if(!frame)frame=requestAnimationFrame(tick);
    }
    function config(){
      const nav=header.offsetHeight,v=document.documentElement.clientHeight;
      track.style.setProperty('--fluid-nav',nav+'px');
      track.style.setProperty('--fluid-stage-height',Math.max(1,v-nav)+'px');
      track.style.setProperty('--fluid-travel',Math.round(v*.72)+'px');
      active=!off&&v-nav>=440&&innerWidth>=320;
      document.body.classList.toggle('ld-fluid-enabled',active);
      document.body.classList.toggle('ld-fluid-off',off);
      
      if(active&&hero.scrollHeight>stage.clientHeight+2){
        active=false;document.body.classList.remove('ld-fluid-enabled');
      }
      if(!active){cancelAnimationFrame(frame);frame=0;last=0;current=target=0;apply(0);return}
      target=clamp((nav-track.getBoundingClientRect().top)/Math.max(1,track.offsetHeight-stage.offsetHeight));
      current=target;apply(current);
    }
    addEventListener('scroll',update,{passive:true});
    addEventListener('resize',config,{passive:true});
    if(reduce.addEventListener)reduce.addEventListener('change',()=>{off=reduce.matches;config()});
    if('ResizeObserver' in window){const observer=new ResizeObserver(config);observer.observe(header)}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(config);
    config();
  }
  // Extend the hero's fluid idea into natural, overlapping chapter runways.
  // Sticky positioning holds the outgoing panel; the incoming panel rises at
  // native scroll speed. Frame interpolation moves the scene's inner objects.
  if(document.body.classList.contains('ld-home')){
    const header=document.querySelector('.ld-header');
    const tracks=Array.from(document.querySelectorAll('.ld-sheet-track'));
    const sheets=tracks.map(t=>t.querySelector('.ld-sheet'));
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
    const values=tracks.map(()=>({p:1,target:1,exit:0,exitTarget:0}));
    let enabled=false,frame=0,measureFrame=0,last=0;
    const write=(s,k,n,unit='px')=>s.style.setProperty(k,n.toFixed(2)+unit);
    function draw(t){
      frame=0;if(!enabled)return;
      const dt=last?Math.min(50,t-last):16;last=t;
      const alpha=1-Math.exp(-dt/95);
      let moving=false;
      values.forEach((q,i)=>{
        q.p+=(q.target-q.p)*alpha;q.exit+=(q.exitTarget-q.exit)*alpha;
        if(Math.abs(q.target-q.p)<.001)q.p=q.target;else moving=true;
        if(Math.abs(q.exitTarget-q.exit)<.001)q.exit=q.exitTarget;else moving=true;
        const sheet=sheets[i],a=1-q.p,n=innerWidth<700?.55:1;
        write(sheet,'--scene-copy-y',a*32*n);
        if(i===0){write(sheet,'--note-entry-x',a*32*n);write(sheet,'--note-entry-y',a*35);write(sheet,'--photo-entry-x',-a*30*n);write(sheet,'--photo-entry-y',a*22)}
        if(sheet.classList.contains('ld-statement')){write(sheet,'--phrase-entry-y',a*52);write(sheet,'--phrase-entry-angle',-2+a*9,'deg')}
        if(sheet.classList.contains('ld-lab'))write(sheet,'--graph-entry-y',a*42);
        if(sheet.classList.contains('ld-footer'))write(sheet,'--flower-turn',-12+a*46,'deg');
      });
      if(moving)frame=requestAnimationFrame(draw);else last=0;
    }
    function update(){
      if(!enabled)return;
      const nav=header.offsetHeight,v=document.documentElement.clientHeight;
      const rects=tracks.map(t=>t.getBoundingClientRect());
      rects.forEach((r,i)=>{
        const p=clamp((v-r.top)/Math.max(1,(v-nav)*.76));
        values[i].target=p*p*(3-2*p);
        const next=rects[i+1];values[i].exitTarget=next?clamp((v-next.top)/Math.max(1,v-nav)):0;
      });
      if(!frame)frame=requestAnimationFrame(draw);
    }
    function measure(){
      measureFrame=0;
      enabled=!reduce.matches&&document.documentElement.clientHeight-header.offsetHeight>=360;
      document.body.classList.toggle('ld-chapters-enabled',enabled);
      if(!enabled){
        cancelAnimationFrame(frame);frame=0;last=0;
        tracks.forEach(t=>['--track-height','--previous-runway','--scene-overlap','--pin-top','--scene-min'].forEach(k=>t.style.removeProperty(k)));
        sheets.forEach(s=>['--scene-copy-y','--note-entry-x','--note-entry-y','--photo-entry-x','--photo-entry-y','--phrase-entry-y','--phrase-entry-angle','--graph-entry-y','--flower-turn'].forEach(k=>s.style.removeProperty(k)));
        return;
      }
      const nav=header.offsetHeight,v=document.documentElement.clientHeight,available=v-nav;
      const overlap=Math.min(72,Math.max(32,innerWidth*.055)),runway=Math.round(available*.94);
      // Set minimum sizes before measuring. The first about panel follows
      // the original pinned hero directly, and may be taller than a viewport.
      tracks.forEach((t,i)=>{t.style.setProperty('--scene-min',i===0||i===tracks.length-1?'0px':Math.round(available+overlap)+'px')});
      const heights=sheets.map(s=>s.offsetHeight);
      tracks.forEach((t,i)=>{
        const lastTrack=i===tracks.length-1;
        t.style.setProperty('--track-height',(heights[i]+(lastTrack?0:runway))+'px');
        t.style.setProperty('--previous-runway',(i===0?0:runway)+'px');
        t.style.setProperty('--scene-overlap',(i===0?0:overlap)+'px');
        t.style.setProperty('--pin-top',Math.min(nav,v-heights[i])+'px');
      });
      update();
    }
    const queueMeasure=()=>{if(!measureFrame)measureFrame=requestAnimationFrame(measure)};
    addEventListener('scroll',update,{passive:true});
    addEventListener('resize',queueMeasure,{passive:true});
    if(reduce.addEventListener)reduce.addEventListener('change',queueMeasure);
    if('ResizeObserver' in window){const ro=new ResizeObserver(queueMeasure);sheets.forEach(s=>ro.observe(s));ro.observe(header)}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(queueMeasure);
    // Links and controls remain reachable by keyboard even when covered.
    document.addEventListener('focusin',e=>{
      if(!enabled||!e.target.matches(':focus-visible'))return;
      const i=sheets.findIndex(s=>s.contains(e.target));if(i<0||i===sheets.length-1)return;
      const next=tracks[i+1].getBoundingClientRect();
      const rect=e.target.getBoundingClientRect();
      if(rect.bottom>next.top-8){
        const track=tracks[i].getBoundingClientRect(),sheet=sheets[i].getBoundingClientRect();
        scrollTo({top:Math.max(0,scrollY+track.top+(rect.top-sheet.top)-header.offsetHeight-24),behavior:'instant'});
      }
    });
    measure();
  }
  const m=document.getElementById('slope'),b=document.getElementById('intercept');if(!m||!b)return;
  function draw(){const a=Number(m.value),z=Number(b.value),eq='y = '+(a===0?String(z):(a===1?'':a===-1?'−':String(a))+'x'+(z===0?'':z>0?' + '+z:' − '+Math.abs(z)));
    document.getElementById('slope-value').textContent=a;document.getElementById('intercept-value').textContent=z;document.getElementById('equation').textContent=eq;
    const line=document.getElementById('graph-line');line.setAttribute('y1',120-24*(-7.5*a+z));line.setAttribute('y2',120-24*(7.5*a+z));document.getElementById('intercept-point').setAttribute('cy',120-24*z);document.getElementById('slope-graph').setAttribute('aria-label','Graph of '+eq)}
  m.addEventListener('input',draw);b.addEventListener('input',draw);document.getElementById('reset-graph').addEventListener('click',()=>{m.value=1;b.value=1;draw()});draw();
})();