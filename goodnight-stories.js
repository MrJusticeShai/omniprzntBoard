(() => {
  const stories = [
    {
      id:'lamp', title:'The Lamp Between the Windows', theme:'Making room for each other', icon:'🕯️',
      paragraphs:[
        'In a little town beside the sea, two people lived in houses facing each other. Every evening they sat by their windows and watched the same star rise. One night, one of them waited until the tea went cold. Across the lane, the other waited too. Each had hoped the other would come over first.',
        'By midnight the windows were dark. In the morning they passed on the lane, each carrying the small, heavy certainty that the other had stopped caring. Then a baker asked why they looked so sad. When they told her, she smiled. “A window is a lovely thing to look through,” she said. “It is a difficult thing to talk through.”',
        'So that evening they met halfway across the lane. They told each other what they had actually felt, and laughed softly at how much pride could fit inside such a small space. They made a simple promise. If they wanted company, they would ask.',
        'Together they hung a little lamp above the lane. On evenings when either wanted to share a cup of tea, they lit it. The lamp was never a test. Sometimes they were tired, and sometimes they came over anyway. And beneath its warm circle of light, they learned that being loved could feel as easy as knocking.'
      ]
    },
    {
      id:'map', title:'The Map with Two Norths', theme:'Listening through disagreements', icon:'🗺️',
      paragraphs:[
        'Two travelers set out to find a lake that shone silver at night. They shared a map, a loaf of bread, and a magnificent confidence in their own sense of direction. At a fork in the forest, one pointed east and the other west. Each insisted the lake lay just beyond the trees.',
        'They walked a little way apart, until the path vanished under fallen leaves. The forest grew quiet. At last one traveler said, “I miss walking beside you more than I need to be right.” The other took out the map. Together they noticed that one had been reading the mountain symbol as a compass and the other as a landmark.',
        'They sat on a log, ate the bread, and turned the map until it matched the hills. Then they chose a path they could both explain. It was neither of the paths they had argued for. By dusk they found the lake, silver and still.',
        'They kept the map after the journey. On its corner they wrote a reminder to ask what the other person was seeing. Whenever they disagreed again, they knew where to begin. The lake, they decided, had been worth finding together.'
      ]
    },
    {
      id:'quilt', title:'The Quilt of Small Repairs', theme:'Repair after hurt', icon:'🧵',
      paragraphs:[
        'A couple once received a quilt woven from the colors of every season they had spent together. It warmed their little room even when the rain came sideways. One evening, tired and impatient, they pulled at opposite corners while arguing about a forgotten promise. A seam split with a sound like a tiny sigh.',
        'They folded the quilt away. Without it the room felt colder, and neither wanted to mention the tear. Finally one said, “I was hurt when you forgot. I spoke sharply, and I am sorry.” The other answered, “I should have told you I was overwhelmed. I can make a new plan with you.”',
        'They took the quilt to the table and threaded two needles. One held the cloth while the other stitched. Then they traded places. They did not pretend the seam had never opened. They chose a bright thread so the repaired place would be easy to find.',
        'That night the quilt was warm again. The bright seam ran between them like a quiet record of the work they had done. They learned that a tear need not be the end of something precious. Sometimes it is the place where care becomes visible.'
      ]
    },
    {
      id:'garden', title:'The Garden That Waited', theme:'Patience and shared care', icon:'🌱',
      paragraphs:[
        'In a courtyard with no windows, two gardeners planted a moonflower. They imagined sitting beneath its blossoms at the end of each day. But a week passed, then another, and nothing appeared. One gardener watered the soil every hour. The other quietly decided the seed was a mistake.',
        'When they finally talked, they discovered they were both disappointed and both trying to hide it. They lifted the pot together and found that the soil had become too wet. The seed needed air and time. They loosened the soil, emptied the saucer, and agreed to take turns checking it each morning.',
        'Days later a green shoot appeared. They celebrated with a little dance around the courtyard. Then they kept their simple routine, even on days when there was nothing new to see. By the first warm night of summer, the moonflower opened, pale and wide.',
        'They brought two chairs outside and watched the petals unfold. The garden had taught them to share the work and leave room for things to grow. They stayed until the stars grew faint, grateful that neither had tried to make the flower bloom by pulling on it.'
      ]
    },
    {
      id:'bell', title:'The Bell at the Edge of Sleep', theme:'Asking for comfort', icon:'🔔',
      paragraphs:[
        'At the edge of a sleepy village stood a bell that rang whenever someone needed help. Two friends who loved each other lived nearby. One had a difficult day and wanted a little reassurance. The other had a difficult day too and grew quiet. Each mistook the silence for a wish to be left alone.',
        'The bell did not ring. It was an ordinary bell, after all, and someone had to pull the rope. At last one of them laughed at the thought of waiting for a bell to guess what was in their heart. They went next door and said, “Could you sit with me for a while?”',
        'The answer was yes. They sat on the doorstep and took turns telling the story of their day. When words ran out, they watched a moth circle the porch light. Neither needed to solve the whole world before bedtime.',
        'Before they parted, they agreed on a small signal for the next hard evening: a message with a little bell meant “Could we talk when you have a moment?” It left room for an honest answer. And that night, with the village quiet around them, both slept knowing they could ask for company.'
      ]
    }
  ];
  const key = 'f_goodnight_reads';
  const list = document.getElementById('gn-library');
  if (!list) return;
  let reads = Array.isArray(ld(key, [])) ? ld(key, []) : [];
  let active = null;
  let status = '';
  let syncing=false, retry=null;
  function union(a,b) { return [...new Set([...a,...b].filter(id=>stories.some(s=>s.id===id)))]; }
  function render() {
    document.getElementById('gn-count').textContent = stories.length;
    const story = stories.find(s=>s.id===active);
    list.innerHTML = story
      ? '<div class="gn-reader"><button type="button" data-gn="back" class="gn-back">← Story shelf</button><p class="gn-eyebrow">'+story.icon+' · '+esc(story.theme)+'</p><h3>'+esc(story.title)+'</h3>'+
        story.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+
        '<div class="gn-actions"><button type="button" data-gn="finish">'+(reads.includes(story.id)?'Read ✓':'Finished reading ♥')+'</button><button type="button" data-gn="next">Next story →</button></div></div>'
      : '<div class="gn-intro"><span aria-hidden="true">🌙</span><p>Five little stories for the end of the day. Each begins with a difficulty and finds its way back to kindness.</p></div><div class="gn-grid">'+
        stories.map(s=>'<button type="button" class="gn-card" data-gn="open" data-id="'+s.id+'"><span class="gn-icon" aria-hidden="true">'+s.icon+'</span><strong>'+esc(s.title)+'</strong><small>'+esc(s.theme)+(reads.includes(s.id)?' · Read ✓':'')+'</small></button>').join('')+'</div>';
    const message = document.createElement('p');
    message.className='gn-status'; message.setAttribute('role','status'); message.textContent=status; list.appendChild(message);
  }
  window.applyGoodnightSnapshot = function(incoming) {
    if (!Array.isArray(incoming)) return;
    const merged=union(reads,incoming);
    if (JSON.stringify(merged)!==JSON.stringify(reads)) { reads=merged; sv(key,reads); render(); }
    if (reads.some(id=>!incoming.includes(id))) scheduleSync();
  };
  function scheduleSync() {
    if (!retry && typeof db!=='undefined' && db) retry=setTimeout(()=>{retry=null;syncReads();},30000);
  }
  async function syncReads() {
    if (syncing || !reads.length || typeof db==='undefined' || !db) return;
    syncing=true;
    try {
      const ref=db.collection('usapp').doc('state');
      const saving=reads.slice();
      await db.runTransaction(async tx=>{
        const doc=await tx.get(ref);
        const remote=doc.exists && Array.isArray(doc.data()[key]) ? doc.data()[key] : [];
        tx.set(ref,{[key]:union(remote,saving)},{merge:true});
      });
      status='Saved to the shared board.';
      if (reads.some(id=>!saving.includes(id))) scheduleSync();
    } catch {
      status='Saved on this device. Shared sync was unavailable.';
      scheduleSync();
    }
    syncing=false;
    render();
  }
  async function finish() {
    if (!active || reads.includes(active)) return;
    reads=union(reads,[active]); sv(key,reads); status='Saved on this device.'; render();
    await syncReads();
  }
  window.addEventListener('online',syncReads);
  if(reads.length) scheduleSync();
  list.addEventListener('click',event=>{
    const b=event.target.closest('[data-gn]');
    if (!b) return;
    status='';
    if (b.dataset.gn==='open') active=b.dataset.id;
    if (b.dataset.gn==='back') active=null;
    if (b.dataset.gn==='next') active=stories[(stories.findIndex(s=>s.id===active)+1)%stories.length].id;
    if (b.dataset.gn==='finish') { finish(); return; }
    render();
  });
  render();
})();
