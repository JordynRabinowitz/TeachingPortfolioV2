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
  // A single measured motion engine. The scroll tracks remain in normal
  // flow; visual panels are translated independently. No CSS sticky
  // dependency, no scroll hijacking, and no overflow-height kill switch.
  if(document.body.classList.contains('ld-home')){
    const header=document.querySelector('.ld-header'),track=document.querySelector('.ld-fluid-track'),stage=track.querySelector('.ld-fluid-stage');
    const hero=stage.querySelector('.ld-fluid-hero'),incoming=stage.querySelector('.ld-fluid-incoming');
    const tracks=Array.from(document.querySelectorAll('.ld-sheet-track')),sheets=tracks.map(t=>t.querySelector('.ld-sheet'));
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
    const set=(el,k,n,u='px')=>el.style.setProperty(k,n.toFixed(3)+u);
    const ease=x=>x*x*(3-2*x);
    let enabled=false,frame=0,measureFrame=0,last=0,heroP=0,heroTarget=0,travel=0,nav=0,v=0,heights=[];
    const states=tracks.map(()=>({enter:1,target:1,exit:0,exitTarget:0,pin:0}));
    function heroPaint(p){
      set(stage,'--incoming-y',(1-p)*100,'%');set(stage,'--hero-scale',1-p*.075,'');
      set(stage,'--hero-shift',-p*26);set(stage,'--name-shift',-p*44);set(stage,'--photo-shift',p*40);set(stage,'--copy-shift',(1-p)*65);
      stage.dataset.progress=p.toFixed(4);
      hero.inert=enabled&&p>.94&&!hero.contains(document.activeElement);
      if(enabled)incoming.setAttribute('aria-hidden',String(p<.03));else incoming.removeAttribute('aria-hidden');
    }
    function paint(t){
      frame=0;if(!enabled)return;
      const dt=last?Math.min(50,t-last):16;last=t;
      const alpha=1-Math.exp(-dt/85);
      let moving=false;
      function settle(x,y){const z=x+(y-x)*alpha;if(Math.abs(z-y)<.001)return y;moving=true;return z}
      heroP=settle(heroP,heroTarget);heroPaint(heroP);
      // Pin translation is exact (not eased), while visual scene progress
      // is eased. This prevents a gap during fast touch/inertial scroll.
      states.forEach((q,i)=>{
        q.enter=settle(q.enter,q.target);q.exit=settle(q.exit,q.exitTarget);
        const s=sheets[i],a=1-q.enter,n=innerWidth<700?.55:1;
        set(s,'--chapter-pin',q.pin);
        set(s,'--chapter-scale',1-q.exit*.035,'');
        set(s,'--scene-copy-y',a*42*n);
        if(i===0){set(s,'--note-entry-x',a*45*n);set(s,'--note-entry-y',a*35);set(s,'--photo-entry-x',-a*45*n);set(s,'--photo-entry-y',a*28)}
        if(s.classList.contains('ld-statement')){set(s,'--phrase-entry-y',a*65);set(s,'--phrase-entry-angle',-2+a*12,'deg')}
        if(s.classList.contains('ld-lab'))set(s,'--graph-entry-y',a*54);
        if(s.classList.contains('ld-footer'))set(s,'--flower-turn',-12+a*46,'deg');
        s.dataset.progress=q.enter.toFixed(4);
      });
      if(moving)frame=requestAnimationFrame(paint);else last=0;
    }
    function update(immediate=false){
      if(!enabled)return;
      const heroTop=track.getBoundingClientRect().top;
      const pin=clamp(nav-heroTop,0,travel);
      heroTarget=clamp(pin/Math.max(1,travel));
      // Position the stage directly inside its measured scroll runway.
      set(stage,'--hero-pin',pin);
      const rects=tracks.map(t=>t.getBoundingClientRect());
      rects.forEach((r,i)=>{
        const q=states[i],next=rects[i+1],h=heights[i];
        const stop=Math.min(nav,v-h);
        q.pin=next?clamp(stop-r.top,0,Math.max(0,v-nav)):0;
        q.target=ease(clamp((v-r.top)/Math.max(1,(v-nav)*.72)));
        q.exitTarget=next?ease(clamp((v-next.top)/Math.max(1,v-nav))):0;
        if(immediate){q.enter=q.target;q.exit=q.exitTarget}
        set(sheets[i],'--chapter-pin',q.pin);
      });
      if(immediate){heroP=heroTarget;heroPaint(heroP)}
      if(!frame)frame=requestAnimationFrame(paint);
    }
    function measure(){
      measureFrame=0;nav=header.offsetHeight;v=document.documentElement.clientHeight;
      enabled=!media.matches&&v-nav>=340&&innerWidth>=320;
      document.body.classList.toggle('ld-fluid-enabled',enabled);
      document.body.classList.toggle('ld-chapters-enabled',enabled);
      document.body.classList.toggle('ld-fluid-off',media.matches);
      if(!enabled){cancelAnimationFrame(frame);frame=0;last=0;heroPaint(0);return}
      // Fit the actual hero inner content rather than abandoning animation
      // when a browser reports transformed overflow as scrollHeight.
      let available=v-nav;
      set(track,'--fluid-nav',nav);set(track,'--fluid-stage-height',available);
      set(track,'--hero-fit',1,'');
      const inner=hero.querySelector('.ld-fluid-hero-inner');
      const pad=parseFloat(getComputedStyle(hero).paddingTop)+parseFloat(getComputedStyle(hero).paddingBottom);
      const fit=Math.min(1,Math.max(.65,(available-pad)/Math.max(1,inner.offsetHeight)));
      set(track,'--hero-fit',fit,'');
      travel=Math.round(available*.88);set(track,'--fluid-travel',travel);
      const overlap=Math.min(70,Math.max(32,innerWidth*.055));
      tracks.forEach((t,i)=>{set(t,'--scene-min',i===0||i===tracks.length-1?0:available+overlap);set(t,'--track-height',0);});
      heights=sheets.map(s=>s.offsetHeight);
      tracks.forEach((t,i)=>{set(t,'--track-height',heights[i]);set(t,'--scene-overlap',i===0?0:overlap)});
      update(true);
    }
    const queueMeasure=()=>{if(!measureFrame)measureFrame=requestAnimationFrame(measure)};
    addEventListener('scroll',()=>update(),{passive:true});
    addEventListener('resize',queueMeasure,{passive:true});
    if(media.addEventListener)media.addEventListener('change',queueMeasure);
    if('ResizeObserver' in window){const ro=new ResizeObserver(queueMeasure);ro.observe(header);sheets.forEach(s=>ro.observe(s));ro.observe(hero.querySelector('.ld-fluid-hero-inner'))}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(queueMeasure);
    document.addEventListener('focusin',e=>{
      if(!enabled||!e.target.matches(':focus-visible'))return;
      const i=sheets.findIndex(s=>s.contains(e.target));if(i<0||i===sheets.length-1)return;
      const r=e.target.getBoundingClientRect(),next=tracks[i+1].getBoundingClientRect();
      if(r.bottom>next.top-8){const sheet=sheets[i].getBoundingClientRect(),natural=tracks[i].getBoundingClientRect();scrollTo({top:Math.max(0,scrollY+natural.top+r.top-sheet.top-nav-24),behavior:'instant'})}
    });
    measure();
  }
  const m=document.getElementById('slope'),b=document.getElementById('intercept');if(!m||!b)return;
  function draw(){const a=Number(m.value),z=Number(b.value),eq='y = '+(a===0?String(z):(a===1?'':a===-1?'−':String(a))+'x'+(z===0?'':z>0?' + '+z:' − '+Math.abs(z)));
    document.getElementById('slope-value').textContent=a;document.getElementById('intercept-value').textContent=z;document.getElementById('equation').textContent=eq;
    const line=document.getElementById('graph-line');line.setAttribute('y1',120-24*(-7.5*a+z));line.setAttribute('y2',120-24*(7.5*a+z));document.getElementById('intercept-point').setAttribute('cy',120-24*z);document.getElementById('slope-graph').setAttribute('aria-label','Graph of '+eq)}
  m.addEventListener('input',draw);b.addEventListener('input',draw);document.getElementById('reset-graph').addEventListener('click',()=>{m.value=1;b.value=1;draw()});draw();
})();