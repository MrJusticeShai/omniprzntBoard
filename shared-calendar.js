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
    seed('first','memory','First Date · McDonald’s ice cream & love letters','2026-11-16','A Monday lunch together at McDonald’s, sharing ice cream, exchanging love letters and making time for each other in the middle of the day.',source.lunch.concat(source.first),'Recorded'),
    seed('first-outing','memory','Milnerton breakfast, beach walk & sunset','2026-11-14','Breakfast at Newscafe Marine Circle led into a sunny Bloubergstrand walk, kite surfers, ice cream and a late lunch at Bossa as the sun went down.',source.first,'Recorded'),
    seed('first-ann','anniversary','First date anniversary','2026-11-16','Celebrate your first date with an ice cream and a little time together.',source.first.concat(source.lunch),'Recorded','yearly'),
    seed('lunch','memory','McDonald’s ice cream date','2026-11-16','A sweet Monday lunch, shared ice cream, a warm hug and the start of your love-letter exchange.',source.lunch,'Recorded'),
    seed('letters','memory','Love-letter exchange','2026-11-16','You exchanged letters and put your feelings for each other into words.',source.lunch,'Recorded'),
    seed('kiss','memory','Truth Coffee · first kiss','2026-11-21','You met at Truth Coffee, solved the menu crossword, shared your first kiss and spent the day wandering, talking and making plans.',source.check,'Recorded'),
    seed('second-sat','memory','A Saturday made for the two of you','2026-11-28','A full day together, with time for conversation, laughter and the closeness you had both been looking forward to.',source.week,'Recorded'),
    seed('chapman','memory','Chapman’s Peak hike & brunch','2026-11-29','You summited Chapman’s Peak with the crew, took in the views and carried the day on to brunch at Dunes.',source.week,'Recorded'),
    seed('weekend-film','memory','Kirstenbosch movie weekend','2026-12-04','A weekend together with a movie beneath the Kirstenbosch sky, breakfast, an Ocean Basket sushi experiment, a surprise extra night and a red dress found on a Cape Town outing.',source.weekend,'Recorded'),
    seed('weekend-fri','memory','Friday · looking forward to seeing you','2026-12-04','The day carried the familiar excitement of seeing each other again. Plans, messages and a little anticipation set the weekend in motion.',source.weekend,'Recorded'),
    seed('weekend-sat','memory','Saturday · rooftop breakfast & sushi','2026-12-05','A slow morning led to Bootlegger breakfast and rooftop coffee. Later came Ocean Basket, a sushi discovery, an unexpected extra night, Wordle and crosswords.',source.weekend,'Recorded'),
    seed('weekend-sun','memory','Sunday · Verity, Wimpy & the red dress','2026-12-06','You shared a slow morning with Verity and breakfast, then found a fierce red dress near Golden Acre before it was time to say goodbye.',source.weekend,'Recorded'),
    seed('nov30','memory','Monday · a little time together','2026-11-30','A slow workday turned into a short station-side catch-up and another chance to talk in person. You carried the conversation into your evening call.',source.week,'Recorded'),
    seed('dec1','memory','Tuesday · coffee, books & future Sundays','2026-12-01','You talked about coffee, Yellowface, better rest and the small everyday rituals you would like to share.',source.week,'Recorded'),
    seed('dec2','memory','Wednesday · imagining the life you’ll build','2026-12-02','A playful relationship “CV” gave way to thoughtful conversation about marriage, teamwork, affection and the future you hope to build.',source.week,'Recorded'),
    seed('dec3','memory','Thursday · making plans and looking ahead','2026-12-03','You shared the little details of your day, talked through upcoming plans and looked forward to seeing each other again.',source.week,'Recorded'),
    seed('dec7','memory','Monday · a hike, photos & a little laughter','2026-12-07','A mountain walk brought fresh air and photographs. You traded stories about the day, laughed together and looked ahead to her first concert.',source.close,'Recorded'),
    seed('dec8','memory','Tuesday · Scrabble, food & showing up','2026-12-08','You talked about dressing up for dates, family, work and what showing up for each other looks like, then put your confidence to the test over Scrabble.',source.close,'Recorded'),
    seed('dec9','memory','Wednesday · family plans & future adventures','2026-12-09','Between budgeting, childhood stories and family logistics, you made room to talk about a spa day and the things you might do together.',source.close,'Recorded'),
    seed('dec10','memory','Thursday · proteas, haircut & gelato','2026-12-10','A haircut, proteas, gelato and the small twists in the day gave you plenty to talk about and remember.',source.close,'Recorded'),
    seed('dec11','memory','Friday · plans, travel & a missed call','2026-12-11','You worked through travel arrangements and plans around Ayepyep and Kloof, with the day ending in a sleepy missed call and a goodnight message.',source.close,'Recorded'),
    seed('dec12','memory','Saturday · a call and three little words','2026-12-12','The day brought family updates, hair plans and a video call. Around three in the morning, “I love you” arrived in a message you both could keep.',source.close,'Recorded'),
    seed('dec13','memory','Sunday · Kloof Street House & gelato','2026-12-13','After a week of messages and anticipation, you met, admired her new curls, enjoyed a 4 pm dinner at Kloof Street House and finished with gelato in Sea Point.',source.close.concat(source.kloof),'Recorded'),
    seed('dec14','memory','Monday · waking up together','2026-12-14','After a night together, you woke up side by side and shared a gentle morning, breakfast and conversation before work called her away. The ordinary start felt special because you had each other there.',source.offshore,'Recorded'),
    seed('dec15','memory','Tuesday · looking forward to Wednesday','2026-12-15','Her year-end function and a quiet day apart came with messages, a voice call and the growing excitement of seeing each other the next day.',source.offshore,'Recorded'),
    seed('kloof','memory','Kloof Street House & gelato','2026-12-13','You dressed up for a 4 pm dinner at Kloof Street House, then walked to Gelato Mania in Sea Point and shared a sweet end to the day.',source.kloof,'Recorded'),
    seed('month','anniversary','One-month anniversary','2026-12-16','Your first official month together. Celebrate with a little time for each other on the 16th of every month.',source.offshore,'Recorded','monthly'),
    seed('boat','memory','Wednesday · boat date at the V&A Waterfront','2026-12-16','You celebrated your one-month mark with a Mirage boat ride, photos, a proposal witnessed at sea, Tashas and a hand-in-hand promenade walk.',source.offshore,'Recorded'),
    seed('walk','memory','Thursday · Green Point Park & the promenade','2026-12-17','A fresh morning walk led to swings, a seesaw, ocean views and breakfast at Wimpy. Back home, you watched Death Note and shared an easy day.',source.offshore,'Recorded'),
    seed('cook','memory','Friday · celebrating and cooking together','2026-12-18','You celebrated her results, talked about what comes next, enjoyed Tigers’ Milk and gelato, then cooked together and returned to Wordle.',source.offshore,'Recorded'),
    seed('goodbye','memory','Saturday · breakfast, family errands & goodbye','2026-12-19','You had breakfast at Bootlegger, helped find a colourful hairpiece for her niece and fitted in one more day together before she headed home.',source.offshore,'Recorded'),
    seed('sun','memory','Sunday · family day from a distance','2026-12-20','She spent the day with her family while you stayed connected through messages and a video call. A quiet reminder that you can keep each other close from afar.',source.offshore,'Recorded'),
    seed('jhb','plan','Meet in Johannesburg','2027-01-05','Your next reunion. Make room for a long hug, a meal and a little time to settle back into each other’s company.',[],'Confirmed'),
    seed('tyla','plan','Tyla concert with her friend','2027-01-08','She is going to the concert with her friend. A special night out for her and a first concert to look forward to hearing about.',source.offshore.concat(source.close),'Confirmed'),
    seed('jan-coffee','suggestion','Coffee & crossword date','2027-01-10','Inspired by the Truth Coffee crossword. Choose a Johannesburg café and see if you can solve another puzzle together.',source.check,'Suggested'),
    seed('jan-picnic','suggestion','Park picnic & photos','2027-01-11','Inspired by Green Point Park and your photo walks. Find a Johannesburg park, bring something tasty and take a few pictures together.',source.offshore,'Suggested'),
    seed('jan-sushi','suggestion','One more Sushi tasting date','2027-01-09','Inspired by your Ocean Basket outing. Try another sushi spot together and compare it with the fried sushi you both enjoyed.',source.weekend,'Suggested'),
    seed('jan-cook','suggestion','Cook together & play Wordle','2027-01-17','Repeat your shared cooking and Wordle evening. This date is an idea to discuss.',source.offshore,'Suggested'),
    seed('reading','suggestion','Yellowface read-along','', 'Read a chapter together and compare reactions. You chose Yellowface as your first read-along.',source.check,'Choose a date'),
    seed('hike','suggestion','Sunday walk or hike','', 'You talked about making Sundays together a regular thing. Pick a route and date that work in Johannesburg.',source.week,'Choose a date'),
    seed('wheel','suggestion','Ride the Waterfront Ferris wheel','', 'You spotted the wheel on your Cape Town boat date and said you had yet to ride it. Save for a future Cape Town visit.',source.offshore,'Choose a date'),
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
  if(Array.isArray(draft?.events) || Array.isArray(cached)){
    const prior=events, byId=new Map(prior.map(e=>[e.id,e])), known=new Set(seeds.map(e=>e.id));
    const seeded=seeds.map(seedEvent=>{
      const old=byId.get(seedEvent.id);
      return old && old.status==='Edited locally' ? old : {...old,...seedEvent};
    });
    const custom=prior.filter(e=>!known.has(e.id));
    const before=JSON.stringify(prior), after=JSON.stringify(seeded.concat(custom));
    events=seeded.concat(custom);
    if(before!==after){dirty=true;write(draftKey,{events,dirty,baseline});}
  }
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
      '<div class="cal-meta">'+esc(format(displayDate || e.date))+(e.status&&e.status!=='Recorded'?' · '+esc(e.status):'')+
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
    root.innerHTML='<p class="cal-intro">Your story, upcoming plans and date ideas in one place. Explore your memories by month, or switch to the full list.</p>'+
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
