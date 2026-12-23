(function(){
  'use strict';
  let session=null;
  const nativeElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
  function move(node,parent,places){
    const marker=document.createComment('Return game element');
    node.before(marker);places.push({node,marker});parent.appendChild(node);
  }
  function finish(s){
    if(session!==s)return;
    session=null;
    s.places.reverse().forEach(({node,marker})=>{if(marker.parentNode)marker.replaceWith(node);});
    s.root.querySelectorAll('.spot-visible').forEach(n=>n.classList.remove('spot-visible'));
    s.root.classList.remove('game-screen-root');
    s.options.forEach(({node,open})=>{node.open=open;});
    s.screen.remove();document.documentElement.classList.remove('game-view-lock');
    if(s.focus && s.focus.isConnected)s.focus.focus({preventScroll:true});
  }
  async function close(s){
    if(session!==s||s.closing)return;
    s.closing=true;
    if(nativeElement()===s.screen){
      try{
        const exit=document.exitFullscreen||document.webkitExitFullscreen;
        if(exit)await exit.call(document);
      }catch(e){}
      if(nativeElement()===s.screen){s.closing=false;s.exit.textContent='Try exiting again';return;}
    }
    finish(s);
  }
  function restartGame(s){
    s.result?.remove();s.result=null;
    window[s.arcade[1]]();
    if(s.pause)s.pause.textContent='Ⅱ';
    s.screen.focus();
  }
  document.addEventListener('arcade-ended',event=>{
    const s=session;
    if(!s?.arcade || s.arcade[0]!==event.detail.name)return;
    s.result?.remove();
    const panel=document.createElement('div');panel.className='game-result';
    panel.setAttribute('role','alertdialog');panel.setAttribute('aria-label',event.detail.message);
    const card=document.createElement('div');card.className='game-result-card';
    const title=document.createElement('h2');title.textContent=event.detail.message;
    const again=document.createElement('button');again.type='button';again.textContent='↻ Play again';
    const exit=document.createElement('button');exit.type='button';exit.textContent='Exit fullscreen';
    again.onclick=()=>restartGame(s);exit.onclick=()=>close(s);
    card.append(title,again,exit);panel.append(card);s.screen.append(panel);s.result=panel;again.focus();
  });
  function open(root,button){
    if(session)return;
    const screen=document.createElement('div');screen.className='game-screen';screen.tabIndex=-1;
    screen.setAttribute('role','dialog');screen.setAttribute('aria-modal','true');
    const bar=document.createElement('div');bar.className='game-screen-bar';
    const title=document.createElement('span');
    title.textContent=root.dataset.gameTitle||root.querySelector('summary')?.textContent.trim()||'Game';
    const actions=document.createElement('div');actions.className='game-screen-actions';
    const arcade={ 'game-snake':['snake','snakeStart'], 'game-bounce':['bounce','bounceStart'],
      'game-pacman':['pacman','pacmanStart'], 'game-tetris':['tetris','tetrisStart'] }[root.id];
    let pause=null;
    if(arcade){
      const restart=document.createElement('button');restart.type='button';restart.textContent='↺';
      restart.setAttribute('aria-label','Restart game');restart.onclick=()=>restartGame(session);
      pause=document.createElement('button');pause.type='button';pause.textContent='Ⅱ';pause.setAttribute('aria-label','Pause or resume');
      pause.onclick=()=>{
        const engine=window.arcadeEngine;
        if(engine.getActive()?.name!==arcade[0]){window[arcade[1]]();pause.textContent='Ⅱ';return;}
        pause.textContent=engine.pauseArcade(arcade[0])?'▶':'Ⅱ';screen.focus();
      };
      actions.append(restart,pause);
    }
    const exit=document.createElement('button');exit.type='button';exit.textContent='✕ Exit fullscreen';
    actions.append(exit);bar.append(title,actions);
    const content=document.createElement('div');content.className='game-screen-content';
    screen.append(bar,content);
    const options=Array.from(root.querySelectorAll('.sl-options,.spot-options')).map(node=>({node,open:node.open}));
    options.forEach(({node})=>{node.open=false;});
    const s={screen,exit,root,options,arcade,pause,places:[],focus:button,closing:false,result:null};session=s;
    document.body.appendChild(screen);
    move(root,content,s.places);root.classList.add('game-screen-root');
    window.GameAudio?.mount(actions);
    if(arcade){
      screen.classList.add('arcade-screen');
      if(window.arcadeEngine.getActive()?.name!==arcade[0])window[arcade[1]]();
      else if(window.arcadeEngine.getActive()?.paused)pause.textContent='▶';
    }
    if(root.id==='game-spot'){
      const boards=root.querySelector('.spot-boards');
      if(boards){
        const panels=Array.from(boards.children);
        panels[0]?.classList.add('spot-visible');
        const swap=document.createElement('button');swap.type='button';swap.textContent='View B';
        swap.className='spot-swap';swap.onclick=()=>{
          const showingA=panels[0].classList.contains('spot-visible');
          panels[0].classList.toggle('spot-visible',!showingA);panels[1].classList.toggle('spot-visible',showingA);
          swap.textContent=showingA?'View A':'View B';
        };actions.append(swap);
      }
    }
    if(root.tagName==='DETAILS')root.open=true;
    window.GameAudio?.refresh();
    if(root.classList.contains('jigsaw-game')){
      ['pzl-picker','pzl-ov'].forEach(id=>{const node=document.getElementById(id);if(node)move(node,screen,s.places);});
    }
    document.documentElement.classList.add('game-view-lock');
    exit.onclick=()=>close(s);screen.focus();
    const request=screen.requestFullscreen||screen.webkitRequestFullscreen;
    if(request){
      try{
        const result=request.call(screen);
        if(result && result.catch)result.catch(()=>{}); // The viewport remains usable if native fullscreen is denied.
      }catch(e){}
    }
  }
  function nativeChanged(){
    const s=session;
    if(s && nativeElement()!==s.screen && s.wasNative)finish(s);
    else if(s && nativeElement()===s.screen)s.wasNative=true;
  }
  document.addEventListener('fullscreenchange',nativeChanged);
  document.addEventListener('webkitfullscreenchange',nativeChanged);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && session){
      const picker=document.getElementById('pzl-picker'),puzzle=document.getElementById('pzl-ov');
      if(picker?.style.display==='flex'||puzzle?.style.display==='flex')return;
      e.preventDefault();close(session);
    }
  });
  const roots=new Set([...document.querySelectorAll('.game-section[id^="game-"]'),...document.querySelectorAll('.full-game')]);
  roots.forEach(root=>{
    const host=root.tagName==='DETAILS'?root.querySelector(':scope > .body'):root;
    if(!host)return;
    const bar=document.createElement('div');bar.className='game-view-tools';
    const b=document.createElement('button');b.type='button';b.className='ps-sec';b.textContent='⛶ Fullscreen';
    b.onclick=()=>open(root,b);bar.appendChild(b);host.prepend(bar);
  });
})();
