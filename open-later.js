(function(){
  'use strict';
  const opened=new Set();
  let capsules=window.ld('f_open_later',[]);
  if(!Array.isArray(capsules))capsules=[];
  const retiredIds=new Set(['new-year-2027-note','togetherapart-love-letter-20270101','our-story-starlight-film-v1','togetherapart-other-film-20270101']);
  function currentCapsules(items){
    const seen=new Set();
    return (Array.isArray(items)?items:[]).filter(item=>{
      if(!item||!item.id||retiredIds.has(item.id)||seen.has(item.id))return false;
      seen.add(item.id);return true;
    });
  }
  capsules=currentCapsules(capsules);
  window.sv('f_open_later',capsules);

  const byId=id=>document.getElementById(id);
  const localInputValue=date=>{
    const pad=n=>String(n).padStart(2,'0');
    return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())+'T'+pad(date.getHours())+':'+pad(date.getMinutes());
  };
  function defaultUnlock(){
    const d=new Date();d.setHours(20,0,0,0);if(d.getTime()<=Date.now())d.setDate(d.getDate()+1);return localInputValue(d);
  }
  function when(value){
    const d=new Date(value);return Number.isNaN(d.getTime())?'A little later':d.toLocaleString(undefined,{weekday:'long',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'});
  }
  function isPending(item){return Number.isFinite(Date.parse(item.unlockAt))&&Date.parse(item.unlockAt)>Date.now();}
  function teaserDate(value){
    const date=new Date(value);if(Number.isNaN(date.getTime()))return '';
    try{return new Intl.DateTimeFormat('en-ZA',{timeZone:'Africa/Johannesburg',weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true}).format(date)+' SAST';}
    catch(e){return when(value)+' SAST';}
  }
  let teaserHasPending=null;
  function updateTeaser(){
    const teaser=byId('open-later-teaser');if(!teaser)return;
    const unread=capsules.filter(item=>item&&!item.readAt&&isPending(item));
    const sealed=unread.slice().sort((a,b)=>Date.parse(a.unlockAt)-Date.parse(b.unlockAt));
    if(!unread.length){teaser.hidden=true;return;}
    teaser.hidden=false;
    const ready=unread.filter(item=>!isPending(item)).sort((a,b)=>Date.parse(b.createdAt||0)-Date.parse(a.createdAt||0));
    const pending=unread.filter(isPending).sort((a,b)=>Date.parse(a.unlockAt)-Date.parse(b.unlockAt));
    const item=sealed[0]||ready[0]||pending[0];
    const locked=isPending(item);
    const title=byId('ol-teaser-title'),subtitle=byId('ol-teaser-subtitle'),clock=byId('ol-teaser-countdown'),time=byId('ol-teaser-unlock-time'),button=byId('ol-teaser-button');
    if(locked){
      const remaining=Math.max(0,Date.parse(item.unlockAt)-Date.now()),seconds=Math.floor(remaining/1000);
      const days=Math.floor(seconds/86400),hours=Math.floor(seconds%86400/3600),minutes=Math.floor(seconds%3600/60),secs=seconds%60;
      const pad=value=>String(value).padStart(2,'0');
      title.textContent='Something is waiting for you';subtitle.textContent='The seal opens in';
      clock.textContent=(days?days+'d ':'')+pad(hours)+'h '+pad(minutes)+'m '+pad(secs)+'s';
      clock.setAttribute('aria-label',days+' days, '+hours+' hours, '+minutes+' minutes, '+secs+' seconds until opening');
      time.textContent='Opens '+teaserDate(item.unlockAt);button.textContent='See the seal';
    }else{
      title.textContent='It’s time 💛';subtitle.textContent=(item.title||'Your surprise')+' is ready in Open Later.';
      clock.textContent='Ready';clock.setAttribute('aria-label','The surprise is ready to open');
      time.textContent='The seal opened '+teaserDate(item.unlockAt);button.textContent='Open your surprise';
    }
    if(teaserHasPending!==null&&teaserHasPending!==locked){teaserHasPending=locked;render();}
    else teaserHasPending=locked;
  }
  function attachmentsFor(item){
    if(Array.isArray(item.attachments)&&item.attachments.length)return item.attachments.filter(a=>a&&a.url);
    return item.mediaUrl?[{name:item.title||'Attached media',kind:item.kind||'Attachment',url:item.mediaUrl,mimeType:''}]:[];
  }
  function attachmentElement(attachment,item){
    const url=attachment.url||'',kind=(attachment.kind||'').toLowerCase(),mime=(attachment.mimeType||'').toLowerCase();
    let path='';try{path=new URL(url,location.href).pathname.toLowerCase();}catch(e){}
    if(mime.startsWith('image/')||/\.(png|jpe?g|webp|gif|svg|heic)$/.test(path)){
      const media=document.createElement('img');media.src=url;media.alt=attachment.name||item.title||'Open Later image';media.loading='lazy';return media;
    }
    if(mime.startsWith('audio/')||kind==='voice note'||/\.(mp3|m4a|wav|ogg|aac|flac)$/.test(path)){
      const media=document.createElement('audio');media.controls=true;media.preload='metadata';media.src=url;return media;
    }
    // Open video attachments separately so playback cannot disrupt the board.
    const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Open '+(attachment.name||kind||'attachment');link.className='ol-file-link';return link;
  }
  function renderAttachments(parent,item){
    const attachments=attachmentsFor(item);if(!attachments.length)return null;
    const list=document.createElement('div');list.className='ol-attachments';
    attachments.forEach(attachment=>{
      const row=document.createElement('div');row.className='ol-attachment';
      const label=document.createElement('div');label.className='ol-attachment-name';label.textContent=attachment.name||attachment.kind||'Attachment';
      row.append(label,attachmentElement(attachment,item));list.append(row);
    });
    parent.appendChild(list);return attachments;
  }
  function reveal(item){
    opened.add(item.id);
    if(!item.openedAt){
      item.openedAt=new Date().toISOString();
      window.sv('f_open_later',capsules);
      if(window.db){
        const ref=window.db.collection('usapp').doc('state');
        window.db.runTransaction(async tx=>{
          const doc=await tx.get(ref);
          const remote=doc.exists&&Array.isArray(doc.data().f_open_later)?doc.data().f_open_later.slice():[];
          const index=remote.findIndex(x=>x&&x.id===item.id);
          if(index<0)return;
          if(!remote[index].openedAt)remote[index]={...remote[index],openedAt:item.openedAt};
          tx.set(ref,{f_open_later:remote},{merge:true});
        }).catch(()=>{});
      }
    }
    render();showDetail(item);
  }
  const detail=document.createElement('dialog');
  detail.className='ol-detail';
  document.body.appendChild(detail);
  let detailId=null, detailPreviousHash='';
  const detailPrefix='#open-later/';
  function detailRoute(){
    if(!location.hash.startsWith(detailPrefix))return null;
    try{return decodeURIComponent(location.hash.slice(detailPrefix.length));}catch(e){return null;}
  }
  function closeDetail(){
    if(detail.open)detail.close();
    detailId=null;
    if(detailRoute())history.replaceState(history.state,'',location.pathname+location.search+detailPreviousHash);
  }
  detail.addEventListener('cancel',event=>{event.preventDefault();closeDetail();});
  function showDetail(item,fromRoute=false){
    if(!item||isPending(item))return;
    if(!fromRoute&&detailRoute()!==item.id){
      detailPreviousHash=location.hash;
      history.pushState(history.state,'',detailPrefix+encodeURIComponent(item.id));
    }
    detailId=item.id;
    detail.replaceChildren();
    const header=document.createElement('header'),heading=document.createElement('h2'),back=document.createElement('button');
    heading.textContent=item.title||'A little something';heading.id='ol-detail-title';
    detail.setAttribute('aria-labelledby',heading.id);
    back.type='button';back.textContent='← Back to board';back.onclick=closeDetail;
    header.append(back,heading);detail.append(header);
    const content=document.createElement('div');content.className='ol-card-content';
    const attachments=renderAttachments(content,item);
    const letterKind=/love letter|letter|love note/.test((item.kind||'').toLowerCase());
    const hasImage=attachments&&attachments.some(a=>/^image\//.test(a.mimeType||'')||/\.(png|jpe?g|webp|gif|svg)(?:\?|$)/i.test(a.url||''));
    if(item.message&&letterKind&&hasImage){
      const transcript=document.createElement('details'),summary=document.createElement('summary'),message=document.createElement('p');
      transcript.className='ol-transcript';summary.textContent='Read the letter';message.textContent=item.message;
      transcript.append(summary,message);content.append(transcript);
    }else if(item.message){
      const message=document.createElement('p');message.textContent=item.message;content.append(message);
    }
    if(!item.readAt){
      const done=document.createElement('button');done.type='button';done.className='ol-read-btn';
      done.textContent='Done reading ✓';done.onclick=async()=>{
        await markRead(item,done);
        if(capsules.find(x=>x.id===item.id)?.readAt)closeDetail();
      };content.append(done);
    }
    detail.append(content);
    if(!detail.open)detail.showModal();
  }
  function syncDetailRoute(){
    const id=detailRoute();
    if(!id){if(detail.open)detail.close();detailId=null;return;}
    const item=capsules.find(x=>x.id===id);
    if(item&&!isPending(item)&&detailId!==id)showDetail(item,true);
  }
  window.addEventListener('popstate',syncDetailRoute);
  window.addEventListener('hashchange',syncDetailRoute);
  async function markRead(item,button){
    button.disabled=true;
    try{await save({...item,readAt:new Date().toISOString()});opened.delete(item.id);render();}
    catch(error){button.disabled=false;button.textContent='Try again to mark read';}
  }
  let lastLocks='';
  function render(){
    lastLocks=capsules.map(item=>item.id+':'+isPending(item)).join('|');
    const host=byId('open-later-capsules');if(!host)return;
    const active=capsules.filter(item=>item&&!item.readAt);
    const count=byId('open-later-count');if(count)count.textContent=String(active.length);
    host.replaceChildren();
    active.slice().sort((a,b)=>Date.parse(b.createdAt||0)-Date.parse(a.createdAt||0)).forEach(item=>{
      const locked=isPending(item);
      const card=document.createElement('article');card.className='ol-card'+(item.kind==='New Year note'?' ol-new-year':'');card.dataset.capsuleId=item.id;
      const head=document.createElement('div');head.className='ol-card-head';
      const titleWrap=document.createElement('div'),title=document.createElement('h3'),kind=document.createElement('div'),badge=document.createElement('span');
      title.textContent=item.title||'A little something';kind.className='ol-card-kind';kind.textContent=item.kind||'Note';badge.className='ol-seal-state';
      badge.textContent=locked?'🔒 Sealed':'💌 Ready';titleWrap.append(title,kind);head.append(titleWrap,badge);card.append(head);
      const whenLine=document.createElement('p');whenLine.className='ol-card-when';whenLine.textContent=(locked?'Opens ':'Available since ')+when(item.unlockAt);card.append(whenLine);
      if(locked){
        const button=document.createElement('button');button.type='button';button.className='ol-open-btn';button.disabled=true;button.textContent='Opens '+when(item.unlockAt);card.append(button);
      }else{
        const button=document.createElement('button');button.type='button';button.className='ol-open-btn';button.textContent='💌 Open capsule';button.onclick=()=>reveal(item);card.append(button);
      }
      host.append(card);
    });
    const archive=byId('ol-read-archive'), archiveList=byId('ol-read-list');
    if(archive&&archiveList){
      const read=capsules.filter(item=>item&&item.readAt);
      archive.hidden=!read.length;archiveList.replaceChildren();
      read.forEach(item=>{
        const entry=document.createElement('button');entry.type='button';
        entry.textContent=item.title||'A little something';entry.onclick=()=>showDetail(item);archiveList.appendChild(entry);
      });
    }
    renderIncoming();
    updateTeaser();
    syncDetailRoute();
  }
  function renderIncoming(){
    const list=byId('inc'),count=byId('ninc');if(!list||!count)return;
    list.querySelectorAll('[data-open-later-incoming]').forEach(node=>node.remove());
    const pending=capsules.filter(item=>!item.readAt&&isPending(item)),base=Array.isArray(window.ol)?window.ol.filter(item=>!item[2]).length:(Number(count.textContent)||0);
    count.textContent=String(base+pending.length);if(!pending.length)return;
    list.querySelectorAll('p').forEach(p=>{if(p.textContent.indexOf('Nothing here yet')>=0)p.remove();});
    pending.forEach(item=>{
      const row=document.createElement('div');row.className='item ol-incoming';row.dataset.openLaterIncoming='true';
      const copy=document.createElement('span');copy.className='ol-incoming-copy';
      const label=document.createElement('span');label.textContent='💌 '+(item.title||'Something for later');
      const time=document.createElement('small');time.textContent='Opens '+when(item.unlockAt);copy.append(label,time);
      const button=document.createElement('button');button.type='button';button.textContent='Open Later';button.onclick=()=>{const section=byId('open-later-section');section.open=true;section.scrollIntoView({behavior:'smooth',block:'start'});};
      row.append(copy,button);list.append(row);
    });
  }
  async function save(item){
    let next=capsules.filter(other=>other.id!==item.id);next.unshift(item);
    if(window.db){
      const ref=window.db.collection('usapp').doc('state');
      next=await window.db.runTransaction(async tx=>{
        const doc=await tx.get(ref);
        const remote=doc.exists&&Array.isArray(doc.data().f_open_later)?doc.data().f_open_later.filter(x=>!x||!retiredIds.has(x.id)):[];
        const index=remote.findIndex(other=>other&&other.id===item.id);
        const previous=index>=0?remote[index]:null;
        const updated={...item};
        if(previous&&previous.readAt&&!updated.readAt)updated.readAt=previous.readAt;
        if(index>=0)remote[index]=updated;else remote.unshift(updated);
        tx.set(ref,{f_open_later:remote},{merge:true});
        return remote;
      });
    }
    capsules=next;window.sv('f_open_later',capsules);render();window.renderAll();
  }
  function reconcile(remote){
    if(!Array.isArray(remote))return;
    capsules=currentCapsules(remote);window.sv('f_open_later',capsules);render();
  }

  const baseRender=window.renderAll;
  window.renderAll=function(){baseRender();renderIncoming();};
  const baseApply=window.applySnapshot;
  let snapshotSeen=false;
  window.applySnapshot=function(data){snapshotSeen=true;baseApply(data);reconcile(data&&data.f_open_later);};
  if(window.db)window.db.collection('usapp').doc('state').get().then(doc=>{
    if(doc.exists&&!snapshotSeen)reconcile(doc.data().f_open_later);
  }).catch(()=>{});

  async function uploadOpenLaterFile(file){
    const cloud=typeof CLOUD_NAME==='string'?CLOUD_NAME:'';
    const preset=typeof UPLOAD_PRESET==='string'?UPLOAD_PRESET:'';
    if(!cloud||!preset||cloud.indexOf('PASTE')!==-1||preset.indexOf('PASTE')!==-1)throw new Error('Cloudinary upload settings are missing.');
    const type=(file.type||'').toLowerCase(),name=(file.name||'').toLowerCase();
    const resourceType=type.startsWith('image/')?'image':type.startsWith('audio/')||type.startsWith('video/')?'video':type==='application/pdf'||name.endsWith('.pdf')?'raw':'';
    if(!resourceType)throw new Error('Choose an image, audio, video, or PDF file.');
    const form=new FormData();form.append('file',file);form.append('upload_preset',preset);
    const endpoint='https://api.cloudinary.com/v1_1/'+encodeURIComponent(cloud)+'/'+resourceType+'/upload';
    const response=await fetch(endpoint,{method:'POST',body:form});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error&&data.error.message||'Upload failed ('+response.status+').');
    return {url:data.secure_url||data.url,name:file.name,kind:type.startsWith('audio/')?'Voice note':type.startsWith('video/')?'Video':type.startsWith('image/')?'Picture':'PDF',mimeType:type,size:file.size,resourceType:data.resource_type||resourceType};
  }
  function parseLink(raw){
    if(!raw)return '';
    try{const url=new URL(raw);return /^https?:$/.test(url.protocol)?url.href:'';}catch(e){return '';}
  }

  const unlock=byId('ol-unlock');if(unlock)unlock.value=defaultUnlock();
  const draftKey='open-later-compose-draft-v1';
  const draftFields=['ol-title','ol-kind','ol-message','ol-link','ol-link-label','ol-unlock'];
  const draft=window.ld(draftKey,{});
  draftFields.forEach(id=>{
    const field=byId(id);if(!field)return;
    if(typeof draft[id]==='string')field.value=draft[id];
    field.addEventListener('input',()=>{
      const values={};
      draftFields.forEach(key=>{const input=byId(key);if(input)values[key]=input.value;});
      window.sv(draftKey,values);
    });
  });
  byId('ol-teaser-button').onclick=()=>{
    const section=byId('open-later-section');if(!section)return;
    const unread=capsules.filter(item=>!item.readAt);
    if(unread.some(isPending)){section.open=true;section.scrollIntoView({behavior:'smooth',block:'start'});return;}
    const ready=unread.filter(item=>!isPending(item)).sort((a,b)=>Date.parse(b.createdAt||0)-Date.parse(a.createdAt||0));
    section.open=true;
    if(ready.length){reveal(ready[0]);const card=Array.from(byId('open-later-capsules').children).find(el=>el.dataset.capsuleId===ready[0].id);(card||section).scrollIntoView({behavior:'smooth',block:'start'});}
    else section.scrollIntoView({behavior:'smooth',block:'start'});
  };
  byId('ol-seal').onclick=async function(){
    const button=byId('ol-seal'),title=byId('ol-title').value.trim(),message=byId('ol-message').value.trim();
    const files=Array.from(byId('ol-files').files||[]),linkRaw=byId('ol-link').value.trim(),link=parseLink(linkRaw);
    const date=unlock.value?new Date(unlock.value):null;
    if(!title){byId('ol-status').textContent='Give this capsule a title first.';byId('ol-title').focus();return;}
    if(!message&&!files.length&&!link){byId('ol-status').textContent='Add a message, file, or link.';return;}
    if(linkRaw&&!link){byId('ol-status').textContent='Enter a full web link beginning with https:// or http://.';byId('ol-link').focus();return;}
    if(files.length>5){byId('ol-status').textContent='Choose up to five files at a time.';return;}
    const tooLarge=files.find(file=>file.size>75*1024*1024);
    if(tooLarge){byId('ol-status').textContent=tooLarge.name+' is larger than 75 MB.';return;}
    if(!date||Number.isNaN(date.getTime())){byId('ol-status').textContent='Choose when it should open.';return;}
    button.disabled=true;const attachments=[];
    try{
      for(let i=0;i<files.length;i++){
        byId('ol-status').textContent='Uploading '+(i+1)+' of '+files.length+'…';
        attachments.push(await uploadOpenLaterFile(files[i]));
      }
      if(link)attachments.push({name:byId('ol-link-label').value.trim()||link,kind:byId('ol-kind').value,url:link,mimeType:'text/uri-list',source:'link'});
      const item={id:'capsule-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),title,kind:byId('ol-kind').value,message,attachments,createdAt:new Date().toISOString(),unlockAt:date.toISOString()};
      await save(item);try{localStorage.removeItem(draftKey);}catch(e){}
      byId('ol-title').value='';byId('ol-message').value='';byId('ol-files').value='';byId('ol-link').value='';byId('ol-link-label').value='';byId('ol-status').textContent='Sealed for '+when(date.toISOString())+'.';
    }catch(error){byId('ol-status').textContent='Could not seal this capsule: '+(error.message||'Please try again.');}
    finally{button.disabled=false;}
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
  setInterval(()=>{
    const locks=capsules.map(item=>item.id+':'+isPending(item)).join('|');
    if(locks!==lastLocks)render();
  },30000);
  setInterval(updateTeaser,1000);
  render();window.renderAll();
})();
