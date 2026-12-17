import test from 'node:test';
import assert from 'node:assert/strict';
import { deviceServer } from '../device/server.mjs';
import { inferLuna } from '../device/luna.mjs';

test('Luna uses verified search tool sources when structured output has no annotations', async () => {
  const found = 'https://example.org/relu';
  const invented = 'https://example.org/not-returned';
  const client = { responses: { create: async function* (request) {
    assert.deepEqual(request.include, ['web_search_call.action.sources']);
    yield {type:'response.output_text.delta',delta:JSON.stringify({sources:[{title:'Unverified',url:invented}]})};
    yield {type:'response.completed',response:{model:'gpt-6-luna',output:[
      {type:'web_search_call',status:'completed',action:{type:'search',sources:[{type:'url',url:found}]}},
      {type:'message',content:[{type:'output_text',annotations:[]}]},
    ]}};
  } } };
  const result = await inferLuna(client,{kind:'article',research:true,input:'ReLU'},null,()=>{});
  assert.deepEqual(result.citations,[found]);
  assert.deepEqual(result.response.sources,[{title:'example.org',url:found}]);
});

test('Luna repeats research in prose and gives verified evidence to article generation', async () => {
  const found = 'https://example.org/relu';
  const signalChecks = [];
  let step = 0;
  const client = { responses: { create: async function* (request, options) {
    signalChecks.push(options.signal);
    step++;
    if (step === 1) {
      yield {type:'response.output_text.delta',delta:'{"sources":[]}'};
      yield {type:'response.completed',response:{output:[{type:'web_search_call',status:'completed'}]}};
    } else if (step === 2) {
      assert.equal(request.text,undefined);
      assert.equal(request.tools[0].type,'web_search');
      yield {type:'response.output_text.delta',delta:'ReLU is the maximum of zero and x.'};
      yield {type:'response.output_text.annotation.added',annotation:{type:'url_citation',url:found}};
      yield {type:'response.completed',response:{output:[{type:'web_search_call',status:'completed'}]}};
    } else {
      assert.equal(request.tools,undefined);
      assert.deepEqual(JSON.parse(request.input[0].content).research.sources,[found]);
      yield {type:'response.output_text.delta',delta:JSON.stringify({sources:[{title:'ReLU',url:found}]})};
      yield {type:'response.completed',response:{model:'gpt-6-luna',output:[]}};
    }
  } } };
  const result = await inferLuna(client,{
    kind:'article',research:true,input:JSON.stringify({task:{title:'ReLU'}}),schema:{type:'object'},
  },null,()=>{});
  assert.equal(step,3);
  assert.ok(signalChecks.every(signal=>signal===signalChecks[0]));
  assert.deepEqual(result.response.sources,[{title:'ReLU',url:found}]);
});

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
