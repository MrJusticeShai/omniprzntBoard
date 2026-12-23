(function(){
  'use strict';
  const el=id=>document.getElementById(id), cv=el('bounce-canvas'), ctx=cv.getContext('2d'), engine=window.arcadeEngine;
  const levels=[
    {length:1880,platforms:[[0,388,420,90],[505,388,290,90],[875,388,260,90],[1220,388,300,90],[1605,388,275,90],[235,286,210,36],[670,270,190,36],[1040,245,185,36],[1430,285,200,36],[1760,320,120,68]],spikes:[[565,388],[925,388],[1320,388],[1655,388]],rings:[[310,235],[620,330],[770,218],[1005,332],[1150,193],[1460,235],[1700,330]],checkpoints:[875,1520]},
    {length:2160,platforms:[[0,388,315,90],[405,388,220,90],[715,388,300,90],[1100,388,230,90],[1420,388,255,90],[1750,388,410,90],[205,270,170,36],[520,285,165,36],[870,248,190,36],[1240,272,170,36],[1570,230,180,36],[1900,290,180,36]],spikes:[[455,388],[780,388],[1165,388],[1485,388],[1820,388]],rings:[[260,222],[485,333],[600,238],[820,330],[965,200],[1275,220],[1515,330],[1650,185],[1950,238],[2110,330]],checkpoints:[1015,1750]},
    {length:2410,platforms:[[0,388,350,90],[430,388,215,90],[740,388,230,90],[1065,388,205,90],[1375,388,280,90],[1745,388,220,90],[2055,388,355,90],[285,265,180,36],[580,225,175,36],[885,285,170,36],[1190,235,180,36],[1510,270,190,36],[1830,220,175,36],[2145,285,165,36]],spikes:[[480,388],[790,388],[1115,388],[1440,388],[1800,388],[2120,388]],rings:[[320,220],[520,330],[660,185],[830,235],[970,330],[1280,190],[1570,220],[1680,330],[1900,175],[2180,235],[2320,330]],checkpoints:[970,1655]},
    {length:2670,platforms:[[0,388,280,90],[365,388,240,90],[695,388,225,90],[1010,388,260,90],[1360,388,220,90],[1665,388,250,90],[2005,388,225,90],[2315,388,355,90],[205,275,170,36],[505,225,175,36],[825,270,175,36],[1145,215,180,36],[1480,260,170,36],[1790,210,180,36],[2105,270,175,36],[2450,225,185,36]],spikes:[[425,388],[755,388],[1080,388],[1415,388],[1720,388],[2060,388],[2375,388]],rings:[[220,230],[445,330],[590,185],[740,220],[910,330],[1200,170],[1450,330],[1570,215],[1870,165],[2185,225],[2400,330],[2570,185]],checkpoints:[920,1915]},
    {length:2940,platforms:[[0,388,300,90],[395,388,200,90],[685,388,205,90],[980,388,200,90],[1270,388,220,90],[1580,388,200,90],[1870,388,240,90],[2205,388,190,90],[2485,388,455,90],[235,250,165,36],[520,290,165,36],[810,220,175,36],[1100,270,175,36],[1405,215,180,36],[1700,265,180,36],[2010,210,185,36],[2320,275,170,36],[2625,225,190,36]],spikes:[[445,388],[735,388],[1030,388],[1325,388],[1635,388],[1930,388],[2260,388],[2540,388]],rings:[[240,205],[470,335],[600,250],[865,175],[1030,330],[1160,225],[1460,170],[1640,330],[1770,220],[2060,165],[2260,330],[2390,230],[2690,180],[2860,330]],checkpoints:[890,1870]},
    {length:3210,platforms:[[0,388,280,90],[370,388,190,90],[650,388,205,90],[945,388,190,90],[1230,388,210,90],[1530,388,205,90],[1825,388,215,90],[2130,388,205,90],[2425,388,190,90],[2700,388,510,90],[210,280,165,36],[490,225,170,36],[785,270,170,36],[1070,215,175,36],[1365,260,175,36],[1660,210,180,36],[1955,260,180,36],[2250,205,180,36],[2540,265,175,36],[2830,215,180,36]],spikes:[[415,388],[695,388],[990,388],[1270,388],[1570,388],[1865,388],[2165,388],[2460,388],[2740,388]],rings:[[220,235],[440,330],[580,180],[835,225],[1015,330],[1150,175],[1450,215],[1595,330],[1740,165],[2020,215],[2170,330],[2320,160],[2600,220],[2770,330],[2920,175],[3090,330]],checkpoints:[855,1825,2700]},
    {length:3490,platforms:[[0,388,255,90],[340,388,190,90],[620,388,185,90],[895,388,190,90],[1175,388,185,90],[1450,388,195,90],[1740,388,190,90],[2025,388,190,90],[2310,388,190,90],[2590,388,190,90],[2875,388,615,90],[180,265,165,36],[455,220,165,36],[730,275,165,36],[1010,215,165,36],[1285,265,165,36],[1565,205,170,36],[1850,260,170,36],[2135,205,170,36],[2420,260,170,36],[2700,215,170,36],[3000,265,175,36],[3280,215,170,36]],spikes:[[385,388],[665,388],[940,388],[1220,388],[1500,388],[1785,388],[2070,388],[2355,388],[2635,388],[2920,388],[3180,388]],rings:[[195,220],[420,330],[545,175],[805,235],[970,330],[1100,170],[1360,220],[1510,330],[1650,160],[1925,215],[2070,330],[2210,160],[2495,215],[2635,330],[2780,175],[3060,220],[3210,330],[3380,170]],checkpoints:[895,1740,2590]},
    {length:3820,platforms:[[0,388,260,90],[345,388,180,90],[610,388,180,90],[875,388,180,90],[1140,388,180,90],[1405,388,180,90],[1670,388,180,90],[1935,388,180,90],[2200,388,180,90],[2465,388,180,90],[2730,388,180,90],[2995,388,180,90],[3260,388,560,90],[180,265,165,36],[445,215,165,36],[710,270,165,36],[975,205,165,36],[1240,265,165,36],[1505,210,165,36],[1770,260,165,36],[2035,200,165,36],[2300,260,165,36],[2565,205,165,36],[2830,265,165,36],[3095,210,165,36],[3390,250,180,36],[3650,210,170,36]],spikes:[[390,388],[655,388],[920,388],[1185,388],[1450,388],[1715,388],[1980,388],[2245,388],[2510,388],[2775,388],[3040,388],[3305,388],[3570,388]],rings:[[195,220],[420,330],[530,170],[795,230],[930,330],[1060,165],[1325,220],[1460,330],[1590,170],[1855,220],[1990,330],[2120,160],[2385,220],[2520,330],[2650,165],[2915,220],[3050,330],[3180,170],[3440,210],[3600,330],[3750,160]],checkpoints:[875,1670,2465,3260]}
  ];
  const themes=[['#73ddf2','#a6f3f7'],['#89d3ff','#e6f8ff'],['#a0e8dd','#e5fff1'],['#80d8f1','#d4f8ff']];
  let unlocked=1,current=1,world,ball,camera=0,tick=0,phase='',phaseTicks=0,lives=3,ringCount=0,score=0,held={left:false,right:false},touchHeld={left:false,right:false};
  function options(){const s=el('bounce-level'), prior=Number(s.value)||current;s.replaceChildren();for(let n=1;n<=unlocked;n++)s.add(new Option('Level '+n,String(n)));s.value=String(Math.min(prior,unlocked));}
  try{unlocked=Math.max(1,Math.min(levels.length,Number(ld('bounce_unlocked',1))||1));}catch{}
  function resetWorld(n,keepLives){
    current=n;const data=levels[n-1];world={length:data.length,platforms:data.platforms.map(([x,y,w,h])=>({x,y,w,h})),spikes:data.spikes.map(([x,y])=>({x,y})),rings:data.rings.map(([x,y])=>({x,y,taken:false})),checkpoints:data.checkpoints,checkpoint:0,finish:data.length-58};
    ball={x:48,y:350,vx:0,vy:0,onGround:false};camera=0;tick=0;phase='';phaseTicks=0;held={left:false,right:false};touchHeld={left:false,right:false};ringCount=0;if(!keepLives)lives=3;
    syncHud();el('bounce-level').value=String(n);
  }
  function syncHud(){el('bounce-score').textContent=String(current);el('bounce-lives').textContent=String(lives);el('bounce-ring-count').textContent=String(ringCount);el('bounce-msg').textContent=phase==='clear'?'Level clear!':phase==='dead'?'Try again':ringCount+'/'+world.rings.length+' rings';}
  const frameScale=1.6;
  function input(d){if(phase)return;if(d==='left'||d==='right'){touchHeld[d]=true;setTimeout(()=>{touchHeld[d]=false;},115);}if(d==='up'||d==='drop'){if(ball.onGround){ball.vy=-11.6*frameScale;ball.onGround=false;window.GameAudio?.cue('jump');}else ball.jumpQueued=true;}}
  function die(){if(phase)return;window.GameAudio?.cue('hit');lives--;if(lives<=0){phase='gameover';phaseTicks=1;syncHud();engine.endArcade('Out of lives · Restart the level');return;}const cp=world.checkpoints[world.checkpoint]||0;ball={x:cp+32,y:350,vx:0,vy:0,onGround:false};syncHud();}
  function tile(x,y,w,h){const size=42;for(let yy=y;yy<y+h;yy+=size)for(let xx=x;xx<x+w;xx+=size){const ww=Math.min(size,w-(xx-x)),hh=Math.min(size,h-(yy-y));ctx.fillStyle=((Math.floor(xx/size)+Math.floor(yy/size))%2?'#e3330c':'#cf2e0a');ctx.fillRect(xx,yy,ww,hh);ctx.strokeStyle='#7b1707';ctx.lineWidth=3;ctx.strokeRect(xx+1.5,yy+1.5,ww-3,hh-3);ctx.fillStyle='#ff6426';ctx.globalAlpha=.34;ctx.fillRect(xx+4,yy+4,Math.max(0,ww-8),4);ctx.globalAlpha=1;}}
  function step(){
    tick++;if(phase==='clear'){if(--phaseTicks<=0){if(current>=levels.length){engine.endArcade('Every level complete!');return;}resetWorld(current+1,true);}return;}
    if(phase==='gameover')return;
    const left=held.left||touchHeld.left,right=held.right||touchHeld.right,axis=(right?1:0)-(left?1:0);
    ball.vx=Math.max(-7.2*frameScale,Math.min(7.2*frameScale,ball.vx+axis*.9*frameScale));if(!axis)ball.vx*=Math.pow(.84,frameScale);
    if(ball.jumpQueued&&ball.onGround){ball.vy=-11.6*frameScale;ball.onGround=false;ball.jumpQueued=false;window.GameAudio?.cue('jump');}
    ball.vy=Math.min(10*frameScale,ball.vy+.42*frameScale*frameScale);const oldY=ball.y;ball.x+=ball.vx;ball.y+=ball.vy;ball.onGround=false;
    if(ball.x<14){ball.x=14;ball.vx=0;}
    for(const p of world.platforms){
      const overlaps=ball.x+13>p.x&&ball.x-13<p.x+p.w;
      if(overlaps&&ball.vy>=0&&oldY+13<=p.y&&ball.y+13>=p.y){ball.y=p.y-13;ball.vy=0;ball.onGround=true;}
      if(overlaps&&ball.vy<0&&oldY-13>=p.y+p.h&&ball.y-13<=p.y+p.h){ball.y=p.y+p.h+13;ball.vy=0;}
    }
    for(const s of world.spikes){if(ball.x+13>s.x&&ball.x-13<s.x+34&&ball.y+13>s.y-22&&ball.y-13<s.y)die();}
    world.rings.forEach(r=>{if(!r.taken&&Math.hypot(ball.x-r.x,ball.y-r.y)<25){r.taken=true;ringCount++;score+=100;window.GameAudio?.cue('eat');syncHud();}});
    world.checkpoints.forEach((x,i)=>{if(i>=world.checkpoint&&ball.x>x){world.checkpoint=i+1;window.GameAudio?.cue('power');}});
    if(ball.y>cv.height+40)die();
    if(ball.x>=world.finish){phase='clear';phaseTicks=70;score+=500;unlocked=Math.max(unlocked,Math.min(levels.length,current+1));sv('bounce_unlocked',unlocked);options();window.GameAudio?.cue('win');syncHud();}
    camera=Math.max(0,Math.min(world.length-cv.width,ball.x-cv.width*.34));
  }
  function ring(x,y){ctx.save();ctx.translate(x,y);ctx.scale(.52,1);ctx.strokeStyle='#7f4a00';ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#ffd21f';ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#fff17a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(-2,0,17,-1.7,1.6);ctx.stroke();ctx.restore();}
  function draw(msg){
    const [top,bottom]=themes[(current-1)%themes.length],sky=ctx.createLinearGradient(0,0,0,cv.height);sky.addColorStop(0,top);sky.addColorStop(1,bottom);ctx.fillStyle=sky;ctx.fillRect(0,0,cv.width,cv.height);
    ctx.save();ctx.translate(-camera,0);
    const viewLeft=camera-48,viewRight=camera+cv.width+48;
    const farLeft=Math.floor(camera*.18/210)-1,farRight=Math.ceil((camera*.18+cv.width)/210)+1;
    for(let i=farLeft;i<=farRight;i++){const x=i*210-camera*.18;ctx.fillStyle='#ffffff22';ctx.beginPath();ctx.ellipse(x+65,145+((i%3+3)%3)*33,90,18,0,0,Math.PI*2);ctx.fill();}
    world.platforms.forEach(p=>{if(p.x<=viewRight&&p.x+p.w>=viewLeft)tile(p.x,p.y,p.w,p.h);});
    world.spikes.forEach(s=>{if(s.x>viewRight||s.x+34<viewLeft)return;ctx.fillStyle='#70251a';for(let x=s.x;x<s.x+34;x+=17){ctx.beginPath();ctx.moveTo(x,s.y);ctx.lineTo(x+8.5,s.y-23);ctx.lineTo(x+17,s.y);ctx.fill();}ctx.fillStyle='#ffcf53';ctx.fillRect(s.x,s.y-3,34,3);});
    world.checkpoints.forEach((x,i)=>{if(x<viewLeft||x>viewRight)return;ctx.fillStyle=i<world.checkpoint?'#42bf73':'#a94b2f';ctx.fillRect(x,332,16,54);});
    world.rings.forEach(r=>{if(!r.taken&&r.x>=viewLeft-30&&r.x<=viewRight+30)ring(r.x,r.y+Math.sin(tick*.07+r.x)*3);});
    const doorX=world.finish;ctx.fillStyle='#1c8f52';ctx.fillRect(doorX,318,40,70);ctx.strokeStyle='#c5ffd9';ctx.lineWidth=4;ctx.strokeRect(doorX,318,40,70);ctx.fillStyle='#fff';ctx.font='bold 16px system-ui';ctx.fillText('GO',doorX+8,360);
    const grad=ctx.createRadialGradient(ball.x-5,ball.y-6,2,ball.x,ball.y,15);grad.addColorStop(0,'#fff6cc');grad.addColorStop(.25,'#ff5c44');grad.addColorStop(1,'#a81008');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(ball.x,ball.y,14,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#85130a';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#ffffffaa';ctx.beginPath();ctx.arc(ball.x-5,ball.y-6,3,0,Math.PI*2);ctx.fill();ctx.restore();
    // Brick HUD, ring counter, lives, score and pause icon.
    tile(0,0,cv.width,48);
    ctx.fillStyle='#fff';ctx.font='bold 24px system-ui';ctx.textAlign='left';ctx.fillText('● ×'+lives,18,33);
    ring(158,24);ctx.fillText('×'+ringCount+' / '+world.rings.length,180,33);
    ctx.textAlign='right';ctx.fillText(String(score).padStart(6,'0'),cv.width-78,33);
    ctx.fillStyle='#fff';ctx.fillRect(cv.width-44,12,9,25);ctx.fillRect(cv.width-27,12,9,25);ctx.textAlign='left';
    if(msg||phase){ctx.fillStyle='#17131ccc';ctx.fillRect(0,cv.height*.41,cv.width,74);ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 25px system-ui';ctx.fillText(msg||(phase==='clear'?'LEVEL CLEAR!':'GAME OVER'),cv.width/2,cv.height*.41+45);}
  }
  let canvasVisible=true;
  window.bounceStart=function(){score=0;resetWorld(Number(el('bounce-level').value)||1,false);if(document.activeElement instanceof HTMLElement)document.activeElement.blur();engine.startArcade('bounce',step,input,draw,32,{isolated:true,pauseWhenHidden:true});engine.suspendArcade('bounce','canvas-offscreen',!canvasVisible);};
  window.bouncePause=function(){const paused=engine.pauseArcade('bounce');if(paused!==false)el('bounce-pause').textContent=paused?'▶ Resume':'Ⅱ Pause';};
  el('bounce-restart').onclick=window.bounceStart;el('bounce-pause').onclick=window.bouncePause;
  document.addEventListener('keydown',e=>{if(engine.getActive()?.name!=='bounce'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;if(e.key==='ArrowLeft')held.left=true;if(e.key==='ArrowRight')held.right=true;},true);
  document.addEventListener('keyup',e=>{if(e.key==='ArrowLeft')held.left=false;if(e.key==='ArrowRight')held.right=false;});
  window.addEventListener('blur',()=>{held={left:false,right:false};touchHeld={left:false,right:false};});
  document.querySelectorAll('[data-game="bounce"] button').forEach(b=>{const d=b.dataset.dir;if(d!=='left'&&d!=='right')return;b.addEventListener('pointerdown',e=>{touchHeld[d]=true;b.setPointerCapture(e.pointerId);});['pointerup','pointercancel','lostpointercapture'].forEach(t=>b.addEventListener(t,()=>{touchHeld[d]=false;}));});
  if('IntersectionObserver'in window){
    const observer=new IntersectionObserver(entries=>{
      const visible=entries.some(entry=>entry.isIntersecting);
      canvasVisible=visible;
      engine.suspendArcade('bounce','canvas-offscreen',!visible);
    },{threshold:.01});
    observer.observe(cv);
  }
  options();resetWorld(1,false);draw();
})();
