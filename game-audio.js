// Original, locally synthesized game music and effects. No audio downloads.
(function(){
  'use strict';
  const themes={
    'game-pacman':[148, [76,0,79,81,79,76,74,72,74,0,77,79,77,74,71,67], [48,55,50,55], 'square'],
    'game-snake':[116, [64,67,69,67,64,0,62,64,67,71,69,67,64,62,60,0], [45,52,48,55], 'triangle'],
    'game-bounce':[132, [72,0,76,79,76,74,72,67,69,72,76,0,74,71,67,0], [48,55,53,55], 'square'],
    'game-tetris':[124, [67,71,74,71,67,69,72,69,66,69,74,69,67,71,76,74], [43,48,50,43], 'triangle'],
    'game-ladders':[104, [60,64,67,0,69,67,64,62,65,69,67,0,64,62,60,0], [48,53,55,48], 'sine'],
    'game-truth-dare':[96, [69,0,72,76,74,72,0,67,69,72,0,74,76,72,69,0], [45,53,48,55], 'triangle'],
    'game-would-rather':[100, [64,67,71,0,69,67,64,0,62,65,69,67,64,62,60,0], [48,52,53,55], 'sine'],
    'game-this-or-that':[112, [72,74,76,0,79,76,74,72,67,69,71,0,74,71,67,0], [48,55,50,55], 'triangle'],
    'game-story-puzzles':[90, [60,67,64,67,62,69,65,69,64,71,67,71,62,67,59,67], [48,50,52,55], 'sine'],
    'game-jigsaw':[108, [65,69,72,0,69,67,64,0,62,65,69,72,69,65,62,0], [53,48,50,48], 'triangle'],
    'game-spot':[120, [62,69,65,69,64,71,67,71,65,72,69,72,67,64,62,0], [50,52,53,45], 'sine']
  };
  const effects={
    tap:[72],flip:[64,71,76],roll:[55,62,57,65],jump:[64,71,79],eat:[76,79],
    power:[72,76,79,84],hit:[67,63,60],win:[60,64,67,72,79],move:[60,64],skip:[62,59]
  };
  let prefs={music:true,sound:true};
  try{prefs={...prefs,...JSON.parse(localStorage.getItem('game-audio-prefs')||'{}')};}catch(e){}
  let context, musicBus, effectsBus, noise, current=null, timer=null, next=0, step=0, unlocked=false;
  const lastCue={};
  function init(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    try{
      if(!context){
        context=new Audio();
        musicBus=context.createGain();effectsBus=context.createGain();
        musicBus.gain.value=prefs.music?.32:0;effectsBus.gain.value=prefs.sound?.48:0;
        musicBus.connect(context.destination);effectsBus.connect(context.destination);
        noise=context.createBuffer(1,context.sampleRate*.08,context.sampleRate);
        const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      }
      if(context.state==='suspended')context.resume().catch(()=>{});
      unlocked=true;return true;
    }catch(e){return false;}
  }
  function note(midi,time,duration,type,volume,bus){
    if(!midi||!context)return;
    const osc=context.createOscillator(),amp=context.createGain();
    osc.type=type;osc.frequency.value=440*Math.pow(2,(midi-69)/12);
    amp.gain.setValueAtTime(0,time);amp.gain.linearRampToValueAtTime(volume,time+.012);
    amp.gain.exponentialRampToValueAtTime(.0001,time+duration);
    osc.connect(amp);amp.connect(bus);osc.start(time);osc.stop(time+duration+.02);
    osc.onended=()=>{osc.disconnect();amp.disconnect();};
  }
  function hat(time){
    const src=context.createBufferSource(),filter=context.createBiquadFilter(),amp=context.createGain();
    src.buffer=noise;filter.type='highpass';filter.frequency.value=6500;
    amp.gain.setValueAtTime(.035,time);amp.gain.exponentialRampToValueAtTime(.0001,time+.045);
    src.connect(filter);filter.connect(amp);amp.connect(musicBus);src.start(time);src.stop(time+.05);
    src.onended=()=>{src.disconnect();filter.disconnect();amp.disconnect();};
  }
  function schedule(){
    if(!context||!current||!prefs.music||document.hidden||context.state!=='running')return;
    const [bpm,melody,bass,wave]=themes[current],beat=60/bpm/2;
    if(next<context.currentTime)next=context.currentTime+.035;
    while(next<context.currentTime+.12){
      note(melody[step%melody.length],next,beat*.85,wave,.07,musicBus);
      if(step%4===0)note(bass[Math.floor(step/4)%bass.length],next,beat*2.8,'triangle',.085,musicBus);
      if(step%2===0)hat(next);
      next+=beat;step++;
    }
  }
  function stopLoop(){
    if(timer){clearInterval(timer);timer=null;}
  }
  function sync(){
    if(!context)return;
    const t=context.currentTime;
    musicBus.gain.setTargetAtTime(prefs.music&&!document.hidden?.32:0,t,.025);
    effectsBus.gain.setTargetAtTime(prefs.sound&&!document.hidden?.48:0,t,.025);
    if(!current||!prefs.music||document.hidden){stopLoop();return;}
    if(!timer){next=t+.04;timer=setInterval(schedule,50);schedule();}
  }
  function refresh(){
    const games=Array.from(document.querySelectorAll('details.game-section[id^="game-"][open]'));
    const game=games.find(g=>themes[g.id]&&!g.closest('details:not([open])'));
    const id=game?.id||null;
    if(id!==current){
      current=id;step=0;stopLoop();
      // Silence any notes already queued for the previous theme.
      if(musicBus){musicBus.gain.setValueAtTime(0,context.currentTime);
        musicBus.gain.setTargetAtTime(prefs.music&&!document.hidden?.32:0,context.currentTime+.025,.015);}
    }
    sync();
  }
  function cue(name){
    if(!unlocked||!prefs.sound||document.hidden||!context||!effects[name])return;
    const now=context.currentTime;
    if(now-(lastCue[name]??-1)<.07)return;
    lastCue[name]=now;
    effects[name].forEach((m,i)=>note(m,now+.008+i*.055,.11,'triangle',.12,effectsBus));
  }
  function controls(host){
    if(!host)return;
    host.querySelectorAll('[data-game-audio]').forEach(b=>{
      const k=b.dataset.gameAudio,on=prefs[k];
      b.setAttribute('aria-pressed',String(on));
      b.title=(k==='music'?'Game music':'Game sounds')+(on?' on':' off');
      b.setAttribute('aria-label',b.title);
      const icon=k==='music'?(on?'♫':'♫̸'):(on?'🔊':'🔇');
      b.textContent=icon+(host.classList.contains('game-screen-actions')?'':' '+(k==='music'?'Music':'Sounds'));
    });
  }
  function mount(host){
    ['music','sound'].forEach(k=>{
      const b=document.createElement('button');b.type='button';b.dataset.gameAudio=k;host.appendChild(b);
    });controls(host);
  }
  function updateControls(){document.querySelectorAll('.game-audio-controls,.game-screen-actions').forEach(controls);}
  const host=document.getElementById('game-audio-controls');if(host)mount(host);
  document.addEventListener('click',e=>{
    const toggle=e.target.closest('[data-game-audio]');
    const game=e.target.closest('.game-section[id^="game-"]');
    if(toggle||game){init();refresh();}
    if(toggle){
      const k=toggle.dataset.gameAudio;prefs[k]=!prefs[k];
      try{localStorage.setItem('game-audio-prefs',JSON.stringify(prefs));}catch(err){}
      updateControls();sync();if(k==='sound'&&prefs.sound)cue('tap');return;
    }
    if(game&&e.target.closest('button,.ws-cell,.cw-cell')){
      if(!e.target.closest('#sl-roll'))cue(e.target.closest('.ps-reveal-btn')?'flip':'tap');
    }
  },true);
  document.addEventListener('toggle',refresh,true);
  document.addEventListener('visibilitychange',()=>{refresh();});
  document.addEventListener('arcade-ended',e=>cue(e.detail.message.includes('win')||e.detail.message.includes('cleared')?'win':'hit'));
  window.GameAudio={cue,mount,refresh};
})();
