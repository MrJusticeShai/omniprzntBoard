// Local static server for the board app.
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');

const ROOT=__dirname;
const staticFiles=new Set(['index.html','arcade.js','pacman.js','maze.js','photo-art.js',
  'ladders.js','game-navigation.js','game-fullscreen.js','game-audio.js','board-focus.js','board-views.js','board-views.css',
  'shared-calendar.js','shared-calendar.css','open-later.js','open-later.css','open-later-love-letter.svg','home-preview.html','oneko.gif']);
function createServer(){
  return http.createServer(async(req,res)=>{
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
    const port=req.socket.localPort;
    const hosts=['127.0.0.1:'+port,'localhost:'+port];
    if(!hosts.includes(req.headers.host))return send(403,{error:'Local access only.'});
    const pathname=new URL(req.url,'http://'+req.headers.host).pathname;
    const file=pathname==='/'?'index.html':pathname.slice(1);
    if(req.method!=='GET'||!staticFiles.has(file))return send(404,{error:'Not found.'});
    try{
      const body=await fs.readFile(path.join(ROOT,file));
      const type=file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.svg')?'image/svg+xml':'image/gif';
      res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff'});res.end(body);
    }catch(e){send(404,{error:'Not found.'});}
  });
}
if(require.main===module){
  const port=Number(process.env.PORT)||3000;
  createServer().listen(port,'127.0.0.1',()=>console.log('Board available at http://127.0.0.1:'+port));
}
module.exports={createServer};
