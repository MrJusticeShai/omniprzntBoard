// Local board server and private backup service.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const {execFile} = require('node:child_process');

const ROOT = __dirname;
const BACKUP = path.join(ROOT, '.board-recovery');
const staticFiles = new Set(['index.html','arcade.js','pacman.js','maze.js','photo-art.js',
  'ladders.js','game-navigation.js','game-fullscreen.js','game-audio.js','board-focus.js','board-views.js','board-views.css',
  'shared-calendar.js','shared-calendar.css','open-later.js','open-later.css','open-later-love-letter.svg','home-preview.html','oneko.gif',
  'goodnight-stories.js','goodnight-stories.css','story-film.js','story-film.css',
  'board-slideshow.js','board-slideshow.css','story-preview.html','goodnight-art.js']);

function backupCommand(command) {
  return new Promise((resolve, reject) => {
    execFile('python3', [path.join(ROOT, 'board-backup.py'), command],
      {cwd:ROOT, timeout:900000, maxBuffer:1024*1024}, (error, stdout, stderr) => {
        try {
          const result = JSON.parse(stdout);
          if (error || result.error) reject(new Error(result.error || error.message));
          else resolve(result);
        } catch (e) { reject(new Error(stderr || error?.message || e.message)); }
      });
  });
}
function createServer() {
  let running = false, lastError = null;
  function startSync() {
    if (running) return false;
    running = true; lastError = null;
    backupCommand('sync').catch(e => { lastError = e.message; })
      .finally(() => { running = false; });
    return true;
  }
  const server = http.createServer(async (req, res) => {
    const send = (status, data) => {
      res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify(data));
    };
    const port = req.socket.localPort;
    const hosts = ['127.0.0.1:'+port, 'localhost:'+port];
    if (!hosts.includes(req.headers.host)) return send(403, {error:'Local access only.'});
    const url = new URL(req.url, 'http://'+req.headers.host);
    if (url.pathname === '/api/story-enactment.js' && req.method === 'GET') {
      try {
        const script=await fs.readFile(path.join(BACKUP,'story-enactment.js'));
        res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
        return res.end(script);
      } catch { return send(404,{error:'Scene preview unavailable.'}); }
    }
    if (url.pathname === '/api/story-beach-reference' && req.method === 'GET') {
      try {
        const bytes=await fs.readFile(path.join(BACKUP,'story-beach-reference.jpg'));
        res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'private, max-age=3600'});
        return res.end(bytes);
      } catch { return send(404,{error:'Photo unavailable.'}); }
    }
    if (url.pathname === '/api/story-preview' && req.method === 'GET') {
      try { return send(200, JSON.parse(await fs.readFile(path.join(BACKUP,'togetherapart-preview.json'),'utf8'))); }
      catch { return send(404, {error:'Preview not available.'}); }
    }
    if (url.pathname === '/api/backup/sync' && req.method === 'POST') {
      if (req.headers.origin !== 'http://'+req.headers.host) return send(403, {error:'Open the local board to sync.'});
      const started = startSync();
      return send(202, {running:true, started});
    }
    if (url.pathname === '/api/backup/status' && req.method === 'GET') {
      try { return send(200, {...await backupCommand('status'), running, lastError}); }
      catch (e) { return send(500, {error:e.message, running, lastError}); }
    }
    if (url.pathname === '/api/backup/photo' && req.method === 'GET') {
      try {
        const manifest = JSON.parse(await fs.readFile(path.join(BACKUP, 'photo-manifest.json'), 'utf8'));
        const item = manifest[url.searchParams.get('publicId')];
        if (!item || !/^[a-f0-9]{64}$/.test(item.digest)) return send(404, {error:'Photo not backed up yet.'});
        const bytes = await fs.readFile(path.join(BACKUP, 'photos', item.digest+'.bin'));
        res.writeHead(200, {'Content-Type':item.content_type,'Cache-Control':'private, max-age=3600'});
        return res.end(bytes);
      } catch (e) { return send(404, {error:'Photo not backed up yet.'}); }
    }
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (req.method !== 'GET' || !staticFiles.has(file)) return send(404, {error:'Not found.'});
    try {
      const body = await fs.readFile(path.join(ROOT, file));
      const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.js') ? 'text/javascript; charset=utf-8' :
        file.endsWith('.css') ? 'text/css; charset=utf-8' : file.endsWith('.svg') ? 'image/svg+xml' : 'image/gif';
      res.writeHead(200, {'Content-Type':type,'X-Content-Type-Options':'nosniff'}); res.end(body);
    } catch (e) { send(404, {error:'Not found.'}); }
  });
  server.startBackupSync = startSync;
  return server;
}
if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const server = createServer();
  server.listen(port, '127.0.0.1', () => {
    console.log('Board available at http://127.0.0.1:'+port);
    server.startBackupSync();
    const interval = setInterval(() => server.startBackupSync(), 5*60*1000);
    interval.unref();
    console.log('Private backup sync runs on startup and every 5 minutes.');
  });
}
module.exports = {createServer};
