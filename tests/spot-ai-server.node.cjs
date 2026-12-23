const {test}=require('node:test');
const assert=require('node:assert/strict');
const {generate,validateRegions,pngData,createServer}=require('../spot-ai-server');

function image(){
  const bytes=Buffer.alloc(24);
  Buffer.from([137,80,78,71,13,10,26,10]).copy(bytes);
  bytes.writeUInt32BE(1024,16);bytes.writeUInt32BE(1024,20);
  return 'data:image/png;base64,'+bytes.toString('base64');
}
const regions=Array.from({length:6},(_,i)=>({
  x:.1+(i%3)*.27,y:.1+Math.floor(i/3)*.4,width:.15,height:.2,description:'Change '+i
}));
const input={image:image(),count:6,area:{x:0,y:0,width:1,height:1}};
test('validates image dimensions and rejects duplicate or out-of-bounds regions',()=>{
  assert.equal(pngData(image()).length,24);
  assert.throws(()=>pngData('data:image/jpeg;base64,AAAA'));
  assert.equal(validateRegions([...regions,regions[0],{...regions[0],x:2}],8,input.area).length,6);
});
test('requests an edit and verifies six distinct regions',async()=>{
  const calls=[];
  const request=async(url,options)=>{
    calls.push(url);
    if(url.endsWith('/images/edits')){
      assert.match(options.body.get('prompt'),/at least 6/);
      assert.equal(options.headers.Authorization,'Bearer test');
      return {ok:true,json:async()=>({data:[{b64_json:image().split(',')[1]}]})};
    }
    return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({regions})}}]})};
  };
  const result=await generate(input,'test',request);
  assert.equal(calls.length,2);assert.equal(result.regions.length,6);
});
test('rejects edits with too few verified differences',async()=>{
  const request=async url=>url.endsWith('/images/edits')
    ?{ok:true,json:async()=>({data:[{b64_json:'AAAA'}]})}
    :{ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({regions:regions.slice(0,5)})}}]})};
  await assert.rejects(generate(input,'test',request),e=>e.unverified===true);
});
test('local server rejects cross-origin edits',async()=>{
  const server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/spot-edit',{
      method:'POST',headers:{Origin:'https://example.com','X-Spot-Request':'1','Content-Type':'application/json'},body:'{}'
    });
    assert.equal(response.status,403);
  }finally{await new Promise(resolve=>server.close(resolve));}
});
