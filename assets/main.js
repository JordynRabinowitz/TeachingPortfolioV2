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
  // Stacked sections pin only after the full content of tall sections has scrolled.
  const stackMedia=matchMedia('(min-width: 560px) and (min-height: 500px) and (prefers-reduced-motion: no-preference)');
  if(document.body.classList.contains('ld-home')){
    const header=document.querySelector('.ld-header');
    const panels=[...document.querySelectorAll('.ld-home #main > .ld-cover, .ld-home #main > .ld-chapter')];
    let pending=false;
    const measure=()=>{
      pending=false;
      const enabled=stackMedia.matches;
      document.body.classList.toggle('ld-stacked',enabled);
      if(!enabled){panels.forEach(p=>p.style.removeProperty('--chapter-stick-top'));return}
      const h=header?header.offsetHeight:70,v=document.documentElement.clientHeight;
      panels.forEach(p=>p.style.setProperty('--chapter-stick-top',Math.min(h+8,v-p.offsetHeight-12)+'px'));
    };
    const schedule=()=>{if(!pending){pending=true;requestAnimationFrame(measure)}};
    window.addEventListener('resize',schedule,{passive:true});
    if(stackMedia.addEventListener)stackMedia.addEventListener('change',schedule);
    if('ResizeObserver' in window){const ro=new ResizeObserver(schedule);panels.forEach(p=>ro.observe(p));if(header)ro.observe(header)}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(schedule);
    measure();
  }
  const m=document.getElementById('slope'),b=document.getElementById('intercept');if(!m||!b)return;
  function draw(){const a=Number(m.value),z=Number(b.value),eq='y = '+(a===0?String(z):(a===1?'':a===-1?'−':String(a))+'x'+(z===0?'':z>0?' + '+z:' − '+Math.abs(z)));
    document.getElementById('slope-value').textContent=a;document.getElementById('intercept-value').textContent=z;document.getElementById('equation').textContent=eq;
    const line=document.getElementById('graph-line');line.setAttribute('y1',120-24*(-7.5*a+z));line.setAttribute('y2',120-24*(7.5*a+z));document.getElementById('intercept-point').setAttribute('cy',120-24*z);document.getElementById('slope-graph').setAttribute('aria-label','Graph of '+eq)}
  m.addEventListener('input',draw);b.addEventListener('input',draw);document.getElementById('reset-graph').addEventListener('click',()=>{m.value=1;b.value=1;draw()});draw();
})();