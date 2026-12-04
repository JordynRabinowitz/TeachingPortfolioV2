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
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&n.classList.contains('open')&&!document.querySelector('dialog[open]')){close();b.focus()}});
  }
  document.querySelectorAll('[data-year]').forEach(el=>el.textContent=new Date().getFullYear());
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const targets=document.querySelectorAll('.ld-reveal');const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('ld-visible');io.unobserve(e.target)}}),{threshold:.12});document.documentElement.classList.add('ld-motion');targets.forEach(t=>io.observe(t));
  }
  // Hover / first tap reveals a front cover. Activation opens the original
  // hinged book spread; its Read volume link enters the project page.
  const shelf=document.querySelector('.ld-library .ld-shelf');
  const dialog=document.getElementById('book-preview');
  if(shelf){
    const books=[...shelf.querySelectorAll('.ld-book')];
    const canOpen=dialog&&typeof dialog.showModal==='function';
    const reduced=()=>motionDisabled(matchMedia('(prefers-reduced-motion: reduce)'));
    let preview=null,mode=null,lastPointer='mouse',lastBook=null,blockedBook=null,closing=false;
    function clearPreview(){
      if(preview)preview.classList.remove('is-preview');
      preview=null;mode=null;
    }
    function showPreview(book,kind){
      if(dialog?.open||closing||blockedBook===book)return;
      if(preview!==book)clearPreview();
      preview=book;mode=kind;book.classList.add('is-preview');
    }
    function openBook(book){
      if(!canOpen||dialog.open||closing)return;
      lastBook=book;blockedBook=book;clearPreview();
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
      dialog.classList.remove('is-closing');
      dialog.classList.toggle('is-motion-off',reduced());
      dialog.showModal();
      dialog.querySelector('.ld-preview-close').focus({preventScroll:true});
    }
    for(const book of books){
      book.addEventListener('pointerenter',e=>{
        if(e.pointerType==='mouse')showPreview(book,'hover');
      });
      book.addEventListener('pointerleave',()=>{
        if(preview===book&&mode==='hover')clearPreview();
        if(blockedBook===book&&!dialog?.open&&!closing)blockedBook=null;
      });
      book.addEventListener('pointerdown',e=>{
        lastPointer=e.pointerType||'mouse';
        if(!dialog?.open)blockedBook=null;
      });
      book.addEventListener('focus',()=>{
        if(book.matches(':focus-visible'))showPreview(book,'keyboard');
      });
      book.addEventListener('blur',()=>{
        if(preview===book&&mode==='keyboard')clearPreview();
        if(blockedBook===book&&!dialog?.open&&!closing)blockedBook=null;
      });
      book.addEventListener('click',e=>{
        if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
        if(dialog?.open||closing){e.preventDefault();return}
        const kind=e.pointerType||lastPointer;
        if(e.detail!==0&&(kind==='touch'||kind==='pen')&&(preview!==book||mode!=='tap')){
          e.preventDefault();blockedBook=null;showPreview(book,'tap');return;
        }
        if(canOpen){e.preventDefault();openBook(book)}
        else clearPreview();
      });
    }
    if(canOpen){
      const endClose=()=>{if(dialog.open)dialog.close();dialog.classList.remove('is-closing');closing=false};
      function shut(){
        if(!dialog.open||closing)return;
        closing=true;clearPreview();
        if(reduced()){endClose();return}
        dialog.classList.add('is-closing');setTimeout(endClose,480);
      }
      dialog.querySelector('.ld-preview-close').addEventListener('click',shut);
      dialog.addEventListener('cancel',e=>{e.preventDefault();shut()});
      dialog.addEventListener('click',e=>{if(e.target===dialog)shut()});
      dialog.addEventListener('close',()=>{
        closing=false;dialog.classList.remove('is-closing');clearPreview();
        if(lastBook){blockedBook=lastBook;lastBook.focus({preventScroll:true})}
      });
      document.getElementById('preview-link').addEventListener('click',clearPreview);
    }
    document.addEventListener('pointerdown',e=>{
      if(!e.target.closest('.ld-book'))clearPreview();
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!dialog?.open)clearPreview();
      if(e.key==='Tab'&&!dialog?.open)blockedBook=null;
    });
    window.addEventListener('pagehide',()=>{clearPreview();if(dialog?.open)dialog.close()});
    window.addEventListener('pageshow',()=>{clearPreview();blockedBook=null});
  }
  // Native sticky sheets: the browser owns all large-panel positions.
  // JavaScript only paints small, direct scroll-linked decorative effects.
  // No eased catch-up, scroll interception, or translated page boundaries.
  if(document.body.classList.contains('ld-home')){
    const header=document.querySelector('.ld-header');
    const track=document.querySelector('.ld-fluid-track'),stage=track.querySelector('.ld-fluid-stage');
    const hero=stage.querySelector('.ld-fluid-hero');
    const spread=track.querySelector('.ld-about-spread');
    const photo=spread.querySelector('.ld-class-photo'),note=spread.querySelector('.ld-about-note');
    const tracks=[...document.querySelectorAll('.ld-sheet-track')];
    const panels=tracks.map(t=>t.querySelector('.ld-sheet'));
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
    const smooth=x=>x*x*(3-2*x);
    const cache=new WeakMap();
    function set(el,k,n,u='px'){
      const val=n.toFixed(3)+u;let map=cache.get(el);
      if(!map){map=new Map();cache.set(el,map)}
      if(map.get(k)!==val){el.style.setProperty(k,val);map.set(k,val)}
    }
    let nav=0,v=0,w=0,available=1,origin=0,geometry=[],end=0,photoTop=0,noteTop=0;
    let active=false,frame=0,dirty=true,resizeTimer=0;
    const probe=document.createElement('div');
    probe.setAttribute('aria-hidden','true');
    probe.style.cssText='position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    function measure(){
      nav=header.offsetHeight;v=probe.offsetHeight||document.documentElement.clientHeight;w=document.documentElement.clientWidth;
      available=Math.max(1,v-nav);
      active=!motionDisabled(media)&&available>=340&&w>=320;
      document.body.classList.toggle('ld-fluid-enabled',active);
      document.body.classList.toggle('ld-chapters-enabled',active);
      document.body.classList.toggle('ld-fluid-off',motionDisabled(media));
      document.body.classList.toggle('ld-native-sheets',active);
      document.body.dataset.heroMotion=active?'on':motionDisabled(media)?'off-preference':'off-viewport';
      document.body.dataset.chapterMotion=document.body.dataset.heroMotion;
      set(document.body,'--native-nav',nav);
      set(document.body,'--native-runway',available);
      set(track,'--fluid-nav',nav);set(track,'--fluid-stage-height',available);
      // A tall chapter reaches its lower edge before it pins. All sizing
      // happens here, never while the user's finger is moving.
      panels.forEach((p,i)=>set(tracks[i],'--native-pin',Math.min(nav,v-p.offsetHeight)));
      const y=window.scrollY;
      origin=track.getBoundingClientRect().top+y;
      geometry=tracks.map((t,i)=>({top:t.getBoundingClientRect().top+y,height:panels[i].offsetHeight}));
      // The cards sit below the introduction heading. Measure their own
      // natural positions, not the start of the entire pink chapter.
      const spreadTop=geometry[0].top+spread.getBoundingClientRect().top-panels[0].getBoundingClientRect().top;
      photoTop=spreadTop+photo.offsetTop;noteTop=spreadTop+note.offsetTop;
      const last=tracks[tracks.length-1];
      end=last.getBoundingClientRect().top+y+last.offsetHeight;
      dirty=false;
    }
    function queue(){if(!frame)frame=requestAnimationFrame(render)}
    function render(){
      frame=0;if(dirty)measure();
      const y=clamp(window.scrollY,0,Math.max(0,end-v));
      const p=active?clamp((y+nav-origin)/available):0;
      set(stage,'--hero-scale',1-p*.075,'');
      set(stage,'--hero-shift',-p*38);
      set(stage,'--name-shift',-p*Math.min(108,w*.10));
      set(stage,'--photo-shift',p*54);
      const hide=active&&p>.96&&!hero.contains(document.activeElement);
      if(hero.inert!==hide)hero.inert=hide;
      if(!active)return;
      const small=w<700?.55:1;
      geometry.forEach((g,i)=>{
        const panel=panels[i],footer=i===geometry.length-1;
        const length=footer?Math.min(available,g.height):available;
        const entry=smooth(clamp((v-(g.top-y))/Math.max(1,length)));
        const a=1-entry;
        const next=geometry[i+1];
        const exit=next?smooth(clamp((v-(next.top-y))/available)):0;
        // More visible editorial type movement, still tied directly to the finger.
        set(panel,'--type-enter-y',a*72*small);
        set(panel,'--type-enter-x',a*42*small);
        set(panel,'--type-exit-y',-exit*46*small);
        set(panel,'--type-exit-x',-exit*28*small);
        // Only internal objects move; sticky panels follow the compositor's
        // native touch scroll, so no JS/CSS position corrections can fight it.
        if(i===0){
          // Separate, reversible scroll progress for each paper object.
          // The movement continues while the objects are actually visible.
          const cardProgress=top=>smooth(clamp((v-(top-y))/(available*.72)));
          const pa=1-cardProgress(photoTop),na=1-cardProgress(noteTop);
          const sideways=Math.min(34,w*.035);
          set(panel,'--photo-entry-x',-pa*sideways);
          set(panel,'--photo-entry-y',pa*24*small);
          set(panel,'--photo-entry-rotate',-7-pa*3,'deg');
          set(panel,'--note-entry-x',na*sideways);
          set(panel,'--note-entry-y',na*32*small);
          set(panel,'--note-entry-rotate',3+na*2.5,'deg');
        }
        if(panel.classList.contains('ld-statement')){set(panel,'--phrase-entry-y',a*56);set(panel,'--phrase-entry-angle',-2+a*10,'deg')}
        if(panel.classList.contains('ld-lab'))set(panel,'--graph-entry-y',a*32);
        if(footer)set(panel,'--flower-turn',-12+a*36,'deg');
      });
    }
    function refresh(){dirty=true;queue()}
    addEventListener('scroll',queue,{passive:true});
    addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(document.documentElement.clientWidth!==w||probe.offsetHeight!==v||header.offsetHeight!==nav)refresh()},180)},{passive:true});
    addEventListener('pageshow',refresh);
    if(media.addEventListener)media.addEventListener('change',refresh);
    if('ResizeObserver' in window){const ro=new ResizeObserver(refresh);ro.observe(header);ro.observe(probe);panels.forEach(p=>ro.observe(p))}
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(refresh);
    document.addEventListener('focusin',e=>{
      if(!active||!e.target.matches(':focus-visible'))return;
      const i=panels.findIndex(p=>p.contains(e.target));if(i<0||i===panels.length-1||!geometry[i])return;
      const a=e.target.getBoundingClientRect(),b=tracks[i+1].getBoundingClientRect();
      if(a.bottom>b.top-8){
        const panel=panels[i].getBoundingClientRect();
        scrollTo({top:Math.max(0,geometry[i].top+a.top-panel.top-nav-24),behavior:'instant'});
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