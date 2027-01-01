(() => {
  const host=document.getElementById('header-photo-show'), image=document.getElementById('header-photo');
  const teaser=document.getElementById('open-later-teaser');
  if(!host||!image||!teaser)return;
  const pause=document.getElementById('header-photo-pause'), next=document.getElementById('header-photo-next');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused=reduced, queue=[], known='', current='', timer;
  function update(){
    const photos=typeof gphotos!=='undefined'&&Array.isArray(gphotos)?gphotos.filter(p=>p.publicId):[];
    const signature=photos.map(p=>p.publicId).sort().join('|');
    if(signature!==known){known=signature;queue=[];}
    host.hidden=!teaser.hidden||!photos.length;
    if(host.hidden){clearInterval(timer);timer=null;return;}
    if(!current||!photos.some(p=>p.publicId===current)) advance(photos);
    if(!paused&&!timer)timer=setInterval(()=>advance(photos),6500);
  }
  function advance(photos){
    photos=typeof gphotos!=='undefined'&&Array.isArray(gphotos)?gphotos.filter(p=>p.publicId):photos;
    if(!photos.length)return;
    if(!queue.length){
      queue=photos.slice();
      for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]];}
      if(queue.length>1&&queue[0].publicId===current)[queue[0],queue[1]]=[queue[1],queue[0]];
    }
    const photo=queue.shift();current=photo.publicId;
    image.classList.add('fading');
    setTimeout(()=>{
      image.alt=photo.cap||'A photo from our gallery';
      image.onload=()=>image.classList.remove('fading');
      if(typeof loadGalleryImage==='function')loadGalleryImage(image,photo.publicId,true);
      else image.src=cFull(photo.publicId);
    },reduced?0:250);
  }
  pause.textContent=paused?'▶':'Ⅱ';
  pause.setAttribute('aria-label',paused?'Play photo slideshow':'Pause photo slideshow');
  pause.onclick=()=>{paused=!paused;clearInterval(timer);timer=null;pause.textContent=paused?'▶':'Ⅱ';pause.setAttribute('aria-label',paused?'Play photo slideshow':'Pause photo slideshow');update();};
  next.onclick=()=>advance();
  new MutationObserver(update).observe(teaser,{attributes:true,attributeFilter:['hidden']});
  setInterval(update,3000);
  update();
})();
