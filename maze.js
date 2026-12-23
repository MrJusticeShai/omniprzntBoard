(function(){
  'use strict';
  const el=id=>document.getElementById(id), cv=el('bounce-canvas'), ctx=cv.getContext('2d'), engine=window.arcadeEngine;
  const cell=48;
  // Each route has its own silhouette and a deliberate increase in hazards.
  // Platforms are [start cell, top pixel, number of cells, rubber?]. Hazards
  // are [start cell, support surface top], so they always rest on a real ledge.
  const layouts=[
    {name:'Warm-up tunnel',width:40,platforms:[[8,288,5],[25,240,4],[32,288,4]],spikes:[[16,384],[17,384]],posts:[[29,384]],rings:[[5,350],[13,350],[24,212]],checkpoints:[[24,384]]},
    {name:'Broken steps',width:44,platforms:[[7,288,4],[17,240,4],[27,192,4],[36,240,5]],spikes:[[13,384],[21,384],[32,384],[29,192]],posts:[[24,384]],rings:[[5,350],[16,262],[26,212],[39,212]],checkpoints:[[24,384],[37,240]]},
    {name:'Spring route',width:47,platforms:[[8,288,4],[17,240,5,true],[27,192,4],[36,240,5,true],[42,288,3]],spikes:[[13,384],[24,384],[34,384],[40,384],[30,192]],posts:[[21,240],[38,240]],rings:[[5,350],[16,212],[25,164],[35,212],[43,260]],checkpoints:[[23,384],[37,240]]},
    {name:'High ledges',width:50,platforms:[[6,288,5],[15,240,4],[23,192,5],[33,240,4],[41,192,5]],spikes:[[12,384],[20,384],[29,384],[38,384],[46,384],[25,192]],posts:[[18,240],[36,240]],rings:[[5,350],[14,212],[23,164],[32,212],[42,164]],checkpoints:[[24,384],[43,192]]},
    {name:'Bounce climb',width:54,platforms:[[7,288,4],[14,240,4,true],[22,192,4],[30,144,4,true],[38,192,4],[46,240,5,true]],spikes:[[12,384],[19,384],[27,384],[35,384],[43,384],[50,384],[25,192]],posts:[[17,240],[33,144],[47,240]],rings:[[5,350],[14,212],[22,164],[30,116],[39,164],[48,212]],checkpoints:[[26,384],[48,240]]},
    {name:'Zigzag towers',width:58,platforms:[[7,240,5],[15,192,4],[22,144,5,true],[30,192,4],[37,240,5],[45,144,5,true],[52,192,4]],spikes:[[12,384],[19,384],[27,384],[34,384],[42,384],[50,384],[25,144],[47,144]],posts:[[17,192],[32,192],[39,240]],rings:[[5,350],[12,212],[21,116],[29,164],[38,212],[47,116],[54,164]],checkpoints:[[28,384],[46,144]]},
    {name:'Furnace run',width:62,platforms:[[6,288,4],[13,240,4],[20,192,4],[27,144,4,true],[34,192,4],[41,240,4],[48,192,4,true],[55,240,4]],spikes:[[11,384],[18,384],[25,384],[32,384],[39,384],[46,384],[53,384],[59,384],[29,144],[50,192]],posts:[[15,240],[23,192],[37,192],[43,240],[57,240]],rings:[[5,350],[12,212],[19,164],[27,116],[35,164],[43,212],[50,164],[58,212]],checkpoints:[[30,384],[50,192]]},
    {name:'Final gauntlet',width:66,platforms:[[7,288,4],[13,240,4,true],[19,192,4],[25,144,4,true],[31,192,4],[37,240,4],[43,192,4,true],[49,144,4],[55,192,4,true],[61,240,3]],spikes:[[11,384],[17,384],[23,384],[29,384],[35,384],[41,384],[47,384],[53,384],[59,384],[26,144],[45,192],[57,192]],posts:[[15,240],[21,192],[33,192],[39,240],[51,144],[63,240]],rings:[[5,350],[11,212],[18,164],[24,116],[31,164],[37,212],[44,164],[50,116],[56,164],[63,212]],checkpoints:[[32,384],[50,144]]}
  ];
  function makeLevel(spec){
    const platforms=[{x:0,y:48,w:spec.width*cell,h:cell},{x:0,y:384,w:spec.width*cell,h:cell}];
    spec.platforms.forEach(([col,y,count,rubber])=>platforms.push({x:col*cell,y,w:count*cell,h:cell,rubber:!!rubber}));
    const spikes=spec.spikes.map(([col,surface])=>({x:col*cell,y:surface-cell}));
    const posts=spec.posts.map(([col,surface])=>({x:col*cell,y:surface-cell}));
    const rings=spec.rings.map(([col,y])=>({x:(col+.5)*cell,y,taken:false}));
    const checkpoints=spec.checkpoints.map(([col,surface])=>({x:(col+.5)*cell,y:surface-30,taken:false}));
    return {name:spec.name,length:spec.width*cell,platforms,spikes,posts,rings,checkpoints,
      spawn:{x:cell*1.5,y:cell*7.3},finish:{x:(spec.width-2)*cell,y:336,w:cell,h:48}};
  }
  const levels=layouts.map(makeLevel);
  const themes=[['#73ddf2','#a6f3f7'],['#89d3ff','#e6f8ff'],['#a0e8dd','#e5fff1'],['#80d8f1','#d4f8ff']];
  let unlocked=levels.length,current=1,world,ball,camera=0,tick=0,phase='',phaseTicks=0,lives=3,ringCount=0,score=0,held={left:false,right:false},touchHeld={left:false,right:false},terrainCanvas=null;
  function options(){const s=el('bounce-level'),prior=Number(s.value)||current;s.replaceChildren();levels.forEach((level,i)=>s.add(new Option((i+1)+' · '+level.name,String(i+1))));s.value=String(Math.min(prior,levels.length));}
  function resetWorld(n,keepLives){
    current=n;const data=levels[n-1];
    world={...data,platforms:data.platforms.map(p=>({...p})),spikes:data.spikes.map(p=>({...p})),posts:data.posts.map(p=>({...p})),rings:data.rings.map(p=>({...p,taken:false})),checkpoints:data.checkpoints.map(p=>({...p,taken:false})),checkpoint:0,finish:{...data.finish}};
    ball={...world.spawn,vx:0,vy:0,onGround:false,jumpReady:true,jumpBuffer:0};camera=0;tick=0;phase='';phaseTicks=0;held={left:false,right:false};touchHeld={left:false,right:false};ringCount=0;if(!keepLives)lives=3;
    syncHud();el('bounce-level').value=String(n);buildTerrain();
  }
  function syncHud(){el('bounce-score').textContent=String(current);el('bounce-lives').textContent=String(lives);el('bounce-ring-count').textContent=String(ringCount);el('bounce-msg').textContent=phase==='clear'?'Level clear!':phase==='dead'?'Try again':ringCount+'/'+world.rings.length+' rings';}
  function input(d){if(phase)return;if(d==='left'||d==='right'){touchHeld[d]=true;setTimeout(()=>{touchHeld[d]=false;},115);}if(d==='up'||d==='drop'){ball.jumpBuffer=7;window.GameAudio?.cue('jump');}}
  function die(){
    if(phase)return;window.GameAudio?.cue('hit');lives--;
    if(lives<=0){phase='gameover';phaseTicks=1;syncHud();engine.endArcade('Out of lives · Restart the level');return;}
    const cp=world.checkpoints[world.checkpoint-1]||world.spawn;ball={x:cp.x,y:cp.y-8,vx:0,vy:0,onGround:false,jumpReady:true,jumpBuffer:0};syncHud();
  }
  function tile(x,y,w,h,rubber,target=ctx){
    const size=48;
    for(let yy=y;yy<y+h;yy+=size)for(let xx=x;xx<x+w;xx+=size){
      const ww=Math.min(size,w-(xx-x)),hh=Math.min(size,h-(yy-y));
      target.fillStyle=rubber?(((Math.floor(xx/size)+Math.floor(yy/size))%2)?'#287fc0':'#1767a8'):(((Math.floor(xx/size)+Math.floor(yy/size))%2)?'#e3330c':'#cf2e0a');
      target.fillRect(xx,yy,ww,hh);target.strokeStyle=rubber?'#164978':'#7b1707';target.lineWidth=3;target.strokeRect(xx+1.5,yy+1.5,ww-3,hh-3);
      target.fillStyle=rubber?'#6be4ff':'#ff6426';target.globalAlpha=.34;target.fillRect(xx+4,yy+4,Math.max(0,ww-8),4);target.globalAlpha=1;
    }
  }
  function buildTerrain(){
    terrainCanvas=document.createElement('canvas');terrainCanvas.width=world.length;terrainCanvas.height=cv.height;
    const terrain=terrainCanvas.getContext('2d');
    world.platforms.forEach(p=>tile(p.x,p.y,p.w,p.h,p.rubber,terrain));
    world.spikes.forEach(s=>{terrain.fillStyle='#70251a';for(let x=s.x;x<s.x+cell;x+=16){terrain.beginPath();terrain.moveTo(x,s.y+cell);terrain.lineTo(x+8,s.y+20);terrain.lineTo(x+16,s.y+cell);terrain.fill();}terrain.fillStyle='#ffcf53';terrain.fillRect(s.x,s.y+cell-4,cell,4);});
    world.posts.forEach(p=>{const x=p.x,y=p.y;terrain.fillStyle='#21150f';terrain.fillRect(x+4,y+cell-8,cell-8,8);terrain.fillStyle='#4a1b0e';terrain.fillRect(x+10,y+7,cell-20,cell-14);const g=terrain.createLinearGradient(x+11,0,x+cell-10,0);g.addColorStop(0,'#781b09');g.addColorStop(.32,'#ef4c0d');g.addColorStop(.72,'#d12b08');g.addColorStop(1,'#701509');terrain.fillStyle=g;terrain.fillRect(x+12,y+8,cell-24,cell-17);terrain.fillStyle='#ffb51f';terrain.fillRect(x+13,y+5,cell-26,8);terrain.fillStyle='#ffe77b';terrain.fillRect(x+17,y+5,5,7);});
  }
  function overlapsY(y,r,p){return y+r>p.y&&y-r<p.y+p.h;}
  function step(){
    tick++;if(phase==='clear'){if(--phaseTicks<=0){if(current>=levels.length){engine.endArcade('Every level complete!');return;}resetWorld(current+1,true);}return;}if(phase==='gameover')return;
    if(ball.jumpBuffer>0&&ball.jumpReady&&ball.onGround){ball.vy=-15.5;ball.jumpReady=false;ball.jumpBuffer=0;}
    if(ball.jumpBuffer>0)ball.jumpBuffer--;
    const left=held.left||touchHeld.left,right=held.right||touchHeld.right,axis=(right?1:0)-(left?1:0);
    ball.vx=Math.max(-7.2,Math.min(7.2,ball.vx+axis*.9));if(!axis)ball.vx*=.94;
    ball.vy=Math.min(10,ball.vy+.67);
    const r=14,oldX=ball.x,oldY=ball.y,dx=ball.vx,dy=ball.vy;
    // Resolve side walls separately so the ball can roll off ledges cleanly.
    ball.x+=dx;
    const closedDoor=ringCount<world.rings.length?world.finish:null;
    const blocks=closedDoor?world.platforms.concat([closedDoor]):world.platforms;
    for(const p of blocks){
      if(!overlapsY(oldY,r,p))continue;
      if(dx>0&&oldX+r<=p.x&&ball.x+r>p.x){ball.x=p.x-r;ball.vx=0;}
      else if(dx<0&&oldX-r>=p.x+p.w&&ball.x-r<p.x+p.w){ball.x=p.x+p.w+r;ball.vx=0;}
    }
    ball.y+=ball.vy;ball.onGround=false;
    for(const p of blocks){
      const overlapsX=ball.x+r>p.x&&ball.x-r<p.x+p.w;
      if(overlapsX&&dy>=0&&oldY+r<=p.y&&ball.y+r>=p.y){ball.y=p.y-r;if(p.rubber){ball.vy=-17;ball.jumpReady=false;}else{ball.vy=0;ball.jumpReady=true;}ball.onGround=true;}
      else if(overlapsX&&dy<0&&oldY-r>=p.y+p.h&&ball.y-r<=p.y+p.h){ball.y=p.y+p.h+r;ball.vy=0;}
    }
    if(ball.x<r){ball.x=r;ball.vx=0;}if(ball.x>world.length-r){ball.x=world.length-r;ball.vx=0;}
    for(const s of world.spikes){if(ball.x+r>s.x+5&&ball.x-r<s.x+cell-5&&ball.y+r>s.y+17&&ball.y-r<s.y+cell){die();return;}}
    for(const p of world.posts){if(ball.x+r>p.x+7&&ball.x-r<p.x+cell-7&&ball.y+r>p.y+5&&ball.y-r<p.y+cell){die();return;}}
    world.rings.forEach(ring=>{if(!ring.taken&&Math.hypot(ball.x-ring.x,ball.y-ring.y)<35){ring.taken=true;ringCount++;score+=100;window.GameAudio?.cue('eat');syncHud();}});
    world.checkpoints.forEach((cp,i)=>{if(!cp.taken&&Math.hypot(ball.x-cp.x,ball.y-cp.y)<30){cp.taken=true;world.checkpoint=i+1;window.GameAudio?.cue('power');}});
    if(ball.y>cv.height+40){die();return;}
    const door=world.finish,doorOpen=ringCount===world.rings.length;
    if(doorOpen&&ball.x+r>door.x&&ball.x-r<door.x+door.w&&ball.y+r>door.y&&ball.y-r<door.y+door.h){phase='clear';phaseTicks=70;score+=500;unlocked=Math.max(unlocked,Math.min(levels.length,current+1));sv('bounce_unlocked',unlocked);options();window.GameAudio?.cue('win');syncHud();}
    camera=Math.max(0,Math.min(world.length-cv.width,ball.x-cv.width*.34));
  }
  function ring(x,y){ctx.save();ctx.translate(x,y);ctx.scale(.58,1);ctx.strokeStyle='#7f4a00';ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#ffd21f';ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#fff17a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(-2,0,17,-1.7,1.6);ctx.stroke();ctx.restore();}
  function draw(msg){
    const [top,bottom]=themes[(current-1)%themes.length],sky=ctx.createLinearGradient(0,0,0,cv.height);sky.addColorStop(0,top);sky.addColorStop(1,bottom);ctx.fillStyle=sky;ctx.fillRect(0,0,cv.width,cv.height);
    ctx.save();ctx.translate(-camera,0);const viewLeft=camera-cell,viewRight=camera+cv.width+cell;
    const farLeft=Math.floor(camera*.18/210)-1,farRight=Math.ceil((camera*.18+cv.width)/210)+1;
    for(let i=farLeft;i<=farRight;i++){const x=i*210-camera*.18;ctx.fillStyle='#ffffff22';ctx.beginPath();ctx.ellipse(x+65,145+((i%3+3)%3)*33,90,18,0,0,Math.PI*2);ctx.fill();}
    if(terrainCanvas)ctx.drawImage(terrainCanvas,camera,0,cv.width,cv.height,camera,0,cv.width,cv.height);
    world.checkpoints.forEach(cp=>{if(cp.x<viewLeft||cp.x>viewRight)return;const x=cp.x,y=cp.y;ctx.fillStyle=cp.taken?'#8fffd3':'#ffd451';ctx.strokeStyle=cp.taken?'#1c8f68':'#845400';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-14);ctx.lineTo(x+10,y-5);ctx.lineTo(x,y+14);ctx.lineTo(x-10,y-5);ctx.closePath();ctx.fill();ctx.stroke();});
    world.rings.forEach(r=>{if(!r.taken&&r.x>=viewLeft-25&&r.x<=viewRight+25)ring(r.x,r.y+Math.sin(tick*.07+r.x)*3);});
    const door=world.finish,doorOpen=ringCount===world.rings.length;ctx.fillStyle=doorOpen?'#1c8f52':'#625454';ctx.fillRect(door.x+4,door.y+2,door.w-8,door.h-2);ctx.strokeStyle=doorOpen?'#c5ffd9':'#d0b7a8';ctx.lineWidth=4;ctx.strokeRect(door.x+4,door.y+2,door.w-8,door.h-2);ctx.fillStyle='#fff';ctx.font='bold 13px system-ui';ctx.fillText(doorOpen?'GO':'LOCK',door.x+6,door.y+29);
    const grad=ctx.createRadialGradient(ball.x-5,ball.y-6,2,ball.x,ball.y,15);grad.addColorStop(0,'#fff6cc');grad.addColorStop(.25,'#ff5c44');grad.addColorStop(1,'#a81008');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(ball.x,ball.y,14,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#85130a';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#ffffffaa';ctx.beginPath();ctx.arc(ball.x-5,ball.y-6,3,0,Math.PI*2);ctx.fill();ctx.restore();
    tile(0,0,cv.width,48,false);ctx.fillStyle='#fff';ctx.font='bold 24px system-ui';ctx.textAlign='left';ctx.fillText('● ×'+lives,18,33);ring(158,24);ctx.fillText('×'+ringCount+' / '+world.rings.length,180,33);ctx.textAlign='right';ctx.fillText(String(score).padStart(6,'0'),cv.width-78,33);ctx.fillStyle='#fff';ctx.fillRect(cv.width-44,12,9,25);ctx.fillRect(cv.width-27,12,9,25);ctx.textAlign='left';
    if(msg||phase){ctx.fillStyle='#17131ccc';ctx.fillRect(0,cv.height*.41,cv.width,74);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 25px system-ui';ctx.fillText(msg||(phase==='clear'?'LEVEL CLEAR!':'GAME OVER'),cv.width/2,cv.height*.41+45);}
  }
  let canvasVisible=true;
  window.bounceStart=function(){score=0;resetWorld(Number(el('bounce-level').value)||1,false);if(document.activeElement instanceof HTMLElement)document.activeElement.blur();engine.startArcade('bounce',step,input,draw,20,{isolated:true,pauseWhenHidden:true});engine.suspendArcade('bounce','canvas-offscreen',!canvasVisible);};
  window.bouncePause=function(){const paused=engine.pauseArcade('bounce');if(paused!==false)el('bounce-pause').textContent=paused?'▶ Resume':'Ⅱ Pause';};
  el('bounce-restart').onclick=window.bounceStart;el('bounce-pause').onclick=window.bouncePause;
  document.addEventListener('keydown',e=>{if(engine.getActive()?.name!=='bounce'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowLeft')held.left=true;if(e.key==='ArrowRight')held.right=true;},true);
  document.addEventListener('keyup',e=>{if(e.key==='ArrowLeft')held.left=false;if(e.key==='ArrowRight')held.right=false;});
  window.addEventListener('blur',()=>{held={left:false,right:false};touchHeld={left:false,right:false};});
  document.querySelectorAll('[data-game="bounce"] button').forEach(b=>{const d=b.dataset.dir;if(d!=='left'&&d!=='right')return;b.addEventListener('pointerdown',e=>{touchHeld[d]=true;b.setPointerCapture(e.pointerId);});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>{touchHeld[d]=false;}));});
  if('IntersectionObserver'in window){const observer=new IntersectionObserver(entries=>{const visible=entries.some(entry=>entry.isIntersecting);canvasVisible=visible;engine.suspendArcade('bounce','canvas-offscreen',!visible);},{threshold:.01});observer.observe(cv);}
  options();resetWorld(1,false);draw();
})();
