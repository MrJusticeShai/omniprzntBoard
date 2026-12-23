// Photo cloning and feathered compositing for the difference game.
(function(){
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
  function poly(ctx,points,w,h){
    ctx.beginPath();points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](p.x*w,p.y*h));ctx.closePath();
  }
  function bounds(points){
    const x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y));
    return {x,y,w:Math.max(...points.map(p=>p.x))-x,h:Math.max(...points.map(p=>p.y))-y};
  }
  function overlaps(a,b,pad=0){
    return a.x<b.x+b.w+pad && a.x+a.w+pad>b.x && a.y<b.y+b.h+pad && a.y+a.h+pad>b.y;
  }
  function destination(box,target){
    return {x:target.x-box.w/2,y:target.y-box.h/2,w:box.w,h:box.h};
  }
  function photoSamples(source){
    const c=canvas(120,120),ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(source,0,0,120,120);
    const data=ctx.getImageData(0,0,120,120).data;
    return (x,y)=>{
      const i=(clamp(Math.round(y*119),0,119)*120+clamp(Math.round(x*119),0,119))*4;
      return [data[i],data[i+1],data[i+2]];
    };
  }
  const distance=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
  function autoPatches(source,count,manual){
    const sample=photoSamples(source),min=Math.min(source.width,source.height);
    const rx=min*.075/source.width,ry=min*.075/source.height,boxes=[];
    for(let row=0;row<8;row++)for(let col=0;col<8;col++){
      const x=rx+(1-2*rx)*(col+.2+Math.random()*.6)/8;
      const y=ry+(1-2*ry)*(row+.2+Math.random()*.6)/8;
      const box={x:x-rx,y:y-ry,w:rx*2,h:ry*2};
      const center=sample(x,y);
      let detail=0;
      for(let k=0;k<8;k++){
        const t=k*Math.PI/4;
        detail+=distance(center,sample(x+Math.cos(t)*rx*.65,y+Math.sin(t)*ry*.65));
      }
      boxes.push({box,x,y,detail});
    }
    const used=[],out=[];
    for(let n=0;n<count;n++){
      const pairs=[];
      for(const src of boxes)for(const dst of boxes){
        if(src===dst||overlaps(src.box,dst.box,.015)||
           used.some(b=>overlaps(b,dst.box,.025)||overlaps(b,src.box,.01))||
           manual.some(m=>overlaps(m.box,dst.box)||overlaps(m.dest,dst.box)))continue;
        let edge=0;
        for(let k=0;k<8;k++){
          const t=k*Math.PI/4,dx=Math.cos(t)*rx*.9,dy=Math.sin(t)*ry*.9;
          edge+=distance(sample(src.x+dx,src.y+dy),sample(dst.x+dx,dst.y+dy));
        }
        const contrast=distance(sample(src.x,src.y),sample(dst.x,dst.y));
        // Prefer similar borders, a quiet destination and visible central detail.
        const score=edge/8+dst.detail/16-Math.min(contrast,100)*.35-Math.min(src.detail/8,70)*.2;
        pairs.push({src,dst,score});
      }
      if(!pairs.length)break;
      pairs.sort((a,b)=>a.score-b.score);
      const pick=pairs[Math.floor(Math.random()*Math.min(12,pairs.length))];
      const p={kind:'clone',box:pick.src.box,dest:pick.dst.box,points:null};
      out.push(p);used.push(p.dest);
    }
    return out;
  }
  function recipe(setup,count,source){
    const manual=(setup.objects||[]).filter(o=>o.points?.length>=3&&o.target).map(o=>{
      const box=bounds(o.points);
      return {kind:'clone',box,dest:destination(box,o.target),points:o.points};
    }).filter(o=>o.box.w>0&&o.box.h>0&&o.dest.x>=0&&o.dest.y>=0&&
      o.dest.x+o.dest.w<=1&&o.dest.y+o.dest.h<=1);
    const special=[];
    if(setup.shirt?.length>=3)special.push({kind:'shirt',points:setup.shirt});
    if(setup.person?.length>=3 && setup.backdropId)special.push({kind:'background',points:setup.person});
    const candidates=special.concat(manual,autoPatches(source,count+1,manual));
    const changes=candidates.slice(0,count).map(p=>({...p,side:Math.random()<.5?'a':'b'}));
    return {changes,shared:candidates.slice(count,count+1)};
  }
  function clone(ctx,source,p){
    const w=source.width,h=source.height,b=p.box,d=p.dest;
    const sx=b.x*w,sy=b.y*h,sw=b.w*w,sh=b.h*h;
    if(sw<2||sh<2)return;
    const pad=Math.max(3,Math.round(Math.min(sw,sh)*.12));
    const tile=canvas(Math.ceil(sw+pad*2),Math.ceil(sh+pad*2)),t=tile.getContext('2d');
    t.drawImage(source,sx-pad,sy-pad,sw+pad*2,sh+pad*2,0,0,tile.width,tile.height);
    const mask=canvas(tile.width,tile.height),m=mask.getContext('2d');
    m.fillStyle='#fff';
    if(p.points){
      m.beginPath();
      p.points.forEach((q,i)=>m[i?'lineTo':'moveTo'](q.x*w-sx+pad,q.y*h-sy+pad));
      m.closePath();m.fill();
    }else{
      m.beginPath();m.ellipse(pad+sw/2,pad+sh/2,sw/2,sh/2,0,0,Math.PI*2);m.fill();
    }
    // Feather the cutout edge to blend the copied pixels into the photo.
    const soft=canvas(tile.width,tile.height),s=soft.getContext('2d');
    s.filter='blur('+Math.max(1,Math.min(sw,sh)*.035)+'px)';s.drawImage(mask,0,0);
    t.globalCompositeOperation='destination-in';t.drawImage(soft,0,0);t.globalCompositeOperation='source-over';
    const dx=d.x*w-pad,dy=d.y*h-pad;
    ctx.save();
    // The shadow follows the copied silhouette and the image beneath it remains visible.
    if(p.points){
      ctx.shadowColor='rgba(20,16,12,.23)';ctx.shadowBlur=Math.max(2,pad*.5);
      ctx.shadowOffsetX=pad*.12;ctx.shadowOffsetY=pad*.3;
    }
    ctx.drawImage(tile,dx,dy);ctx.restore();
  }
  function render(source,setup,rec,side,backdrop){
    const out=canvas(source.width,source.height),ctx=out.getContext('2d');
    ctx.drawImage(source,0,0);
    const edits=rec.changes.filter(p=>p.side===side);
    function mask(points,paint,invert=false){
      const layer=canvas(source.width,source.height),l=layer.getContext('2d');
      paint(l);
      const m=canvas(source.width,source.height),mc=m.getContext('2d');
      mc.fillStyle='#fff';
      if(invert)mc.fillRect(0,0,m.width,m.height);
      mc.globalCompositeOperation=invert?'destination-out':'source-over';
      poly(mc,points,m.width,m.height);mc.fill();
      const soft=canvas(m.width,m.height),sc=soft.getContext('2d');
      sc.filter='blur(2px)';sc.drawImage(m,0,0);
      l.globalCompositeOperation='destination-in';l.drawImage(soft,0,0);
      ctx.drawImage(layer,0,0);
    }
    for(const p of edits){
      if(p.kind==='background' && backdrop)mask(p.points,l=>l.drawImage(backdrop,0,0,source.width,source.height),true);
      if(p.kind==='shirt')mask(p.points,l=>{
        l.drawImage(source,0,0);l.globalCompositeOperation='color';
        l.fillStyle=side==='a'?'#3176a4':'#a34868';l.globalAlpha=.65;
        l.fillRect(0,0,source.width,source.height);
      });
    }
    rec.shared.forEach(p=>clone(ctx,source,p));
    edits.filter(p=>p.kind==='clone').forEach(p=>clone(ctx,source,p));
    return out;
  }
  function hit(p,point){
    if(p.kind==='background')return !inside(point,p.points);
    if(p.kind==='shirt')return inside(point,p.points);
    // Previously saved rounds retain their original region descriptions.
    if(p.kind!=='clone'&&p.kind!=='ai'){
      if(p.poly)return p.kind==='scene'?!inside(point,p.poly):inside(point,p.poly);
      if(!p.size)return false;
      return Math.abs(point.x-p.x)<p.size*.65 && Math.abs(point.y-p.y)<p.size*.65;
    }
    const d=p.dest;
    return point.x>=d.x-.012&&point.x<=d.x+d.w+.012&&point.y>=d.y-.012&&point.y<=d.y+d.h+.012;
  }
  function inside(p,points){
    let yes=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];
      if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes;
    }
    return yes;
  }
  window.PhotoArt={canvas,poly,bounds,destination,recipe,render,hit};
})();
