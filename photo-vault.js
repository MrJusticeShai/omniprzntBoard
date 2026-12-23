(function(){
  'use strict';
  let database;
  function db(){
    if(!database)database=new Promise((resolve,reject)=>{
      const req=indexedDB.open('us-photo-difference-vault',1);
      req.onupgradeneeded=()=>{
        const d=req.result;
        ['sources','rounds','catalog'].forEach(name=>d.createObjectStore(name,{keyPath:'id'}));
      };
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>{database=null;reject(req.error);};
      req.onblocked=()=>reject(new Error('Close other board tabs and try again.'));
    });
    return database;
  }
  async function operation(store,mode,fn){
    const d=await db();
    return new Promise((resolve,reject)=>{
      const tx=d.transaction(store,mode), req=fn(tx.objectStore(store));
      tx.oncomplete=()=>resolve(req.result);
      tx.onerror=()=>reject(tx.error||req.error);
      tx.onabort=()=>reject(tx.error||new Error('Vault storage was interrupted.'));
    });
  }
  const get=(s,id)=>operation(s,'readonly',o=>o.get(id));
  const all=s=>operation(s,'readonly',o=>o.getAll());
  const put=(s,v)=>operation(s,'readwrite',o=>o.put(v));
  async function saveRound(round,thumb){
    const d=await db();
    return new Promise((resolve,reject)=>{
      const tx=d.transaction(['rounds','catalog'],'readwrite');
      tx.objectStore('rounds').put(round);
      tx.objectStore('catalog').put({id:round.id,version:round.version,sourceId:round.sourceId,title:round.title,created:round.created,thumb});
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
    });
  }
  async function clearRounds(){
    const d=await db();
    return new Promise((resolve,reject)=>{
      const tx=d.transaction(['rounds','catalog'],'readwrite');
      tx.objectStore('rounds').clear();tx.objectStore('catalog').clear();
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);
    });
  }
  function blob(canvas,type='image/jpeg',quality=.9){
    return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Could not encode photo.')),type,quality));
  }
  function id(){return crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2);}
  async function decode(b){
    if(typeof createImageBitmap==='function'){try{return await createImageBitmap(b);}catch(e){}}
    return new Promise((resolve,reject)=>{
      const url=URL.createObjectURL(b),im=new Image();
      im.onload=()=>{URL.revokeObjectURL(url);resolve(im);};im.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Could not open photo.'));};
      im.src=url;
    });
  }
  async function sourceCanvas(b){
    const im=await decode(b), w=im.width||im.naturalWidth,h=im.height||im.naturalHeight;
    const scale=Math.min(1,900/Math.max(w,h)),c=PhotoArt.canvas(Math.round(w*scale),Math.round(h*scale));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);if(im.close)im.close();return c;
  }
  async function galleryBlob(p){
    const base='https://res.cloudinary.com/'+CLOUD_NAME+'/image/upload/';
    const path=String(p.publicId).split('/').map(encodeURIComponent).join('/');
    let last;
    for(const url of [base+path,cFull(p.publicId)]){
      try{
        const r=await fetch(url,{mode:'cors'});
        if(!r.ok)throw new Error('Photo request failed ('+r.status+').');
        const b=await r.blob();if(!b.type.startsWith('image/'))throw new Error('The response was not an image.');
        return b;
      }catch(e){last=e;}
    }
    throw new Error('Could not read this gallery photo. Choose a local file. '+(last?.message||''));
  }
  window.PhotoVault={get,all,put,saveRound,clearRounds,blob,id,decode,sourceCanvas,galleryBlob};
})();
