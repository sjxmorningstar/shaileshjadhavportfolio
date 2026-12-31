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

  // A quick, interruptible version of the name reveal from the reference.
  let opening = root.classList.contains('intro');
  const splash = $('.overture');
  function skip() {
    if (!opening) return;
    opening=false;
    root.classList.remove('intro');
    splash.getAnimations?.({subtree:true}).forEach(a=>a.cancel());
    splash.remove();
    clearTimeout(window.introSafety);
  }
  for(const event of ['pointerdown','wheel','touchstart','keydown']){
    window.addEventListener(event,skip,{once:true,passive:true});
  }
  function runIntro(){
    if(!opening || scrollY>10 || reduce.matches || !splash.animate || !root.classList.contains('intro')) {skip();return}
    const easing='cubic-bezier(.22,.78,.2,1)';
    const first=$('.name'), last=$('.transformed');
    const encode=(target,text)=>[...text].map(ch=>{
      const b=document.createElement('b');b.textContent=ch;target.append(b);return b;
    });
    const name=encode(first,'SHAILESH'), title=encode(last,'PORTFOLIO');
    $('.splash i').animate([
      {opacity:0,transform:'translate(-50%,-230%) scale(.5)'},
      {opacity:1,transform:'translate(-50%,60%) scale(1)',offset:.36},
      {opacity:1,transform:'translate(-50%,-70%) scale(.85)',offset:.59},
      {opacity:0,transform:'translate(-50%,75%) scale(0)'}
    ],{duration:480,easing:'ease-out',fill:'forwards'});
    name.forEach((el,i)=>{
      const shift=(3.5-i)*.6;
      el.animate([
        {opacity:0,transform:'translate('+shift+'em,-.75em) rotate('+(i%2?36:-27)+'deg) scale(.4)'},
        {opacity:1,transform:'translate(0,.055em) rotate(-2deg)',offset:.72},
        {opacity:1,transform:'translate(0,0) rotate(0deg)'}
      ],{duration:465,delay:182+i*43,easing,fill:'both'});
      el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-.45em) rotate(-10deg) scale(.8)',filter:'blur(5px)'}],{duration:255,delay:1100+35*i,easing,fill:'forwards'});
    });
    title.forEach((el,i)=>{
      el.animate([{opacity:0,transform:'translateY(.46em) rotate(6deg)',filter:'blur(4px)'},{opacity:1,transform:'none',filter:'blur(0)'}],
      {duration:305,delay:1150+35*i,easing,fill:'both'});
    });
    const dest=headline.getBoundingClientRect(), origin=last.getBoundingClientRect();
    const dx=(dest.left+dest.width/2)-(origin.left+origin.width/2);
    const dy=(dest.top+dest.height/2)-(origin.top+origin.height/2);
    const scale=dest.height/origin.height;
    last.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'}],
      {duration:600,delay:1730,easing:'cubic-bezier(.55,0,.18,1)',fill:'forwards'});
    const finish = splash.animate([{opacity:1},{opacity:0}],{delay:2060,duration:320,fill:'forwards',easing:'ease-in-out'});
    finish.onfinish=skip;
  }
  fit();
  const ready = document.fonts ? document.fonts.load('700 90px Poster') : Promise.resolve();
  ready.then(()=>{fit();runIntro()}).catch(skip);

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
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('in');observer.unobserve(entry.target);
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
