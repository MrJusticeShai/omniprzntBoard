// Local, opt-in server for photographic Spot the Difference edits.
// Run with OPENAI_API_KEY set. The key never enters the browser.
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');

const ROOT=__dirname;
const MAX_BODY=12*1024*1024;
const staticFiles=new Set(['index.html','arcade.js','pacman.js','maze.js','photo-art.js',
  'photo-vault.js','photo-spot.js','photo-ai.js','ladders.js','game-navigation.js',
  'game-fullscreen.js','game-audio.js','board-focus.js','board-views.js','board-views.css',
  'shared-calendar.js','shared-calendar.css','home-preview.html','oneko.gif']);
const regionSchema={
  type:'object',additionalProperties:false,required:['regions'],properties:{
    regions:{type:'array',items:{type:'object',additionalProperties:false,
      required:['x','y','width','height','description'],properties:{
        x:{type:'number'},y:{type:'number'},width:{type:'number'},height:{type:'number'},
        description:{type:'string'}
      }}}
  }
};
function validateRegions(regions,count,area){
  if(!Array.isArray(regions))return [];
  const accepted=[];
  for(const r of regions){
    if(!r||![r.x,r.y,r.width,r.height].every(Number.isFinite))continue;
    const {x,y,width:w,height:h}=r;
    if(w<.025||h<.025||w*h>.2||x<area.x||y<area.y||
       x+w>area.x+area.width||y+h>area.y+area.height)continue;
    if(accepted.some(a=>x<a.x+a.width&&x+w>a.x&&y<a.y+a.height&&y+h>a.y))continue;
    accepted.push({x,y,width:w,height:h,description:String(r.description||'').slice(0,120)});
    if(accepted.length===count)break;
  }
  return accepted;
}
function pngData(value){
  if(typeof value!=='string'||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value))throw new Error('Invalid PNG image.');
  const bytes=Buffer.from(value.slice(22),'base64');
  if(bytes.length<24||bytes.length>8*1024*1024||
     !bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||
     bytes.readUInt32BE(16)!==1024||bytes.readUInt32BE(20)!==1024)throw new Error('Expected a 1024 × 1024 PNG.');
  return bytes;
}
async function generate(input,key,request=fetch){
  const bytes=pngData(input.image),count=Number(input.count),area=input.area;
  if(![6,7,8].includes(count)||!area||![area.x,area.y,area.width,area.height].every(Number.isFinite)||
    area.x<0||area.y<0||area.width<=0||area.height<=0||area.x+area.width>1||area.y+area.height>1)throw new Error('Invalid edit settings.');
  const headers={Authorization:'Bearer '+key};
  const form=new FormData();
  form.append('model',process.env.SPOT_IMAGE_MODEL||'gpt-image-2.5-sunburst');
  form.append('image',new Blob([bytes],{type:'image/png'}),'portrait.png');
  form.append('size','1024x1024');form.append('output_format','png');
  form.append('prompt',`Create a photorealistic spot-the-difference puzzle from this exact photo.
Keep the camera, framing, lighting, background, faces, expressions, body positions and padding unchanged.
Make at least ${count} distinct, clearly visible, localized changes spread across the actual photograph.
When present and feasible, recolor clothing while preserving fabric texture and shadows, remove glasses
and reconstruct the face naturally, change a hairstyle, change shoes, and alter accessories.
Use additional real objects, small additions or removals in other areas to reach the requested count.
Choose only edits that fit the actual scene. Keep every change separate with space around it.
Do not add text, borders, labels, graphics or split panels. Return one edited photograph.`);
  const edit=await request('https://api.openai.com/v1/images/edits',{method:'POST',headers,body:form,signal:AbortSignal.timeout(240000)});
  if(!edit.ok)throw new Error('Image editing service returned '+edit.status+'. Check API access and billing.');
  const result=await edit.json(),b64=result.data?.[0]?.b64_json;
  if(!b64)throw new Error('The image service returned no edited image.');
  const edited='data:image/png;base64,'+b64;
  const check=await request('https://api.openai.com/v1/chat/completions',{
    method:'POST',headers:{...headers,'Content-Type':'application/json'},signal:AbortSignal.timeout(120000),
    body:JSON.stringify({model:process.env.SPOT_VISION_MODEL||'gpt-4.1',messages:[{
      role:'user',content:[
      {type:'text',text:`Compare the original first image with the edited second image. Return up to ${count} distinct, genuinely visible semantic changes. Ignore compression, lighting, global shifts, padding and tiny texture changes. Each box must enclose one changed object or clothing/hair area with a little surrounding margin, with no overlap. Use normalized coordinates from 0 to 1 relative to the full square image, x/y top-left, width/height. Include a short description. Return fewer boxes if fewer real changes exist.`},
        {type:'image_url',image_url:{url:input.image,detail:'high'}},
        {type:'image_url',image_url:{url:edited,detail:'high'}}
      ]}],response_format:{type:'json_schema',json_schema:{name:'differences',strict:true,schema:regionSchema}}})
  });
  if(!check.ok)throw new Error('Difference verification returned '+check.status+'.');
  const checked=await check.json();
  let regions;
  try{regions=validateRegions(JSON.parse(checked.choices[0].message.content).regions,count,area);}
  catch(e){throw new Error('Could not verify the edited image.');}
  if(regions.length<count){
    const error=new Error('The edit had fewer than '+count+' verified differences. Try another photo or generate again.');
    error.unverified=true;throw error;
  }
  return {image:edited,regions};
}
function createServer(){
  let busy=false;
  return http.createServer(async(req,res)=>{
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
    const port=req.socket.localPort;
    const hosts=['127.0.0.1:'+port,'localhost:'+port];
    if(!hosts.includes(req.headers.host))return send(403,{error:'Local access only.'});
    const pathname=new URL(req.url,'http://'+req.headers.host).pathname;
    if(pathname==='/api/spot-status'&&req.method==='GET')return send(200,{ready:!!process.env.OPENAI_API_KEY});
    if(pathname==='/api/spot-edit'&&req.method==='POST'){
      if(req.headers.origin!=='http://'+req.headers.host||req.headers['x-spot-request']!=='1'||
        !req.headers['content-type']?.startsWith('application/json'))return send(403,{error:'Invalid origin or request.'});
      if(!process.env.OPENAI_API_KEY)return send(503,{error:'Set OPENAI_API_KEY on the local server first.'});
      if(busy)return send(429,{error:'Another edit is running. Try again shortly.'});
      busy=true;
      try{
        const chunks=[];let size=0;
        for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY)throw new Error('Image request is too large.');chunks.push(chunk);}
        const input=JSON.parse(Buffer.concat(chunks).toString('utf8'));
        send(200,await generate(input,process.env.OPENAI_API_KEY));
      }catch(e){if(!res.headersSent)send(e.unverified?422:400,{error:e.message||'Image generation failed.'});}
      finally{busy=false;}
      return;
    }
    const file=pathname==='/'?'index.html':pathname.slice(1);
    if(req.method!=='GET'||!staticFiles.has(file))return send(404,{error:'Not found.'});
    try{
      const body=await fs.readFile(path.join(ROOT,file));
      const type=file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'image/gif';
      res.writeHead(200,{'Content-Type':type,'X-Content-Type-Options':'nosniff'});res.end(body);
    }catch(e){send(404,{error:'Not found.'});}
  });
}
if(require.main===module){
  const port=Number(process.env.PORT)||3000;
  createServer().listen(port,'127.0.0.1',()=>console.log('Board available at http://127.0.0.1:'+port+
    (process.env.OPENAI_API_KEY?' · AI editing ready':' · set OPENAI_API_KEY for AI editing')));
}
module.exports={createServer,generate,validateRegions,pngData};
