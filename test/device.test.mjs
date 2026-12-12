import test from 'node:test';
import assert from 'node:assert/strict';
import { deviceServer } from '../device/server.mjs';

test('device restricts origin, pairing token and model before invoking a job',async t=>{
  const origin='https://lwiki.test.chatgpt.site';
  const code='generated-for-test';
  let calls=0;
  const server=deviceServer({origin,code,ready:()=>true,run:async()=>{calls++;return {done:true};}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const {request, Agent}=await import('node:http');
  const agent=new Agent({keepAlive:false});
  const send=(path,{method='POST',host='127.0.0.1:5532',site=origin,pair=code,body={},privateNetwork=false}={})=>
    new Promise((resolve,reject)=>{
      const req=request({host:'127.0.0.1',port:server.address().port,path,method,agent,
        headers:{Host:host,Origin:site,'content-type':'application/json','x-lwiki-pair':pair,...(privateNetwork?{'access-control-request-private-network':'true'}:{})}},res=>{
        res.resume();
        res.on('end',()=>resolve({status:res.statusCode,cors:res.headers['access-control-allow-origin'],privateNetwork:res.headers['access-control-allow-private-network']}));
      });req.on('error',reject);req.end(JSON.stringify(body));
    });
  assert.equal((await send('/health',{site:'https://another.example'})).status,403);
  assert.equal((await send('/health',{host:'another.example'})).status,403);
  assert.equal((await send('/health',{pair:'bad'})).status,401);
  assert.deepEqual(await send('/health',{method:'OPTIONS'}),{status:204,cors:origin,privateNetwork:undefined});
  assert.equal((await send('/run',{body:{model:'other'}})).status,400);
  assert.equal((await send('/run',{body:{kind:'plan',model:'gpt-6-luna',instructions:'x',input:'y',
    schema:{type:'object',additionalProperties:false}}})).status,200);
  assert.deepEqual(await send('/health',{method:'OPTIONS',privateNetwork:true}),{status:204,cors:origin,privateNetwork:'true'});
  for (const kind of ['ask','edit','assess']) {
    assert.equal((await send('/run',{body:{kind,model:'gpt-6-luna',instructions:'x',input:'y',
      schema:{type:'object',additionalProperties:false}}})).status,200);
  }
  assert.equal(calls,4);
});
