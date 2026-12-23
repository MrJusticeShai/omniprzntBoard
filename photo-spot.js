(function(){
  'use strict';
  const el=id=>document.getElementById(id), V=window.PhotoVault, Art=window.PhotoArt;
  const boards=[el('spot-a'),el('spot-b')], map=el('vault-map');
  let source=null, base=null, setup={}, draft=[], active=null, pictures=[], found=new Set(), hint=-1;
  let sourceVersion=0, roundVersion=0, building=false, stop=false, page=0, catalog=[], rewardUrl=null, cursor=null, pending=null;
  const copy=o=>JSON.parse(JSON.stringify(o||{}));
  const tell=s=>{el('spot-msg').textContent=s;};
  const vaultTell=s=>{el('vault-status').textContent=s;};
  const setupTell=s=>{el('vault-setup-msg').textContent=s;};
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
    const bg=el('vault-backdrop'), old=bg.value;
    bg.replaceChildren(new Option('Choose a backdrop photo',''));
    entries.forEach((name,id)=>{if(id!==select.value)bg.add(new Option(name,id));});
    if(Array.from(bg.options).some(o=>o.value===old))bg.value=old;
    if(select.value && select.value!==source?.id)await selectSource(select.value);
  }
  async function selectSource(id,auto=true){
    if(!id)return;
    const version=++sourceVersion;++roundVersion;
    source=null;base=null;draft=[];pending=null;active=null;found=new Set();releasePictures();drawBoards();
    tell('Opening photo…');setupTell('');
    try{
      const s=await ensureSource(id), c=await V.sourceCanvas(s.blob);
      if(version!==sourceVersion)return;
      source=s;base=c;setup=copy(s.setup);setup.backdropId=setup.backdropId||'';
      el('spot-photo').value=id;
      const bg=el('vault-backdrop');
      if(Array.from(bg.options).some(o=>o.value===setup.backdropId))bg.value=setup.backdropId;
      else bg.value='';
      drawMap();setupTell('Trace an object, finish its outline, then tap where to copy it.');
      if(auto)await newRound();else tell('Photo ready.');
    }catch(e){if(version===sourceVersion)tell(e.message||'Could not open photo.');}
  }
  function canvasPoint(e,c){
    const r=c.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),
      y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))};
  }
  function drawMap(){
    if(!base)return;
    map.width=base.width;map.height=base.height;
    const ctx=map.getContext('2d');ctx.drawImage(base,0,0);
    const colors={person:'#4de6a8',shirt:'#ff7ba6'};
    ['person','shirt'].forEach(k=>{
      if(setup[k]?.length>=3){
        Art.poly(ctx,setup[k],map.width,map.height);ctx.fillStyle=colors[k]+'33';ctx.fill();
        ctx.strokeStyle=colors[k];ctx.lineWidth=3;ctx.stroke();
      }
    });
    if(draft.length){
      Art.poly(ctx,draft,map.width,map.height);ctx.strokeStyle='#ffdf65';ctx.lineWidth=3;ctx.stroke();
      draft.forEach(p=>{ctx.beginPath();ctx.arc(p.x*map.width,p.y*map.height,5,0,Math.PI*2);ctx.fillStyle='#ffdf65';ctx.fill();});
    }
    (setup.objects||[]).forEach(o=>{
      Art.poly(ctx,o.points,map.width,map.height);ctx.strokeStyle='#ffdf65';ctx.lineWidth=2;ctx.stroke();
      const d=Art.destination(Art.bounds(o.points),o.target);
      ctx.strokeRect(d.x*map.width,d.y*map.height,d.w*map.width,d.h*map.height);
    });
  }
  map.onclick=e=>{
    if(!base)return;
    const p=canvasPoint(e,map),kind=el('vault-tool').value;
    if(pending){
      const d=Art.destination(Art.bounds(pending),p);
      if(d.x<0||d.y<0||d.x+d.w>1||d.y+d.h>1){setupTell('Choose a place where the whole copy fits.');return;}
      (setup.objects||(setup.objects=[])).push({points:pending,target:p});
      pending=null;setupTell('Copy placed. Trace another object or save the setup.');
    }else {draft.push(p);setupTell(draft.length+' outline points. Finish the outline when done.');}
    drawMap();
  };
  el('vault-tool').onchange=()=>{draft=[];pending=null;drawMap();setupTell('Tap to mark the selected area.');};
  el('vault-finish').onclick=()=>{
    const k=el('vault-tool').value;
    if(draft.length<3){setupTell('Mark at least three points.');return;}
    if(k==='object'){pending=draft.slice();draft=[];drawMap();setupTell('Tap an empty place for the copy.');return;}
    setup[k]=draft.slice();draft=[];drawMap();setupTell('Outline finished. Save setup to use it in new rounds.');
  };
  el('vault-clear').onclick=()=>{
    const k=el('vault-tool').value;
    if(draft.length)draft.pop();
    else if(pending)pending=null;
    else if(k==='object')setup.objects?.pop();
    else delete setup[k];
    drawMap();setupTell('Last mark removed.');
  };
  el('vault-save').onclick=async()=>{
    if(!source)return;
    if(draft.length||pending){setupTell('Finish the outline and place the copy first.');return;}
    try{
      setup.backdropId=el('vault-backdrop').value;
      source={...source,setup:copy(setup)};await V.put('sources',source);
      setupTell('Setup saved on this device. New rounds will use these marks.');
    }catch(e){setupTell('Could not save setup: '+e.message);}
  };
  async function backdropFor(config){
    if(!config.backdropId)return null;
    const s=await ensureSource(config.backdropId);return V.sourceCanvas(s.blob);
  }
  async function makeRound(s,c,config,count,backdrop){
    const rec=Art.recipe(config,count,c);
    const a=Art.render(c,config,rec,'a',backdrop),b=Art.render(c,config,rec,'b',backdrop);
    const [ab,bb]=await Promise.all([V.blob(a),V.blob(b)]);
    const thumb=Art.canvas(180,Math.round(180*a.height/a.width));
    thumb.getContext('2d').drawImage(a,0,0,thumb.width,thumb.height);
    return {round:{id:V.id(),version:2,sourceId:s.id,title:s.name+' · '+count+' differences',a:ab,b:bb,
      regions:rec.changes,created:Date.now()},thumb:await V.blob(thumb,'image/jpeg',.72)};
  }
  async function newRound(){
    if(!source||!base){tell('Choose a photo first.');return;}
    const version=++roundVersion,s=source,c=base,config=copy(setup);
    tell('Creating two pictures…');
    try{
      const backdrop=await backdropFor(config);
      const result=await makeRound(s,c,config,Number(el('spot-difficulty').value),backdrop);
      if(version!==roundVersion)return;
      await playRound(result.round,s,version);
    }catch(e){if(version===roundVersion)tell(e.message||'Could not create the round.');}
  }
  async function playRound(round,s,version){
    const decoded=await Promise.all([V.decode(round.a),V.decode(round.b)]);
    if(version!==roundVersion){decoded.forEach(p=>p.close?.());return;}
    releasePictures();pictures=decoded;active={round,source:s};found=new Set();hint=-1;cursor=null;
    el('spot-total').textContent=round.regions.length;tell('Find every difference to reveal the original.');drawBoards();
  }
  function markRegion(ctx,f,w,h,color){
    ctx.save();ctx.strokeStyle=color;ctx.lineWidth=Math.max(3,w/180);ctx.setLineDash([8,5]);
    if(f.kind==='clone'){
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
  el('spot-new').onclick=newRound;el('spot-difficulty').onchange=newRound;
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
      const label=document.createElement('span');label.textContent=item.title+(item.version===2?'':' · Earlier style');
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
    building=true;stop=false;el('vault-build').disabled=true;
    const count=Number(el('vault-count').value);let saved=0;
    try{
      for(const id of ids){
        if(stop)break;
        const s=await ensureSource(id),c=await V.sourceCanvas(s.blob),config=copy(s.setup);
        const backdrop=await backdropFor(config);
        for(let i=0;i<count&&!stop;i++){
          vaultTell('Generating '+s.name+' · '+(i+1)+' / '+count+' · '+saved+' saved');
          const result=await makeRound(s,c,config,countForVault(),backdrop);
          await V.saveRound(result.round,result.thumb);saved++;
          await new Promise(resolve=>setTimeout(resolve,0));
        }
      }
      await refreshVault();vaultTell((stop?'Stopped. ':'Finished. ')+saved+' new rounds saved.');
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
