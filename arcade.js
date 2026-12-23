// Games share one active session so keyboard and touch controls never overlap.
(function(){
  'use strict';
  const byId = id => document.getElementById(id);
  let active = null;
  function stopArcade(){
    if(active){ clearInterval(active.timer); active = null; }
  }
  function arm(session){
    if(active!==session||session.paused||session.suspensions.size||session.timer)return;
    session.timer=setInterval(session.tick,session.speed);
  }
  function disarm(session){
    if(session.timer){clearInterval(session.timer);session.timer=null;}
  }
  function suspendArcade(name,reason,suspended){
    if(!active||active.name!==name)return;
    const session=active;
    if(suspended)session.suspensions.add(reason);else session.suspensions.delete(reason);
    if(session.suspensions.size)disarm(session);else arm(session);
  }
  function startArcade(name, step, input, draw, speed, options){
    stopArcade();
    if(document.activeElement && document.activeElement.tagName==='BUTTON')document.activeElement.blur();
    const session = {name, input, draw, timer:null, speed, paused:false, isolated:!!options?.isolated,
      pauseWhenHidden:!!options?.pauseWhenHidden, suspensions:new Set()};
    if(session.pauseWhenHidden&&document.hidden)session.suspensions.add('document-hidden');
    active = session;
    draw();
    session.tick = () => {
      if(active !== session || session.paused) return;
      step();
      if(active === session) draw();
    };
    arm(session);
    return session;
  }
  function setSpeed(name,speed){
    if(!active || active.name!==name)return;
    active.speed=speed;disarm(active);arm(active);
  }
  function endArcade(message){
    if(active){
      const {name,draw}=active;
      stopArcade();draw(message);
      document.dispatchEvent(new CustomEvent('arcade-ended',{detail:{name,message}}));
    }
  }
  function send(name, direction){
    if(active && active.name === name && !active.paused&&!active.suspensions.size) active.input(direction);
  }
  function pauseArcade(name){
    if(!active || active.name!==name)return false;
    active.paused=!active.paused;
    if(active.isolated){if(active.paused)disarm(active);else arm(active);}
    active.draw(active.paused?'Paused':null);return active.paused;
  }
  document.addEventListener('visibilitychange',()=>{
    if(active?.pauseWhenHidden)suspendArcade(active.name,'document-hidden',document.hidden);
  });
  const keys = {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',' ':'drop'};
  document.addEventListener('keydown', e => {
    if(!active || !keys[e.key] || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) ||
      (e.key===' ' && e.target.tagName==='BUTTON') || e.target.isContentEditable) return;
    e.preventDefault();
    send(active.name, keys[e.key]);
  });
  document.querySelectorAll('.game-pad button').forEach(button => {
    button.addEventListener('click', () => send(button.closest('.game-pad').dataset.game, button.dataset.dir));
  });
  document.querySelectorAll('.game-section').forEach(section => {
    section.addEventListener('toggle', () => {
      if(!section.open && active && section.id === 'game-'+active.name) stopArcade();
    });
  });
  document.addEventListener('toggle', e=>{
    if(!active || e.target.tagName!=='DETAILS' || e.target.open) return;
    const canvas=byId(active.name+'-canvas');
    if(canvas && e.target.contains(canvas))stopArcade();
  },true);
  const vectors = {left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
  function swipe(canvas, name){
    let start = null;
    canvas.addEventListener('pointerdown', e => {
      if(!active || active.name !== name) return;
      start = [e.clientX,e.clientY];
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointerup', e => {
      if(!start) return;
      const dx=e.clientX-start[0], dy=e.clientY-start[1]; start=null;
      if(Math.max(Math.abs(dx),Math.abs(dy))<12) return;
      send(name, Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up'));
    });
    canvas.addEventListener('pointercancel', () => { start=null; });
  }
  function overlay(ctx, canvas, message){
    if(!message) return;
    ctx.fillStyle='rgba(0,0,0,.72)';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#fff';ctx.font='bold 18px Georgia';ctx.textAlign='center';
    ctx.fillText(message,canvas.width/2,canvas.height/2);
  }
  function canvasFor(name){const canvas=byId(name+'-canvas');return [canvas,canvas.getContext('2d')];}
  function score(id, value){byId(id).textContent=value;}
  function bestSnake(value){
    const best=Math.max(value,Number(ld('snake_best',0))||0);
    sv('snake_best',best);score('snake-best',best);
  }
  window.snakeStop = function(){if(active && active.name==='snake')stopArcade();};
  window.snakeStart = function(){
    const [cv,ctx]=canvasFor('snake'), size=15, cols=cv.width/size, rows=cv.height/size;
    let body=[{x:10,y:10},{x:9,y:10},{x:8,y:10}], dir='right', next=dir, turned=false, points=0, food;
    const rocks=[{x:3,y:4},{x:15,y:5},{x:5,y:15},{x:16,y:16}];
    function foodPlace(){
      const free=[];
      for(let y=0;y<rows;y++) for(let x=0;x<cols;x++)
        if(!body.some(p=>p.x===x && p.y===y) && !rocks.some(p=>p.x===x && p.y===y)) free.push({x,y});
      return free[Math.floor(Math.random()*free.length)];
    }
    food=foodPlace();score('snake-score',0);bestSnake(0);
    function input(d){
      if(!vectors[d] || turned) return;
      const a=vectors[dir], b=vectors[d];
      if(a[0]+b[0]===0 && a[1]+b[1]===0) return;
      next=d;turned=true;
    }
    function draw(msg){
      ctx.fillStyle='#101922';ctx.fillRect(0,0,cv.width,cv.height);
      ctx.strokeStyle='#182832';
      for(let i=0;i<=cols;i++){ctx.beginPath();ctx.moveTo(i*size,0);ctx.lineTo(i*size,cv.height);ctx.stroke();}
      for(let i=0;i<=rows;i++){ctx.beginPath();ctx.moveTo(0,i*size);ctx.lineTo(cv.width,i*size);ctx.stroke();}
      rocks.forEach(p=>{
        ctx.fillStyle='#687888';ctx.beginPath();ctx.moveTo(p.x*size+2,p.y*size+11);
        ctx.lineTo(p.x*size+4,p.y*size+3);ctx.lineTo(p.x*size+11,p.y*size+2);
        ctx.lineTo(p.x*size+14,p.y*size+11);ctx.lineTo(p.x*size+8,p.y*size+14);ctx.closePath();ctx.fill();
      });
      if(food){ctx.fillStyle='#ff6584';ctx.beginPath();ctx.arc(food.x*size+size/2,food.y*size+size/2,6,0,Math.PI*2);ctx.fill();}
      body.forEach((p,i)=>{ctx.fillStyle=i?'#42c79a':'#a4f5c7';ctx.fillRect(p.x*size+1,p.y*size+1,size-2,size-2);});
      overlay(ctx,cv,msg);
    }
    function step(){
      dir=next;turned=false;
      const v=vectors[dir], head={x:(body[0].x+v[0]+cols)%cols,y:(body[0].y+v[1]+rows)%rows};
      const eats=food && head.x===food.x && head.y===food.y;
      const occupied=eats?body:body.slice(0,-1);
      if(rocks.some(p=>p.x===head.x&&p.y===head.y)||occupied.some(p=>p.x===head.x&&p.y===head.y)){
        endArcade('Game over');return;
      }
      body.unshift(head);
      if(eats){points++;window.GameAudio?.cue('eat');score('snake-score',points);bestSnake(points);food=foodPlace();if(!food)endArcade('You win!');}
      else body.pop();
    }
    startArcade('snake',step,input,draw,125);
  };
  swipe(byId('snake-canvas'),'snake');

  window.tetrisPause = function(){
    if(!active || active.name!=='tetris') return;
    active.paused=!active.paused;
    active.draw(active.paused?'Paused':null);
    byId('tetris-pause').textContent=active.paused?'▶ Resume':'⏸ Pause';
  };
  window.tetrisStart = function(){
    const [cv,ctx]=canvasFor('tetris'), W=10,H=20,S=cv.width/W;
    const shapes=[
      [[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],
      [[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]]
    ];
    const colors=['#55ddeb','#f9d65c','#b78aff','#ff9a5c','#769cff','#69d7a0','#ff718a'];
    const board=Array.from({length:H},()=>Array(W).fill(null));
    let points=0, lines=0, piece, bag=[];
    function spawn(){
      if(!bag.length){
        bag=shapes.map((_,i)=>i);
        for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
      }
      const i=bag.pop();piece={shape:shapes[i].map(r=>r.slice()),color:colors[i],x:3,y:0};
      if(!valid(piece.shape,piece.x,piece.y)) endArcade('Game over');
    }
    function valid(shape,x,y){
      return shape.every((row,dy)=>row.every((v,dx)=>!v ||
        (x+dx>=0 && x+dx<W && y+dy>=0 && y+dy<H && !board[y+dy][x+dx])));
    }
    function fall(){
      if(valid(piece.shape,piece.x,piece.y+1)){piece.y++;return;}
      piece.shape.forEach((row,dy)=>row.forEach((v,dx)=>{if(v)board[piece.y+dy][piece.x+dx]=piece.color;}));
      let cleared=0;
      for(let y=H-1;y>=0;y--){
        if(board[y].every(Boolean)){board.splice(y,1);board.unshift(Array(W).fill(null));cleared++;y++;}
      }
      lines+=cleared;points+=[0,100,300,500,800][cleared]||0;
      if(cleared)window.GameAudio?.cue('power');
      score('tetris-score',points);score('tetris-lines',lines);spawn();
    }
    function input(d){
      if(active.paused) return;
      if(d==='left'||d==='right'){
        const x=piece.x+(d==='left'?-1:1);if(valid(piece.shape,x,piece.y))piece.x=x;
      } else if(d==='up'){
        const rot=piece.shape[0].map((_,i)=>piece.shape.map(r=>r[i]).reverse());
        for(const offset of [0,-1,1,-2,2]){
          if(valid(rot,piece.x+offset,piece.y)){piece.shape=rot;piece.x+=offset;break;}
        }
      } else if(d==='down'){fall();}
      else if(d==='drop'){
        while(valid(piece.shape,piece.x,piece.y+1))piece.y++;
        fall();
      }
      if(active)draw();
    }
    function block(x,y,color){ctx.fillStyle=color;ctx.fillRect(x*S+1,y*S+1,S-2,S-2);}
    function draw(msg){
      ctx.fillStyle='#101922';ctx.fillRect(0,0,cv.width,cv.height);
      board.forEach((r,y)=>r.forEach((c,x)=>{if(c)block(x,y,c);}));
      if(piece)piece.shape.forEach((r,y)=>r.forEach((v,x)=>{if(v)block(piece.x+x,piece.y+y,piece.color);}));
      overlay(ctx,cv,msg);
    }
    score('tetris-score',0);score('tetris-lines',0);byId('tetris-pause').textContent='⏸ Pause';
    spawn();startArcade('tetris',()=>{if(!active.paused)fall();},input,draw,500);
  };
  window.arcadeEngine = {startArcade, setSpeed, endArcade, send, stopArcade, pauseArcade, suspendArcade, getActive:()=>active};
})();
