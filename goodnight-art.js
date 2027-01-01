(() => {
  let serial=0;
  const palettes={
    lamp:['#241b46','#a86182','#df9a86','#344b57','#f9c881'],
    map:['#17254a','#47679a','#b991ae','#365b70','#ffe1a1'],
    quilt:['#252847','#70698f','#d5a6a1','#58465c','#ffd39a'],
    garden:['#292343','#946273','#e6a17d','#465a43','#ffd08b'],
    bell:['#20254a','#5b5a83','#a78b9d','#36445e','#ffd59a'],
    home:['#242644','#645c89','#b688a5','#3c4765','#ffdba1']
  };
  function person(x,y,scale,kind){
    const mira=kind==='mira', hair='#2a2031', skin=mira?'#a96043':'#99583d', clothes=mira?'#bc6983':'#467887';
    let braid='';
    if(mira)for(let i=0;i<5;i++)braid+='<path d="M'+(-13+i*5)+' -52 q-5 14 1 28 t-1 22" fill="none" stroke="'+hair+'" stroke-width="3" stroke-linecap="round"/>';
    return '<g transform="translate('+x+' '+y+') scale('+scale+')">'+
      '<path d="M-10 -5 L-12 16 M9 -5 L13 16" stroke="#352b40" stroke-width="7" stroke-linecap="round"/>'+
      '<path d="M-13 -39 Q0 -48 13 -39 L'+(mira?19:13)+' -5 Q0 1 -18 -5Z" fill="'+clothes+'" stroke="#49364a" stroke-width="1.3"/>'+
      '<path d="M-12 -36 L-22 -17 M12 -36 L22 -18" stroke="'+clothes+'" stroke-width="8" stroke-linecap="round"/>'+
      '<circle cx="-22" cy="-16" r="4" fill="'+skin+'"/><circle cx="22" cy="-17" r="4" fill="'+skin+'"/>'+
      '<ellipse cx="0" cy="-55" rx="13" ry="16" fill="'+skin+'"/>'+
      '<path d="M-14 -55 Q-18 -73 0 -74 Q17 -74 14 -57 Q5 -64 -3 -65 Q-9 -61 -14 -55" fill="'+hair+'"/>'+braid+
      '<path d="M2 -55 l4 0 M1 -48 q4 3 7 -1" fill="none" stroke="#4a2b32" stroke-width="1.6" stroke-linecap="round"/></g>';
  }
  function flower(x,y,k,color){
    let petals='';for(let i=0;i<6;i++)petals+='<ellipse cx="0" cy="-5" rx="3.5" ry="6" fill="'+color+'" transform="rotate('+i*60+')"/>';
    return '<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M0 0 Q-4 14 0 28 M0 17 Q9 7 13 13 Q9 20 0 20" fill="#648663" stroke="#648663" stroke-width="2"/>'+petals+'<circle r="3" fill="#f6c477"/></g>';
  }
  function lantern(x,y,k=1){return '<g transform="translate('+x+' '+y+') scale('+k+')"><circle r="24" fill="#ffd38b" opacity=".15"/><path d="M-9 -9 L0 -15 9 -9 V8 L0 12 -9 8Z" fill="#573c4e" stroke="#edbd87" stroke-width="2"/><path d="M-6 -7 H6 V6 H-6Z" fill="#ffd28b"/><path d="M0 -7 V6" stroke="#9c694f" stroke-width="1.5"/></g>';}
  function tree(x,y,k=1,fruit=false){
    let leaves='';for(let i=0;i<15;i++){
      const a=i*2.4,r=12+Math.sqrt(i)*10,xx=Math.cos(a)*r,yy=Math.sin(a)*r*.67;
      leaves+='<circle cx="'+xx+'" cy="'+(yy-55)+'" r="16" fill="'+(i%2?'#52745d':'#658465')+'"/>';
      if(fruit&&i%3===0)leaves+='<circle cx="'+xx+'" cy="'+(yy-49)+'" r="5" fill="#d77d67"/>';
    }
    return '<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M-7 0 Q-2 -28 -5 -56 L7 -56 Q2 -23 9 0Z" fill="#644355"/>'+leaves+'</g>';
  }
  window.goodnightArt=function(id){
    const p=palettes[id]||palettes.lamp, n='gnart'+(++serial);
    let stars='';
    for(let i=0;i<45;i++){
      const x=(i*137+31)%640,y=(i*53+11)%146,r=i%7===0?2:1;
      stars+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#ffe9bd" opacity="'+(.45+i%5*.1)+'"/>';
    }
    let scene='';
    if(id==='lamp'||id==='garden'){
      scene+=tree(70,237,1.25,id==='garden')+tree(565,238,1.4,true);
      scene+='<path d="M198 242 Q280 195 320 212 Q350 222 446 244" fill="none" stroke="#d5a48b" stroke-width="15" opacity=".7"/>';
      for(let i=0;i<15;i++)scene+=flower(12+i*44,223+(i*17)%27,.55+(i%3)*.15,i%2?'#f0a3b3':'#f9d3a0');
      scene+=person(282,216,.7,'mira')+person(326,216,.7,'eli')+lantern(360,213,.65);
    } else if(id==='map'){
      scene+='<path d="M0 182 Q130 164 250 184 T490 180 T640 174 V258 H0Z" fill="#426a80"/>';
      for(let i=0;i<18;i++)scene+='<path d="M'+((i*73)%620)+' '+(192+i*3)+' h32" stroke="#b5b5c4" opacity=".55" stroke-width="2"/>';
      scene+='<path d="M202 222 Q315 247 425 215 Q406 244 315 248 Q232 246 202 222Z" fill="#a46c57" stroke="#4d3c51" stroke-width="2"/>'+
        person(273,215,.55,'mira')+person(350,215,.55,'eli')+'<path d="M248 202 L196 240 M370 200 L427 235" stroke="#e5b786" stroke-width="4" stroke-linecap="round"/>';
      scene+='<path d="M500 181 V116 H530 V181Z" fill="#524864"/><path d="M494 117 L515 98 536 117Z" fill="#c28b83"/><circle cx="515" cy="129" r="6" fill="#ffd797"/>';
    } else if(id==='quilt'){
      scene+='<path d="M80 175 L124 126 166 175 V242 H80Z M476 175 L518 125 561 175 V242 H476Z" fill="#524460"/>'+
        '<path d="M105 185 h18 v22 h-18z M507 185 h18 v22 h-18z" fill="#ffc783"/>';
      for(let i=0;i<30;i++)scene+='<circle cx="'+((i*89)%640)+'" cy="'+((i*47)%215)+'" r="2" fill="#f6e2d1"/>';
      scene+=person(275,215,.7,'mira')+person(365,215,.7,'eli')+
        '<path d="M276 196 Q320 186 365 198 L358 221 Q320 212 281 222Z" fill="#bd7890" stroke="#e7b292" stroke-width="2"/>'+
        '<path d="M293 197 l15 20 15-24 15 22 13-19" fill="none" stroke="#e9c18d" stroke-width="3"/>';
    } else if(id==='bell'){
      scene+='<path d="M110 160 L210 92 312 160 V242 H110Z M380 167 L473 107 565 167 V242 H380Z" fill="#54465f" stroke="#302b48" stroke-width="3"/>'+
        '<path d="M134 169 h32 v32 h-32z M230 169 h32 v32 h-32z M420 173 h28 v30 h-28z" fill="#eeb779"/>'+
        person(292,217,.7,'mira')+person(355,217,.7,'eli')+lantern(327,180,.85);
    } else {
      scene+='<path d="M0 215 L122 133 214 192 362 110 501 199 640 130 V260 H0Z" fill="#4b4c70"/>'+
        '<path d="M270 260 Q385 228 329 210 T374 179" fill="none" stroke="#c3978f" stroke-width="12"/>';
      for(let i=0;i<6;i++)scene+=lantern(100+i*85,215-(i%3)*14,.65);
      scene+=person(272,220,.66,'mira')+person(317,218,.66,'eli');
    }
    return '<svg class="gn-art" viewBox="0 0 640 260" aria-hidden="true" focusable="false">'+
      '<defs><linearGradient id="'+n+'" x2="0" y2="1"><stop stop-color="'+p[0]+'"/><stop offset=".6" stop-color="'+p[1]+'"/><stop offset="1" stop-color="'+p[2]+'"/></linearGradient></defs>'+
      '<rect width="640" height="260" fill="url(#'+n+')"/>'+stars+
      '<circle cx="475" cy="49" r="29" fill="'+p[4]+'" opacity=".17"/><circle cx="475" cy="49" r="19" fill="'+p[4]+'"/>'+
      '<path d="M0 169 Q83 102 175 151 T348 142 T514 151 T640 122 V260 H0Z" fill="'+p[1]+'" opacity=".9"/>'+
      '<path d="M0 195 Q100 156 207 190 T420 181 T640 169 V260 H0Z" fill="'+p[3]+'"/>'+
      scene+'<path d="M0 247 Q160 231 320 250 T640 240 V260 H0Z" fill="'+p[0]+'" opacity=".7"/></svg>';
  };
})();
