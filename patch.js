// One-shot patcher: reads index.html, applies all changes in memory, writes atomically.
const fs = require('fs');
const path = 'index.html';
let html = fs.readFileSync(path, 'utf8');
const orig = html;

function must(cond, msg){ if(!cond) throw new Error('PATCH FAILED: ' + msg); }
function replaceOnce(from, to, tag){
  const i = html.indexOf(from);
  must(i !== -1, 'missing anchor: ' + tag);
  must(html.indexOf(from, i + 1) === -1, 'anchor not unique: ' + tag);
  html = html.slice(0, i) + to + html.slice(i + from.length);
}
function insertBefore(anchor, text, tag){
  const i = html.indexOf(anchor);
  must(i !== -1, 'missing insert anchor: ' + tag);
  html = html.slice(0, i) + text + html.slice(i);
}

// ── 1. CSS additions before first </style> ─────────────────────────────────
const CSS_BLOCK = String.raw`/* ===== Two-state theme: light only, dark only, OS default on first visit ===== */
/* (handled in JS — data-theme is always set to light or dark) */

/* ===== Done timeline ===== */
.done-hdr{margin:14px 0 2px;font-size:.78rem;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:.08em;border-bottom:1px solid var(--soft);padding-bottom:3px}

/* ===== Classic Games ===== */
.game-section{background:var(--card);border:1px solid var(--soft);border-radius:16px;margin:8px 0}
.game-section>summary{cursor:pointer;list-style:none;padding:14px 18px;font-size:1.05rem;font-weight:bold;display:flex;align-items:center;gap:10px}
.game-section>summary::-webkit-details-marker{display:none}
.game-section>summary::after{content:"\2665";margin-left:auto;color:var(--accent);transition:transform .3s}
.game-section[open]>summary::after{transform:rotate(180deg) scale(1.3)}
.game-wrap{display:flex;justify-content:center;margin:8px 0}
.game-wrap canvas{border:2px solid var(--soft);border-radius:8px;background:#111;display:block;max-width:100%;touch-action:none}
.game-info{text-align:center;font-size:.88rem;color:var(--mute);margin:4px 0}
.game-info b{color:var(--accent)}
.game-btns{display:flex;gap:8px;justify-content:center;margin:6px 0}
.game-hint{text-align:center;font-size:.75rem;color:var(--mute);margin-top:2px}

/* ===== Quick nav ===== */
.hero{text-align:center}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px;border-radius:8px}
summary:hover{background:linear-gradient(90deg,var(--soft),transparent)}
.ghost-btn{background:none;border:1px solid var(--soft);color:var(--mute);padding:6px 14px;border-radius:999px;font-size:.85rem;cursor:pointer}
.ghost-btn:hover{color:var(--accent);border-color:var(--accent);transform:none}
.qnav{position:sticky;top:6px;z-index:6;display:flex;gap:6px;overflow-x:auto;padding:8px 2px;margin:0 -2px 10px;background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:blur(8px);scrollbar-width:none}
.qnav::-webkit-scrollbar{display:none}
.qpill{font:inherit;font-size:.76rem;border:1px solid var(--soft);background:var(--card);color:var(--ink);padding:6px 14px;border-radius:999px;white-space:nowrap;cursor:pointer;transition:transform .15s,background .2s,color .2s}
.qpill:hover{transform:scale(1.05)}
.qpill.active{background:var(--accent);color:#fff;border-color:var(--accent)}
#to-top{position:fixed;right:14px;bottom:52px;z-index:20;width:38px;height:38px;border-radius:50%;padding:0;font-size:1rem;background:var(--card);border:1px solid var(--soft);color:var(--accent);cursor:pointer;opacity:0;pointer-events:none;transition:opacity .25s}
#to-top.show{opacity:1;pointer-events:auto}
@media(prefers-reduced-motion:no-preference){details.rise-init{opacity:0;transform:translateY(14px)}details.rise-init.in{opacity:1;transform:none;transition:opacity .5s ease,transform .5s ease}}

/* ===== Styling Studio ===== */
.st-wrap{display:flex;flex-direction:column;gap:10px}
.st-canvas{position:relative;width:100%;max-width:340px;aspect-ratio:4/5;margin:0 auto;background:var(--bg);border:1px solid var(--soft);border-radius:14px;overflow:hidden;touch-action:none}
.st-canvas img.st-base{width:100%;height:100%;object-fit:cover;display:block}
.st-layer{position:absolute}
.st-layer.sel{outline:2px dashed var(--accent);outline-offset:2px}
.st-layer svg{width:100%;height:auto;display:block;pointer-events:none}
.st-pal{display:flex;gap:6px;flex-wrap:wrap}
.st-tools{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:4px}
.st-tools button{font:inherit;font-size:.75rem;padding:5px 12px}
.st-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.st-look{display:inline-flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--soft);border-radius:999px;padding:4px 10px;margin:3px;font-size:.78rem}
.st-look button{font:inherit;font-size:.7rem;padding:3px 8px;background:none;color:var(--mute);border:1px solid var(--soft);border-radius:999px;cursor:pointer}
.st-msg{font-size:.8rem;color:var(--mute);text-align:center;min-height:1.4em}
.st-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.st-grid img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;border:1px solid var(--soft);cursor:pointer}
.st-grid img:hover{transform:scale(1.04)}

`;
insertBefore('</style>', CSS_BLOCK, 'css');

// ── 2. Hero glyph (hero wrapper already present) ───────────────────────────
replaceOnce('title="Switch theme">◐</button>', 'title="Switch theme">☀️</button>', 'hero glyph');

// ── 3. Favicon already present; to-top already present ─────────────────────

// ── 6. Firestore ol2 mapping carries the done date ──────────────────────────
replaceOnce("{n:it[0], t:it[1], d:it[2]}; });", "{n:it[0], t:it[1], d:it[2], dt:it[3]||''}; });", 'ol2 serialize');
replaceOnce("[it.n||'', it.t||'Date', it.d||0];", "[it.n||'', it.t||'Date', it.d||0, it.dt||''];", 'ol2 deserialize');

