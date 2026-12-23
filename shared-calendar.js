(() => {
  'use strict';
  const root = document.getElementById('calendar-app');
  if (!root) return;
  const kinds = {
    memory:'Memories', anniversary:'Anniversaries', plan:'Upcoming plans',
    suggestion:'Date ideas', milestone:'Milestones & wishes'
  };
  const source = {
    first:['First Date','First Date (Lethabo’s POV)'],
    lunch:['30 Minute Luncheon (Another Ice Cream Date)','Weekly Checkin'],
    week:['The Week Of You'], weekend:["I'm your weekend, weekend special"],
    kloof:['kgopela kiss, tuu!'], offshore:['offshore date'],
    close:['close, but out of reach (weekly checkin)'], check:['Weekly Checkin']
  };
  function seed(id,kind,title,date,description,refs,status,repeat) {
    return {id,kind,title,date,description,refs:refs || [],status:status || 'Recorded',repeat:repeat || ''};
  }
  const seeds = [
    seed('first','memory','First date · Milnerton','2026-11-16','Newscafe at Marine Circle, a Bloubergstrand beach walk, ice cream and Bossa at sunset. The date was corrected to 16 November by you.',source.first,'Date corrected by you'),
    seed('first-ann','anniversary','First date anniversary','2026-11-16','Celebrate the day of your first date each year.',source.first,'Date corrected by you','yearly'),
    seed('lunch','memory','McDonald’s ice cream lunch','2026-11-23','The Monday after the first date. A 30-minute lunch, ice cream, a hug and a love-letter exchange.',source.lunch,'Date corrected by you'),
    seed('letters','memory','Love-letter exchange','2026-11-23','The lunch included exchanging letters and talking about the relationship.',source.lunch,'Date corrected by you'),
    seed('kiss','memory','Truth Coffee · first kiss','2026-11-21','Coffee, a menu crossword and a rooftop visit. The entry describes a Saturday. This date is inferred and can be corrected.',source.check,'Inferred date'),
    seed('second-sat','memory','Another Saturday together','2026-11-28','The Week Of You describes a second consecutive Saturday together. Date inferred from the weekly account.',source.week,'Inferred date'),
    seed('chapman','memory','Chapman’s Peak hike & brunch','2026-11-29','The Sunday hike ended with brunch at Dunes. This was a personal outing with the crew.',source.week,'Inferred date'),
    seed('weekend-film','memory','Kirstenbosch movie weekend','', 'A Friday-to-Sunday weekend with a movie at Kirstenbosch, breakfast, Ocean Basket and an extra night. The entry does not establish exact dates.',source.weekend,'Date to confirm'),
    seed('kloof','memory','Kloof Street House & gelato','2026-12-13','A Sunday reservation at Kloof Street House followed by Gelato Mania in Sea Point. Date inferred from the entry’s week.',source.kloof,'Inferred date'),
    seed('month','anniversary','One-month anniversary','2026-12-16','The offshore date entry calls the 16th your one-month mark. Celebrate on the 16th each month.',source.offshore,'Recorded','monthly'),
    seed('boat','memory','V&A Waterfront boat date','2026-12-16','The Mirage boat ride, photos, a proposal you witnessed, then Tashas and the promenade. The Wednesday outing is anchored to the one-month date.',source.offshore,'Date inferred from anniversary'),
    seed('walk','memory','Promenade & Green Point Park','2026-12-17','Thursday walk, playground, Sea Point views and Wimpy breakfast. Date inferred from the anniversary week.',source.offshore,'Inferred date'),
    seed('cook','memory','Cook together & Wordle','2026-12-18','Friday indoors, celebrating results, gelato and cooking together. Date inferred from the anniversary week.',source.offshore,'Inferred date'),
    seed('goodbye','memory','Saturday goodbye','2026-12-19','The end of your time together that week. Date inferred from the anniversary week.',source.offshore,'Inferred date'),
    seed('jhb','plan','Meet in Johannesburg','2027-01-05','You confirmed this is your next meeting. Choose a venue and time together when ready.',[],'Confirmed by you'),
    seed('jan-coffee','suggestion','Coffee & crossword date','2027-01-09','Inspired by Truth Coffee and the menu crossword. Pick a Johannesburg café together.',source.check,'Suggested'),
    seed('jan-picnic','suggestion','Park picnic & photos','2027-01-10','Inspired by Green Point Park and your photo walks. Choose a Johannesburg park if you are both available.',source.offshore,'Suggested'),
    seed('jan-sushi','suggestion','Sushi tasting date','2027-01-09','Inspired by the Ocean Basket outing. Pick a place together and choose a day that suits you.',source.weekend,'Suggested'),
    seed('jan-cook','suggestion','Cook together & play Wordle','2027-01-17','Repeat your shared cooking and Wordle evening. This date is an idea to discuss.',source.offshore,'Suggested'),
    seed('reading','suggestion','Yellowface read-along','', 'Read a chapter together and compare reactions. You chose Yellowface as your first read-along.',source.check,'Choose a date'),
    seed('hike','suggestion','Sunday walk or hike','', 'You talked about making Sundays together a regular thing. Pick a route and date that work in Johannesburg.',source.week,'Choose a date'),
    seed('wheel','suggestion','Ride the Waterfront Ferris wheel','', 'You spotted the wheel on your Cape Town boat date and said you had yet to ride it. Save for a future Cape Town visit.',source.offshore,'Choose a date'),
    seed('tyla','milestone','Tyla concert','', 'January was mentioned for a first Tyla concert. The exact date and tickets need confirmation.',source.offshore.concat(source.close),'January · date to confirm'),
    seed('graduation','milestone','Graduation celebration','', 'The results and graduation ideas included a celebration, photos and a venue. Graduation date was not recorded.',source.offshore,'Date to confirm'),
    seed('tomorrowland','milestone','Tomorrowland together','', 'A long-term wish mentioned in The Week Of You. No booking or date was recorded.',source.week,'Long-term wish'),
    seed('book','milestone','Write our story together','', 'Discuss the two versions of your meeting story and alternating chapters. No deadline was set.',source.week,'Long-term idea')
  ];
  const draftKey = 'omniprznt-calendar-draft-v1';
  function read(key, fallback) {
    try { const value=localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch { return fallback; }
  }
  function write(key,value) { try { localStorage.setItem(key,JSON.stringify(value)); } catch {} }
  const clone = value => JSON.parse(JSON.stringify(value));
  const cached = read('f_calendar',null);
  const draft = read(draftKey,null);
  let events = Array.isArray(draft?.events) ? draft.events : Array.isArray(cached) ? cached : clone(seeds);
  let dirty = draft ? !!draft.dirty : !Array.isArray(cached);
  let baseline = draft && Object.prototype.hasOwnProperty.call(draft,'baseline') ? draft.baseline : cached;
  let remote = null, remoteReady = false, mode='grid', filter='all', selected='', editing=null;
  const now=new Date();
  let month=new Date(now.getFullYear(),now.getMonth(),1);
  let message='Calendar seeds are a local preview until you share them.';
  let editorOpen=false;
  const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  function parse(s) { const p=String(s).split('-').map(Number); return new Date(p[0],p[1]-1,p[2]); }
  function format(s) { return s ? parse(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : 'No date set'; }
  function persist() { write(draftKey,{events,dirty,baseline}); }
  function changed() { dirty=true; persist(); }
  function occurs(event, year, mon) {
    if(!event.date) return null;
    const d=parse(event.date);
    if(!Number.isFinite(d.getTime())) return null;
    const start=d.getFullYear()*12+d.getMonth(), target=year*12+mon;
    if(target<start) return null;
    if(target===start) return event.date;
    if(event.repeat==='monthly' || (event.repeat==='yearly' && mon===d.getMonth())) {
      const day=Math.min(d.getDate(),new Date(year,mon+1,0).getDate());
      return iso(new Date(year,mon,day));
    }
    return null;
  }
  function button(label,action,id) {
    return '<button type="button" data-cal-action="'+action+'"'+(id?' data-id="'+esc(id)+'"':'')+'>'+esc(label)+'</button>';
  }
  function card(e,displayDate) {
    const refs=Array.isArray(e.refs)?e.refs:[];
    let title=e.title;
    if(e.id==='month' && displayDate && displayDate!==e.date){
      const start=parse(e.date), end=parse(displayDate);
      const count=(end.getFullYear()-start.getFullYear())*12+end.getMonth()-start.getMonth()+1;
      title=count+'-month anniversary';
    }
    return '<article class="cal-event" data-kind="'+esc(e.kind)+'"><h4>'+esc(title)+'</h4>'+
      '<div class="cal-meta">'+esc(format(displayDate || e.date))+' · '+esc(e.status)+
      (e.repeat?' · '+(e.repeat==='monthly'?'Monthly':'Yearly'):'')+'</div>'+
      '<p>'+esc(e.description)+'</p><div class="cal-actions">'+
      refs.map(t=>button('View '+t,'source',t)).join('')+
      button('Edit','edit',e.id)+(e.kind==='suggestion'?button('Confirm plan','confirm',e.id):'')+
      button('Remove','remove',e.id)+'</div></article>';
  }
  function editor() {
    if(!editorOpen) return '';
    const e=events.find(x=>x.id===editing) || {title:'',date:selected,kind:'plan',description:'',repeat:''};
    return '<form class="cal-editor" id="cal-edit"><h3>'+(editing?'Edit event':'Add event')+'</h3>'+
      '<label>Title<input name="title" required maxlength="120" value="'+esc(e.title)+'"></label>'+
      '<label>Date<input name="date" type="date" value="'+esc(e.date)+'"></label>'+
      '<label>Category<select name="kind">'+Object.entries(kinds).map(([k,v])=>'<option value="'+k+'"'+(e.kind===k?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'+
      '<label>Repeat<select name="repeat">'+[['','Never'],['monthly','Monthly'],['yearly','Yearly']].map(([k,v])=>'<option value="'+k+'"'+((e.repeat||'')===k?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
      '<label>Details<input name="description" maxlength="600" value="'+esc(e.description)+'"></label>'+
      '<div class="cal-actions"><button class="cal-primary" type="submit">Save locally</button>'+button('Cancel','cancel')+'</div></form>';
  }
  function render() {
    const y=month.getFullYear(), m=month.getMonth(), first=(new Date(y,m,1).getDay()+6)%7;
    const days=new Date(y,m+1,0).getDate();
    const visible=events.filter(e=>filter==='all'||e.kind===filter);
    const monthEvents=visible.map(e=>({e,date:occurs(e,y,m)})).filter(x=>x.date);
    let grid='';
    if(mode==='grid') {
      grid='<div class="cal-month"><div class="cal-monthbar">'+button('‹ Previous','prev')+
        '<strong>'+esc(month.toLocaleDateString('en-GB',{month:'long',year:'numeric'}))+'</strong>'+
        button('Next ›','next')+'</div><div class="cal-days">'+
        ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>'<span class="cal-weekday">'+d+'</span>').join('')+
        '<span></span>'.repeat(first);
      for(let n=1;n<=days;n++){
        const date=iso(new Date(y,m,n)), items=monthEvents.filter(x=>x.date===date);
        grid+='<button type="button" class="cal-day" data-cal-action="day" data-id="'+date+'" aria-label="'+esc(format(date)+', '+items.length+' events')+'" aria-pressed="'+(selected===date)+'">'+n+
          '<span class="cal-dots">'+items.slice(0,7).map(x=>'<i class="cal-dot" data-kind="'+esc(x.e.kind)+'"></i>').join('')+'</span></button>';
      }
      grid+='</div></div>';
    }
    let groups='';
    for(const [kind,label] of Object.entries(kinds)) {
      if(filter!=='all' && filter!==kind) continue;
      let rows;
      if(selected && mode==='grid') rows=monthEvents.filter(x=>x.date===selected && x.e.kind===kind);
      else rows=visible.filter(e=>e.kind===kind).map(e=>({e,date:e.date}));
      rows.sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
      if(rows.length) groups+='<section class="cal-group"><h3>'+esc(label)+'</h3>'+rows.map(x=>card(x.e,x.date)).join('')+'</section>';
    }
    root.innerHTML='<p class="cal-intro">Your story, upcoming plans and ideas in one place. Inferred dates can be edited. Suggestions remain unconfirmed until you choose them.</p>'+
      '<div class="cal-toolbar"><div class="cal-actions" role="group" aria-label="Calendar view">'+
      ['grid','list'].map(v=>'<button type="button" data-cal-action="view" data-id="'+v+'" aria-pressed="'+(mode===v)+'">'+(v==='grid'?'Calendar':'List')+'</button>').join('')+
      '</div>'+button('＋ Add event','add')+'</div>'+
      '<div class="cal-filters" role="group" aria-label="Filter events">'+[['all','All'],...Object.entries(kinds)].map(([k,v])=>
        '<button type="button" data-cal-action="filter" data-id="'+k+'" aria-pressed="'+(filter===k)+'">'+esc(v)+'</button>').join('')+'</div>'+
      grid+(selected&&mode==='grid'?'<div class="cal-toolbar"><strong>'+esc(format(selected))+'</strong>'+button('Show all events','all')+'</div>':'')+
      editor()+(groups || '<p class="cal-intro">No events in this selection.</p>')+
      '<div class="cal-actions">'+button('Share calendar','share')+
      (Array.isArray(remote)?button('Use shared version','remote'):'')+button('Restore seed preview','seeds')+'</div>'+
      '<span class="cal-status" role="status">'+esc(message)+'</span>';
  }
  root.addEventListener('click', async ev=>{
    const b=ev.target.closest('[data-cal-action]');
    if(!b || !root.contains(b)) return;
    const action=b.dataset.calAction,id=b.dataset.id;
    if(action==='view'){mode=id;selected='';}
    if(action==='filter'){filter=id;selected='';}
    if(action==='prev'||action==='next'){month=new Date(month.getFullYear(),month.getMonth()+(action==='next'?1:-1),1);selected='';}
    if(action==='day'){selected=selected===id?'':id;}
    if(action==='all') selected='';
    if(action==='add'){editing=null;editorOpen=true;}
    if(action==='edit'){editing=id;editorOpen=true;}
    if(action==='cancel'){editing=null;editorOpen=false;}
    if(action==='confirm'){
      const e=events.find(x=>x.id===id);
      if(e && e.date){e.kind='plan';e.status='Confirmed by you';changed();message='Plan confirmed locally.';}
      else {editing=id;editorOpen=true;message='Choose a date before confirming this plan.';}
    }
    if(action==='remove'){
      if(!window.confirm('Remove this event from the calendar draft?')) return;
      events=events.filter(x=>x.id!==id);changed();message='Event removed from local draft.';
    }
    if(action==='source'){
      const list=typeof moments!=='undefined' && Array.isArray(moments) ? moments : [];
      const index=list.findIndex(m=>m.title===id);
      if(index>=0 && typeof openMov==='function'){openMov(index,list);return;}
      message='This source moment is not loaded on this device yet.';
    }
    if(action==='seeds'||action==='remote'){
      if(!window.confirm('Replace the local calendar draft?')) return;
      events=clone(action==='seeds'?seeds:remote);
      dirty=action==='seeds';baseline=remoteReady?clone(remote):baseline;
      persist();selected='';editorOpen=false;editing=null;
      message=action==='seeds'?'Seed preview restored locally.':'Shared version loaded locally.';
    }
    if(action==='share'){
      if(typeof db==='undefined'||!db||!remoteReady){message='Shared sync is unavailable. Your draft remains on this device.';render();return;}
      if(!window.confirm('Share this calendar and its event details with the shared board?')) return;
      b.disabled=true;
      try{
        const payload=clone(events), expected=JSON.stringify(baseline ?? null);
        await db.runTransaction(async tx=>{
          const ref=db.collection('usapp').doc('state'), snap=await tx.get(ref);
          const current=snap.exists && Array.isArray(snap.data().f_calendar)?snap.data().f_calendar:null;
          if(JSON.stringify(current)!==expected) throw new Error('calendar-conflict');
          tx.set(ref,{f_calendar:payload},{merge:true});
        });
        remote=clone(payload);baseline=clone(payload);dirty=JSON.stringify(events)!==JSON.stringify(payload);
        write('f_calendar',payload);persist();message='Calendar shared with the board.';
      }catch(err){
        message=err.message==='calendar-conflict'?'The shared calendar changed. Load the shared version before sharing again.':'Sharing failed. Your local draft is preserved.';
      }
    }
    render();
    if(action==='edit'||action==='add'||(action==='confirm'&&editorOpen)) root.querySelector('#cal-edit input')?.focus();
  });
  root.addEventListener('submit',ev=>{
    if(ev.target.id!=='cal-edit') return;
    ev.preventDefault();
    const form=new FormData(ev.target), title=String(form.get('title')||'').trim();
    if(!title) return;
    const old=events.find(e=>e.id===editing);
    const e={...(old||{id:'custom-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),refs:[]}),
      title,date:String(form.get('date')||''),kind:String(form.get('kind')),repeat:String(form.get('repeat')),
      description:String(form.get('description')||'').trim(),status:'Edited locally'};
    if(old) events=events.map(x=>x.id===old.id?e:x); else events.push(e);
    changed();editorOpen=false;editing=null;selected='';message='Event saved locally.';render();
  });
  window.applySharedCalendarSnapshot = value=>{
    const next=Array.isArray(value)?value:null;
    if(remoteReady && JSON.stringify(remote)===JSON.stringify(next)) return;
    const previous=remoteReady?JSON.stringify(remote):null;
    remote=clone(next);remoteReady=true;
    if(!dirty && Array.isArray(next)){events=clone(next);baseline=clone(next);write('f_calendar',next);persist();}
    else if(baseline===null && next===null){baseline=null;}
    if(previous!==JSON.stringify(next) && dirty && next && JSON.stringify(baseline)!==JSON.stringify(next))
      message='A shared calendar exists or changed. Load it before sharing your draft.';
    if(editorOpen){
      const status=root.querySelector('.cal-status');
      if(status) status.textContent=message;
    } else render();
  };
  render();
})();
