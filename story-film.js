(() => {
  let instance = 0;
  // A silent, self-contained illustrated film. Personal captions arrive with the capsule.
  window.renderStoryFilm = function(host, film) {
    if (!film || film.type !== 'moments-film' || !Array.isArray(film.scenes) || !film.scenes.length) return false;
    const scenes = film.scenes;
    const duration = 9000;
    const total = scenes.length * duration;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const player = document.createElement('section');
    player.className = 'story-film';
    player.setAttribute('aria-label','Our illustrated story film');
    player.innerHTML = `
      <div class="film-screen">
        <svg viewBox="0 0 640 360" role="img" aria-label="An illustrated night landscape">
          <defs>
            <linearGradient id="film-sky" x2="0" y2="1"><stop stop-color="#24214b"/><stop offset="1" stop-color="#e49a92"/></linearGradient>
            <linearGradient id="film-ground" x2="0" y2="1"><stop stop-color="#39365a"/><stop offset="1" stop-color="#151a31"/></linearGradient>
            <radialGradient id="film-halo"><stop stop-color="#ffdfaa" stop-opacity=".7"/><stop offset="1" stop-color="#ffdfaa" stop-opacity="0"/></radialGradient>
          </defs>
          <rect width="640" height="360" fill="url(#film-sky)"/>
          <g class="film-stars"></g>
          <g class="film-moon"><circle r="65" fill="url(#film-halo)"/><circle r="23" fill="#ffe6ba"/></g>
          <path class="film-hills" d="M0 224 Q85 140 175 205 T350 184 T520 192 T640 167 V360 H0Z" fill="#68577a"/>
          <path d="M0 245 Q100 190 220 240 T420 222 T640 213 V360 H0Z" fill="#474469"/>
          <g class="film-landmarks"></g>
          <path d="M0 275 Q120 240 250 276 T480 267 T640 264 V360 H0Z" fill="url(#film-ground)"/>
          <path d="M300 360 Q390 311 320 281 Q290 268 330 249" fill="none" stroke="#f2bd9e" stroke-opacity=".35" stroke-width="10"/>
          <g class="film-pair"><circle cx="-9" cy="-10" r="23" fill="url(#film-halo)"/><circle cx="9" cy="-10" r="23" fill="url(#film-halo)"/><circle cx="-9" cy="-10" r="4" fill="#ffe3ae"/><circle cx="9" cy="-10" r="4" fill="#ffd0ba"/></g>
        </svg>
        <div class="film-caption"><small class="film-chapter"></small><strong class="film-title"></strong><p class="film-text"></p></div>
      </div>
      <div class="film-controls">
        <button type="button" class="film-play">▶ Play film</button>
        <input class="film-seek" type="range" min="0" max="${total-1}" step="100" value="0" aria-label="Film position">
        <button type="button" class="film-replay">↺ Replay</button>
      </div><p class="film-hint">A silent illustrated short · Your story, one scene at a time</p>`;
    const prefix='story-film-'+(++instance)+'-';
    ['film-sky','film-ground','film-halo'].forEach(id=>{
      player.querySelector('#'+id).id=prefix+id;
      player.querySelectorAll('[fill="url(#'+id+')"]').forEach(node=>node.setAttribute('fill','url(#'+prefix+id+')'));
    });
    host.appendChild(player);
    const q=s=>player.querySelector(s), svgNS='http://www.w3.org/2000/svg';
    const palettes=[
      ['#24214b','#e49a92'],['#283358','#c98296'],['#302747','#e9ad8d'],
      ['#263755','#c58ea6'],['#302b51','#edaa91'],['#233453','#c59cbb'],
      ['#343052','#e2a58b'],['#273457','#d28c9d'],['#332b51','#f0b991']
    ];
    const landmarks=[
      '<path d="M40 256V213h24v43m-19-28h14m470 25v-46h32v46" fill="#393252" stroke="#dfaa98" stroke-width="2"/>',
      '<path d="M30 254q70-86 140 0h-15q-55-60-110 0z" fill="#363353"/>',
      '<path d="M480 255v-48l25-19 25 19v48z" fill="#383250"/><path d="M498 219h13v17h-13z" fill="#ffd6a2"/>',
      '<path d="M45 258l19-52 19 52zm31 0 22-65 22 65zm424 0 20-55 20 55z" fill="#373453"/>',
      '<path d="M32 257v-38h36v38m8 0v-52h29v52m416 0v-43h38v43" fill="#373250"/><path d="M42 229h9m35-12h9m437 10h10" stroke="#ffd2a1" stroke-width="4"/>',
      '<path d="M10 256q95-64 190 0h-18q-77-43-154 0z" fill="#343552"/>',
      '<path d="M480 255v-42l24-18 24 18v42z" fill="#393252"/><path d="M497 222h13v15h-13z" fill="#ffd6a2"/>',
      '<path d="M40 258l19-52 19 52zm31 0 22-65 22 65zm424 0 20-55 20 55z" fill="#373453"/>',
      '<path d="M30 256q70-75 140 0h-15q-55-50-110 0z" fill="#363353"/><path d="M500 256v-35h34v35z" fill="#393252"/>'
    ];
    const stars=q('.film-stars');
    for(let i=0;i<64;i++){
      const star=document.createElementNS(svgNS,'circle');
      star.setAttribute('cx',String((i*137+29)%640));
      star.setAttribute('cy',String((i*47+13)%180));
      star.setAttribute('r',String(i%5===0?1.7:.8));
      star.setAttribute('fill','#ffe7cf');star.setAttribute('opacity',String(.4+(i%5)*.13));stars.appendChild(star);
    }
    let position=0, playing=false, last=0, frame=0, current=-1;
    const seek=q('.film-seek'), play=q('.film-play');
    function draw(){
      const index=Math.min(scenes.length-1,Math.floor(position/duration));
      const phase=(position-index*duration)/duration;
      if(index!==current){
        current=index;
        const s=scenes[index], palette=palettes[index%palettes.length];
        const stops=player.querySelectorAll('#'+prefix+'film-sky stop');
        stops[0].setAttribute('stop-color',palette[0]);stops[1].setAttribute('stop-color',palette[1]);
        q('.film-landmarks').innerHTML=landmarks[index%landmarks.length];
        q('.film-chapter').textContent='Scene '+(index+1)+' of '+scenes.length+(s.date?' · '+s.date:'');
        q('.film-title').textContent=s.title||'A moment together';
        q('.film-text').textContent=s.caption||'';
        q('.film-moon').setAttribute('transform','translate('+(110+(index*79)%410)+' 76)');
      }
      if(!reduced){
        q('.film-hills').setAttribute('transform','translate('+(-12+phase*12)+' 0)');
        q('.film-pair').setAttribute('transform','translate('+(285+phase*65)+' '+(280-phase*14)+')');
        stars.setAttribute('opacity',String(.8+Math.sin(phase*Math.PI*2)*.2));
      } else q('.film-pair').setAttribute('transform','translate(320 275)');
      seek.value=String(Math.min(total-1,position));
    }
    function stop(){playing=false;cancelAnimationFrame(frame);play.textContent='▶ Play film';}
    function tick(now){
      if(!playing||!player.isConnected){stop();return;}
      if(last)position+=Math.min(100,now-last);
      last=now;
      if(position>=total){position=total-1;draw();stop();play.textContent='▶ Play again';return;}
      draw();frame=requestAnimationFrame(tick);
    }
    play.onclick=()=>{
      if(playing){stop();return;}
      if(position>=total-1)position=0;
      playing=true;last=0;play.textContent='Ⅱ Pause';frame=requestAnimationFrame(tick);
    };
    q('.film-replay').onclick=()=>{stop();position=0;draw();};
    seek.oninput=()=>{position=Number(seek.value);last=0;draw();};
    draw();
    return true;
  };
})();
