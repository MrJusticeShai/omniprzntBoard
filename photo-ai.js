(function(){
  'use strict';
  const canvas=window.PhotoArt.canvas;
  async function generate(source,count){
    if(location.protocol!=='http:'||!['localhost','127.0.0.1'].includes(location.hostname))
      throw new Error('AI vault editing requires the local board server. See AI-VAULT.md.');
    let status;
    try{status=await (await fetch('/api/spot-status')).json();}catch(e){}
    if(!status?.ready)throw new Error('Start the local board server with OPENAI_API_KEY set. See AI-VAULT.md.');
    const square=canvas(1024,1024),ctx=square.getContext('2d');
    ctx.fillStyle='#e7e7e7';ctx.fillRect(0,0,1024,1024);
    const scale=Math.min(960/source.width,960/source.height);
    const w=Math.round(source.width*scale),h=Math.round(source.height*scale);
    const x=Math.floor((1024-w)/2),y=Math.floor((1024-h)/2);
    ctx.drawImage(source,x,y,w,h);
    const area={x:x/1024,y:y/1024,width:w/1024,height:h/1024};
    const response=await fetch('/api/spot-edit',{method:'POST',
      headers:{'Content-Type':'application/json','X-Spot-Request':'1'},
      body:JSON.stringify({image:square.toDataURL('image/png'),area,count})});
    let data;
    try{data=await response.json();}catch(e){throw new Error('The local AI server is unavailable.');}
    if(!response.ok){
      const error=new Error(data.error||'Image editing failed.');
      error.unverified=response.status===422;throw error;
    }
    const edited=await window.PhotoVault.decode(await (await fetch(data.image)).blob());
    try{
      const a=canvas(source.width,source.height),b=canvas(source.width,source.height);
      const ac=a.getContext('2d'),bc=b.getContext('2d');
      ac.drawImage(source,0,0);bc.drawImage(source,0,0);
      const regions=data.regions.map(r=>({kind:'ai',dest:{
        x:(r.x-area.x)/area.width,y:(r.y-area.y)/area.height,
        w:r.width/area.width,h:r.height/area.height},description:r.description}));
      if(regions.length!==count)throw new Error('The service returned too few differences.');
      // Put changes on both boards so the original is harder to identify.
      const order=regions.map((_,i)=>i);
      for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
      order.forEach((index,i)=>{
        const r=regions[index].dest,dx=r.x*source.width,dy=r.y*source.height;
        const dw=r.w*source.width,dh=r.h*source.height;
        const sx=r.x*w+x,sy=r.y*h+y,sw=r.w*w,sh=r.h*h;
        const tw=Math.max(2,Math.round(dw)),th=Math.max(2,Math.round(dh));
        const tile=canvas(tw,th),tc=tile.getContext('2d');
        tc.drawImage(edited,sx,sy,sw,sh,0,0,tw,th);
        const original=canvas(tw,th),oc=original.getContext('2d');
        oc.drawImage(source,dx,dy,dw,dh,0,0,tw,th);
        const p=tc.getImageData(0,0,tw,th).data,q=oc.getImageData(0,0,tw,th).data;
        let diff=0;
        for(let k=0;k<p.length;k+=4)diff+=(Math.abs(p[k]-q[k])+Math.abs(p[k+1]-q[k+1])+Math.abs(p[k+2]-q[k+2]))/3;
        if(diff/(tw*th)<4)throw new Error('A reported change was too subtle. Generate again.');
        const mask=canvas(tw,th),mc=mask.getContext('2d');
        const feather=Math.max(1,Math.min(tw,th)*.08);
        mc.fillStyle='#fff';mc.fillRect(feather,feather,tw-feather*2,th-feather*2);
        const soft=canvas(tw,th),sc=soft.getContext('2d');
        sc.filter='blur('+feather+'px)';sc.drawImage(mask,0,0);
        tc.globalCompositeOperation='destination-in';tc.drawImage(soft,0,0);
        (i%2?ac:bc).drawImage(tile,dx,dy,dw,dh);
      });
      return {a,b,regions};
    }finally{edited.close?.();}
  }
  window.PhotoAI={generate};
})();