// ── 5. mkRow / fill / fillDone / renderAll rewrite ──────────────────────────
const LIST_JS = String.raw`function mkRow(it,i){var l=document.createElement('div');l.className='item'+(it[2]?' done':'');
var cb=document.createElement('input');cb.type='checkbox';cb.checked=!!it[2];
cb.onclick=function(e){e.stopPropagation()};
cb.onchange=function(){ol[i][2]=cb.checked?1:0;if(cb.checked)ol[i][3]=new Date().toISOString().slice(0,10);else ol[i][3]='';saveData('ol2',ol);renderAll()};
var sp=document.createElement('span');sp.textContent=it[0];var ch=document.createElement('span');ch.className='chip';ch.textContent=it[1];ch.style.marginLeft='auto';ch.style.textDecoration='none';
var xb=document.createElement('button');xb.textContent='\u2715';xb.type='button';xb.title='Remove item';
xb.style.cssText='background:none;color:#c79aab;border:1px solid var(--soft);border-radius:50%;width:22px;height:22px;min-width:22px;padding:0;font-size:.72rem;line-height:1;flex-shrink:0;margin-left:4px;cursor:pointer;font-family:inherit';
(function(idx){xb.onclick=function(e){e.preventDefault();e.stopPropagation();if(!confirm('Remove "'+ol[idx][0]+'"?'))return;
  var nm=ol[idx][0].toLowerCase();
  if(DEF.some(function(d){return d[0].toLowerCase()===nm;})){
    var rm=ld('ol_removed',[]);
    if(rm.indexOf(ol[idx][0])===-1) rm.push(ol[idx][0]);
    sv('ol_removed',rm); saveData('ol_removed',rm);
  }
  ol.splice(idx,1);sv('ol2',ol);saveData('ol2',ol);renderAll()};})(i);
l.appendChild(cb);l.appendChild(sp);l.appendChild(ch);l.appendChild(xb);return l}
function fill(el,fn){el.innerHTML='';var n=0;
ol.forEach(function(it,i){if(!fn(it))return;n++;el.appendChild(mkRow(it,i))});
if(!n){el.innerHTML='<p><small>Nothing here yet \u2665</small></p>'}return n}
function fillDone(el){el.innerHTML='';var n=0;
var done=ol.map(function(it,i){return{i:i,it:it}}).filter(function(x){return !!x.it[2]});
var groups={},order=[];
done.forEach(function(x){var k=((x.it[3]||'').slice(0,7))||'undated';if(!groups[k]){groups[k]=[];order.push(k)}groups[k].push(x)});
order.sort(function(a,b){if(a===b)return 0;if(a==='undated')return 1;if(b==='undated')return -1;return a<b?1:-1});
order.forEach(function(k){
  var hdr=document.createElement('div');hdr.className='done-hdr';
  hdr.textContent=k==='undated'?'Earlier \u00b7 undated':new Date(k+'-01T12:00:00').toLocaleDateString(undefined,{month:'long',year:'numeric'});
  el.appendChild(hdr);
  groups[k].forEach(function(x){el.appendChild(mkRow(x.it,x.i));n++});
});
if(!n)el.innerHTML='<p><small>Nothing here yet \u2665</small></p>';return n}
function renderRecap(){
  var body=document.getElementById('recap-body');if(!body)return;
  var chip=document.getElementById('n-recap');
  var cutoff=Date.now()-7*86400000;
  var fresh=(typeof moments!=='undefined'&&Array.isArray(moments))?moments.filter(function(m){try{return !!(m&&m.date&&new Date(m.date+'T12:00:00').getTime()>=cutoff)}catch(e){return false}}):[];
  var ticked=ol.filter(function(it){return it[2]&&it[3]&&new Date(it[3]+'T12:00:00').getTime()>=cutoff;});
  var answered=(typeof dnotesArr!=='undefined'&&Array.isArray(dnotesArr))?dnotesArr.filter(function(n){return n&&String(n).trim();}).length:0;
  var total=fresh.length+ticked.length;
  if(chip)chip.textContent=String(total);
  if(!total&&!answered){body.innerHTML='<p style="color:var(--mute);text-align:center;padding:10px 0">Nothing saved this week yet \u2014 add a moment or tick something off \u2665</p>';return;}
  var h='';
  if(fresh.length){
    h+='<div class="done-hdr">Moments this week</div>';
    fresh.forEach(function(m){h+='<div class="item"><span>'+esc(m.title||'A moment')+'</span><span class="chip" style="margin-left:auto">'+esc(m.date||'')+'</span></div>';});
  }
  if(ticked.length){
    h+='<div class="done-hdr">Ticked off this week</div>';
    ticked.forEach(function(it){h+='<div class="item done"><span>'+esc(it[0])+'</span><span class="chip" style="margin-left:auto">'+esc(it[1])+'</span></div>';});
  }
  h+='<div class="done-hdr">Discovery questions answered</div>';
  h+='<small>'+answered+' of '+(typeof qs!=='undefined'?qs.length:'?')+' daily questions have saved notes \u2665</small>';
  body.innerHTML=h;
}
function renderAll(){
var ni=fill(document.getElementById('inc'),function(x){return !x[2]});
var nd=fillDone(document.getElementById('done'));
document.getElementById('ninc').textContent=ni;document.getElementById('ndone').textContent=nd;
document.getElementById('pbar').style.width=(100*nd/ol.length)+'%';renderRecap()}`;
{
  const start = html.indexOf('function fill(el,fn){');
  must(start !== -1, 'fill() start');
  const endAnchor = "document.getElementById('pbar').style.width=(100*nd/ol.length)+'%';}";
  const end = html.indexOf(endAnchor, start);
  must(end !== -1, 'renderAll end anchor');
  html = html.slice(0, start) + LIST_JS + html.slice(end + endAnchor.length);
}

