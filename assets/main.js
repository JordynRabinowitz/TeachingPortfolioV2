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
      e.preventDefault();lastBook=book;book.classList.add('is-selected');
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
    dialog.addEventListener('close',()=>{if(lastBook){lastBook.classList.remove('is-selected');lastBook.focus({preventScroll:true})}});
  }
  // One scroll choreography. GSAP/ScrollTrigger drives each transition's
  // progress; a native requestAnimationFrame driver supplies the same
  // visual state if the CDN is unavailable. No scroll hijacking.
  if(document.body.classList.contains('ld-home')){
    const header=document.querySelector('.ld-header');
    const tracks=Array.from(document.querySelectorAll('.ld-sheet-track'));
    const sheets=tracks.map(t=>t.querySelector('.ld-sheet'));
    const footer=document.querySelector('.ld-footer');
    const toggle=document.querySelector('.ld-motion-toggle');
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const gs=window.gsap,ST=window.ScrollTrigger;
    const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
    const ease=n=>n*n*(3-2*n);
    let override=null,frame=0,triggers=[],enabled=false,driver='native';
    const props=['--scene-y','--scene-scale','--scene-shadow','--first-drift','--last-drift','--portrait-float','--curve-y','--collage-photo-x','--collage-photo-y','--collage-photo-rotate','--collage-note-x','--collage-note-y','--collage-sketch-x','--collage-sketch-y','--principle-rise','--principle-rotate'];
    const set=(el,k,n,unit='')=>el.style.setProperty(k,Number(n).toFixed(3)+unit);
    function render(){
      frame=0;
      if(!enabled)return;
      const v=document.documentElement.clientHeight,nav=header.offsetHeight;
      const rects=tracks.map(t=>t.getBoundingClientRect());
      const footerTop=footer.getBoundingClientRect().top;
      const small=innerWidth<700;
      const widthScale=small?.55:1;
      // Anchor outgoing scenes as soon as the next scene reaches the viewport.
      // A tall chapter still scrolls naturally until its lower portion is visible.
      const values=rects.map((r,i)=>{
        const next=i+1<rects.length?rects[i+1].top:footerTop;
        const p=clamp((v-next)/Math.max(1,v-nav));
        const enter=ease(clamp((v-r.top)/(v*.72)));
        const distance=Math.max(0,Math.min(v-nav-4,v-next));
        const bottomAllowance=Math.max(0,r.bottom-next);
        const pin=clamp(distance-Math.min(bottomAllowance,100)*.24,0,v-nav);
        const lift=i===0?0:-Math.sin(enter*Math.PI)*28*widthScale;
        return {p,e: ease(p),enter,offset:pin+lift};
      });
      sheets.forEach((s,i)=>{
        const q=values[i];set(s,'--scene-y',q.offset,'px');set(s,'--scene-scale',1-q.e*(small?.022:.055));set(s,'--scene-shadow',.24+q.e*.15);
        if(i===0){set(s,'--first-drift',-q.e*64*widthScale,'px');set(s,'--last-drift',q.e*64*widthScale,'px');set(s,'--portrait-float',q.e*42,'px');set(s,'--curve-y',-q.e*85,'px')}
        if(i===1){const k=1-q.enter;set(s,'--collage-photo-x',-k*84*widthScale,'px');set(s,'--collage-photo-y',k*58,'px');set(s,'--collage-photo-rotate',-k*7,'deg');set(s,'--collage-note-x',k*75*widthScale,'px');set(s,'--collage-note-y',k*42,'px');set(s,'--collage-sketch-x',k*25,'px');set(s,'--collage-sketch-y',-k*70,'px')}
        if(i===2){set(s,'--principle-rise',(1-q.enter)*55,'px');set(s,'--principle-rotate',-2+(1-q.enter)*12,'deg')}
      });
      set(header,'--reading-progress',clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-v)));
    }
    function queue(){if(!frame)frame=requestAnimationFrame(render)}
    function reset(){
      triggers.forEach(t=>t.kill());triggers=[];driver='native';
      sheets.forEach(s=>props.forEach(p=>s.style.removeProperty(p)));
      header.style.removeProperty('--reading-progress');
    }
    function configure(){
      reset();enabled=override===null?!media.matches:override;
      document.body.classList.toggle('ld-studio-motion',enabled);
      if(toggle){toggle.hidden=false;toggle.setAttribute('aria-pressed',String(enabled));toggle.textContent='Motion: '+(enabled?'on':'off')}
      if(!enabled)return;
      if(gs&&ST){
        try{
          gs.registerPlugin(ST);
          // ScrollTrigger observes the untransformed tracks. All layout reads
          // and visual writes are batched by the shared render function.
          tracks.forEach((t,i)=>{const next=tracks[i+1]||footer;triggers.push(ST.create({trigger:next,start:'top bottom',end:()=> 'top '+header.offsetHeight,onUpdate:queue,onEnter:queue,onLeave:queue,onEnterBack:queue,onLeaveBack:queue,onRefresh:queue}))});
          driver='gsap';
        }catch(e){triggers.forEach(t=>t.kill());triggers=[]}
      }
      queue();
    }
    // Native scroll events also keep animation reliable when ScrollTrigger
    // is absent or an iPad browser changes its viewport during scrolling.
    addEventListener('scroll',queue,{passive:true});
    addEventListener('resize',()=>{if(driver==='gsap')ST.refresh();queue()},{passive:true});
    if(media.addEventListener)media.addEventListener('change',()=>{override=null;configure()});
    if(toggle)toggle.addEventListener('click',()=>{override=!enabled;configure()});
    if('ResizeObserver' in window){const ro=new ResizeObserver(queue);tracks.forEach(t=>ro.observe(t));ro.observe(header)}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(driver==='gsap')ST.refresh();queue()});
    const hero=sheets[0];
    if(hero){
      hero.addEventListener('pointermove',e=>{if(!enabled||e.pointerType!=='mouse')return;const r=hero.getBoundingClientRect();set(hero,'--curve-x',clamp((e.clientX-r.left)/r.width-.5,-.5,.5)*35,'px')});
      hero.addEventListener('pointerleave',()=>hero.style.removeProperty('--curve-x'));
    }
    // Accessible focus must not land under a later sheet. Disable the effect
    // momentarily for an obscured keyboard-focused control.
    document.addEventListener('focusin',e=>{
      if(!enabled||!e.target.matches(':focus-visible'))return;
      const i=sheets.findIndex(s=>s.contains(e.target));if(i<0)return;
      const next=tracks[i+1]||footer;
      if(e.target.getBoundingClientRect().bottom>next.getBoundingClientRect().top-8){
        const a=e.target.getBoundingClientRect(),s=sheets[i].getBoundingClientRect(),r=tracks[i].getBoundingClientRect();
        window.scrollTo({top:Math.max(0,scrollY+r.top+(a.top-s.top)/Math.max(.9,s.width/r.width)-header.offsetHeight-24),behavior:'auto'});queue();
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