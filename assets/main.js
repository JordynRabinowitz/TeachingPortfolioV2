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
  // One frame scheduler for the hero and every chapter. Geometry is
  // measured only when layout changes. Native touch scrolling remains native.
  if(document.body.classList.contains('ld-home')){
    const header=document.querySelector('.ld-header');
    const track=document.querySelector('.ld-fluid-track'),stage=track.querySelector('.ld-fluid-stage');
    const hero=stage.querySelector('.ld-fluid-hero'),intro=track.querySelector('.ld-fluid-incoming');
    const tracks=[...document.querySelectorAll('.ld-sheet-track')],panels=tracks.map(t=>t.querySelector('.ld-sheet'));
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
    const smooth=p=>p*p*(3-2*p);
    const written=new WeakMap();
    function set(el,k,n,u='px'){
      const val=n.toFixed(2)+u;let cache=written.get(el);
      if(!cache){cache=new Map();written.set(el,cache)}
      if(cache.get(k)!==val){el.style.setProperty(k,val);cache.set(k,val)}
    }
    let nav=0,viewport=0,width=0,travel=1,stageHeight=1,origin=0;
    let geometry=[],pageEnd=0,maxScroll=0,heroEnabled=false,chapterEnabled=false,frame=0,last=0,resizeTimer=0;
    let current=0,target=0,ready=false,dirty=true;
    const states=panels.map(()=>({p:0,exit:0}));
    function measure(){
      nav=header.offsetHeight;width=document.documentElement.clientWidth;
      // Small viewport units are stable as Safari's address bar expands.
      // Read a fixed-size probe, rather than visualViewport.height.
      viewport=probe.offsetHeight||document.documentElement.clientHeight;
      stageHeight=Math.max(1,viewport-nav);travel=Math.round(viewport*.72);
      heroEnabled=!motionDisabled(reduce)&&stageHeight>=340&&width>=320;
      chapterEnabled=!motionDisabled(reduce);
      document.body.classList.toggle('ld-fluid-enabled',heroEnabled);
      document.body.classList.toggle('ld-fluid-off',motionDisabled(reduce));
      document.body.classList.toggle('ld-chapters-enabled',chapterEnabled);
      document.body.dataset.heroMotion=heroEnabled?'on':motionDisabled(reduce)?'off-preference':'off-viewport';
      document.body.dataset.chapterMotion=chapterEnabled?'on':'off-preference';
      set(track,'--fluid-nav',nav);set(track,'--fluid-stage-height',stageHeight);set(track,'--fluid-travel',travel);
      const y=window.scrollY;
      origin=track.getBoundingClientRect().top+y;
      geometry=tracks.map((t,i)=>({top:t.getBoundingClientRect().top+y,height:panels[i].offsetHeight}));
      // Only untransformed track bounds define the end of the page.
      const finalTrack=tracks[tracks.length-1];
      pageEnd=finalTrack.getBoundingClientRect().top+y+finalTrack.offsetHeight;
      maxScroll=Math.max(0,pageEnd-viewport);
      dirty=false;
    }
    const probe=document.createElement('div');
    probe.setAttribute('aria-hidden','true');
    probe.style.cssText='position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none;';
    document.body.appendChild(probe);
    function queue(){if(!frame)frame=requestAnimationFrame(render)}
    function render(t){
      frame=0;if(dirty)measure();
      // Ignore Safari's elastic overscroll when calculating animation.
      const y=clamp(window.scrollY,0,maxScroll),dt=last?Math.min(50,t-last):16;last=t;
      // Keep the original 85ms easing for the name/portrait, but tie the
      // sheet itself directly to native scrolling so it cannot bounce.
      const alpha=1-Math.exp(-dt/85);let moving=false;
      const advance=(x,z)=>{const q=x+(z-x)*alpha;if(Math.abs(q-z)<.001)return z;moving=true;return q};
      target=heroEnabled?clamp((y+nav-origin)/Math.max(1,travel)):0;
      current=ready?advance(current,target):target;
      const arrival=heroEnabled?(stageHeight-travel)*(1-target):0;
      set(intro,'--intro-arrival',arrival);
      set(stage,'--hero-scale',1-current*.075,'');
      set(stage,'--hero-shift',-current*26);
      set(stage,'--name-shift',-current*44);
      set(stage,'--photo-shift',current*40);
      set(intro,'--copy-shift',(1-current)*65);
      hero.inert=heroEnabled&&target>.96&&!hero.contains(document.activeElement);
      if(heroEnabled&&target<.02&&!intro.contains(document.activeElement))intro.setAttribute('aria-hidden','true');else intro.removeAttribute('aria-hidden');
      if(chapterEnabled){
        const available=Math.max(1,viewport-nav);
        geometry.forEach((g,i)=>{
          const q=states[i],panel=panels[i],next=geometry[i+1];
          const top=g.top-y;
          const isFooter=i===geometry.length-1;
          const entryLength=isFooter?Math.max(1,Math.min(available,g.height)):available;
          const p=smooth(clamp((viewport-top)/entryLength));
          const exit=next?smooth(clamp((viewport-(next.top-y))/available)):0;
          q.p=ready?advance(q.p,p):p;q.exit=ready?advance(q.exit,exit):exit;
          // Never apply a second holding transform during the hero entrance.
          // Holding begins only after the full chapter has scrolled through.
          // Never let a translated chapter increase the document's scroll
          // extent, especially when the final footer is shorter than a screen.
          const safeHold=Math.min(available,Math.max(0,pageEnd-g.top-g.height-2));
          const pin=next&&!(i===0&&heroEnabled&&target<1)?clamp(Math.min(nav,viewport-g.height)-top,0,safeHold):0;
          set(panel,'--chapter-hold',pin);
          set(panel,'--chapter-shrink',1-q.exit*.035,'');
          const a=1-q.p,small=width<700?.55:1;
          set(panel,'--scene-copy-y',isFooter?0:a*40*small);
          if(i===0){set(panel,'--note-entry-x',a*48*small);set(panel,'--note-entry-y',a*32);set(panel,'--photo-entry-x',-a*48*small);set(panel,'--photo-entry-y',a*24)}
          if(panel.classList.contains('ld-statement')){set(panel,'--phrase-entry-y',a*55);set(panel,'--phrase-entry-angle',-2+a*10,'deg')}
          if(panel.classList.contains('ld-lab'))set(panel,'--graph-entry-y',a*48);
          if(isFooter)set(panel,'--flower-turn',-12+(1-p)*44,'deg');
        });
      }else{
        panels.forEach(p=>{set(p,'--chapter-hold',0);set(p,'--chapter-shrink',1,'');set(p,'--scene-copy-y',0)});
      }
      ready=true;if(moving)queue();else last=0;
    }
    function refresh(){dirty=true;queue()}
    // Recalculate after orientation/layout settles, not each address-bar tick.
    addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(document.documentElement.clientWidth!==width||probe.offsetHeight!==viewport||header.offsetHeight!==nav)refresh()},180)},{passive:true});
    addEventListener('scroll',queue,{passive:true});
    addEventListener('pageshow',refresh);
    if(reduce.addEventListener)reduce.addEventListener('change',refresh);
    if('ResizeObserver' in window){
      const ro=new ResizeObserver(refresh);
      ro.observe(header);ro.observe(probe);panels.forEach(p=>ro.observe(p));
    }
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(refresh);
    document.addEventListener('focusin',e=>{
      if(!chapterEnabled||!e.target.matches(':focus-visible'))return;
      const i=panels.findIndex(p=>p.contains(e.target));if(i<0||i===panels.length-1)return;
      const a=e.target.getBoundingClientRect(),b=tracks[i+1].getBoundingClientRect();
      if(a.bottom>b.top-8){
        const p=panels[i].getBoundingClientRect();
        scrollTo({top:Math.max(0,geometry[i].top+a.top-p.top-nav-24),behavior:'instant'});
      }
    });
    refresh();
  }
  const m=document.getElementById('slope'),b=document.getElementById('intercept');if(!m||!b)return;
  function draw(){const a=Number(m.value),z=Number(b.value),eq='y = '+(a===0?String(z):(a===1?'':a===-1?'−':String(a))+'x'+(z===0?'':z>0?' + '+z:' − '+Math.abs(z)));
    document.getElementById('slope-value').textContent=a;document.getElementById('intercept-value').textContent=z;document.getElementById('equation').textContent=eq;
    const line=document.getElementById('graph-line');line.setAttribute('y1',120-24*(-7.5*a+z));line.setAttribute('y2',120-24*(7.5*a+z));document.getElementById('intercept-point').setAttribute('cy',120-24*z);document.getElementById('slope-graph').setAttribute('aria-label','Graph of '+eq)}
  m.addEventListener('input',draw);b.addEventListener('input',draw);document.getElementById('reset-graph').addEventListener('click',()=>{m.value=1;b.value=1;draw()});draw();
})();