// Moments are loaded later — render the recap once they exist
replaceOnce('var journalEntries = [];', 'renderRecap();\nvar journalEntries = [];', 'recap init call');

// ── 12. Games markup before the Jigsaw section ─────────────────────────────
const GAMES_HTML = String.raw`<details class="game-section" id="game-snake"><summary>🐍 Snake</summary><div class="body">
  <div class="game-wrap"><canvas id="snake-canvas" width="300" height="300"></canvas></div>
  <div class="game-info">Score: <b id="snake-score">0</b> &nbsp; Best: <b id="snake-best">0</b></div>
  <div class="game-btns"><button onclick="snakeStart()">▶ Start</button><button class="ps-sec" onclick="snakeStop()">■ Stop</button></div>
  <div class="game-hint">Arrow keys or swipe to steer ♥</div>
</div></details>

<details class="game-section" id="game-bounce"><summary>🏓 Bounce</summary><div class="body">
  <div class="game-wrap"><canvas id="bounce-canvas" width="300" height="300"></canvas></div>
  <div class="game-info">Bricks: <b id="bounce-score">0</b> &nbsp; Lives: <b id="bounce-lives">3</b></div>
  <div class="game-btns"><button onclick="bounceStart()">▶ Start</button></div>
  <div class="game-hint">← → arrows or tap sides of canvas ♥</div>
</div></details>

<details class="game-section" id="game-tetris"><summary>🟦 Tetris</summary><div class="body">
  <div class="game-wrap"><canvas id="tetris-canvas" width="200" height="400"></canvas></div>
  <div class="game-info">Score: <b id="tetris-score">0</b> &nbsp; Lines: <b id="tetris-lines">0</b></div>
  <div class="game-btns"><button onclick="tetrisStart()">▶ Start</button><button class="ps-sec" onclick="tetrisPause()">⏸ Pause</button></div>
  <div class="game-hint">← → move, ↑ rotate, ↓ drop fast ♥</div>
</div></details>

<details class="game-section" id="game-pacman"><summary>👾 Pac-Man</summary><div class="body">
  <div class="game-wrap"><canvas id="pacman-canvas" width="308" height="308"></canvas></div>
  <div class="game-info">Score: <b id="pacman-score">0</b> &nbsp; Lives: <b id="pacman-lives">3</b></div>
  <div class="game-btns"><button onclick="pacmanStart()">▶ Start</button></div>
  <div class="game-hint">Arrow keys or swipe ♥</div>
</div></details>

`;
insertBefore('<details><summary>🧩 Jigsaw Puzzle</summary>', GAMES_HTML, 'games markup');

// ── 11 + recap: section markup before </main> ──────────────────────────────
const TAIL_HTML = String.raw`<details id="recap-section"><summary>🗓 This Week <span class="chip" id="n-recap">0</span></summary><div class="body">
  <div id="recap-body"></div>
</div></details>

<details id="studio-section"><summary>💇 Styling Studio <span class="chip" id="n-looks"></span></summary><div class="body">
<small>Upload your photo and a garment photo, then tap "Collage of 6". Photos are sent to a free hosted Hugging Face Space for the AI try-on — no account or key needed. Hand layers always work offline.</small>
<div class="st-wrap">
  <div class="st-row" style="flex-wrap:wrap;gap:12px">
    <label style="font-size:.85rem;font-weight:600;color:var(--ink)">Your photo<input type="file" id="st-portrait" accept="image/*" style="display:block;margin-top:4px"></label>
    <label style="font-size:.85rem;font-weight:600;color:var(--ink)">Garment photo<input type="file" id="st-garment" accept="image/*" style="display:block;margin-top:4px"></label>
  </div>
  <div id="st-previews" style="display:flex;gap:10px;margin-top:8px"></div>
  <div class="st-canvas" id="st-canvas"></div>
  <div class="st-pal" id="st-pal" style="margin-top:8px"></div>
  <div class="st-tools" id="st-tools"></div>
  <div class="st-row" style="margin-top:10px">
    <button id="st-collage" type="button">🪄 Collage of 6 ♥</button>
    <button id="st-ai" type="button" class="ps-sec">✨ AI try-on (hosted) ♥</button>
    <button id="st-save" type="button" class="ps-sec">💾 Save look ♥</button>
    <button id="st-layers" type="button" class="ps-sec">✏ Layer it myself</button>
  </div>
  <div class="st-msg" id="st-msg"></div>
  <div class="st-grid" id="st-grid"></div>
  <div style="margin-top:12px"><div id="st-looks"></div></div>
</div>
</div></details>

`;
insertBefore('</main>', TAIL_HTML, 'studio + recap markup');

