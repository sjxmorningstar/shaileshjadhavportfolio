'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const head = $('#topbar'), menu = $('.menu-toggle'), links = $$('#menu a');
  const sections = links.map(a => $(a.getAttribute('href')));
  const progress = $('.read-progress'), hero = $('#home');
  const picture = $('.portrait'), photo = $('#photo'), dust = $('#dust');
  const cover = $('.cover'), headline = $('.headline');
  const context = dust.getContext('2d');
  const clamp = n => Math.max(0,Math.min(n,1));
  const narrow = matchMedia('(max-width: 800px)');
  const tracks = $$('.band');
  const date = new Date();
  $('#year').textContent = date.getFullYear();

  // Use the visible letters' edges, independent of the fallback font.
  function fit() {
    const width = cover.clientWidth;
    const em = parseFloat(getComputedStyle(headline).fontSize);
    const advance = headline.offsetWidth;
    if (!advance || !em) return;
    headline.style.transform = 'scaleX(' + width/(advance - em * .155) + ')';
  }

  // Keep complete accessible names, inline emphasis, and natural wrapping.
  function letter(el, ch) {
    const b=document.createElement('b');
    b.textContent=ch;
    el.append(b);
    return b;
  }
  function split(el){
    if(!el.hasAttribute('aria-label') && !el.matches('.headline,.profession')){
      const label=el.cloneNode(true);
      label.querySelectorAll('br').forEach(br=>br.replaceWith(' '));
      el.setAttribute('aria-label',label.textContent.trim());
    }
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    const texts=[];
    while(walker.nextNode())texts.push(walker.currentNode);
    const glyphs=[];
    for(const text of texts){
      const fragment=document.createDocumentFragment();
      for(const word of text.data.split(/(\s+)/)){
        if(!word.trim()){fragment.append(word);continue}
        const run=document.createElement('b');
        run.className='run';
        if(!el.matches('.profession'))run.setAttribute('aria-hidden','true');
        for(const ch of word){
          const b=letter(run,ch);
          b.className='glyph';
          glyphs.push(b);
        }
        fragment.append(run);
      }
      text.replaceWith(fragment);
    }
    el.classList.add('kinetic');
    return glyphs;
  }

  // Sample letter positions on entry. Pointer moves only write to the active title.
  function addWave(el){
    const glyphs=split(el);
    const area=el.closest('summary') || el;
    el.classList.add('wave');
    let points,frame,release;
    function reset(){
      cancelAnimationFrame(frame);
      clearTimeout(release);
      points=null;
      el.classList.remove('tracking');
      for(const glyph of glyphs){
        glyph.style.transform='';
        glyph.classList.remove('lit');
      }
    }
    function follow(e){
      if(reduce.matches || opening)return;
      const x=e.clientX,y=e.clientY;
      if(!points){
        points=glyphs.map(g=>{
          const r=g.getBoundingClientRect();
          return [r.left+r.width/2,r.top+r.height/2,r.height];
        });
        el.classList.add('tracking');
      }
      clearTimeout(release);
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        let best=Infinity, index=-1;
        const moves=points.map(([cx,cy,h],i)=>{
          const dx=(cx-x)/h,dy=(cy-y)/h;
          const distance=dx*dx+dy*dy*1.7;
          if(distance<best){best=distance;index=i}
          if(distance>3.6)return '';
          const pull=Math.exp(-distance*1.6);
          return 'translate('+dx*pull*.085+'em,'+(-.19-dy*.14)*pull+'em) rotate('+dx*pull*18+'deg) scale('+(1+.09*pull)+')';
        });
        glyphs.forEach((g,i)=>{
          g.style.transform=moves[i];
          g.classList.toggle('lit',i===index && best<.8);
        });
      });
    }
    area.addEventListener('pointerenter',follow);
    area.addEventListener('pointermove',follow,{passive:true});
    area.addEventListener('pointerdown',follow,{passive:true});
    function releaseTouch(){
      clearTimeout(release);
      release=setTimeout(reset,640);
    }
    area.addEventListener('pointerleave',e=>e.pointerType==='touch'?releaseTouch():reset());
    area.addEventListener('pointercancel',reset);
    area.addEventListener('pointerup',e=>{
      if(e.pointerType!=='mouse')releaseTouch();
    });
  }

  // A short rolling wave travels through navigation and link labels.
  function addRoll(el){
    const glyphs=split(el);
    function roll(){
      if(reduce.matches || opening || !el.animate)return;
      glyphs.forEach((g,i)=>{
        g.getAnimations().forEach(a=>a.cancel());
        g.animate([
          {transform:'none'},
          {transform:'translateY(-.34em) rotate(-7deg)',offset:.32},
          {transform:'translateY(.09em) rotate(3deg)',offset:.64},
          {transform:'none'}
        ],{duration:420,delay:24*i,easing:'ease-in-out'});
      });
    }
    el.addEventListener('pointerenter',roll);
    el.addEventListener('focus',roll);
  }

  let opening=root.classList.contains('intro'), revealFrame, clock;
  const splash=$('.overture'), replay=$('.replay'), dismiss=$('.skip-intro');
  const name=[...'SHAILESH'].map(ch=>letter($('.name'),ch));
  const title=[...'PORTFOLIO'].map(ch=>letter($('.transformed'),ch));
  $$('.headline,.profession,.silver,.project-copy h3,.offerings h3,.proof h3').forEach(addWave);
  $$('.wordmark,#menu a,.socials a,.open-demo,footer a,.hot-button').forEach(addRoll);

  function skip(){
    if(!opening)return;
    opening=false;
    cancelAnimationFrame(revealFrame);
    clearTimeout(window.introSafety);
    const focused=document.activeElement===dismiss;
    root.classList.remove('intro');
    splash.getAnimations?.({subtree:true}).forEach(a=>a.cancel());
    clock=null;
    if('scrollRestoration' in history)history.scrollRestoration='auto';
    if(focused)replay.focus({preventScroll:true});
    request();
  }
  function runIntro(){
    if(!opening || !splash.animate || !root.classList.contains('intro')){skip();return}
    clearTimeout(window.introSafety);
    if(document.hidden)return;
    window.introSafety=setTimeout(skip,8000);
    fit();
    const ease='cubic-bezier(.22,.78,.2,1)';
    const animate=(el,frames,delay,duration,easing=ease)=>el.animate(frames,{duration,delay,easing,fill:'forwards'});
    const dot=$('.splash i'),word=$('.transformed');
    const dest=headline.getBoundingClientRect(),start=word.getBoundingClientRect();
    const centers=name.map(b=>{const r=b.getBoundingClientRect();return r.left+r.width/2});
    const pivot=centers[3];
    dot.style.left=pivot-$('.splash').getBoundingClientRect().left+'px';

    // The I pivots over the dot and throws the two halves of SHAILESH into place.
    animate(dot,[
      {opacity:0,transform:'translate(-50%,-320%) scale(.3)'},
      {opacity:1,transform:'translate(-50%,-22%) scale(1.12,.84)',offset:.13},
      {opacity:1,transform:'translate(-50%,-72%) scale(.96,1.05)',offset:.2},
      {opacity:1,transform:'translate(-50%,-50%)',offset:.27},
      {opacity:1,transform:'translate(-50%,-50%)',offset:.88},
      {opacity:0,transform:'translate(-50%,-150%) scale(.15)'}
    ],0,2430,'linear');
    name[3].style.transformOrigin='50% 100%';
    animate(name[3],[
      {opacity:0,transform:'translateY(-1.5em)'},
      {opacity:1,transform:'translateY(0)',offset:.18},
      {opacity:1,transform:'rotate(-70deg)',offset:.4},
      {opacity:1,transform:'rotate(-63deg)',offset:.51},
      {opacity:1,transform:'rotate(69deg)',offset:.73},
      {opacity:1,transform:'rotate(58deg)',offset:.82},
      {opacity:1,transform:'rotate(-6deg)',offset:.94},
      {opacity:1,transform:'none'}
    ],325,1760,'linear');
    name.forEach((b,i)=>{
      if(i===3)return;
      const side=i<3?-1:1;
      const dx=pivot-centers[i];
      animate(b,[
        {opacity:0,transform:'translate('+dx+'px,.26em) rotate('+side*100+'deg) scale(.24)'},
        {opacity:1,transform:'translate('+dx*.54+'px,-.16em) rotate('+side*62+'deg) scale(.85)',offset:.31},
        {opacity:1,transform:'translate('+dx*.1+'px,-.32em) rotate('+side*22+'deg)',offset:.59},
        {opacity:1,transform:'translateY(.04em) rotate('+side*-3+'deg)',offset:.84},
        {opacity:1,transform:'none'}
      ],i<3?888+i*67:1400+(i-4)*94,570,'cubic-bezier(.2,.46,.39,1)');
    });

    // Trade one letter at a time, then land exactly on the real heading.
    const swap=3460;
    name.forEach((b,i)=>animate(b,[
      {opacity:1,transform:'none'},
      {opacity:0,transform:'translateY(-.2em) scaleY(.04)'}
    ],swap+i*106,165,'ease-in'));
    title.forEach((b,i)=>animate(b,[
      {opacity:0,transform:'translateY(.18em) scaleY(.04)'},
      {opacity:1,transform:'translateY(-.03em) scaleY(1.04)',offset:.72},
      {opacity:1,transform:'none'}
    ],swap+105+i*106,232,'ease-out'));
    const dx=dest.left+dest.width/2-start.left-start.width/2;
    const dy=dest.top+dest.height/2-start.top-start.height/2;
    animate(word,[{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+dest.width/start.width+','+dest.height/start.height+')'}],
      4740,735,'cubic-bezier(.63,0,.21,1)');
    animate(dismiss,[{opacity:1},{opacity:0}],4790,230);
    clock=animate(splash,[{backgroundColor:'#030303'},{backgroundColor:'rgba(3,3,3,0)',offset:.42},{backgroundColor:'rgba(3,3,3,0)'}],5010,975,'linear');
    function reveal(){
      if(!opening || !clock)return;
      const t=clamp((clock.currentTime-5010)/975);
      if(t>0 && particles.length)disperse(.91*(1-t)*(1-t));
      revealFrame=requestAnimationFrame(reveal);
    }
    revealFrame=requestAnimationFrame(reveal);
    clock.onfinish=skip;
  }
  function play(){
    if(opening)return;
    menuState(false);
    window.scrollTo({top:0,behavior:'instant'});
    opening=true;
    root.classList.add('intro');
    dismiss.focus({preventScroll:true});
    runIntro();
  }
  replay.hidden=!splash.animate;
  replay.addEventListener('click',play);
  dismiss.addEventListener('click',skip);
  $('.wordmark').addEventListener('click',e=>{
    if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || reduce.matches)return;
    e.preventDefault();
    history.replaceState(null,'','#home');
    play();
  });
  window.addEventListener('keydown',e=>{if(e.key==='Escape' || e.key==='Tab')skip()});
  document.addEventListener('visibilitychange',()=>{
    if(!opening)return;
    if(document.hidden){
      clearTimeout(window.introSafety);
      splash.getAnimations({subtree:true}).forEach(a=>a.pause());
    }else if(clock){
      splash.getAnimations({subtree:true}).forEach(a=>a.play());
      window.introSafety=setTimeout(skip,8000);
    }else if(fontReady)runIntro();
  });
  let fontReady=false;
  fit();
  const ready=document.fonts?document.fonts.load('700 90px Poster'):Promise.resolve();
  ready.then(()=>{fontReady=true;fit();runIntro()}).catch(skip);

  function menuState(open){
    document.body.classList.toggle('menu-open',open);
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open?'Close menu':'Open menu');
  }
  menu.addEventListener('click',()=>menuState(menu.getAttribute('aria-expanded')!=='true'));
  head.addEventListener('click',e=>{if(e.target.closest('a'))menuState(false)});
  head.addEventListener('keydown',e=>{
    if(!document.body.classList.contains('menu-open'))return;
    if(e.key==='Escape'){menuState(false);menu.focus()}
    if(e.key==='Tab'){
      if(e.shiftKey && document.activeElement===$('.wordmark')){e.preventDefault();links.at(-1).focus()}
      else if(!e.shiftKey && document.activeElement===links.at(-1)){e.preventDefault();$('.wordmark').focus()}
    }
  });
  narrow.addEventListener('change',()=>menuState(false));
  // Duplicate each complete run once so the edge of a looping band never jumps.
  function arrangeTracks(){
    tracks.forEach(t=>{
      const src=t.firstElementChild;
      t.querySelectorAll('[aria-hidden]').forEach(n=>n.remove());
      if(reduce.matches)return;
      const repeats=Math.min(6,Math.max(1,Math.ceil(innerWidth / Math.max(1,src.offsetWidth))));
      for(let i=1;i<2*repeats;i++){
        const dupe=src.cloneNode(true);dupe.setAttribute('aria-hidden','true');t.append(dupe);
      }
    });
  }
  arrangeTracks();
  if(window.IntersectionObserver && !reduce.matches){
    // Reveal the bio as text, leaving its words available for selection.
    $$('.bio p').forEach(p=>{
      p.replaceChildren(...p.textContent.split(/(\s+)/).map(token=>{
        if(!token.trim())return token;
        const word=document.createElement('span');
        word.className='word';
        word.textContent=token;
        return word;
      }));
    });
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('in');observer.unobserve(entry.target);
        if(reduce.matches || !entry.target.animate)return;
        entry.target.querySelectorAll('.bio .word').forEach((word,i)=>{
          word.animate([{opacity:0,transform:'translateY(.46em)'},{opacity:1,transform:'none'}],
            {duration:300,delay:80+i*17,easing:'ease-out',fill:'backwards'});
        });
        entry.target.querySelectorAll('h2 .glyph,.project-copy h3 .glyph').forEach((g,i)=>{
          g.animate([{opacity:0,transform:'translateY(.4em) rotate(8deg)'},{opacity:1,transform:'none'}],
            {duration:460,delay:i*32,easing:'cubic-bezier(.22,.78,.2,1)',fill:'backwards'});
        });
      }
    }),{rootMargin:'0px 0px 2% 0px',threshold:0.02});
    $$('.reveal').forEach(el=>observer.observe(el));
    root.classList.add('showfx');
  }

  // Sample only the lit portions and break them into a stable, reversible cloud.
  let particles=[], height=1, width=1, lastStage=-1, activeIndex=0, queued=false, sizeTimer;
  function seedDust(){
    if(!context || reduce.matches || !photo.naturalWidth || !width) return;
    const source=document.createElement('canvas');
    const count=width<700?200:310;
    source.width=source.height=count;
    const c=source.getContext('2d',{willReadFrequently:true});
    if(!c)return;
    c.drawImage(photo,0,0,count,count);
    let raster;
    try{raster=c.getImageData(0,0,count,count).data}catch{return}
    const size=picture.offsetWidth;
    const left=(width-size)/2,top=picture.offsetTop;
    const points=[];
    let state=1613;
    const noise=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
    for(let y=0;y<count;y++)for(let x=0;x<count;x++){
      const value=raster[(y*count+x)*4];
      if(value<24 || noise()>.15+value/320)continue;
      const sx=left+x*size/count, sy=top+y*size/count;
      if(sx<0 || sx>width || sy>height)continue;
      points.push([sx,sy,(noise()-.5)*width*1.5,(noise()-.2)*height*.95,noise()*2+1,Math.min(1,value/190),noise()*6.283]);
    }
    particles=points;
    lastStage=-1;
  }
  function reflow() {
    width=hero.clientWidth;height=hero.clientHeight;
    const ratio=Math.min(devicePixelRatio||1,1.75);
    if(context){dust.width=width*ratio;dust.height=height*ratio;context.setTransform(ratio,0,0,ratio,0,0)}
    fit();arrangeTracks();seedDust();lastStage=-1;request();
  }
  function disperse(amount) {
    const t=reduce.matches?0:amount;
    if(t===lastStage)return;
    lastStage=t;
    picture.style.opacity=String(1-clamp(t*2.05));
    if(!context)return;
    context.clearRect(0,0,width,height);
    if(!t||t>=1||!particles.length)return;
    const rise=Math.min(1,t*4)*(1-clamp((t-.65)/.35));
    const spread=Math.pow(t,1.1);
    context.fillStyle='#edf0fa';
    for(let i=0;i<particles.length;i++){
      const [x,y,vx,vy,r,a,phase]=particles[i];
      const xx=x+spread*vx+Math.sin(phase+5*t)*t*75;
      const yy=y+spread*vy+Math.cos(phase+6*t)*t*55;
      if(xx<0||xx>width||yy>height||yy<scrollY)continue;
      context.globalAlpha=a*rise;
      const radius=r*(1-t*.55);
      context.fillRect(xx,yy,radius,radius);
    }
    context.globalAlpha=1;
  }
  function update(){
    queued=false;
    const y=Math.max(0,scrollY);
    if(y>10 && opening)skip();
    head.classList.toggle('solid',y>34);
    const frac=clamp(y/Math.max(1,root.scrollHeight-innerHeight));
    progress.style.transform='scaleX('+frac+')';
    let next=0;
    for(let i=0;i<sections.length;i++){
      if(sections[i].getBoundingClientRect().top < innerHeight*.38)next=i;
    }
    if(frac>=.997)next=links.length-1;
    if(activeIndex!==next){
      links[activeIndex].removeAttribute('aria-current');
      links[next].setAttribute('aria-current','location');
      activeIndex=next;
    }
    disperse(clamp(y/(height*.88)));
  }
  function request(){if(!queued){queued=true;requestAnimationFrame(update)}}
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('resize',()=>{
    if(hero.clientWidth!==width)fit();
    clearTimeout(sizeTimer);sizeTimer=setTimeout(reflow,170);
  },{passive:true});
  reduce.addEventListener('change',()=>{skip();reflow()});
  if(!photo.complete)photo.addEventListener('load',reflow,{once:true});
  reflow();
  // Clipboard has a selection fallback when the browser restricts writing.
  let copyTimer;
  const copy=$('#copy-mail'), email=$('#email'), copyText=copy.querySelector('span'), status=$('#copy-status');
  copy.addEventListener('click',async()=>{
    let copied=false;
    try{await navigator.clipboard.writeText(email.textContent);copied=true}
    catch{
      const rng=document.createRange(),selection=window.getSelection();
      rng.selectNodeContents(email);selection.removeAllRanges();selection.addRange(rng);
      try{copied=document.execCommand('copy')}catch{}
      if(copied)selection.removeAllRanges();
    }
    status.textContent=copyText.textContent=copied?'Email copied':'Email selected';
    clearTimeout(copyTimer);copyTimer=setTimeout(()=>{copyText.textContent='Copy email';status.textContent=''},2300);
  });
})();
