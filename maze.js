(function(){
  'use strict';
  const el=id=>document.getElementById(id), cv=el('bounce-canvas'), ctx=cv.getContext('2d'), engine=window.arcadeEngine;
  const levels=[
    [[0,290,155],[208,265,105,'s'],[365,290,125,'c'],[543,245,105,'s'],[705,275,120,'f'],[883,250,105,'m'],[1045,290,175]],
    [[0,290,140],[192,250,90,'c'],[340,280,95,'s'],[490,230,90,'f'],[638,265,105,'d'],[800,230,90,'m'],[948,280,95,'c'],[1100,250,155]],
    [[0,290,130],[187,270,80,'f'],[322,235,85,'s'],[465,280,80,'c'],[602,250,90,'m'],[749,215,90,'s'],[895,260,95,'d'],[1047,290,160]],
    [[0,290,125],[180,250,75,'s'],[310,285,80,'f'],[446,240,75,'c'],[575,205,80,'s'],[710,250,80,'m'],[846,280,85,'c'],[985,235,85,'f'],[1125,290,150]],
    [[0,290,120],[173,255,75,'d'],[304,225,80,'f'],[440,265,75,'s'],[572,230,75,'m'],[702,270,75,'c'],[832,225,80,'s'],[965,255,80,'f'],[1100,290,155]],
    [[0,290,120],[175,270,70,'c'],[300,230,70,'s'],[425,265,70,'f'],[550,225,75,'m'],[680,260,75,'d'],[812,220,75,'c'],[945,255,80,'s'],[1080,290,155]],
    [[0,290,115],[170,250,70,'f'],[295,280,70,'s'],[420,235,70,'c'],[545,200,70,'s'],[670,245,70,'m'],[795,275,70,'d'],[920,230,70,'f'],[1045,260,75,'c'],[1175,290,150]],
    [[0,290,115],[168,250,65,'s'],[288,285,70,'f'],[413,245,65,'c'],[533,205,70,'m'],[658,245,65,'s'],[778,275,65,'d'],[898,230,65,'f'],[1018,260,70,'c'],[1143,220,70,'s'],[1268,290,155]]
  ];
  const themes=[['#132443','#395c85','#58b5c9'],['#271b49','#704b91','#bc83e5'],['#173b3b','#34776c','#72d5ab'],['#44233a','#9b5264','#ffac82']];
  let unlocked=1;
  try{unlocked=Math.max(1,Math.min(levels.length,Number(ld('bounce_unlocked',1))||1));}catch(e){}
  let current=1, attempts=0, world=[], ball, camera=0, tick=0, phase='', phaseTicks=0, stars=[], collected=0;
  let held={left:false,right:false}, touchHeld={left:false,right:false}, pulse='', pulseTicks=0, jumpBuffer=0, coyote=0;
  const R=10, speed=3.7, gravity=.48, jump=-10.1;
  function options(){
    const s=el('bounce-level'), prior=Number(s.value)||current;
    s.replaceChildren();
    for(let n=1;n<=unlocked;n++)s.add(new Option('Level '+n,String(n)));
    s.value=String(Math.min(prior,unlocked));
  }
  function resetWorld(n){
    current=n;world=levels[n-1].map(([x,y,w,type])=>({x,y,w,type,trigger:-1,stood:-1,blockY:0,blockV:0}));
    ball={x:35,y:270,vx:0,vy:0,ground:false};camera=0;tick=0;phase='';phaseTicks=0;coyote=0;jumpBuffer=0;
    pulse='';pulseTicks=0;held={left:false,right:false};touchHeld={left:false,right:false};
    stars=world.slice(1,-1).filter((_,i)=>i%2===0).map(p=>({x:p.x+p.w*.5,y:p.y-42,taken:false}));
    collected=0;el('bounce-score').textContent=n;el('bounce-lives').textContent=attempts;
    el('bounce-msg').textContent='Reach the green door · Stars 0/'+stars.length;
    el('bounce-level').value=String(n);
  }
  function input(d){
    if(phase)return;
    if(d==='left'||d==='right'){pulse=d;pulseTicks=5;}
    if(d==='up'||d==='drop')jumpBuffer=6;
  }
  function die(){
    if(phase)return;
    window.GameAudio?.cue('hit');
    attempts++;el('bounce-lives').textContent=attempts;phase='dead';phaseTicks=42;
    el('bounce-msg').textContent='Try again';
  }
  function hit(x,y,w,h){
    const dx=ball.x-Math.max(x,Math.min(ball.x,x+w)),dy=ball.y-Math.max(y,Math.min(ball.y,y+h));
    return dx*dx+dy*dy<R*R;
  }
  function spikeX(p){return p.type==='d'?p.x+p.w-22:p.x+p.w*.52;}
  function sawX(p){return p.x+p.w*.5+Math.sin(tick*.055)*Math.max(0,p.w*.5-17);}
  function step(){
    tick++;
    if(phase){
      if(--phaseTicks<=0){
        if(phase==='dead')resetWorld(current);
        else if(phase==='clear'){
          if(current===levels.length){engine.endArcade('All levels cleared!');return;}
          resetWorld(current+1);
        }
      }return;
    }
    const left=held.left||touchHeld.left||(pulseTicks>0&&pulse==='left');
    const right=held.right||touchHeld.right||(pulseTicks>0&&pulse==='right');
    if(pulseTicks>0)pulseTicks--;
    const axis=(right?1:0)-(left?1:0);
    ball.vx=axis?Math.max(-speed,Math.min(speed,ball.vx+axis*.65)):ball.vx*.76;
    if(ball.ground)coyote=5;else if(coyote>0)coyote--;
    if(jumpBuffer>0){
      if(coyote>0){ball.vy=jump;ball.ground=false;coyote=0;jumpBuffer=0;}
      else jumpBuffer--;
    }
    ball.vy=Math.min(11,ball.vy+gravity);
    const oldBottom=ball.y+R;
    ball.x=Math.max(R,ball.x+ball.vx);ball.y+=ball.vy;ball.ground=false;
    world.forEach(p=>{
      const gone=p.type==='c'&&p.stood>=0&&tick-p.stood>30&&tick-p.stood<105;
      if(!gone&&ball.vy>=0&&oldBottom<=p.y+2&&ball.y+R>=p.y&&ball.x+R*.65>p.x&&ball.x-R*.65<p.x+p.w){
        ball.y=p.y-R;ball.vy=0;ball.ground=true;
        if(p.type==='c'&&p.stood<0)p.stood=tick;
      }
      if(p.type==='c'&&p.stood>=0&&tick-p.stood>=105)p.stood=-1;
      if(['s','f','d'].includes(p.type)&&p.trigger<0&&Math.abs(ball.x-spikeX(p))<85){
        p.trigger=tick;p.blockY=0;p.blockV=0;
      }
      if((p.type==='s'||p.type==='d')&&p.trigger>=0&&tick-p.trigger>14&&hit(spikeX(p)-13,p.y-13,26,13))die();
      if(p.type==='f'&&p.trigger>=0){
        p.blockV+=.7;p.blockY=Math.min(p.y-27,p.blockY+p.blockV);
        if(hit(spikeX(p)-13,p.blockY,26,26))die();
      }
      if(p.type==='m'&&Math.hypot(ball.x-sawX(p),ball.y-(p.y-12))<R+10)die();
    });
    stars.forEach(s=>{if(!s.taken&&Math.hypot(ball.x-s.x,ball.y-s.y)<19){s.taken=true;collected++;window.GameAudio?.cue('eat');
      el('bounce-msg').textContent='Stars '+collected+'/'+stars.length;}});
    if(ball.y>cv.height+55)die();
    const last=world[world.length-1];
    if(!phase&&Math.abs(ball.x-(last.x+last.w-27))<20&&Math.abs(ball.y-(last.y-22))<34){
      phase='clear';phaseTicks=65;window.GameAudio?.cue('win');
      unlocked=Math.max(unlocked,Math.min(levels.length,current+1));
      sv('bounce_unlocked',unlocked);options();
      el('bounce-msg').textContent='Level clear!';
    }
    camera=Math.max(0,Math.min(last.x+last.w-cv.width,ball.x-190));
  }
  function star(x,y,r){
    ctx.beginPath();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.45:r;
      const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
      if(!i)ctx.moveTo(px,py);else ctx.lineTo(px,py);
    }ctx.closePath();ctx.fillStyle='#ffdf69';ctx.fill();
  }
  function door(x,y,fake){
    ctx.fillStyle=fake?'#a44760':'#39bd85';ctx.fillRect(x-14,y-43,28,43);
    ctx.strokeStyle=fake?'#ff9cb1':'#b0ffcf';ctx.lineWidth=3;ctx.strokeRect(x-14,y-43,28,43);
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x+7,y-20,2.5,0,Math.PI*2);ctx.fill();
  }
  function draw(msg){
    const [sky,far,accent]=themes[(current-1)%themes.length], g=ctx.createLinearGradient(0,0,0,340);
    g.addColorStop(0,sky);g.addColorStop(1,far);ctx.fillStyle=g;ctx.fillRect(0,0,600,340);
    ctx.fillStyle=far;ctx.globalAlpha=.55;
    for(let i=-1;i<12;i++){
      const x=i*85-(camera*.28%85), h=45+((i+20)*37%85);
      ctx.fillRect(x,300-h,55,h+40);
    }
    ctx.globalAlpha=1;ctx.save();ctx.translate(-camera,0);
    world.forEach(p=>{
      const gone=p.type==='c'&&p.stood>=0&&tick-p.stood>30&&tick-p.stood<105;
      if(!gone){
        ctx.fillStyle='#1b2940';ctx.fillRect(p.x,p.y,p.w,340-p.y+35);
        ctx.fillStyle=p.type==='c'?'#ebae62':accent;ctx.fillRect(p.x,p.y,p.w,5);
        ctx.strokeStyle='#ffffff20';ctx.lineWidth=1;
        for(let x=p.x+12;x<p.x+p.w;x+=20){ctx.beginPath();ctx.moveTo(x,p.y+8);ctx.lineTo(x,p.y+38);ctx.stroke();}
        if(p.type==='c'){ctx.strokeStyle='#ffc979';ctx.beginPath();ctx.moveTo(p.x+15,p.y+5);ctx.lineTo(p.x+24,p.y+16);ctx.lineTo(p.x+19,p.y+26);ctx.stroke();}
      }
      if(p.type==='d')door(spikeX(p),p.y,true);
      if(p.type==='s'||p.type==='d'){
        const sx=spikeX(p), amount=p.trigger<0?0:Math.min(1,Math.max(0,(tick-p.trigger-8)/6));
        if(p.trigger>=0&&!amount){ctx.fillStyle='#ff6a66';ctx.fillRect(sx-14,p.y-3,28,3);}
        if(amount){ctx.fillStyle='#ff6878';ctx.beginPath();ctx.moveTo(sx-15,p.y);ctx.lineTo(sx-7,p.y-16*amount);
          ctx.lineTo(sx,p.y-4*amount);ctx.lineTo(sx+7,p.y-16*amount);ctx.lineTo(sx+15,p.y);ctx.fill();}
      }
      if(p.type==='f'){
        const x=spikeX(p)-13,y=p.blockY;
        ctx.fillStyle='#e47e63';ctx.fillRect(x,y,26,26);ctx.strokeStyle='#ffbf8c';ctx.strokeRect(x+3,y+3,20,20);
      }
      if(p.type==='m'){
        const x=sawX(p),y=p.y-12;ctx.save();ctx.translate(x,y);ctx.rotate(tick*.16);
        ctx.fillStyle='#dce8f4';ctx.beginPath();
        for(let i=0;i<24;i++){const a=i*Math.PI/12,r=i%2?9:13;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
        ctx.closePath();ctx.fill();ctx.fillStyle='#52677e';ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();ctx.restore();
      }
    });
    const last=world[world.length-1];door(last.x+last.w-27,last.y,false);
    stars.forEach(s=>{if(!s.taken)star(s.x,s.y+Math.sin(tick*.07)*3,8);});
    const shine=ctx.createRadialGradient(ball.x-4,ball.y-5,1,ball.x,ball.y,R);
    shine.addColorStop(0,'#fff');shine.addColorStop(.4,'#8ce8ff');shine.addColorStop(1,'#1686e5');
    ctx.fillStyle=shine;ctx.beginPath();ctx.arc(ball.x,ball.y,R,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#18345c';ctx.beginPath();ctx.arc(ball.x+(ball.vx<0?-4:4),ball.y-2,2,0,Math.PI*2);ctx.fill();
    ctx.restore();
    if(msg||phase){
      ctx.fillStyle='#10182bce';ctx.fillRect(0,135,600,70);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 24px sans-serif';
      ctx.fillText(msg||(phase==='dead'?'Try again':'Level clear!'),300,178);
    }
  }
  window.bounceStart=function(){
    attempts=0;resetWorld(Number(el('bounce-level').value)||1);
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    engine.startArcade('bounce',step,input,draw,16);
  };
  el('bounce-restart').onclick=window.bounceStart;
  document.addEventListener('keydown',e=>{
    if(engine.getActive()?.name!=='bounce'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    if(e.key==='ArrowLeft')held.left=true;
    if(e.key==='ArrowRight')held.right=true;
    if(e.repeat&&(e.key==='ArrowUp'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  document.addEventListener('keyup',e=>{
    if(e.key==='ArrowLeft')held.left=false;if(e.key==='ArrowRight')held.right=false;
  });
  window.addEventListener('blur',()=>{held={left:false,right:false};touchHeld={left:false,right:false};});
  document.querySelectorAll('[data-game="bounce"] button').forEach(b=>{
    const d=b.dataset.dir;if(d!=='left'&&d!=='right')return;
    b.addEventListener('pointerdown',e=>{touchHeld[d]=true;b.setPointerCapture(e.pointerId);});
    ['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>{touchHeld[d]=false;}));
  });
  options();resetWorld(1);draw();
})();