// ── 13. Replace the old experiments JS block with the new combined block ───
const NEW_JS = String.raw`// ===== Quick nav, two-state theme, back-to-top, reveal-on-scroll =====
(function(){
  var qnav = document.getElementById('qnav');
  var secs = Array.prototype.slice.call(document.querySelectorAll('main > details'));
  secs.forEach(function(d, i){
    if(!d.id){ var t=(d.querySelector('summary').textContent||'').replace(/[^\w]+/g,''); d.id='sec-'+(t.slice(0,14)||i)+'-'+i; }
    d.classList.add('rise-init');
  });
  var pills = secs.map(function(d){
    var label=(d.querySelector('summary').textContent||'').replace(/[^\x20-\x7E]/g,' ').replace(/\s+/g,' ').trim().replace(/\s*\d+$/,'').trim();
    var pill=document.createElement('button');pill.className='qpill';pill.type='button';pill.textContent=label;
    pill.onclick=function(){if(!d.open)d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});setActive(d);};
    if(qnav)qnav.appendChild(pill);return pill;
  });
  function setActive(d){pills.forEach(function(p,i){p.classList.toggle('active',secs[i]===d);});}
  window.addEventListener('scroll',function(){var line=window.innerHeight*.35,cur=secs[0];secs.forEach(function(d){if(d.getBoundingClientRect().top<=line)cur=d;});setActive(cur);},{passive:true});
  if(secs.length)setActive(secs[0]);
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}});},{rootMargin:'0px 0px -8% 0px'});
    secs.forEach(function(d){io.observe(d);});
  } else { secs.forEach(function(d){d.classList.add('in');}); }
  var root=document.documentElement, btn=document.getElementById('theme-btn');
  function applyTheme(t){
    root.setAttribute('data-theme',t);
    btn.textContent=t==='dark'?'\uD83C\uDF19':'\u2600\uFE0F';
    btn.title='Theme: '+t+' \u2014 tap to switch';
    sv('ui_theme',t);
  }
  var theme=ld('ui_theme',null);
  if(theme!=='light'&&theme!=='dark') theme=window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light';
  applyTheme(theme);
  btn.onclick=function(){theme=theme==='dark'?'light':'dark';applyTheme(theme);};
  var top=document.getElementById('to-top');
  if(top){top.onclick=function(){window.scrollTo({top:0,behavior:'smooth'});};
    window.addEventListener('scroll',function(){top.classList.toggle('show',window.scrollY>600);},{passive:true});}
})();

// ===== Styling Studio — upload-only portrait, hosted HF try-on (no key) =====
(function(){
  var SPACE='https://yisol-idm-vton.hf.space';
  var COLLAGE_N=6;
  var portraitFile=null, portraitPath=null;
  var LAYER_ART={
    hair1:'<svg viewBox="0 0 100 100"><path d="M50 8C26 8 14 26 16 46c1 12 6 20 10 24L24 30C34 18 66 18 76 30L74 70c4-4 9-12 10-24C86 26 74 8 50 8z" fill="#4a2f22"/><path d="M50 14C32 14 22 27 22 42c0 13 5 20 8 24L30 34C38 24 62 24 70 34L70 66c3-4 8-11 8-24C78 27 68 14 50 14z" fill="#6b4430"/></svg>',
    hair2:'<svg viewBox="0 0 100 100"><path d="M50 10C28 10 18 28 20 48c1 12 6 20 10 24L28 36C36 26 64 26 72 36L70 72c4-4 9-12 10-24C82 28 72 10 50 10z" fill="#221a16"/></svg>',
    earrings:'<svg viewBox="0 0 100 100"><circle cx="24" cy="52" r="8" fill="none" stroke="#d4af37" stroke-width="4"/><circle cx="76" cy="52" r="8" fill="none" stroke="#d4af37" stroke-width="4"/></svg>',
    necklace:'<svg viewBox="0 0 100 100"><path d="M30 20C30 44 42 56 50 56S70 44 70 20" fill="none" stroke="#d4af37" stroke-width="4"/><circle cx="50" cy="60" r="6" fill="#e63b6f"/></svg>',
    glasses:'<svg viewBox="0 0 100 100"><rect x="18" y="42" width="26" height="18" rx="6" fill="none" stroke="#222" stroke-width="4"/><rect x="56" y="42" width="26" height="18" rx="6" fill="none" stroke="#222" stroke-width="4"/><path d="M44 50h12" stroke="#222" stroke-width="4"/></svg>',
    hat:'<svg viewBox="0 0 100 100"><path d="M22 52C22 34 34 22 50 22S78 34 78 52z" fill="#7c3aed"/><rect x="14" y="52" width="72" height="8" rx="4" fill="#5b21b6"/></svg>'
  };
  var LAYERS=[], sel=-1;
  var looks=Array.isArray(ld('f_looks',[]))?ld('f_looks',[]):[];
  sv('f_looks',looks);
  function say(t){var m=$('st-msg');if(m)m.textContent=t;}
  function showBase(src){
    var c=$('st-canvas');if(!c)return;c.style.display='block';
    var old=c.querySelector('img.st-base');if(old)old.remove();
    var im=document.createElement('img');im.className='st-base';
    im.style.cssText='width:100%;height:100%;object-fit:cover;display:block';
    im.src=src;c.insertBefore(im,c.firstChild);
  }
  function mkPreview(file,id){
    var old=document.getElementById(id);if(old)old.remove();if(!file)return;
    var img=document.createElement('img');img.id=id;
    img.style.cssText='width:80px;height:80px;object-fit:cover;border-radius:8px;border:1px solid var(--soft)';
    var fr=new FileReader();fr.onload=function(e){img.src=e.target.result;};fr.readAsDataURL(file);
    var pv=$('st-previews');if(pv)pv.appendChild(img);
  }
  var portInp=$('st-portrait'),garmInp=$('st-garment');
  if(portInp) portInp.onchange=function(){
    portraitFile=this.files&&this.files[0]||null;portraitPath=null;
    mkPreview(portraitFile,'st-prev-p');
    if(portraitFile){var fr=new FileReader();fr.onload=function(e){showBase(e.target.result);};fr.readAsDataURL(portraitFile);}
  };
  if(garmInp) garmInp.onchange=function(){mkPreview(this.files&&this.files[0]||null,'st-prev-g');};
  function setBase(pid){
    portraitPath=pid;portraitFile=null;
    showBase(typeof cFull==='function'?cFull(pid):pid);
    say('Base photo set \u2014 add hand layers or run the AI pass \u2665');
  }
  function addLayer(k){
    if(!portraitFile&&!portraitPath){say('Upload your photo first \u2665');return;}
    LAYERS.push({k:k,x:40,y:12,s:1,r:0,hue:0});paintLayers();select(LAYERS.length-1);
  }
  function paintLayers(){
    var canvas=$('st-canvas');if(!canvas)return;
    Array.prototype.forEach.call(canvas.querySelectorAll('.st-layer'),function(n){n.remove()});
    LAYERS.forEach(function(st,i){
      var d=document.createElement('div');d.className='st-layer'+(i===sel?' sel':'');
      d.style.cssText='position:absolute;width:'+Math.round(120*st.s)+'px;left:'+st.x+'%;top:'+st.y+'%;transform:rotate('+st.r+'deg);filter:hue-rotate('+st.hue+'deg);cursor:grab;user-select:none;-webkit-user-select:none';
      d.innerHTML=LAYER_ART[st.k]||'';
      d.addEventListener('pointerdown',function(e){
        select(i);var sx=e.clientX,sy=e.clientY,ox=st.x,oy=st.y,cw=canvas.clientWidth||1;
        try{d.setPointerCapture(e.pointerId);}catch(err){}
        function mv(ev){st.x=Math.max(-20,Math.min(120,ox+(ev.clientX-sx)/cw*100));st.y=Math.max(-10,Math.min(110,oy+(ev.clientY-sy)/cw*100));d.style.left=st.x+'%';d.style.top=st.y+'%';}
        function up(){d.removeEventListener('pointermove',mv);d.removeEventListener('pointerup',up);}
        d.addEventListener('pointermove',mv);d.addEventListener('pointerup',up);
      });
      canvas.appendChild(d);
    });
  }
  function select(i){sel=i;paintLayers();renderTools();}
  function bump(k,a){if(sel<0)return;LAYERS[sel][k]+=a;paintLayers();}
  function renderTools(){
    var t=$('st-tools');if(!t)return;t.innerHTML='';if(sel<0)return;
    var mk=function(tx,fn){var b=document.createElement('button');b.type='button';b.textContent=tx;b.onclick=fn;t.appendChild(b);};
    mk('- smaller',function(){bump('s',-.1);}); mk('+ bigger',function(){bump('s',.1);});
    mk('\u27F2',function(){bump('r',-10);}); mk('\u27F3',function(){bump('r',10);});
    mk('\uD83C\uDFA8',function(){bump('hue',40);}); mk('\u2715 remove',function(){LAYERS.splice(sel,1);sel=-1;paintLayers();renderTools();});
  }
  var pal=$('st-pal');
  if(pal) Object.keys(LAYER_ART).forEach(function(k){var b=document.createElement('button');b.type='button';b.textContent=k;b.onclick=function(){addLayer(k);};pal.appendChild(b);});
  async function uploadToSpace(file,name){
    var fd=new FormData();fd.append('files',file,name||file.name||'photo.jpg');
    var r=await fetch(SPACE+'/upload',{method:'POST',body:fd});
    if(!r.ok) throw new Error('upload '+r.status);
    var j=await r.json();return j&&j[0]||null;
  }
  async function runTryon(pPath,gPath,seed){
    var body={fn_index:0,data:[
      {background:{path:pPath,meta:{_type:'gradio.FileData'}},layers:[],composite:null},
      {path:gPath,meta:{_type:'gradio.FileData'}},
      'outfit',true,false,20,seed
    ]};
    var r=await fetch(SPACE+'/api/predict',{method:'POST',
      headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!r.ok) throw new Error('predict '+r.status);
    var j=await r.json();if(j.error) throw new Error(j.error);
    var out=j.data&&j.data[0];
    return out&&(out.url||(out.path&&SPACE+'/file='+out.path))||null;
  }
  async function collageTryOn(){
    if(!portraitFile&&!portraitPath){say('Upload your photo first \u2665');return [];}
    var gf=garmInp&&garmInp.files&&garmInp.files[0];
    if(!gf){say('Upload a garment photo too \u2665');return [];}
    var grid=$('st-grid');if(grid)grid.innerHTML='';
    say('Uploading\u2026');
    try{
      if(!portraitPath) portraitPath=await uploadToSpace(portraitFile,'portrait.jpg');
      var gPath=await uploadToSpace(gf,'garment.jpg');
      say('Generating '+COLLAGE_N+' options \u2665 this takes ~1 min');
      var jobs=[];
      for(var k=0;k<COLLAGE_N;k++) jobs.push(runTryon(portraitPath,gPath,k*7+1));
      var urls=(await Promise.all(jobs.map(function(j){return j.catch(function(){return null;});}))).filter(Boolean);
      if(!urls.length) throw new Error('no results');
      if(grid){grid.innerHTML='';
        urls.forEach(function(u){var im=document.createElement('img');im.src=u;im.alt='try-on option';im.title='Tap to open full size';im.onclick=function(){window.open(u,'_blank');};grid.appendChild(im);});}
      say(urls.length+' options ready \u2014 tap any to open \u2665');return urls;
    }catch(e){
      say('AI service unavailable right now \u2014 hand layers still work, try again later \u2665');
      return [];
    }
  }
  var cb=$('st-collage');if(cb)cb.onclick=collageTryOn;
  var ab=$('st-ai');if(ab)ab.onclick=collageTryOn;
  var lb=$('st-layers');if(lb)lb.onclick=function(){say('Pick layers from the palette above, drag them into place \u2665');};
  function saveLook(){
    if(!LAYERS.length){say('Add at least one layer first \u2665');return;}
    looks.push({name:'Look '+(looks.length+1),layers:LAYERS.map(function(l){return {k:l.k,x:l.x,y:l.y,s:l.s,r:l.r,hue:l.hue};})});
    sv('f_looks',looks);saveData('f_looks',looks);renderLooks();
    say('Look saved \u2665');
  }
  var sb=$('st-save');if(sb)sb.onclick=saveLook;
  function renderLooks(){
    var box=$('st-looks');if(!box)return;
    var chip=$('n-looks');if(chip)chip.textContent=looks.length;
    if(!looks.length){box.innerHTML='<small>No saved looks yet \u2665</small>';return;}
    box.innerHTML='';
    looks.forEach(function(L,i){
      var sp=document.createElement('span');sp.className='st-look';
      sp.textContent=L.name+' \u00b7 '+(L.layers?L.layers.length:0)+' layers';
      var x=document.createElement('button');x.type='button';x.textContent='\u2715';
      x.onclick=function(){if(confirm('Remove this look?')){looks.splice(i,1);sv('f_looks',looks);saveData('f_looks',looks);renderLooks();}};
      sp.appendChild(x);box.appendChild(sp);
    });
  }
  renderLooks();
  var _origApplyST=applySnapshot;
  applySnapshot=function(data){
    _origApplyST(data);
    if(data['f_looks']&&Array.isArray(data['f_looks'])){
      var inc=JSON.stringify(data['f_looks']);
      if(inc!==JSON.stringify(looks)){looks=data['f_looks'];sv('f_looks',looks);renderLooks();}
    }
  };
  window.Studio={setBase:setBase,addLayer:addLayer,saveLook:saveLook,collageTryOn:collageTryOn,collageN:COLLAGE_N};
})();

// ===== Classic Games =====
// ---- Snake ----
var _snakeLoop=null,_snakeDir={x:1,y:0},_snakeBody=[],_snakeFood={},_snakeSz=15,_snakeSc=0,_snakeAlive=false;
function snakeStop(){clearInterval(_snakeLoop);_snakeLoop=null;_snakeAlive=false;}
function snakeStart(){
  snakeStop();
  var cv=document.getElementById('snake-canvas');if(!cv)return;
  var ctx=cv.getContext('2d'),cols=Math.floor(cv.width/_snakeSz),rows=Math.floor(cv.height/_snakeSz);
  _snakeBody=[{x:Math.floor(cols/2),y:Math.floor(rows/2)}];
  _snakeDir={x:1,y:0};_snakeSc=0;_snakeAlive=true;
  function rand(n){return Math.floor(Math.random()*n);}
  function placeFood(){_snakeFood={x:rand(cols),y:rand(rows)};}
  placeFood();
  function draw(){
    ctx.fillStyle='#111';ctx.fillRect(0,0,cv.width,cv.height);
    ctx.fillStyle='#e63b6f';ctx.fillRect(_snakeFood.x*_snakeSz,_snakeFood.y*_snakeSz,_snakeSz-1,_snakeSz-1);
    _snakeBody.forEach(function(s,i){ctx.fillStyle=i===0?'#ff8fab':'#c9184a';ctx.fillRect(s.x*_snakeSz,s.y*_snakeSz,_snakeSz-1,_snakeSz-1);});
  }
  function step(){
    var head={x:(_snakeBody[0].x+_snakeDir.x+cols)%cols,y:(_snakeBody[0].y+_snakeDir.y+rows)%rows};
    if(_snakeBody.some(function(s){return s.x===head.x&&s.y===head.y;})){
      ctx.fillStyle='rgba(230,59,111,.6)';ctx.fillRect(0,0,cv.width,cv.height);
      ctx.fillStyle='#fff';ctx.font='bold 20px Georgia';ctx.textAlign='center';ctx.fillText('Game over \u2665',cv.width/2,cv.height/2);
      snakeStop();return;
    }
    _snakeBody.unshift(head);
    if(head.x===_snakeFood.x&&head.y===_snakeFood.y){_snakeSc++;placeFood();var el=document.getElementById('snake-score');if(el)el.textContent=_snakeSc;var be=ld('snake_best',0);if(_snakeSc>be){sv('snake_best',_snakeSc);var be2=document.getElementById('snake-best');if(be2)be2.textContent=_snakeSc;}}
    else _snakeBody.pop();
    draw();
  }
  draw();_snakeLoop=setInterval(step,120);
  var be=ld('snake_best',0);var bel=document.getElementById('snake-best');if(bel)bel.textContent=be;
}
document.addEventListener('keydown',function(e){
  if(!_snakeAlive)return;
  var map={ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1},ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0}};
  if(map[e.key]){var d=map[e.key];if(d.x!=-_snakeDir.x||d.y!=-_snakeDir.y){_snakeDir=d;}e.preventDefault();}
});
(function(){var sx=0,sy=0;
  document.addEventListener('touchstart',function(e){if(!_snakeAlive)return;sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});
  document.addEventListener('touchend',function(e){if(!_snakeAlive)return;var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>Math.abs(dy)){_snakeDir=dx>0?{x:1,y:0}:{x:-1,y:0};}else{_snakeDir=dy>0?{x:0,y:1}:{x:0,y:-1};}},{passive:true});
})();

// ---- Bounce (breakout) ----
var _bLoop=null;
function bounceStart(){
  if(_bLoop){clearInterval(_bLoop);_bLoop=null;}
  var cv=document.getElementById('bounce-canvas');if(!cv)return;
  var ctx=cv.getContext('2d'),W=cv.width,H=cv.height;
  var pad={x:W/2-30,y:H-20,w:60,h:10};
  var ball={x:W/2,y:H-40,vx:3,vy:-4,r:7};
  var brows=5,bcols=8,bw=Math.floor((W-20)/bcols)-4,bh=14;
  var bricks=[];
  var cols=['#e63b6f','#ff8fab','#c9184a','#ffb3c6','#7c3aed'];
  for(var r=0;r<brows;r++)for(var c=0;c<bcols;c++)bricks.push({x:10+c*(bw+4),y:30+r*(bh+4),alive:true,col:cols[r%cols.length]});
  var lives=3,score=0;
  function setSc(){var s=document.getElementById('bounce-score');if(s)s.textContent=score;var l=document.getElementById('bounce-lives');if(l)l.textContent=lives;}
  setSc();
  cv.addEventListener('click',function(e){var r=cv.getBoundingClientRect();var x=e.clientX-r.left;pad.x=Math.max(0,Math.min(W-pad.w,x-pad.w/2));});
  document.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')pad.x=Math.max(0,pad.x-20);if(e.key==='ArrowRight')pad.x=Math.min(W-pad.w,pad.x+20);});
  function step(){
    ctx.fillStyle='#111';ctx.fillRect(0,0,W,H);
    bricks.forEach(function(b){if(!b.alive)return;ctx.fillStyle=b.col;ctx.fillRect(b.x,b.y,bw,bh);});
    ctx.fillStyle='#ff8fab';ctx.fillRect(pad.x,pad.y,pad.w,pad.h);
    ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r,0,7);ctx.fillStyle='#fff';ctx.fill();
    ball.x+=ball.vx;ball.y+=ball.vy;
    if(ball.x-ball.r<0||ball.x+ball.r>W)ball.vx*=-1;
    if(ball.y-ball.r<0)ball.vy*=-1;
    if(ball.y+ball.r>pad.y&&ball.x>pad.x&&ball.x<pad.x+pad.w){ball.vy=-Math.abs(ball.vy);ball.vx+=((ball.x-(pad.x+pad.w/2))/pad.w)*3;}
    if(ball.y>H){lives--;setSc();if(lives<=0){clearInterval(_bLoop);_bLoop=null;ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillRect(0,0,W,H);ctx.fillStyle='#fff';ctx.font='bold 18px Georgia';ctx.textAlign='center';ctx.fillText('Game over \u2665',W/2,H/2);return;}ball.x=W/2;ball.y=H-60;ball.vx=3;ball.vy=-4;}
    bricks.forEach(function(b){if(!b.alive)return;if(ball.x+ball.r>b.x&&ball.x-ball.r<b.x+bw&&ball.y+ball.r>b.y&&ball.y-ball.r<b.y+bh){b.alive=false;ball.vy*=-1;score++;setSc();}});
    if(bricks.every(function(b){return !b.alive;})){clearInterval(_bLoop);_bLoop=null;ctx.fillStyle='rgba(230,59,111,.7)';ctx.fillRect(0,0,W,H);ctx.fillStyle='#fff';ctx.font='bold 18px Georgia';ctx.textAlign='center';ctx.fillText('You cleared it \u2665',W/2,H/2);}
  }
  _bLoop=setInterval(step,16);
}

// ---- Tetris ----
var _tLoop=null,_tPaused=false;
var TPIECES=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0],[1,0],[1,1]],[[0,1],[0,1],[1,1]],[[0,1,1],[1,1,0]],[[1,1,0],[0,1,1]]];
var TCOLORS=['#00f0f0','#f0f000','#a000f0','#0000f0','#f0a000','#00f000','#f00000'];
function tetrisPause(){_tPaused=!_tPaused;}
function tetrisStart(){
  if(_tLoop){clearInterval(_tLoop);_tLoop=null;}
  var cv=document.getElementById('tetris-canvas');if(!cv)return;
  var ctx=cv.getContext('2d'),COLS=10,ROWS=20,SZ=cv.width/COLS;
  var board=[];for(var r=0;r<ROWS;r++)board.push(new Array(COLS).fill(0));
  var sc=0,lines=0;
  function pick(){var i=Math.floor(Math.random()*TPIECES.length);return{shape:TPIECES[i].map(function(r){return r.slice();}),col:TCOLORS[i],x:Math.floor(COLS/2)-1,y:0};}
  var cur=pick(),nxt=pick();
  function valid(shape,x,y){return shape.every(function(row,dr){return row.every(function(c,dc){if(!c)return true;var nx=x+dc,ny=y+dr;return nx>=0&&nx<COLS&&ny<ROWS&&(ny<0||!board[ny][nx]);});});}
  function place(){cur.shape.forEach(function(row,dr){row.forEach(function(c,dc){if(c&&cur.y+dr>=0)board[cur.y+dr][cur.x+dc]=cur.col;});});}
  function clearLines(){var kept=board.filter(function(r){return r.some(function(c){return !c;});});var cleared=ROWS-kept.length;while(kept.length<ROWS)kept.unshift(new Array(COLS).fill(0));board=kept;lines+=cleared;sc+=cleared*100;var se=document.getElementById('tetris-score');if(se)se.textContent=sc;var le=document.getElementById('tetris-lines');if(le)le.textContent=lines;}
  function draw(){
    ctx.fillStyle='#111';ctx.fillRect(0,0,cv.width,cv.height);
    board.forEach(function(row,r){row.forEach(function(c,cl){if(c){ctx.fillStyle=c;ctx.fillRect(cl*SZ+1,r*SZ+1,SZ-2,SZ-2);}});});
    cur.shape.forEach(function(row,dr){row.forEach(function(c,dc){if(c){ctx.fillStyle=cur.col;ctx.fillRect((cur.x+dc)*SZ+1,(cur.y+dr)*SZ+1,SZ-2,SZ-2);}});});
    ctx.strokeStyle='#333';for(var i=0;i<=COLS;i++){ctx.beginPath();ctx.moveTo(i*SZ,0);ctx.lineTo(i*SZ,cv.height);ctx.stroke();}
    for(var j=0;j<=ROWS;j++){ctx.beginPath();ctx.moveTo(0,j*SZ);ctx.lineTo(cv.width,j*SZ);ctx.stroke();}
  }
  function step(){
    if(_tPaused)return;
    if(valid(cur.shape,cur.x,cur.y+1)){cur.y++;}
    else{place();clearLines();cur=nxt;nxt=pick();if(!valid(cur.shape,cur.x,cur.y)){clearInterval(_tLoop);_tLoop=null;ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(0,0,cv.width,cv.height);ctx.fillStyle='#fff';ctx.font='bold 16px Georgia';ctx.textAlign='center';ctx.fillText('Game over \u2665',cv.width/2,cv.height/2);return;}}
    draw();
  }
  document.addEventListener('keydown',function(e){
    if(!_tLoop&&!_tPaused)return;
    if(e.key==='ArrowLeft'&&valid(cur.shape,cur.x-1,cur.y))cur.x--;
    if(e.key==='ArrowRight'&&valid(cur.shape,cur.x+1,cur.y))cur.x++;
    if(e.key==='ArrowDown'&&valid(cur.shape,cur.x,cur.y+1))cur.y++;
    if(e.key==='ArrowUp'){var rot=cur.shape[0].map(function(_,i){return cur.shape.map(function(r){return r[i];}).reverse();});if(valid(rot,cur.x,cur.y))cur.shape=rot;}
    draw();e.preventDefault();
  });
  draw();_tLoop=setInterval(step,500);
}

// ---- Pac-Man ----
var _pmLoop=null;
function pacmanStart(){
  if(_pmLoop){clearInterval(_pmLoop);_pmLoop=null;}
  var cv=document.getElementById('pacman-canvas');if(!cv)return;
  var ctx=cv.getContext('2d');
  var TILE=28,COLS=11,ROWS=11;
  var MAP=['###########','#....#....#','#.##.#.##.#','#.........#','#.##.#.##.#','#....#....#','##.##.##.##','#....#....#','#.##...##.#','#....#....#','###########'];
  var cells=[];MAP.forEach(function(row,r){row.split('').forEach(function(c,cl){cells.push({r:r,c:cl,wall:c==='#',dot:c==='.'});});});
  function cellAt(r,c){return cells[r*COLS+c]||{wall:true,dot:false};}
  var pm={r:1,c:1,dr:0,dc:1,mouth:0,mdir:1,score:0,lives:3};
  var ghosts=[{r:5,c:5,dr:0,dc:1,col:'#ff0000'},{r:5,c:4,dr:-1,dc:0,col:'#ff69b4'},{r:4,c:5,dr:1,dc:0,col:'#00bcd4'}];
  function draw(){
    ctx.fillStyle='#111';ctx.fillRect(0,0,cv.width,cv.height);
    cells.forEach(function(cell){
      var x=cell.c*TILE,y=cell.r*TILE;
      if(cell.wall){ctx.fillStyle='#1a237e';ctx.fillRect(x,y,TILE,TILE);ctx.strokeStyle='#3949ab';ctx.strokeRect(x+1,y+1,TILE-2,TILE-2);}
      else if(cell.dot){ctx.beginPath();ctx.arc(x+TILE/2,y+TILE/2,3,0,7);ctx.fillStyle='#ffeb3b';ctx.fill();}
    });
    ghosts.forEach(function(g){ctx.beginPath();ctx.arc(g.c*TILE+TILE/2,g.r*TILE+TILE/2,TILE/2-3,0,7);ctx.fillStyle=g.col;ctx.fill();});
    var px=pm.c*TILE+TILE/2,py=pm.r*TILE+TILE/2,ang=pm.mouth*(Math.PI/8);
    ctx.beginPath();ctx.moveTo(px,py);ctx.arc(px,py,TILE/2-2,ang,2*Math.PI-ang);ctx.closePath();ctx.fillStyle='#ffeb3b';ctx.fill();
    pm.mouth+=pm.mdir;if(pm.mouth>5||pm.mouth<0)pm.mdir*=-1;
    var se=document.getElementById('pacman-score');if(se)se.textContent=pm.score;
    var le2=document.getElementById('pacman-lives');if(le2)le2.textContent=pm.lives;
  }
  function step(){
    var nr=pm.r+pm.dr,nc=pm.c+pm.dc;
    if(!cellAt(nr,nc).wall){pm.r=nr;pm.c=nc;}
    var cell=cellAt(pm.r,pm.c);
    if(cell.dot){cell.dot=false;pm.score+=10;cells[pm.r*COLS+pm.c]=cell;}
    ghosts.forEach(function(g){
      var dirs=[{r:-1,c:0},{r:1,c:0},{r:0,c:-1},{r:0,c:1}];
      var ok=dirs.filter(function(d){return !cellAt(g.r+d.r,g.c+d.c).wall&&!(d.r===-g.dr&&d.c===-g.dc);});
      if(!ok.length)ok=dirs.filter(function(d){return !cellAt(g.r+d.r,g.c+d.c).wall;});
      if(ok.length){var d=ok[Math.floor(Math.random()*ok.length)];g.r+=d.r;g.c+=d.c;g.dr=d.r;g.dc=d.c;}
      if(g.r===pm.r&&g.c===pm.c){pm.lives--;var le3=document.getElementById('pacman-lives');if(le3)le3.textContent=pm.lives;if(pm.lives<=0){clearInterval(_pmLoop);_pmLoop=null;ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillRect(0,0,cv.width,cv.height);ctx.fillStyle='#fff';ctx.font='bold 16px Georgia';ctx.textAlign='center';ctx.fillText('Game over \u2665',cv.width/2,cv.height/2);}}
    });
    draw();
  }
  document.addEventListener('keydown',function(e){
    if(e.key==='ArrowUp'){pm.dr=-1;pm.dc=0;}if(e.key==='ArrowDown'){pm.dr=1;pm.dc=0;}
    if(e.key==='ArrowLeft'){pm.dr=0;pm.dc=-1;}if(e.key==='ArrowRight'){pm.dr=0;pm.dc=1;}
  });
  (function(){var sx=0,sy=0;
    cv.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});
    cv.addEventListener('touchend',function(e){var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>Math.abs(dy)){pm.dr=0;pm.dc=dx>0?1:-1;}else{pm.dc=0;pm.dr=dy>0?1:-1;}},{passive:true});
  })();
  draw();_pmLoop=setInterval(step,200);
}

`;
{
  const startMark = '// ===== Local experiments: quick nav, theme toggle, reveal-on-scroll =====';
  const endMark = '// ===== Music player (YouTube IFrame API) =====';
  const s = html.indexOf(startMark);
  const e = html.indexOf(endMark);
  must(s !== -1 && e !== -1 && e > s, 'experiments block bounds');
  html = html.slice(0, s) + NEW_JS + html.slice(e);
}

must(html.length > orig.length, 'html grew');
const tmp = path + '.tmp';
fs.writeFileSync(tmp, html);
fs.renameSync(tmp, path);
console.log('patched ok, bytes', orig.length, '->', html.length);
