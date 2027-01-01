#!/usr/bin/env python3
"""Private, versioned local backup for the board. Run with init, sync, or status."""
import concurrent.futures, hashlib, json, os, re, sqlite3, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / '.board-recovery'
PHOTO_DIR = DATA / 'photos'
DATA.mkdir(mode=0o700, exist_ok=True)
PHOTO_DIR.mkdir(mode=0o700, exist_ok=True)
DB = DATA / 'board.sqlite3'

def connect():
    c = sqlite3.connect(DB, timeout=30)
    os.chmod(DB, 0o600)
    c.executescript("""
      CREATE TABLE IF NOT EXISTS snapshots (
        id INTEGER PRIMARY KEY, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
        source TEXT NOT NULL, digest TEXT NOT NULL, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS documents (
        path TEXT PRIMARY KEY, digest TEXT NOT NULL, payload TEXT NOT NULL, seen_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS assets (
        public_id TEXT PRIMARY KEY, digest TEXT NOT NULL, content_type TEXT NOT NULL, bytes INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    """)
    return c

def serialized(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))

def digest(value):
    return hashlib.sha256(serialized(value).encode()).hexdigest()

def decode(v):
    if 'mapValue' in v:
        return {k: decode(x) for k, x in v['mapValue'].get('fields', {}).items()}
    if 'arrayValue' in v:
        return [decode(x) for x in v['arrayValue'].get('values', [])]
    for k in ('stringValue', 'booleanValue', 'timestampValue', 'doubleValue', 'referenceValue'):
        if k in v: return v[k]
    if 'integerValue' in v: return int(v['integerValue'])
    return None

def document(d):
    return {k: decode(v) for k, v in d.get('fields', {}).items()}

def moment_key(m):
    return m.get('id') or json.dumps([m.get('title', ''), m.get('date', ''), m.get('body', '')],
                                      ensure_ascii=False, separators=(',', ':'))

def protected_state(old, new):
    result = dict(new)
    # An empty or partial live list must not remove locally backed-up moments.
    prior = old.get('f_moments', [])
    incoming = new.get('f_moments', [])
    if isinstance(prior, list) and isinstance(incoming, list):
        result['f_moments'] = list(incoming)
        seen = {moment_key(m) for m in incoming if isinstance(m, dict)}
        for m in prior:
            if isinstance(m, dict) and moment_key(m) not in seen:
                result['f_moments'].append(m)
                seen.add(moment_key(m))
    # Keep saved Discovery answers if a live snapshot has an empty slot.
    prior_notes, live_notes = old.get('f_dnotes', []), new.get('f_dnotes', [])
    if isinstance(prior_notes, list) and isinstance(live_notes, list):
        notes = list(live_notes)
        for i, note in enumerate(prior_notes):
            if i >= len(notes): notes.append(note)
            elif not notes[i] and note: notes[i] = note
        result['f_dnotes'] = notes
    # Keep read capsules and their read dates in the local recovery view.
    prior_caps, live_caps = old.get('f_open_later', []), new.get('f_open_later', [])
    if isinstance(prior_caps, list) and isinstance(live_caps, list):
        retired = {'new-year-2027-note', 'togetherapart-love-letter-20270101', 'our-story-starlight-film-v1'}
        caps = [dict(x) for x in live_caps if isinstance(x, dict) and x.get('id') not in retired]
        positions = {x.get('id'): i for i, x in enumerate(caps) if x.get('id')}
        for cap in prior_caps:
            if not isinstance(cap, dict) or cap.get('id') in retired: continue
            key = cap.get('id')
            if key and key in positions:
                current = caps[positions[key]]
                if cap.get('readAt') and not current.get('readAt'): current['readAt'] = cap['readAt']
            elif key:
                positions[key] = len(caps)
                caps.append(cap)
        result['f_open_later'] = caps
    # Keep previously backed-up chapter text if a live view is incomplete.
    prior_chapters, live_chapters = old.get('f_manuscript', []), new.get('f_manuscript', [])
    if isinstance(prior_chapters, list) and isinstance(live_chapters, list):
        chapters = [dict(c) for c in live_chapters if isinstance(c, dict)]
        positions = {c.get('id'): i for i, c in enumerate(chapters) if c.get('id')}
        for chapter in prior_chapters:
            if not isinstance(chapter, dict) or not chapter.get('id'): continue
            key = chapter['id']
            if key not in positions:
                positions[key] = len(chapters)
                chapters.append(chapter)
            elif not chapters[positions[key]].get('body') and chapter.get('body'):
                chapters[positions[key]]['body'] = chapter['body']
        result['f_manuscript'] = chapters
    return result

def put_snapshot(c, source, payload):
    # Firestore timestamps alone do not change the board's content.
    comparable = ({name:doc.get('fields', {}) for name,doc in payload['firestoreDocuments'].items()}
                  if source == 'live' and 'firestoreDocuments' in payload else payload)
    h = digest(comparable)
    last = c.execute('SELECT digest FROM snapshots ORDER BY id DESC LIMIT 1').fetchone()
    if not last or last[0] != h:
        c.execute('INSERT INTO snapshots(source,digest,payload) VALUES(?,?,?)', (source,h,serialized(payload)))
        return True
    return False

