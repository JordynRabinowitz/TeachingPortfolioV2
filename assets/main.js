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
  // Native scroll, explicit measured parallax: tracks never move, but their
  // visual sheets do. No dependence on Safari's sticky/overflow behavior.
  if(document.body.classList.contains('ld-home')){
    const header=document.querySelector('.ld-header');
    const tracks=Array.from(document.querySelectorAll('.ld-sheet-track'));
    const sheets=tracks.map(t=>t.querySelector('.ld-sheet'));
    const footer=document.querySelector('.ld-footer');
    const motion=matchMedia('(prefers-reduced-motion: no-preference)');
    const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    let frame=0;
    function render(){
      frame=0;
      const enabled=motion.matches;
      document.body.classList.toggle('ld-floating',enabled);
      if(!enabled){
        sheets.forEach(s=>{['--sheet-offset','--sheet-scale','--sheet-shadow','--name-drift'].forEach(v=>s.style.removeProperty(v))});
        header.style.removeProperty('--reading-progress');
        return;
      }
      const v=document.documentElement.clientHeight,h=header.offsetHeight,y=window.scrollY;
      // The wrapper rects are unaffected by transformed children.
      const rects=tracks.map(t=>t.getBoundingClientRect());
      const footerTop=footer?footer.getBoundingClientRect().top:Infinity;
      const values=rects.map((r,i)=>{
        const next=i+1<rects.length?rects[i+1].top:footerTop;
        // Hold the outgoing section only once its bottom is visible.
        // The next sheet continues to scroll upward at full native speed.
        const pinAt=Math.min(h+4,v-r.height-10);
        const travel=Math.max(0,r.top-pinAt);
        const elapsed=Math.max(0,pinAt-r.top);
        const maxPin=Math.max(0,Math.min(v-h-20, v*.83));
        const offset=clamp(elapsed,0,maxPin);
        const coverage=clamp((v-next)/Math.max(1,v-h),0,1);
        const eased=coverage*coverage*(3-2*coverage);
        return {offset,scale:1-eased*.055,shadow:.20+eased*.14,drift:i===0?eased*22:0};
      });
      sheets.forEach((sheet,i)=>{
        const q=values[i];
        sheet.style.setProperty('--sheet-offset',q.offset.toFixed(2)+'px');
        sheet.style.setProperty('--sheet-scale',q.scale.toFixed(4));
        sheet.style.setProperty('--sheet-shadow',q.shadow.toFixed(3));
        if(i===0)sheet.style.setProperty('--name-drift',q.drift.toFixed(2)+'px');
      });
      header.style.setProperty('--reading-progress',clamp(y/Math.max(1,document.documentElement.scrollHeight-v),0,1).toFixed(4));
    }
    const queue=()=>{if(!frame)frame=requestAnimationFrame(render)};
    addEventListener('scroll',queue,{passive:true});
    addEventListener('resize',queue,{passive:true});
    if(motion.addEventListener)motion.addEventListener('change',queue);
    if('ResizeObserver' in window){const ro=new ResizeObserver(queue);tracks.forEach(t=>ro.observe(t));ro.observe(header)}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(queue);
    // Keyboard navigation should reveal controls even if a later sheet overlaps.
    document.addEventListener('focusin',e=>{
      if(!motion.matches||!e.target.matches(':focus-visible'))return;
      const i=sheets.findIndex(s=>s.contains(e.target));if(i<0)return;
      const next=tracks[i+1]||footer;
      if(next&&e.target.getBoundingClientRect().bottom>next.getBoundingClientRect().top-8){
        const r=tracks[i].getBoundingClientRect(),s=sheets[i].getBoundingClientRect(),a=e.target.getBoundingClientRect();
        const naturalY=scrollY+r.top+(a.top-s.top)/Math.max(.9,s.width/r.width);
        window.scrollTo({top:Math.max(0,naturalY-header.offsetHeight-24),behavior:'instant'});
        queue();
      }
    });
    queue();
  }
  const m=document.getElementById('slope'),b=document.getElementById('intercept');if(!m||!b)return;
  function draw(){const a=Number(m.value),z=Number(b.value),eq='y = '+(a===0?String(z):(a===1?'':a===-1?'−':String(a))+'x'+(z===0?'':z>0?' + '+z:' − '+Math.abs(z)));
    document.getElementById('slope-value').textContent=a;document.getElementById('intercept-value').textContent=z;document.getElementById('equation').textContent=eq;
    const line=document.getElementById('graph-line');line.setAttribute('y1',120-24*(-7.5*a+z));line.setAttribute('y2',120-24*(7.5*a+z));document.getElementById('intercept-point').setAttribute('cy',120-24*z);document.getElementById('slope-graph').setAttribute('aria-label','Graph of '+eq)}
  m.addEventListener('input',draw);b.addEventListener('input',draw);document.getElementById('reset-graph').addEventListener('click',()=>{m.value=1;b.value=1;draw()});draw();
})();