(function(){
  'use strict';
  const el=id=>document.getElementById(id), cv=el('pacman-canvas'), ctx=cv.getContext('2d');
  const engine=window.arcadeEngine, N=15,T=28, dirs=[[1,0],[-1,0],[0,1],[0,-1]];
  const controls={right:dirs[0],left:dirs[1],down:dirs[2],up:dirs[3]};
  const colors=['#ff7193','#6de0e6','#ffae68','#bda0ff'];
  const themes=[['#324db8','#789bff'],['#7d3cba','#d696ff'],['#087b78','#71e0c4'],['#a74a36','#ffac77']];
  const spawnPoints=[[3,1],[11,1],[1,11],[13,11]];
  const same=(a,b)=>a.x===b.x&&a.y===b.y;
  function collides(oldPlayer,newPlayer,oldGhost,newGhost){
    // Test the moving sprites along their paths, including swaps and corner crossings.
    const x=oldPlayer.x-oldGhost.x,y=oldPlayer.y-oldGhost.y;
    const vx=newPlayer.x-oldPlayer.x-newGhost.x+oldGhost.x;
    const vy=newPlayer.y-oldPlayer.y-newGhost.y+oldGhost.y;
    const v2=vx*vx+vy*vy,t=v2?Math.max(0,Math.min(1,-(x*vx+y*vy)/v2)):0;
    return Math.hypot(x+t*vx,y+t*vy)<.74;
  }
  let animation=0;
  function makeMap(level){
    let seed=(level*982451653)>>>0;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    const grid=Array.from({length:N},()=>Array(N).fill(1)), stack=[[1,1]];
    grid[1][1]=0;
    while(stack.length){
      const [x,y]=stack[stack.length-1];
      const options=dirs.filter(([dx,dy])=>x+2*dx>0&&x+2*dx<N-1&&y+2*dy>0&&y+2*dy<N-1&&grid[y+2*dy][x+2*dx]===1);
      if(!options.length){stack.pop();continue;}
      const [dx,dy]=options[Math.floor(random()*options.length)];
      grid[y+dy][x+dx]=grid[y+2*dy][x+2*dx]=0;stack.push([x+2*dx,y+2*dy]);
    }
    // Extra passages give the player routes around pursuing ghosts.
    for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){
      if(grid[y][x] && ((x%2===1&&y%2===0&&grid[y-1][x]===0&&grid[y+1][x]===0)||
        (x%2===0&&y%2===1&&grid[y][x-1]===0&&grid[y][x+1]===0)) && random()<.28)grid[y][x]=0;
    }
    return grid;
  }
  window.pacmanStart=function(){
    let level=1,lives=3,points=0,grid,dots,petals,player,ghosts,wanted,dir,power=0,chain=0,tick=0;
    let phase='',phaseTicks=0,frame=0,previousPlayer,previousGhosts=[],lastStep=0;
    const speed=()=>Math.max(125,240-(level-1)*12);
    const key=(x,y)=>x+','+y;
    const open=(x,y)=>y>=0&&y<N&&x>=0&&x<N&&grid[y][x]===0;
    const can=(p,d)=>d&&open(p.x+d[0],p.y+d[1]);
    function resetActors(){
      player={x:7,y:7};dir=controls.right;wanted=dir;
      if(!can(player,dir))dir=wanted=dirs.find(d=>can(player,d))||dir;
      ghosts=spawnPoints.slice(0,Math.min(4,level+1)).map(([x,y],i)=>({
        x,y,home:{x,y},dir:dirs[i],wait:0,release:Math.ceil(1500/speed())+i*2,color:colors[i]
      }));
      previousPlayer={...player};previousGhosts=ghosts.map(g=>({...g}));lastStep=performance.now();
      power=0;chain=0;
    }
    function newLevel(){
      grid=makeMap(level);dots=new Set();petals=new Set(['1,1','13,1','1,13','13,13']);
      for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++)if(open(x,y)&&!petals.has(key(x,y))&&!(x===7&&y===7))dots.add(key(x,y));
      resetActors();phase='';phaseTicks=0;
      el('pacman-level').textContent=level;
    }
    function distances(){
      const d=Array.from({length:N},()=>Array(N).fill(Infinity)),q=[[player.x,player.y]];
      d[player.y][player.x]=0;
      for(let i=0;i<q.length;i++){
        const [x,y]=q[i];
        dirs.forEach(([dx,dy])=>{
          const a=x+dx,b=y+dy;
          if(open(a,b)&&d[b][a]===Infinity){d[b][a]=d[y][x]+1;q.push([a,b]);}
        });
      }
      return d;
    }
    function moveGhost(g,distance,occupied){
      if(g.wait||g.release)return;
      const options=dirs.filter(d=>can(g,d)&&!occupied.has(key(g.x+d[0],g.y+d[1])));
      const forward=options.filter(d=>!g.dir||d[0]!==-g.dir[0]||d[1]!==-g.dir[1]);
      const choices=forward.length?forward:options;
      if(!choices.length)return;
      let d;
      if(Math.random()<(power?.2:.13))d=choices[Math.floor(Math.random()*choices.length)];
      else{
        choices.sort((a,b)=>{
          const da=distance[g.y+a[1]][g.x+a[0]],db=distance[g.y+b[1]][g.x+b[0]];
          return power?db-da:da-db;
        });d=choices[0];
      }
      g.x+=d[0];g.y+=d[1];g.dir=d;
    }
    function updateLabels(){
      el('pacman-score').textContent=points;el('pacman-lives').textContent=lives;
      el('pacman-power').textContent=power?'Power '+Math.ceil(power*speed()/1000)+'s':'Petals '+petals.size;
    }
    function step(){
      tick++;lastStep=performance.now();
      if(phase){
        if(--phaseTicks<=0){
          if(phase==='clear'){level++;newLevel();engine.setSpeed('pacman',speed());}
          else if(lives>0){resetActors();phase='';}
          else{engine.endArcade('Game over');return;}
        }
        updateLabels();return;
      }
      const old={x:player.x,y:player.y};previousPlayer=old;
      if(can(player,wanted))dir=wanted;
      if(can(player,dir)){player.x+=dir[0];player.y+=dir[1];}
      const k=key(player.x,player.y);
      if(dots.delete(k)){points+=10;window.GameAudio?.cue('eat');}
      if(petals.delete(k)){
        points+=50;power=Math.ceil(Math.max(5000,11000-(level-1)*500)/speed());chain=0;
        window.GameAudio?.cue('power');
        ghosts.forEach(g=>{g.dir=[-g.dir[0],-g.dir[1]];});
      }
      if(!dots.size&&!petals.size){phase='clear';phaseTicks=12;window.GameAudio?.cue('win');updateLabels();return;}
      const previous=ghosts.map(g=>({x:g.x,y:g.y}));previousGhosts=previous;
      const rate=power?3:Math.max(1,3-Math.floor((level-1)/3));
      ghosts.forEach(g=>{
        if(g.release)g.release--;
        if(g.wait){
          g.wait--;
          if(!g.wait){
            // Return eaten ghosts away from the player and other ghosts.
            const spots=spawnPoints.map(([x,y])=>({x,y})).filter(p=>
              !ghosts.some(other=>other!==g&&!other.wait&&same(other,p)));
            spots.sort((a,b)=>Math.abs(b.x-player.x)+Math.abs(b.y-player.y)-
              Math.abs(a.x-player.x)-Math.abs(a.y-player.y));
            const home=spots[0]||g.home;g.x=home.x;g.y=home.y;g.release=2;
            previousGhosts[ghosts.indexOf(g)]={x:g.x,y:g.y};
          }
        }
      });
      if(tick%rate===0){
        const d=distances(),occupied=new Set(ghosts.filter(g=>!g.wait).map(g=>key(g.x,g.y)));
        ghosts.forEach(g=>{
          const oldKey=key(g.x,g.y);
          moveGhost(g,d,occupied);
          // Keep the old tile reserved for this tick to prevent ghosts swapping places.
          occupied.add(oldKey);if(!g.wait)occupied.add(key(g.x,g.y));
        });
      }
      ghosts.forEach((g,i)=>{
        if(g.wait)return;
        if(collides(old,player,previous[i],g)){
          if(power){points+=200*Math.pow(2,Math.min(chain++,3));g.x=g.home.x;g.y=g.home.y;g.wait=12;previousGhosts[i]={...g};window.GameAudio?.cue('power');}
          else if(!phase){lives--;phase='hit';phaseTicks=9;window.GameAudio?.cue('hit');}
        }
      });
      if(power>0)power--;
      updateLabels();
    }
    function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
    function draw(msg){
      const blend=msg?1:Math.min(1,Math.max(0,(performance.now()-lastStep)/speed()));
      const position=(actor,prior)=>prior?{x:prior.x+(actor.x-prior.x)*blend,y:prior.y+(actor.y-prior.y)*blend}:actor;
      const theme=themes[(level-1)%themes.length];
      ctx.fillStyle='#0c1022';ctx.fillRect(0,0,420,420);
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){
        const px=x*T,py=y*T;
        if(!open(x,y)){
          ctx.fillStyle=theme[0];rounded(px+1,py+1,T-2,T-2,5);ctx.fill();
          ctx.strokeStyle=theme[1];ctx.lineWidth=1.3;rounded(px+4,py+4,T-8,T-8,4);ctx.stroke();
        }else if(dots.has(key(x,y))){
          ctx.fillStyle='#ffe5ad';ctx.beginPath();ctx.arc(px+14,py+14,2.7,0,Math.PI*2);ctx.fill();
        }
      }
      petals.forEach(k=>{
        const [x,y]=k.split(',').map(Number),cx=x*T+14,cy=y*T+14;
        ctx.save();ctx.shadowColor='#ffdc69';ctx.shadowBlur=10;ctx.fillStyle='#ffdc69';
        for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ctx.beginPath();ctx.arc(cx+Math.cos(a)*6,cy+Math.sin(a)*6,4,0,Math.PI*2);ctx.fill();}
        ctx.fillStyle='#ff779d';ctx.beginPath();ctx.arc(cx,cy,3,0,Math.PI*2);ctx.fill();ctx.restore();
      });
      ghosts.forEach((g,i)=>{
        if(g.wait)return;
        const p=position(g,previousGhosts[i]),x=p.x*T+14,y=p.y*T+14;
        ctx.fillStyle=power?(power<15&&tick%4<2?'#fff':'#4269ed'):g.color;
        ctx.beginPath();ctx.arc(x,y-2,10,Math.PI,0);ctx.lineTo(x+10,y+10);
        for(let j=0;j<4;j++)ctx.lineTo(x+10-j*5-2.5,y+((j%2)?10:6));
        ctx.lineTo(x-10,y+10);ctx.closePath();ctx.fill();
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-4,y-3,3.5,0,Math.PI*2);ctx.arc(x+4,y-3,3.5,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#172440';ctx.beginPath();ctx.arc(x-4+g.dir[0],y-3+g.dir[1],1.6,0,Math.PI*2);
        ctx.arc(x+4+g.dir[0],y-3+g.dir[1],1.6,0,Math.PI*2);ctx.fill();
      });
      const p=position(player,previousPlayer),x=p.x*T+14,y=p.y*T+14,angle=Math.atan2(dir[1],dir[0]),mouth=.18+.28*Math.abs(Math.sin(frame*.13));
      ctx.fillStyle='#ffdc46';ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,11,angle+mouth,angle+Math.PI*2-mouth);ctx.fill();
      if(msg||phase){
        ctx.fillStyle='#101329cc';ctx.fillRect(0,175,420,70);ctx.fillStyle='#fff';ctx.font='bold 23px sans-serif';ctx.textAlign='center';
        ctx.fillText(msg||(phase==='clear'?'Level '+level+' clear!':'Ouch!'),210,218);
      }
    }
    function input(d){if(controls[d])wanted=controls[d];}
    newLevel();updateLabels();
    engine.startArcade('pacman',step,input,draw,speed());
    cancelAnimationFrame(animation);
    function animate(){
      if(engine.getActive()?.name!=='pacman')return;
      frame++;draw(engine.getActive()?.paused?'Paused':null);animation=requestAnimationFrame(animate);
    }
    animation=requestAnimationFrame(animate);
  };
  let start=null;
  cv.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);});
  cv.addEventListener('pointerup',e=>{
    if(!start)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<12)return;
    engine.send('pacman',Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
  });
  cv.addEventListener('pointercancel',()=>{start=null;});
  window.PacmanRules={collides};
})();