def save_documents(c, docs):
    changed = 0
    now = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    for name, value in docs.items():
        if name == 'usapp/state':
            prior = c.execute('SELECT payload FROM documents WHERE path=?', (name,)).fetchone()
            if prior: value = protected_state(json.loads(prior[0]), value)
        h = digest(value)
        prior = c.execute('SELECT digest FROM documents WHERE path=?', (name,)).fetchone()
        if not prior or prior[0] != h:
            changed += 1
            c.execute('INSERT OR REPLACE INTO documents VALUES(?,?,?,?)', (name,h,serialized(value),now))
    return changed

def exports(c):
    row = c.execute("SELECT payload FROM documents WHERE path='usapp/state'").fetchone()
    if not row: return
    state = json.loads(row[0])
    moments = state.get('f_moments', [])
    written = []
    def atomic(name, content):
        target = DATA / name
        if target.exists() and target.read_text(encoding='utf-8') == content: return
        tmp = DATA / (name + '.tmp')
        tmp.write_text(content, encoding='utf-8')
        os.chmod(tmp, 0o600)
        tmp.replace(target)
        written.append(name)
    atomic('moments-latest.json', json.dumps(moments, ensure_ascii=False, indent=2))
    lines = ['# Our Moments', '']
    for i, m in enumerate(moments, 1):
        lines.extend([f"## {i}. {m.get('title') or 'A moment'}", '', str(m.get('date') or ''), '',
                      str(m.get('body') or ''), '', '---', ''])
    atomic('moments-latest.md', '\n'.join(lines))
    notes = state.get('f_dnotes', [])
    questions = state.get('f_questions', [])
    discovery = [{'index': i, 'question': questions[i] if i < len(questions) else '', 'answer': note}
                 for i, note in enumerate(notes) if note]
    atomic('daily-discovery-latest.json', json.dumps(discovery, ensure_ascii=False, indent=2))
    lines = ['# Daily Discovery', '']
    for item in discovery:
        lines.extend([f"## {item['index'] + 1}. {item['question'] or 'Discovery'}", '',
                      str(item['answer']), '', '---', ''])
    atomic('daily-discovery-latest.md', '\n'.join(lines))
    atomic('open-later-latest.json', json.dumps(state.get('f_open_later', []), ensure_ascii=False, indent=2))
    manifest = {r[0]: {'digest':r[1], 'content_type':r[2]} for r in c.execute('SELECT public_id,digest,content_type FROM assets')}
    atomic('photo-manifest.json', serialized(manifest))
    return written

def seed(c):
    if c.execute('SELECT 1 FROM documents LIMIT 1').fetchone(): return
    state_file = DATA / 'state-before-checklist-restore.json'
    if not state_file.exists(): state_file = DATA / 'state-2027-01-01.json'
    if not state_file.exists(): return
    state = document(json.loads(state_file.read_text()))
    recovered = DATA / 'recovered-nine-moments.json'
    if recovered.exists(): state['f_moments'] = json.loads(recovered.read_text())
    checklist = DATA / 'recovered-checklist-wheel.json'
    if checklist.exists():
        data = json.loads(checklist.read_text())
        state['ol2'] = [{'n':r[0], 't':r[1], 'd':r[2], 'dt':r[3] if len(r)>3 else ''} for r in data['ol2']]
        state['ideas'] = data['ideas']
    docs = {'usapp/state':state}
    photos = DATA / 'photos-2027-01-01.json'
    if photos.exists():
        for d in json.loads(photos.read_text()).get('documents', []):
            docs['photos/' + d['name'].split('/')[-1]] = document(d)
    save_documents(c, docs)
    put_snapshot(c, 'recovered-local', docs)
    c.commit()

def request(url):
    last = None
    for _ in range(2):
        try:
            with urllib.request.urlopen(url, timeout=12) as r:
                return r.read(), r.headers.get_content_type()
        except Exception as e: last = e
    raise RuntimeError(str(last))

def live_documents():
    html = (ROOT / 'index.html').read_text()
    key = re.search(r'apiKey:\s*["\']([^"\']+)', html).group(1)
    project = re.search(r'projectId:\s*["\']([^"\']+)', html).group(1)
    base = f'https://firestore.googleapis.com/v1/projects/{project}/databases/(default)/documents/'
    def url(path, params=None):
        return base + path + '?' + urllib.parse.urlencode(dict(key=key, **(params or {})))
    raw, _ = request(url('usapp/state'))
    state = json.loads(raw)
    docs = {'usapp/state':document(state)}
    raw_docs = {'usapp/state':state}
    for collection in ('photos', 'config', 'puzzles'):
        token = None
        while True:
            params = {'pageSize':300}
            if token: params['pageToken'] = token
            raw, _ = request(url(collection, params))
            page = json.loads(raw)
            for d in page.get('documents', []):
                name = collection + '/' + d['name'].split('/')[-1]
                docs[name] = document(d)
                raw_docs[name] = d
            token = page.get('nextPageToken')
            if not token: break
    return docs, raw_docs

