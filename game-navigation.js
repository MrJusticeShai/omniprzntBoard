(function(){
  'use strict';
  // Only the summary belonging to the selected game controls its disclosure.
  // Close siblings synchronously so a second game never sits beneath the first.
  document.addEventListener('click',event=>{
    const summary=event.target.closest('summary');
    const game=summary?.parentElement;
    if(!game?.matches('details.game-section') || game.firstElementChild!==summary ||
       event.target.closest('button,a,input,select,textarea'))return;
    event.preventDefault();
    const top=summary.getBoundingClientRect().top, opening=!game.open;
    if(opening){
      Array.from(game.parentElement.children).forEach(sibling=>{
        if(sibling!==game && sibling.matches('details.game-section'))sibling.open=false;
      });
    }
    game.open=opening;
    // Keep the tapped heading in place when a tall sibling above it closes.
    const delta=summary.getBoundingClientRect().top-top;
    if(Math.abs(delta)>1)window.scrollBy({top:delta,behavior:'instant'});
  });
})();
