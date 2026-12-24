(function(){
  'use strict';
  const seed={
    id:'first-love-letter-2026-12-24',title:'For my thabyBear',kind:'Love letter',
    message:'I hate that I can’t see you. I know the reasons aren’t easy to fix, and that breaks my heart. I wish I could change it. I wish I could just see you, hold you, and not have to miss you from far away.\n\nI have your picture in my mirror. Sometimes I look at it and I’m flooded with ecstatic joy. Then I remember I can’t see you in person, and I miss you all over again. It makes me happy and hurts at the same time.\n\nLethabo, you’re beautiful. I love you, and I admire you. I wish I could say all of this while looking at you instead of writing it down. I know a letter can’t change what we’re dealing with. I just want you to know how much you mean to me.\n\nI miss you, my beautifulgirl. Even when I can’t be beside you, I carry you with me. I’m jealous that your heart is beating inside you and I ain’t.\n\nYours,\nJustice',
    mediaUrl:'open-later-love-letter.svg',createdAt:'2026-12-24T08:00:00+02:00',unlockAt:'2026-12-24T20:00:00+02:00'
  };
  const opened=new Set();
  let capsules=window.ld('f_open_later',[]);
  if(!Array.isArray(capsules))capsules=[];
  if(capsules.some(item=>item&&item.id===seed.id))capsules=capsules.map(item=>item&&item.id===seed.id?seed:item);
  else capsules.unshift(seed);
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
    if(!capsules.length){teaser.hidden=true;return;}
    teaser.hidden=false;
    const pending=capsules.filter(isPending).sort((a,b)=>Date.parse(a.unlockAt)-Date.parse(b.unlockAt));
    const item=pending[0]||capsules.slice().sort((a,b)=>Date.parse(b.unlockAt||0)-Date.parse(a.unlockAt||0))[0];
    const locked=!!pending.length;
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
      title.textContent='It’s time 💛';subtitle.textContent='Your surprise is ready in Open Later.';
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
    if(mime.startsWith('video/')||kind==='video'||/\.(mp4|webm|mov|m4v)$/.test(path)){
      const media=document.createElement('video');media.controls=true;media.playsInline=true;media.preload='metadata';media.src=url;return media;
    }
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
  function reveal(item){opened.add(item.id);render();}
  function render(){
    const host=byId('open-later-capsules');if(!host)return;
    const count=byId('open-later-count');if(count)count.textContent=String(capsules.length);
    host.replaceChildren();
    capsules.slice().sort((a,b)=>Date.parse(b.createdAt||0)-Date.parse(a.createdAt||0)).forEach(item=>{
      const locked=isPending(item);
      const card=document.createElement('article');card.className='ol-card';
      const head=document.createElement('div');head.className='ol-card-head';
      const titleWrap=document.createElement('div'),title=document.createElement('h3'),kind=document.createElement('div'),badge=document.createElement('span');
      title.textContent=item.title||'A little something';kind.className='ol-card-kind';kind.textContent=item.kind||'Note';badge.className='ol-seal-state';
      badge.textContent=locked?'🔒 Sealed':'💌 Ready';titleWrap.append(title,kind);head.append(titleWrap,badge);card.append(head);
      const whenLine=document.createElement('p');whenLine.className='ol-card-when';whenLine.textContent=(locked?'Opens ':'Available since ')+when(item.unlockAt);card.append(whenLine);
      if(locked){
        const button=document.createElement('button');button.type='button';button.className='ol-open-btn';button.disabled=true;button.textContent='Opens '+when(item.unlockAt);card.append(button);
      }else if(opened.has(item.id)){
        const content=document.createElement('div');content.className='ol-card-content';
        const attachments=renderAttachments(content,item);
        const letterKind=/love letter|letter|love note/.test((item.kind||'').toLowerCase());
        const hasLetterImage=letterKind&&attachments&&attachments.some(a=>/^image\//.test(a.mimeType||'')||/\.(png|jpe?g|webp|gif|svg)(?:\?|$)/i.test(a.url||''));
        if(item.message&&hasLetterImage){
          const transcript=document.createElement('details');transcript.className='ol-transcript';
          const summary=document.createElement('summary');summary.textContent='Read the letter';
          const message=document.createElement('p');message.textContent=item.message;transcript.append(summary,message);content.appendChild(transcript);
        }else if(item.message){const message=document.createElement('p');message.textContent=item.message;content.appendChild(message);}
        card.appendChild(content);
      }else{
        const button=document.createElement('button');button.type='button';button.className='ol-open-btn';button.textContent='💌 Open capsule';button.onclick=()=>reveal(item);card.append(button);
      }
      host.append(card);
    });
    renderIncoming();
    updateTeaser();
  }
  function renderIncoming(){
    const list=byId('inc'),count=byId('ninc');if(!list||!count)return;
    list.querySelectorAll('[data-open-later-incoming]').forEach(node=>node.remove());
    const pending=capsules.filter(isPending),base=Array.isArray(window.ol)?window.ol.filter(item=>!item[2]).length:(Number(count.textContent)||0);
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
  function save(){window.saveData('f_open_later',capsules);render();window.renderAll();}
  function reconcile(remote){
    const fromServer=Array.isArray(remote)?remote.map(item=>item&&item.id===seed.id?seed:item):[];
    const merged=fromServer.slice();
    capsules.forEach(item=>{if(item&&!merged.some(other=>other&&other.id===item.id))merged.push(item);});
    if(!merged.some(item=>item&&item.id===seed.id))merged.unshift(seed);
    const changed=JSON.stringify(merged)!==JSON.stringify(fromServer);
    capsules=merged;window.sv('f_open_later',capsules);render();
    if(changed&&window.db)window.db.collection('usapp').doc('state').set({f_open_later:capsules},{merge:true}).catch(()=>{});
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
  byId('ol-teaser-button').onclick=()=>{const section=byId('open-later-section');if(section){section.open=true;section.scrollIntoView({behavior:'smooth',block:'start'});}};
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
      capsules.unshift({id:'capsule-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),title,kind:byId('ol-kind').value,message,attachments,createdAt:new Date().toISOString(),unlockAt:date.toISOString()});
      save();byId('ol-title').value='';byId('ol-message').value='';byId('ol-files').value='';byId('ol-link').value='';byId('ol-link-label').value='';byId('ol-status').textContent='Sealed for '+when(date.toISOString())+'.';
    }catch(error){byId('ol-status').textContent='Could not seal this capsule: '+(error.message||'Please try again.');}
    finally{button.disabled=false;}
  };
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
  setInterval(render,30000);
  setInterval(updateTeaser,1000);
  render();window.renderAll();
})();
