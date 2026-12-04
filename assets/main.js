(() => {
  // An explicit URL preference is temporary, never saved. Without it,
  // respect the visitor's operating-system accessibility preference.
  const motionParam=new URLSearchParams(location.search).get('motion');
  const motionForced=motionParam==='on';
  const motionDisabled=media=>motionParam==='off'||(!motionForced&&media.matches);
  if(document.body.classList.contains('ld-home')){
    document.body.classList.toggle('ld-motion-forced',motionForced);
    document.body.dataset.motionPreference=motionParam==='on'?'forced-on':motionParam==='off'?'forced-off':'system';
  }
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
  // Book selection: reveal the cover, open the hinged spread, and close
  // back onto the shelf. Anchors still work without JS or dialog support.
  const dialog=document.getElementById('book-preview');
  if(dialog&&typeof dialog.showModal==='function'){
    const close=dialog.querySelector('.ld-preview-close');
    let lastBook=null,opening=false,closing=false;
    const reduced=()=>motionDisabled(matchMedia('(prefers-reduced-motion: reduce)'));
    const endClose=()=>{if(dialog.open)dialog.close();dialog.classList.remove('is-closing');closing=false};
    function shut(){
      if(!dialog.open||closing)return;
      if(reduced()){endClose();return}
      closing=true;dialog.classList.add('is-closing');setTimeout(endClose,480);
    }
    document.querySelectorAll('.ld-book').forEach(book=>book.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
      if(opening||dialog.open){e.preventDefault();return}
      e.preventDefault();opening=true;lastBook=book;book.classList.add('is-selected');
      const style=getComputedStyle(book),cover=document.getElementById('preview-cover');
      cover.style.setProperty('--preview-color',style.getPropertyValue('--cover').trim()||'#bf3d2b');
      cover.style.setProperty('--preview-ink',style.getPropertyValue('--book-ink').trim()||'#29252d');
      const volume=book.querySelector('.book-number').textContent,title=book.querySelector('strong').textContent;
      document.getElementById('preview-volume').textContent=volume;
      document.getElementById('preview-cover-title').textContent=title;
      document.getElementById('preview-endpaper-title').textContent=title;
      document.getElementById('preview-endpaper-volume').textContent=volume;
      document.getElementById('preview-icon').replaceChildren(book.querySelector('.book-symbol svg').cloneNode(true));
      document.getElementById('preview-category').textContent=book.querySelector('.book-meta').textContent;
      document.getElementById('preview-title').textContent=book.getAttribute('aria-label');
      document.getElementById('preview-link').href=book.href;
      const open=()=>{opening=false;dialog.classList.remove('is-closing');dialog.showModal();close.focus({preventScroll:true})};
      if(reduced()||e.detail===0)open();else setTimeout(open,300);
    }));
    close.addEventListener('click',shut);
    dialog.addEventListener('cancel',e=>{e.preventDefault();shut()});
    dialog.addEventListener('click',e=>{if(e.target===dialog)shut()});
    dialog.addEventListener('close',()=>{closing=false;dialog.classList.remove('is-closing');if(lastBook){lastBook.classList.remove('is-selected');lastBook.focus({preventScroll:true})}});
  }
  // Pinned fluid stage, ported from the tested standalone motion study.
  // Scroll sets the target; the frame loop continues to ease toward it.
  if(document.body.classList.contains('ld-home')){
    const track=document.querySelector('.ld-fluid-track'),stage=document.querySelector('.ld-fluid-stage');
    const header=document.querySelector('.ld-header');
    const hero=stage.querySelector('.ld-fluid-hero'),incoming=track.querySelector('.ld-fluid-incoming');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let off=motionDisabled(reduce),active=false,frame=0,current=0,target=0,last=0,travel=1,stageHeight=1;
    const clamp=x=>Math.max(0,Math.min(1,x));
    function apply(p){
      // The full pink chapter is in normal flow, outside the sticky stage.
      // Compensate for its natural top so the cover motion follows the
      // original eased, viewport-height entrance, without a second panel.
      incoming.style.setProperty('--intro-arrival',active?(stageHeight*(1-p)-travel*(1-target)).toFixed(3)+'px':'0px');
      stage.style.setProperty('--hero-scale',(1-p*.075).toFixed(4));
      stage.style.setProperty('--hero-shift',(-p*26).toFixed(2)+'px');
      stage.style.setProperty('--name-shift',(-p*44).toFixed(2)+'px');
      stage.style.setProperty('--photo-shift',(p*40).toFixed(2)+'px');
      incoming.style.setProperty('--copy-shift',((1-p)*65).toFixed(2)+'px');
      stage.dataset.progress=p.toFixed(4);
      // Never hide a currently focused link; its keyboard focus can escape.
      if(active){
        hero.inert=p>.92&&!hero.contains(document.activeElement);
        incoming.setAttribute('aria-hidden',String(p<.03&&!incoming.contains(document.activeElement)));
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
      target=clamp((header.offsetHeight-track.getBoundingClientRect().top)/Math.max(1,travel));
      if(!frame)frame=requestAnimationFrame(tick);
    }
    function config(){
      const nav=header.offsetHeight,v=document.documentElement.clientHeight;
      track.style.setProperty('--fluid-nav',nav+'px');
      stageHeight=Math.max(1,v-nav);travel=Math.round(v*.72);
      track.style.setProperty('--fluid-stage-height',stageHeight+'px');
      track.style.setProperty('--fluid-travel',travel+'px');
      active=!off&&v-nav>=340&&innerWidth>=320;
      document.body.dataset.heroMotion=active?'on':off?'off-preference':'off-viewport';
      document.body.classList.toggle('ld-fluid-enabled',active);
      document.body.classList.toggle('ld-fluid-off',off);
      if(!active){cancelAnimationFrame(frame);frame=0;last=0;current=target=0;apply(0);return}
      target=clamp((nav-track.getBoundingClientRect().top)/Math.max(1,travel));
      current=target;apply(current);
    }
    addEventListener('scroll',update,{passive:true});
    let resizeFrame=0;const scheduleConfig=()=>{if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;config()})};
    addEventListener('resize',scheduleConfig,{passive:true});
    addEventListener('pageshow',scheduleConfig);
    if(window.visualViewport)window.visualViewport.addEventListener('resize',scheduleConfig,{passive:true});
    if(reduce.addEventListener)reduce.addEventListener('change',()=>{off=motionDisabled(reduce);config()});
    if('ResizeObserver' in window){const observer=new ResizeObserver(scheduleConfig);observer.observe(header)}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(config);
    config();
  }
  // Later chapters deliberately use an independent renderer. Track geometry
  // never changes with animation. The next sheet travels over the held one.
  if(document.body.classList.contains('ld-home')){
    const nav=document.querySelector('.ld-header');
    const tracks=[...document.querySelectorAll('.ld-sheet-track')];
    const panels=tracks.map(t=>t.querySelector('.ld-sheet'));
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
    const state=panels.map(()=>({p:0,exit:0,to:0,toExit:0,pin:0}));
    const set=(el,k,n,u='px')=>el.style.setProperty(k,n.toFixed(3)+u);
    let raf=0,last=0,enabled=false;
    function sample(){
      if(!enabled)return;
      const h=nav.offsetHeight,v=document.documentElement.clientHeight;
      const rects=tracks.map(t=>t.getBoundingClientRect());
      rects.forEach((r,i)=>{
        const q=state[i],next=rects[i+1],height=panels[i].offsetHeight;
        // Hold the outgoing panel at its bottom once its full content has
        // scrolled through. Its successor retains normal scrolling speed.
        const top=Math.min(h,v-height);
        q.pin=next?clamp(top-r.top,0,Math.max(0,v-h)):0;
        const p=clamp((v-r.top)/Math.max(1,v-h));
        const exit=next?clamp((v-next.top)/Math.max(1,v-h)):0;
        q.to=p*p*(3-2*p);q.toExit=exit*exit*(3-2*exit);
        set(panels[i],'--chapter-hold',q.pin);
      });
      if(!raf)raf=requestAnimationFrame(render);
    }
    function render(t){
      raf=0;if(!enabled)return;
      const dt=last?Math.min(50,t-last):16;last=t;
      const k=1-Math.exp(-dt/85);let moving=false;
      const advance=(x,y)=>{const z=x+(y-x)*k;if(Math.abs(z-y)<.001)return y;moving=true;return z};
      panels.forEach((panel,i)=>{
        const q=state[i];q.p=advance(q.p,q.to);q.exit=advance(q.exit,q.toExit);
        const a=1-q.p,small=innerWidth<700?.55:1;
        set(panel,'--chapter-shrink',1-q.exit*.035,'');
        set(panel,'--scene-copy-y',a*40*small);
        if(i===0){set(panel,'--note-entry-x',a*48*small);set(panel,'--note-entry-y',a*32);set(panel,'--photo-entry-x',-a*48*small);set(panel,'--photo-entry-y',a*24)}
        if(panel.classList.contains('ld-statement')){set(panel,'--phrase-entry-y',a*55);set(panel,'--phrase-entry-angle',-2+a*10,'deg')}
        if(panel.classList.contains('ld-lab'))set(panel,'--graph-entry-y',a*48);
        if(panel.classList.contains('ld-footer'))set(panel,'--flower-turn',-12+a*44,'deg');
        panel.dataset.progress=q.p.toFixed(4);
      });
      if(moving)raf=requestAnimationFrame(render);else last=0;
    }
    function configure(){
      enabled=!motionDisabled(media);document.body.classList.toggle('ld-chapters-enabled',enabled);
      document.body.dataset.chapterMotion=enabled?'on':'off-preference';
      if(!enabled){cancelAnimationFrame(raf);raf=0;last=0;return}
      sample();
    }
    addEventListener('scroll',sample,{passive:true});addEventListener('resize',sample,{passive:true});
    if(media.addEventListener)media.addEventListener('change',configure);
    if('ResizeObserver' in window){const ro=new ResizeObserver(sample);panels.forEach(p=>ro.observe(p));ro.observe(nav)}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(sample);
    // Restore natural scroll position when keyboard focus is behind a sheet.
    document.addEventListener('focusin',e=>{
      if(!enabled||!e.target.matches(':focus-visible'))return;
      const i=panels.findIndex(p=>p.contains(e.target));if(i<0||i===panels.length-1)return;
      const a=e.target.getBoundingClientRect(),b=tracks[i+1].getBoundingClientRect();
      if(a.bottom>b.top-8){
        const r=tracks[i].getBoundingClientRect(),p=panels[i].getBoundingClientRect();
        scrollTo({top:Math.max(0,scrollY+r.top+a.top-p.top-nav.offsetHeight-24),behavior:'instant'});
      }
    });
    configure();
  }
  const m=document.getElementById('slope'),b=document.getElementById('intercept');if(!m||!b)return;
  function draw(){const a=Number(m.value),z=Number(b.value),eq='y = '+(a===0?String(z):(a===1?'':a===-1?'−':String(a))+'x'+(z===0?'':z>0?' + '+z:' − '+Math.abs(z)));
    document.getElementById('slope-value').textContent=a;document.getElementById('intercept-value').textContent=z;document.getElementById('equation').textContent=eq;
    const line=document.getElementById('graph-line');line.setAttribute('y1',120-24*(-7.5*a+z));line.setAttribute('y2',120-24*(7.5*a+z));document.getElementById('intercept-point').setAttribute('cy',120-24*z);document.getElementById('slope-graph').setAttribute('aria-label','Graph of '+eq)}
  m.addEventListener('input',draw);b.addEventListener('input',draw);document.getElementById('reset-graph').addEventListener('click',()=>{m.value=1;b.value=1;draw()});draw();
})();