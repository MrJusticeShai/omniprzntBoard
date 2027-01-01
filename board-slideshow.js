(() => {
  const host=document.getElementById('header-photo-show'), image=document.getElementById('header-photo');
  const teaser=document.getElementById('open-later-teaser');
  if(!host||!image||!teaser)return;
  const pause=document.getElementById('header-photo-pause'), next=document.getElementById('header-photo-next');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused=reduced, queue=[], known='', current='', timer=null, transition=null;
  function photos(){
    const ids=Array.isArray(window.couplePhotoIds)?window.couplePhotoIds:ld('f_couple_photo_ids',[]);
    const allowed=new Set(Array.isArray(ids)?ids:[]);
    return typeof gphotos!=='undefined'&&Array.isArray(gphotos)?gphotos.filter(p=>p.publicId&&allowed.has(p.publicId)):[];
  }
  function advance(){
    const available=photos();
    if(!available.length)return;
    if(!queue.length){
      queue=available.slice();
      for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]];}
      if(queue.length>1&&queue[0].publicId===current)[queue[0],queue[1]]=[queue[1],queue[0]];
    }
    const photo=queue.shift();current=photo.publicId;
    image.classList.add('fading');
    clearTimeout(transition);
    transition=setTimeout(()=>{
      image.alt=photo.cap||'A photo of us together';
      image.onload=()=>image.classList.remove('fading');
      if(typeof loadGalleryImage==='function')loadGalleryImage(image,photo.publicId,true);
      else image.src=cFull(photo.publicId);
    },reduced?0:250);
  }
  function update(){
    const available=photos(), signature=available.map(p=>p.publicId).sort().join('|');
    if(signature!==known){known=signature;queue=[];}
    host.hidden=!teaser.hidden||!available.length;
    if(host.hidden){clearInterval(timer);timer=null;clearTimeout(transition);return;}
    if(!current||!available.some(p=>p.publicId===current))advance();
    if(!paused&&!timer)timer=setInterval(advance,30000);
  }
  pause.textContent=paused?'▶':'Ⅱ';
  pause.setAttribute('aria-label',paused?'Play photo slideshow':'Pause photo slideshow');
  pause.onclick=()=>{
    paused=!paused;clearInterval(timer);timer=null;
    pause.textContent=paused?'▶':'Ⅱ';
    pause.setAttribute('aria-label',paused?'Play photo slideshow':'Pause photo slideshow');update();
  };
  next.onclick=()=>{advance();clearInterval(timer);timer=null;update();};
  new MutationObserver(update).observe(teaser,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('couple-photos-updated',update);
  setInterval(update,3000);
  update();
})();
