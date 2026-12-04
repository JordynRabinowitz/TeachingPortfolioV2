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
    let lastBook=null;
    document.querySelectorAll('.ld-book').forEach(book=>book.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
      e.preventDefault();lastBook=book;
      const style=getComputedStyle(book),cover=document.getElementById('preview-cover');
      cover.style.setProperty('--preview-color',style.getPropertyValue('--cover').trim()||'#bf3d2b');
      cover.style.setProperty('--preview-ink',style.getPropertyValue('--book-ink').trim()||'#29252d');
      document.getElementById('preview-volume').textContent=book.querySelector('.book-number').textContent;
      document.getElementById('preview-cover-title').textContent=book.querySelector('strong').textContent;
      document.getElementById('preview-icon').replaceChildren(book.querySelector('.book-symbol svg').cloneNode(true));
      document.getElementById('preview-category').textContent=book.querySelector('.book-meta').textContent;
      document.getElementById('preview-title').textContent=book.getAttribute('aria-label');
      document.getElementById('preview-link').href=book.href;
      dialog.showModal();close.focus();
    }));
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    dialog.addEventListener('close',()=>lastBook&&lastBook.focus({preventScroll:true}));
  }
  // Scroll-linked layers use a single animation frame; no motion on reduced-motion devices.
  const stage=document.querySelector('.ld-hero-stage'),about=document.querySelector('.ld-about-spread');
  if(stage&&matchMedia('(min-width: 950px) and (prefers-reduced-motion: no-preference)').matches){
    let ticking=false;
    const update=()=>{const t=Math.max(0,Math.min(window.scrollY,700));stage.style.setProperty('--portrait-y',t*.12+'px');stage.style.setProperty('--book-y',-t*.065+'px');stage.style.setProperty('--stamp-y',-t*.10+'px');
      if(about){const p=Math.max(-140,Math.min(140,(innerHeight*.65-about.getBoundingClientRect().top)*.18));about.style.setProperty('--photo-y',p*.22+'px');about.style.setProperty('--note-y',-p*.19+'px')}ticking=false};
    const schedule=()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}};addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule);schedule();
  }
  // Chapter choreography: scroll position, not a timed entrance animation,
  // controls each sheet. Reversing the scroll reverses the effect.
  if(document.body.classList.contains('ld-home')){
    const header=document.querySelector('.ld-header');
    const main=document.getElementById('main');
    const panels=[...main.querySelectorAll(':scope > .ld-cover, :scope > .ld-chapter')];
    const footer=document.querySelector('.ld-footer');
    const media=matchMedia('(min-width: 360px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)');
    const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
    const ease=x=>x*x*(3-2*x);
    const state=panels.map(()=>({lift:0,scale:1}));
    let frame=0,needsMeasure=true,enabled=false;
    const reset=()=>{
      panels.forEach((p,i)=>{
        ['--chapter-stick-top','--chapter-min','--sheet-lift','--sheet-scale','--content-rise','--edge-shadow'].forEach(v=>p.style.removeProperty(v));
        state[i].lift=0;state[i].scale=1;
      });
      header?.style.removeProperty('--reading-progress');
    };
    const draw=()=>{
      frame=0;
      if(needsMeasure){
        needsMeasure=false;
        enabled=media.matches;
        document.body.classList.toggle('ld-stacked',enabled);
        if(!enabled){reset();return}
        const h=header?.offsetHeight||70,v=document.documentElement.clientHeight;
        panels.forEach(p=>p.style.setProperty('--chapter-min',Math.max(0,v-h+Math.min(56,v*.06))+'px'));
        // Read actual section height after setting minimums; tall chapters pin
        // near their bottom, so no content is skipped before the overlap.
        const heights=panels.map(p=>p.offsetHeight);
        panels.forEach((p,i)=>p.style.setProperty('--chapter-stick-top',Math.min(h+8,v-heights[i]-12)+'px'));
      }
      if(!enabled)return;
      const v=document.documentElement.clientHeight,h=header?.offsetHeight||70;
      // All geometry reads occur before any frame writes. Correct prior translate
      // to keep the measured position stable, even while the sheet is moving.
      const geometry=panels.map((p,i)=>{
        const rect=p.getBoundingClientRect();
        const lift=p.contains(document.activeElement)?0:state[i].lift;
        return {top:rect.top-lift,height:p.offsetHeight};
      });
      const footerTop=footer?.getBoundingClientRect().top??Infinity;
      const narrow=innerWidth<600;
      const maxLift=narrow?18:35;
      const values=geometry.map((r,i)=>{
        const nextTop=i+1<geometry.length?geometry[i+1].top:footerTop;
        const arrive=ease(clamp((v-r.top)/(v*.62)));
        const cover=ease(clamp((r.top+r.height-nextTop)/Math.min(r.height,v*.83)));
        const retreat=cover*(narrow?.014:.027);
        // Early entry glides into place; outgoing sheets gently shrink behind
        // the next sheet. All titles, links, and controls stay fully opaque.
        return {lift:i===0?0:Math.round(-maxLift*Math.sin(arrive*Math.PI)*10)/10,scale:1-retreat,rise:i===0?0:Math.round((1-arrive)*Math.min(42,v*.045)),shadow:.18+arrive*.13};
      });
      panels.forEach((p,i)=>{
        const val=values[i];
        const focused=p.contains(document.activeElement);
        state[i].lift=focused?0:val.lift;state[i].scale=focused?1:val.scale;
        p.style.setProperty('--sheet-lift',state[i].lift+'px');
        p.style.setProperty('--sheet-scale',state[i].scale.toFixed(4));
        p.style.setProperty('--content-rise',(focused?0:val.rise)+'px');
        p.style.setProperty('--edge-shadow',val.shadow.toFixed(3));
      });
      header?.style.setProperty('--reading-progress',clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-v)).toFixed(4));
    };
    const queue=(measure=false)=>{
      if(measure)needsMeasure=true;
      if(!frame)frame=requestAnimationFrame(draw);
    };
    addEventListener('scroll',()=>queue(),{passive:true});
    addEventListener('resize',()=>queue(true),{passive:true});
    if(media.addEventListener)media.addEventListener('change',()=>queue(true));
    if('ResizeObserver' in window){const observer=new ResizeObserver(()=>queue(true));panels.forEach(p=>observer.observe(p));if(header)observer.observe(header)}
    if(document.fonts?.ready)document.fonts.ready.then(()=>queue(true));
    // Bring keyboard-focused controls out from behind a later sheet.
    main.addEventListener('focusin',e=>{
      const i=panels.findIndex(p=>p.contains(e.target));
      if(i<0||!enabled)return;
      const next=panels[i+1]||footer;
      if(next&&e.target.getBoundingClientRect().bottom>next.getBoundingClientRect().top-8){
        const p=panels[i];p.scrollIntoView({block:'start',behavior:'auto'});
        e.target.scrollIntoView({block:'nearest',behavior:'auto'});
      }
      queue();
    });
    queue(true);
  }
  const m=document.getElementById('slope'),b=document.getElementById('intercept');if(!m||!b)return;
  function draw(){const a=Number(m.value),z=Number(b.value),eq='y = '+(a===0?String(z):(a===1?'':a===-1?'−':String(a))+'x'+(z===0?'':z>0?' + '+z:' − '+Math.abs(z)));
    document.getElementById('slope-value').textContent=a;document.getElementById('intercept-value').textContent=z;document.getElementById('equation').textContent=eq;
    const line=document.getElementById('graph-line');line.setAttribute('y1',120-24*(-7.5*a+z));line.setAttribute('y2',120-24*(7.5*a+z));document.getElementById('intercept-point').setAttribute('cy',120-24*z);document.getElementById('slope-graph').setAttribute('aria-label','Graph of '+eq)}
  m.addEventListener('input',draw);b.addEventListener('input',draw);document.getElementById('reset-graph').addEventListener('click',()=>{m.value=1;b.value=1;draw()});draw();
})();