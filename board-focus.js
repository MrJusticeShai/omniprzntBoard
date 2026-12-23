// Optional deep links for the local home preview.
(function(){
  'use strict';
  const focus=new URLSearchParams(location.search).get('focus');
  const targets={plans:'#inc',memories:'#mom-stage',spinner:'#wheel',
    games:'#board-card-games',discovery:'#dq',calendar:'#calendar-app'};
  if(!Object.prototype.hasOwnProperty.call(targets,focus))return;
  const target=document.querySelector(targets[focus]);
  if(!target)return;
  const sections=[];
  for(let node=target;node;node=node.parentElement){
    if(node.tagName==='DETAILS')sections.push(node);
  }
  sections.reverse().forEach(section=>{section.open=true;});
  const heading=sections.at(-1)?.querySelector(':scope > summary')||target;
  requestAnimationFrame(()=>heading.scrollIntoView({block:'start'}));
})();
