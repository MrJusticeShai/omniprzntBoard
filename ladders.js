(function(){
  'use strict';
  const el=id=>document.getElementById(id), canvas=el('sl-board'), ctx=canvas.getContext('2d');
  const ladders={4:14,9:31,20:38,28:84,40:59,51:67,63:81,71:91};
  const snakes={17:7,54:34,62:19,64:60,87:24,93:73,95:75,99:78};
  const palette=['#ed263d','#159b51','#087fcb','#f4dc35','#fff9e9'];
  const pieces=[['heart','❤️ Heart'],['star','⭐ Star'],['bear','🐻 Bear'],['flower','🌸 Flower'],['diamond','💎 Diamond'],['moon','🌙 Moon']];
  const icons=Object.fromEntries(pieces.map(([k,v])=>[k,v.split(' ')[0]]));
  const photos=new Map();
  let positions=[0,0], turn=0, winner=-1, busy=false, started=false, generation=0, die=null, moving=null;
  function name(i){return el('sl-name'+(i+1)).value.trim()||('Player '+(i+1));}
  function center(n){
    const row=Math.floor((Math.max(1,n)-1)/10), col=(Math.max(1,n)-1)%10;
    return {x:(row%2?9-col:col)*60+30,y:(9-row)*60+30};
  }
  function curve(a,b){
    const p=center(a),q=center(b),dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
    const sign=a%2?1:-1, ox=-dy/len*38*sign,oy=dx/len*38*sign;
    return [p,{x:p.x+dx*.3+ox,y:p.y+dy*.3+oy},{x:p.x+dx*.7-ox,y:p.y+dy*.7-oy},q];
  }
  function at(c,t){
    const u=1-t;
    return {x:u*u*u*c[0].x+3*u*u*t*c[1].x+3*u*t*t*c[2].x+t*t*t*c[3].x,
      y:u*u*u*c[0].y+3*u*u*t*c[1].y+3*u*t*t*c[2].y+t*t*t*c[3].y};
  }
  function pathCurve(c){
    ctx.beginPath();ctx.moveTo(c[0].x,c[0].y);
    ctx.bezierCurveTo(c[1].x,c[1].y,c[2].x,c[2].y,c[3].x,c[3].y);
  }
  function ladder(a,b){
    const p=center(a),q=center(b),dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);
    const ox=-dy/len*10,oy=dx/len*10;
    ctx.lineCap='round';ctx.strokeStyle='#232129';ctx.lineWidth=5;
    for(const s of [-1,1]){
      ctx.beginPath();ctx.moveTo(p.x+s*ox,p.y+s*oy);ctx.lineTo(q.x+s*ox,q.y+s*oy);ctx.stroke();
    }
    const count=Math.max(3,Math.floor(len/19));
    for(let i=1;i<count;i++){
      const x=p.x+dx*i/count,y=p.y+dy*i/count;
      ctx.beginPath();ctx.moveTo(x-ox,y-oy);ctx.lineTo(x+ox,y+oy);ctx.stroke();
    }
  }
  function snake(a,b,i){
    const c=curve(a,b), shades=['#9b54b8','#e09931','#55b64c','#b75b7d','#44a1bb'];
    ctx.lineCap='round';pathCurve(c);ctx.strokeStyle='#252039';ctx.lineWidth=19;ctx.stroke();
    pathCurve(c);ctx.strokeStyle=shades[i%shades.length];ctx.lineWidth=14;ctx.stroke();
    for(let j=2;j<28;j++){
      const p=at(c,j/30);ctx.fillStyle=j%2?'#f9dd9a':'#f2b8d7';
      ctx.beginPath();ctx.arc(p.x,p.y,2.8,0,Math.PI*2);ctx.fill();
    }
    const p=c[0],n=at(c,.04),angle=Math.atan2(p.y-n.y,p.x-n.x);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
    ctx.fillStyle=shades[i%shades.length];ctx.strokeStyle='#252039';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(2,0,14,10,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(5,-5,3.4,0,Math.PI*2);ctx.arc(5,5,3.4,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#252039';ctx.beginPath();ctx.arc(6,-5,1.6,0,Math.PI*2);ctx.arc(6,5,1.6,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  function token(i,p){
    const choice=el('sl-piece'+(i+1)).value, img=photos.get(choice);
    ctx.save();ctx.shadowColor='#0008';ctx.shadowBlur=5;ctx.shadowOffsetY=3;
    ctx.fillStyle=i?'#146dc0':'#d52b65';ctx.beginPath();ctx.arc(p.x,p.y,18,0,Math.PI*2);ctx.fill();
    ctx.shadowColor='transparent';ctx.beginPath();ctx.arc(p.x,p.y,15,0,Math.PI*2);ctx.clip();
    if(img && img.complete && img.naturalWidth){
      const s=Math.min(img.naturalWidth,img.naturalHeight);
      ctx.drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,p.x-15,p.y-15,30,30);
    }else{
      ctx.fillStyle='#fff';ctx.font='23px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(icons[choice]||'●',p.x,p.y+1);
    }
    ctx.restore();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,17,0,Math.PI*2);ctx.stroke();
  }
  function dice(value,angle){
    ctx.save();ctx.translate(300,300);ctx.rotate(angle);
    ctx.shadowColor='#0008';ctx.shadowBlur=15;ctx.shadowOffsetY=5;
    ctx.fillStyle='#fff9ed';ctx.strokeStyle='#392d3f';ctx.lineWidth=4;
    ctx.beginPath();ctx.roundRect(-48,-48,96,96,17);ctx.fill();ctx.stroke();ctx.shadowColor='transparent';
    const spots={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],
      4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],
      6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
    ctx.fillStyle='#31263a';spots[value].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x*25,y*25,7,0,Math.PI*2);ctx.fill();});
    ctx.restore();
  }
  function draw(){
    for(let n=1;n<=100;n++){
      const p=center(n), row=Math.floor((n-1)/10), col=Math.floor(p.x/60);
      ctx.fillStyle=palette[(col*3+row*2+(col*row)%3)%5];ctx.fillRect(p.x-30,p.y-30,60,60);
      ctx.strokeStyle='#252129';ctx.lineWidth=2;ctx.strokeRect(p.x-30,p.y-30,60,60);
    }
    Object.entries(ladders).forEach(([a,b])=>ladder(+a,b));
    Object.entries(snakes).forEach(([a,b],i)=>snake(+a,b,i));
    ctx.textBaseline='top';ctx.textAlign='left';ctx.font='bold 15px sans-serif';
    for(let n=1;n<=100;n++){
      const p=center(n);ctx.fillStyle='#fff9e9';ctx.fillRect(p.x-29,p.y-29,n===100?30:23,17);
      ctx.fillStyle='#24212b';ctx.fillText(n,p.x-27,p.y-28);
    }
    positions.forEach((n,i)=>{
      if(moving && moving.player===i){token(i,moving.point);return;}
      const p=center(n),same=positions[0]===positions[1];
      token(i,{x:p.x+(same?(i?11:-11):0),y:p.y+5});
    });
    if(die)dice(die.value,die.angle);
  }
  function setBusy(v){
    busy=v;el('sl-roll').disabled=v||winner>=0;el('sl-skip').disabled=v||winner>=0;
    el('sl-setup').querySelectorAll('input,select').forEach(e=>{e.disabled=started;});
  }
  function status(text){
    el('sl-status').textContent=text;
    el('sl-turn').textContent=winner>=0?name(winner)+' wins!':name(turn)+'’s turn · '+(positions[turn]||'Start');
  }
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function delay(ms,g){await wait(ms);return generation===g;}
  async function moveTo(i,dest,g,slide){
    const from=positions[i], c=slide==='snake'?curve(from,dest):null, a=center(from),b=center(dest);
    const steps=slide?12:1;
    for(let k=1;k<=steps;k++){
      const t=k/steps;
      moving={player:i,point:c?at(c,t):{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}};
      draw();if(!await delay(slide?55:115,g))return false;
    }
    positions[i]=dest;moving=null;draw();return true;
  }
  el('sl-roll').onclick=async()=>{
    if(busy||winner>=0)return;
    const g=generation,i=turn;started=true;setBusy(true);status(name(i)+' is rolling…');
    window.GameAudio?.cue('roll');
    for(let k=0;k<12;k++){
      die={value:1+Math.floor(Math.random()*6),angle:k*.65};draw();
      if(!await delay(70,g))return;
    }
    const roll=1+Math.floor(Math.random()*6);die={value:roll,angle:0};draw();
    status(name(i)+' rolled '+roll);
    if(!await delay(550,g))return;
    die=null;const dest=positions[i]+roll;
    let message=name(i)+' rolled '+roll;
    if(dest>100)message+=' · Exact roll needed';
    else{
      for(let n=positions[i]+1;n<=dest;n++){if(!await moveTo(i,n,g,null))return;}
      if(ladders[dest]||snakes[dest]){
        const end=ladders[dest]||snakes[dest], kind=ladders[dest]?'ladder':'snake';
        status(name(i)+' · '+kind+' to '+end);window.GameAudio?.cue(kind==='ladder'?'power':'hit');
        if(!await delay(350,g)||!await moveTo(i,end,g,kind))return;
        message+=' · '+kind+' to '+end;
      }
      if(positions[i]===100){winner=i;setBusy(false);status(name(i)+' reached 100!');window.GameAudio?.cue('win');draw();return;}
    }
    status(message);if(!await delay(900,g))return;
    turn=1-i;setBusy(false);status(message);draw();
  };
  el('sl-skip').onclick=async()=>{
    if(busy||winner>=0)return;
    const g=generation;started=true;setBusy(true);status(name(turn)+' skipped the turn');
    if(!await delay(900,g))return;
    turn=1-turn;setBusy(false);status('Turn skipped');draw();
  };
  function reset(){
    generation++;positions=[0,0];turn=0;winner=-1;busy=false;started=false;die=null;moving=null;
    setBusy(false);status('Choose your pieces, then roll');draw();
  }
  function refreshPieces(){
    const gallery=typeof gphotos!=='undefined'?gphotos:[];
    [0,1].forEach(i=>{
      const select=el('sl-piece'+(i+1)), prior=select.value;
      select.replaceChildren();
      pieces.forEach(([v,label])=>select.add(new Option(label,v)));
      gallery.forEach((p,j)=>{
        const key='photo:'+p.id;select.add(new Option(p.cap||('Gallery photo '+(j+1)),key));
        if(!photos.has(key)){
          const img=new Image();photos.set(key,img);img.onload=draw;img.src=cThumb(p.publicId);
        }
      });
      select.value=Array.from(select.options).some(o=>o.value===prior)?prior:pieces[i][0];
    });draw();
  }
  [1,2].forEach(i=>{
    el('sl-piece'+i).onchange=draw;
    el('sl-name'+i).oninput=()=>status('Ready');
  });
  el('sl-reset').onclick=reset;
  el('game-ladders').addEventListener('toggle',()=>{if(el('game-ladders').open && !started)refreshPieces();});
  refreshPieces();reset();
})();
