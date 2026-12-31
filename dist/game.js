'use strict';

(() => {
  const canvas=document.getElementById('board');
  const ctx=canvas.getContext('2d');
  if(!ctx) return;
  const scoreLabel=document.getElementById('score'), livesLabel=document.getElementById('lives');
  const recordLabel=document.getElementById('best'), control=document.getElementById('start-game');
  const reset=document.getElementById('reset-game'), status=document.getElementById('game-status');
  const W=960, R=9, paddleHeight=13;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const font={
    D:['11110','10001','10001','10001','10001','10001','11110'],
    A:['01110','10001','10001','11111','10001','10001','10001'],
    T:['11111','00100','00100','00100','00100','00100','00100']
  };
  const panels=['DATA','FLOW'];
  font.F=['11111','10000','10000','11110','10000','10000','10000'];
  font.L=['10000','10000','10000','10000','10000','10000','11111'];
  font.O=['01110','10001','10001','10001','10001','10001','01110'];
  font.W=['10001','10001','10001','10101','10101','10101','01010'];
  const labels={ready:'Start game',running:'Pause',paused:'Resume',serve:'Launch ball',won:'Play again',lost:'Try again',clear:'Next level'};
  const captions={paused:'Paused',serve:'Ready?',won:'Both levels cleared!',lost:'Game over',clear:'Level cleared!'};
  let mode='ready',score=0,record=0,lives=3,level=0,bricks=[],bits=[];
  let h=480, paddleY=415, paddleW=170,x=W/2,prevFrame=0,raf=0,drag=null;
  let ball={x:0,y:0,vx:0,vy:0},keys={left:false,right:false},screenRatio=1, pointerActive=false;
  try{record=Math.max(0,Number(localStorage.getItem('sj-data-break-high-score'))||0)}catch{}
  const pad=n=>String(n).padStart(4,'0');
  const move=x0=>{x=Math.max(paddleW/2+5,Math.min(W-paddleW/2-5,x0))};
  function hud(){
    scoreLabel.textContent=pad(score);livesLabel.textContent=lives;recordLabel.textContent=pad(record);
    if(score>record){
      record=score;recordLabel.textContent=pad(record);
      try{localStorage.setItem('sj-data-break-high-score',String(record))}catch{}
    }
  }
  function transition(next){
    mode=next;
    control.textContent=labels[next];
    canvas.classList.toggle('batting',next==='running');
    status.textContent=(captions[next]|| (next==='running'?'Playing':'Ready to play'))+'. Score '+score+'. Lives '+lives+'.';
    if(mode!=='running'){cancelAnimationFrame(raf);keys.left=keys.right=false;pointerActive=false}
    hud();draw();
  }
  function build(){
    const step=29,side=(W-23*step)/2,top=h<600?45:85;
    bricks=[];
    [...panels[level]].forEach((letter,k)=>{
      font[letter].forEach((line,j)=>{
        [...line].forEach((on,i)=>{
          if(on==='1')bricks.push({x:side+(k*6+i)*step,y:top+j*step,w:step-3,h:step-3,row:j});
        });
      });
    });
  }
  function serve(){
    const speed=h>600?505:415;
    const direction=(lives%2===0?-1:1)*(level===0?1:-1);
    ball={x:x+direction*16,y:paddleY-R-2,vx:direction*speed*.39,vy:-speed*.92};
  }
  function restart(){
    x=W/2;score=0;lives=3;level=0;bits=[];build();serve();transition('ready');
  }
  function setSize(){
    const rect=canvas.getBoundingClientRect();
    if(rect.width===0)return;
    const ratio=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio);
    screenRatio=canvas.width/W;
    ctx.setTransform(screenRatio,0,0,screenRatio,0,0);
    const height=Math.round(canvas.height/screenRatio);
    if(Math.abs(height-h)>4){
      if(mode==='running')transition('paused');
      const oldH=h;
      h=height;paddleY=h-(h<600?57:105);paddleW=h<600?168:236;
      for(const block of bricks)block.y+=(h<600?45:85)-(oldH<600?45:85);
      move(x);
      if(mode!=='paused'||ball.y>paddleY-R||ball.y<270)serve();
    }
    draw();
  }
  function roundRect(left,top,w,height,r,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(left,top,w,height,r);ctx.fill();
  }
  function draw(){
    ctx.clearRect(0,0,W,h);
    const tones=['#ffffff','#fcfcff','#f1f1fc','#e9e8ee','#d8d9e4','#bcbecc','#a5aabb'];
    for(const b of bricks)roundRect(b.x,b.y,b.w,b.h,2,tones[b.row]);
    for(const particle of bits){
      ctx.globalAlpha=Math.min(1,particle.life*4);
      ctx.fillStyle=particle.orange?'#ff6545':'#f8f8fb';
      ctx.fillRect(particle.x,particle.y,particle.size,particle.size);
    }
    ctx.globalAlpha=1;
    ctx.shadowBlur=18*screenRatio;ctx.shadowColor='#ff462fa8';
    roundRect(x-paddleW/2,paddleY,paddleW,paddleHeight,6.5,'#ff4b32');
    ctx.beginPath();ctx.arc(ball.x,ball.y,R,0,Math.PI*2);
    ctx.fillStyle='#ff7358';ctx.fill();ctx.shadowBlur=0;
    if(captions[mode]){
      const size=h>600?40:27;
      ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='bold '+size+'px Inter, sans-serif';
      ctx.fillText(captions[mode],W/2,paddleY-(h<600?72:140));
    }
  }
  function toggle(){
    if(mode==='running'){transition('paused');return}
    if(mode==='won'||mode==='lost') restart();
    if(mode==='clear'){level++;bits=[];x=W/2;build();serve()}
    transition('running');prevFrame=0;
    raf=requestAnimationFrame(frame);
  }
  function particles(b){
    if(reduced.matches)return;
    for(let j=0;j<10;j++){
      bits.push({x:b.x+b.w*.5,y:b.y+b.h*.5,vx:(Math.random()-.5)*240,vy:(Math.random()-.5)*240,life:.25+Math.random()*.18,size:2+Math.random()*5,orange:Math.random()<.3});
    }
  }
  function step(dt){
    if(keys.left!==keys.right)move(x+(keys.right?1:-1)*dt*730);
    const b=ball,oldX=b.x,oldY=b.y;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.x<R){b.x=R;b.vx=Math.abs(b.vx)}
    if(b.x>W-R){b.x=W-R;b.vx=-Math.abs(b.vx)}
    if(b.y<R){b.y=R;b.vy=Math.abs(b.vy)}
    if(b.vy>0 && oldY+R<=paddleY && b.y+R>=paddleY && Math.abs(b.x-x)<paddleW/2+R){
      b.y=paddleY-R;
      const offset=Math.max(-1,Math.min(1,(b.x-x)/(paddleW/2)));
      const angle=(Math.abs(offset)<.08?.08:offset)*1.1;
      const velocity=Math.min(h>600?750:600,Math.hypot(b.vx,b.vy)*1.008);
      b.vx=velocity*Math.sin(angle);b.vy=-velocity*Math.cos(angle);
    }
    if(b.y-R>h){
      lives--;bits=[];x=W/2;serve();transition(lives?'serve':'lost');return;
    }
    for(let i=0;i<bricks.length;i++){
      const block=bricks[i];
      const dx=b.x-Math.max(block.x,Math.min(b.x,block.x+block.w));
      const dy=b.y-Math.max(block.y,Math.min(b.y,block.y+block.h));
      if(dx*dx+dy*dy>R*R)continue;
      const crossedSide=(oldX+R<=block.x||oldX-R>=block.x+block.w);
      const crossedTop=(oldY+R<=block.y||oldY-R>=block.y+block.h);
      if((crossedSide&&!crossedTop)||(!crossedTop&&Math.abs(dx)>Math.abs(dy)))b.vx=-b.vx;
      else b.vy=-b.vy;
      b.x=oldX;b.y=oldY;
      bricks.splice(i,1);score+=10;particles(block);hud();
      if(!bricks.length){transition(level===panels.length-1?'won':'clear');return}
      break;
    }
    for(let i=bits.length-1;i>=0;i--){
      const bit=bits[i];bit.x+=bit.vx*dt;bit.vy+=420*dt;bit.y+=bit.vy*dt;bit.life-=dt;
      if(bit.life<0)bits.splice(i,1);
    }
  }
  function frame(now){
    if(mode!=='running')return;
    const dt=prevFrame?Math.min((now-prevFrame)/1000,.055):0;
    prevFrame=now;
    const count=Math.max(1,Math.ceil(dt*160));
    for(let i=0;i<count&&mode==='running';i++)step(dt/count);
    draw();
    if(mode==='running')raf=requestAnimationFrame(frame);
  }
  function usePointer(e){
    const box=canvas.getBoundingClientRect();
    move((e.clientX-box.left)/box.width*W);
    if(mode==='ready'||mode==='serve'){serve();draw()}
  }
  canvas.addEventListener('pointerdown',e=>{
    drag=e.pointerId;pointerActive=true;canvas.setPointerCapture(drag);
    canvas.focus({preventScroll:true});
    if(mode==='ready'||mode==='serve'){usePointer(e);toggle()}
    else if(mode==='running')usePointer(e);
    else toggle();
  });
  canvas.addEventListener('pointermove',e=>{
    if((pointerActive&&e.pointerId===drag)||e.pointerType==='mouse')usePointer(e);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{pointerActive=false;drag=null});
  control.addEventListener('click',()=>{toggle();if(mode==='running')canvas.focus({preventScroll:true})});
  reset.addEventListener('click',restart);
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.target===canvas&&(e.key===' '||e.key==='Enter')){e.preventDefault();if(!e.repeat)toggle();return}
    if(mode!=='running')return;
    if(e.key==='Escape'){transition('paused');return}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();keys[e.key==='ArrowLeft'?'left':'right']=true;
    }
  });
  document.addEventListener('keyup',e=>{
    if(e.key==='ArrowLeft')keys.left=false;
    if(e.key==='ArrowRight')keys.right=false;
  });
  const pause=()=>{if(mode==='running')transition('paused')};
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  if(window.IntersectionObserver)new IntersectionObserver(([entry])=>{if(entry.intersectionRatio<.48)pause()},{threshold:[0,.48]}).observe(canvas);
  if(window.ResizeObserver)new ResizeObserver(setSize).observe(canvas);
  else window.addEventListener('resize',setSize);
  setSize();restart();
})();