def save_assets(c, docs):
    html = (ROOT / 'index.html').read_text()
    cloud = re.search(r'CLOUD_NAME\s*=\s*["\']([^"\']+)', html).group(1)
    ids = {d['publicId'] for k,d in docs.items() if k.startswith('photos/') and d.get('publicId')}
    known = {pid for pid,h in c.execute('SELECT public_id,digest FROM assets')
             if (PHOTO_DIR / (h + '.bin')).exists()}
    def download(pid):
        encoded = '/'.join(urllib.parse.quote(x, safe='') for x in pid.split('/'))
        url = f'https://res.cloudinary.com/{cloud}/image/upload/{encoded}'
        data, typ = request(url)
        if not typ.startswith('image/') or not data: raise ValueError('Response is not an image')
        h = hashlib.sha256(data).hexdigest()
        target = PHOTO_DIR / (h + '.bin')
        if not target.exists():
            target.write_bytes(data)
            os.chmod(target, 0o600)
        return pid, h, typ, len(data)
    failed = downloaded = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(download, pid) for pid in ids-known]
        for f in concurrent.futures.as_completed(futures):
            try:
                c.execute('INSERT OR REPLACE INTO assets VALUES(?,?,?,?)', f.result())
                c.commit()
                downloaded += 1
            except Exception: failed += 1
    return failed, downloaded

def copy_database(c):
    # SQLite's backup API produces a consistent copy even during a sync.
    day = time.strftime('%Y-%m-%d', time.gmtime())
    daily = DATA / ('database-' + day + '.sqlite3')
    targets = [DATA / 'database-latest.sqlite3']
    if not daily.exists(): targets.append(daily)
    for target in targets:
        tmp = target.with_suffix('.tmp')
        dest = sqlite3.connect(tmp)
        try: c.backup(dest)
        finally: dest.close()
        os.chmod(tmp, 0o600)
        tmp.replace(target)

def status(c):
    row = c.execute("SELECT value FROM settings WHERE key='last_sync'").fetchone()
    state = c.execute("SELECT payload FROM documents WHERE path='usapp/state'").fetchone()
    data = json.loads(state[0]) if state else {}
    last = c.execute("SELECT value FROM settings WHERE key='last_result'").fetchone()
    return {'lastSync':row[0] if row else None,
            'lastResult':json.loads(last[0]) if last else None,
            'snapshots':c.execute('SELECT count(*) FROM snapshots').fetchone()[0],
            'documents':c.execute('SELECT count(*) FROM documents').fetchone()[0],
            'moments':len(data.get('f_moments', [])),
            'photosBackedUp':c.execute('SELECT count(*) FROM assets').fetchone()[0],
            'photosExpected':c.execute("SELECT count(*) FROM documents WHERE path LIKE 'photos/%'").fetchone()[0]}

def main():
    c = connect()
    seed(c)
    command = sys.argv[1] if len(sys.argv)>1 else 'status'
    if command == 'sync':
        docs, raw_docs = live_documents()  # Commit only after all collections were read.
        with c:
            new_version = put_snapshot(c, 'live', {'documents':docs, 'firestoreDocuments':raw_docs})
            changed = save_documents(c, docs)
        failed, new_assets = save_assets(c, docs)
        # Export to the same names only when content differs. A missing export is recreated.
        export_names = ('moments-latest.md', 'moments-latest.json', 'photo-manifest.json',
                        'daily-discovery-latest.md', 'daily-discovery-latest.json', 'open-later-latest.json')
        missing_export = any(not (DATA / name).exists() for name in export_names)
        written = exports(c) if changed or new_assets or missing_export else []
        result_info = {'changedDocuments':changed, 'newPhotos':new_assets, 'photoFailures':failed,
                       'exportsWritten':written, 'newVersion':new_version}
        with c:
            c.execute('INSERT OR REPLACE INTO settings VALUES(?,?)',
                      ('last_sync', time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())))
            c.execute('INSERT OR REPLACE INTO settings VALUES(?,?)', ('last_result', serialized(result_info)))
        if new_version or changed or new_assets or written or not (DATA / 'database-latest.sqlite3').exists():
            copy_database(c)
        result = status(c)
        result.update(result_info)
    elif command in ('init', 'status'):
        if command == 'init':
            exports(c)
            copy_database(c)
        result = status(c)
    elif command == 'list':
        result = [{'id':r[0], 'createdAt':r[1], 'source':r[2]} for r in
                  c.execute('SELECT id,created_at,source FROM snapshots ORDER BY id DESC')]
    elif command == 'export' and len(sys.argv) > 2:
        row = c.execute('SELECT payload FROM snapshots WHERE id=?', (int(sys.argv[2]),)).fetchone()
        if not row: raise ValueError('Snapshot not found')
        target = DATA / ('snapshot-' + sys.argv[2] + '.json')
        target.write_text(row[0], encoding='utf-8')
        os.chmod(target, 0o600)
        result = {'exported':str(target)}
    else: raise ValueError('Unknown command')
    c.close()
    print(json.dumps(result))

if __name__ == '__main__':
    try: main()
    except Exception as e:
        print(json.dumps({'error': str(e)}))
        sys.exit(1)
