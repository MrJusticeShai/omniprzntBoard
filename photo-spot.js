(function(){
  'use strict';
  const el=id=>document.getElementById(id), V=window.PhotoVault, Art=window.PhotoArt;
  const boards=[el('spot-a'),el('spot-b')];
  let source=null, base=null, active=null, pictures=[], found=new Set(), hint=-1;
  let sourceVersion=0, roundVersion=0, building=false, stop=false, page=0, catalog=[], rewardUrl=null, cursor=null;
  const tell=s=>{el('spot-msg').textContent=s;};
  const vaultTell=s=>{el('vault-status').textContent=s;};
  const galleryId=p=>'gallery:'+p.id;
  const gallery=()=>typeof gphotos==='undefined'?[]:gphotos;
  function releasePictures(){
    pictures.forEach(p=>{if(p.close)p.close();});pictures=[];
    if(rewardUrl){URL.revokeObjectURL(rewardUrl);rewardUrl=null;}
    el('spot-original').removeAttribute('src');el('spot-reward').hidden=true;
  }
  async function ensureSource(id){
    let s=await V.get('sources',id);
    if(s)return s;
    const p=gallery().find(p=>galleryId(p)===id);
    if(!p)throw new Error('Photo is no longer available.');
    s={id,name:p.cap||'Gallery photo',blob:await V.galleryBlob(p),setup:{}};
    await V.put('sources',s);return s;
  }
  async function refreshSources(preferred){
    const select=el('spot-photo'), prior=preferred||select.value;
    let saved=[];
    try{saved=await V.all('sources');}catch(e){vaultTell('Device storage is unavailable: '+e.message);}
    const entries=new Map();
    gallery().forEach((p,i)=>entries.set(galleryId(p),p.cap||'Gallery photo '+(i+1)));
    saved.forEach(s=>{if(!entries.has(s.id))entries.set(s.id,s.name);});
    select.replaceChildren(new Option('Choose a photo',''));
    entries.forEach((name,id)=>select.add(new Option(name,id)));
    if(entries.has(prior))select.value=prior;
    else if(!source && entries.size)select.value=entries.keys().next().value;
    if(select.value && select.value!==source?.id)await selectSource(select.value);
  }
  async function selectSource(id,auto=true){
    if(!id)return;
    const version=++sourceVersion;++roundVersion;
    source=null;base=null;active=null;found=new Set();releasePictures();drawBoards();
    tell('Opening photo…');
    try{
      const s=await ensureSource(id), c=await V.sourceCanvas(s.blob);
      if(version!==sourceVersion)return;
      source=s;base=c;el('spot-photo').value=id;
      tell('Photo ready. Generate a new round or vault to create AI edits.');
    }catch(e){if(version===sourceVersion)tell(e.message||'Could not open photo.');}
  }
  function canvasPoint(e,c){
    const r=c.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),
      y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};
  }
  async function makeRound(s,c,count){
    const {a,b,regions}=await window.PhotoAI.generate(c,count);
    const [ab,bb]=await Promise.all([V.blob(a),V.blob(b)]);
    const thumb=Art.canvas(180,Math.round(180*a.height/a.width));
    thumb.getContext('2d').drawImage(a,0,0,thumb.width,thumb.height);
    return {round:{id:V.id(),version:3,sourceId:s.id,title:s.name+' · '+count+' differences',a:ab,b:bb,
      regions,created:Date.now()},thumb:await V.blob(thumb,'image/jpeg',.72)};
  }
  function consent(message){
    return confirm(message+' Photos will be sent to OpenAI for AI editing and verification. API charges apply. Continue?');
  }
  async function newRound(){
    if(!source||!base){tell('Choose a photo first.');return;}
    if(!consent('Generate one round?'))return;
    const version=++roundVersion,s=source,c=base;
    tell('Generating and checking realistic edits. This may take a few minutes…');
    el('spot-new').disabled=true;
    try{
      const result=await makeRound(s,c,Number(el('spot-difficulty').value));
      if(version===roundVersion)await playRound(result.round,s,version);
    }catch(e){if(version===roundVersion)tell(e.message||'Could not create the round.');}
    finally{el('spot-new').disabled=false;}
  }
  async function playRound(round,s,version){
    const decoded=await Promise.all([V.decode(round.a),V.decode(round.b)]);
    if(version!==roundVersion){decoded.forEach(p=>p.close?.());return;}
    releasePictures();pictures=decoded;active={round,source:s};found=new Set();hint=-1;cursor=null;
    el('spot-total').textContent=round.regions.length;tell('Find every difference to reveal the original.');drawBoards();
  }
  function markRegion(ctx,f,w,h,color){
    ctx.save();ctx.strokeStyle=color;ctx.lineWidth=Math.max(3,w/180);ctx.setLineDash([8,5]);
    if(f.kind==='clone'||f.kind==='ai'){
      const d=f.dest;ctx.strokeRect(d.x*w,d.y*h,d.w*w,d.h*h);
    }
    else if(f.kind==='background'||f.kind==='shirt'){Art.poly(ctx,f.points,w,h);ctx.stroke();}
    else if(f.poly){Art.poly(ctx,f.poly,w,h);ctx.stroke();}
    else{
      const r=f.size*Math.min(w,h)/100;
      ctx.beginPath();
      if(f.kind==='earrings'){
        ctx.ellipse(f.x*w-47*r,f.y*h,15*r,24*r,0,0,Math.PI*2);
        ctx.moveTo(f.x*w+62*r,f.y*h);ctx.ellipse(f.x*w+47*r,f.y*h,15*r,24*r,0,0,Math.PI*2);
      }else ctx.ellipse(f.x*w,f.y*h,55*r,42*r,0,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawBoards(){
    boards.forEach((c,i)=>{
      const p=pictures[i];if(!p){c.width=600;c.height=450;return;}
      c.width=p.width||p.naturalWidth;c.height=p.height||p.naturalHeight;
      const ctx=c.getContext('2d');ctx.drawImage(p,0,0,c.width,c.height);
      found.forEach(n=>markRegion(ctx,active.round.regions[n],c.width,c.height,'#4dffa4'));
      if(hint>=0&&!found.has(hint))markRegion(ctx,active.round.regions[hint],c.width,c.height,'#ffdf65');
      if(cursor&&document.activeElement===c){
        const x=cursor.x*c.width,y=cursor.y*c.height;
        ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-12,y);ctx.lineTo(x+12,y);
        ctx.moveTo(x,y-12);ctx.lineTo(x,y+12);ctx.stroke();
      }
    });
    el('spot-score').textContent=found.size;
  }
  function mark(p){
    if(!active||found.size===active.round.regions.length)return;
    const c=boards[0],regions=active.round.regions;
    // Specific objects take priority over the broad scenery region.
    const order=regions.map((f,i)=>i).sort((a,b)=>Number(regions[a].kind==='scene')-Number(regions[b].kind==='scene'));
    const n=order.find(i=>!found.has(i)&&Art.hit(regions[i],p,c.width,c.height));
    if(n!==undefined){found.add(n);hint=-1;tell('Found one!');}
    else tell('Try another area.');
    if(found.size===regions.length){
      tell('All found! Original unlocked.');
      el('spot-reward').hidden=false;rewardUrl=URL.createObjectURL(active.source.blob);
      el('spot-original').src=rewardUrl;
    }
    drawBoards();
  }
  boards.forEach(c=>{
    c.onclick=e=>{cursor=null;mark(canvasPoint(e,c));};
    c.onfocus=()=>{cursor={x:.5,y:.5};drawBoards();};
    c.onblur=()=>{cursor=null;drawBoards();};
    c.onkeydown=e=>{
      const d={ArrowLeft:[-.015,0],ArrowRight:[.015,0],ArrowUp:[0,-.015],ArrowDown:[0,.015]}[e.key];
      if(d){e.preventDefault();e.stopPropagation();cursor=cursor||{x:.5,y:.5};
        cursor.x=Math.max(0,Math.min(1,cursor.x+d[0]));cursor.y=Math.max(0,Math.min(1,cursor.y+d[1]));drawBoards();}
      else if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(cursor)mark(cursor);}
    };
  });
  el('spot-photo').onchange=()=>{if(el('spot-photo').value)selectSource(el('spot-photo').value);};
  el('spot-file').onchange=async()=>{
    const f=el('spot-file').files[0];if(!f)return;
    const s={id:'local:'+V.id(),name:f.name,blob:f,setup:{}};
    try{await V.put('sources',s);await refreshSources(s.id);}
    catch(e){tell('Could not save this photo on the device: '+e.message);}
  };
  el('spot-new').onclick=newRound;
  el('spot-hint').onclick=()=>{
    if(!active)return;
    hint=active.round.regions.findIndex((_,i)=>!found.has(i));
    tell(hint<0?'All differences found.':'Look at the yellow outline.');drawBoards();
  };
  function showPage(reset=false){
    if(reset){
      page=0;el('vault-grid').replaceChildren();
      el('vault-grid').querySelectorAll('img').forEach(im=>URL.revokeObjectURL(im.src));
    }
    const grid=el('vault-grid');
    for(const item of catalog.slice(page,page+24)){
      const card=document.createElement('button');card.type='button';card.className='vault-card';
      const img=document.createElement('img'),url=URL.createObjectURL(item.thumb);
      img.src=url;img.alt='Preview of an altered picture';
      const label=document.createElement('span');label.textContent=item.title+(item.version===3?'':' · Earlier style');
      card.append(img,label);card.onclick=()=>openStored(item.id);
      grid.appendChild(card);
    }
    page+=24;el('vault-more').hidden=page>=catalog.length;
  }
  async function refreshVault(){
    try{
      catalog=(await V.all('catalog')).sort((a,b)=>b.created-a.created);
      const grid=el('vault-grid');
      grid.querySelectorAll('img').forEach(im=>URL.revokeObjectURL(im.src));
      showPage(true);vaultTell(catalog.length+' rounds saved on this device.');
    }catch(e){vaultTell('Vault storage is unavailable: '+e.message);}
  }
  async function openStored(id){
    const version=++roundVersion;tell('Opening saved round…');
    try{
      const round=await V.get('rounds',id);
      if(!round)throw new Error('This round was removed.');
      const s=await ensureSource(round.sourceId);
      if(version!==roundVersion)return;
      if(source?.id!==s.id)await selectSource(s.id,false);
      // Selecting a source invalidates earlier rounds.
      const latest=roundVersion;
      await playRound(round,s,latest);
      el('game-spot').scrollIntoView({behavior:'smooth',block:'start'});
    }catch(e){tell(e.message||'Could not open saved round.');}
  }
  el('vault-build').onclick=async()=>{
    if(building)return;
    const ids=el('vault-all').checked?gallery().map(galleryId):(source?[source.id]:[]);
    if(!ids.length){vaultTell('Choose a photo first.');return;}
    const count=Number(el('vault-count').value);
    if(!consent('Generate up to '+(count*ids.length)+' rounds, with two API calls per round?'))return;
    building=true;stop=false;el('vault-build').disabled=true;let saved=0,skipped=0;
    try{
      for(const id of ids){
        if(stop)break;
        const s=await ensureSource(id),c=await V.sourceCanvas(s.blob);
        for(let i=0;i<count&&!stop;i++){
          vaultTell('Generating '+s.name+' · '+(i+1)+' / '+count+' · '+saved+' saved');
          try{
            const result=await makeRound(s,c,countForVault());
            await V.saveRound(result.round,result.thumb);saved++;
          }catch(e){
            if(e.unverified){skipped++;continue;}
            throw e;
          }
          await new Promise(resolve=>setTimeout(resolve,0));
        }
      }
      await refreshVault();vaultTell((stop?'Stopped. ':'Finished. ')+saved+' saved, '+skipped+' unverified edits skipped.');
    }catch(e){
      await refreshVault();vaultTell('Saved '+saved+' rounds. '+(e.message||'Storage may be full.'));
    }finally{building=false;el('vault-build').disabled=false;}
  };
  function countForVault(){return Number(el('spot-difficulty').value);}
  el('vault-stop').onclick=()=>{stop=true;};
  el('vault-more').onclick=()=>showPage();
  el('vault-clear-rounds').onclick=async()=>{
    if(building){vaultTell('Stop generation first.');return;}
    if(!confirm('Delete all saved vault rounds on this device? Your photos and setups will stay.'))return;
    try{await V.clearRounds();await refreshVault();}catch(e){vaultTell(e.message||'Could not clear vault.');}
  };
  el('game-spot').addEventListener('toggle',()=>{
    if(el('game-spot').open){refreshSources();refreshVault();}
  });
  refreshSources();refreshVault();
})();
