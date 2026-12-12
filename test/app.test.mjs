import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import { Miniflare } from 'miniflare';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { safeUrl,sanitize } from '../src/content.mjs';

let app;
before(async()=>{
  await mkdir('.wrangler',{recursive:true});
  const dir=await mkdtemp(resolve('.wrangler','test-'));
  app=new Miniflare({modules:true,scriptPath:'dist/server/index.js',compatibilityDate:'2025-11-25',
    d1Databases:{DB:'test'},r2Buckets:{BUCKET:'test'},d1Persist:resolve(dir,'d1'),r2Persist:resolve(dir,'r2')});
  const db=await app.getD1Database('DB');
  for (const sql of (await readFile('drizzle/0000_lwiki.sql','utf8')).split('--> statement-breakpoint')) {
    await db.prepare(sql.trim()).run();
  }
});
after(async()=>app?.dispose());
const base='https://lwiki.test';
async function request(path,body,owner='alice'){
  const headers={'origin':base};
  if(owner) headers['oai-authenticated-user-id']=owner;
  if(body!==undefined)headers['content-type']=body instanceof Uint8Array?'application/zip':'application/json';
  return app.dispatchFetch(base+path,{method:body===undefined?'GET':'POST',headers,
    body:body===undefined?undefined:body instanceof Uint8Array?body:JSON.stringify(body)});
}
async function result(path,body,status=200,owner='alice'){
  const response=await request(path,body,owner);
  const bytes=await response.text();
  assert.equal(response.status,status,bytes);
  return JSON.parse(bytes);
}
const plan={overview:'Tesztelt terv.',items:[
  {title:'Árvíztűrő példa',objective:'Alapfogalom megértése.',prerequisiteIndices:[]},
  {title:'Kapcsolódó példa',objective:'Alkalmazás.',prerequisiteIndices:[0]}
]};
const url='https://example.org/source';
const content={summary:'A teszt összefoglalója.',sections:[{heading:'Részletek',body:'Egy **fogalom**. [[Árvíztűrő példa]] [nem igazolt](https://bad.example/unverified)'}],
  sources:[{title:'Próbaforrás',url}],exercises:[{question:'Mi a válasz?',answer:'**42**'}]};
async function finish(root,j,response,citations=[]){
  return result(root+'/jobs/'+j.id+'/complete',{lease:j.lease,model:'gpt-6-luna',response,citations});
}
test('owner isolation, approved plan, dependent execution, revision and export round trip',async()=>{
  await result('/api/wikis',undefined,401,null);
  assert.match(await (await request('/')).text(), /Személyes tudástár/);
  const {id}=await result('/api/wikis',{title:'Próba',scope:'Cél a fogalmak megértése.',locale:'hu',level:'Alapszint'},201);
  const root='/api/wikis/'+id;
  await result(root,undefined,404,'bob');
  const p=await result(root+'/jobs/claim',{});
  assert.equal(p.request.kind,'plan');
  await finish(root,p,plan);
  const bad={...plan,items:[{...plan.items[0],prerequisiteIndices:[0]}]};
  await result(root+'/plan',{plan:bad,approve:true},400);
  await result(root+'/plan',{plan,approve:true});
  await result(root+'/plan',{plan,approve:true},409);
  const j=await result(root+'/jobs/claim',{});
  assert.equal(j.request.kind,'article');
  assert.equal(await result(root+'/jobs/claim',{}),null);
  await result(root+'/jobs/'+j.id+'/complete',{lease:j.lease,model:'gpt-6-luna',response:content,citations:[]},400);
  const pair=await Promise.all([1,2].map(()=>request(root+'/jobs/'+j.id+'/complete',
    {lease:j.lease,model:'gpt-6-luna',response:content,citations:[url]})));
  assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]);
  const next=await result(root+'/jobs/claim',{});
  await result(root+'/jobs/'+next.id+'/fail',{lease:next.lease,error:'Tesztelt átmeneti hiba'});
  await result(root+'/jobs/'+next.id+'/retry',{});
  const retry=await result(root+'/jobs/claim',{});
  assert.notEqual(retry.lease,next.lease);
  await finish(root,retry,{...content,sources:[{title:'Nem igazolt',url:'https://bad.example/unverified'}]},[url]);
  const hits=await result('/api/search?q=arvizturo');
  assert.equal(hits[0].title,'Árvíztűrő példa');
  const {articles}=await result(root);
  const first=articles[0].id;
  const second=await result(root+'/articles/'+articles[1].id);
  assert.match(second.content.sections[0].html,new RegExp(first));
  assert.doesNotMatch(second.content.sections[0].html,/bad\.example/);
  assert.deepEqual(second.content.sources,[{title:'example.org',url}]);
  assert.equal((await result(root+'/sources')).length,1);
  await result(root+'/articles/'+first+'/learning',{field:'mark',value:true});
  assert.equal((await result('/api/bookmarks'))[0].id,first);
  await result(root+'/articles/'+first+'/refresh',{});
  const refresh=await result(root+'/jobs/claim',{});
  await finish(root,refresh,{...content,summary:'Második verzió.'},[url]);
  const detail=await result(root+'/articles/'+first);
  assert.equal(detail.versions.length,2);
  assert.equal(detail.content.summary,'Második verzió.');
  await result(root+'/articles/'+first+'/restore',{version:detail.versions[1].id});
  assert.equal((await result(root+'/articles/'+first)).content.summary,content.summary);
  const zipped=await request(root+'/export?format=crate');
  const imported=await result('/api/import?title=roundtrip',new Uint8Array(await zipped.arrayBuffer()),201);
  await result('/api/wikis/'+imported.id,undefined,404);
  await result('/api/import/'+imported.id,{},404,'bob');
  const finished=await result('/api/import/'+imported.id,{});
  assert.equal(finished.done,true);
  assert.equal((await result('/api/import/'+imported.id,{})).done,true);
  const copy=await result('/api/wikis/'+imported.id);
  assert.equal(copy.articles.length,2);
  assert.equal(copy.articles[0].mark,1);
  assert.deepEqual(JSON.parse(copy.articles[1].requires),[copy.articles[0].id]);
  const copied=await result('/api/wikis/'+imported.id+'/articles/'+copy.articles[0].id);
  assert.equal(copied.versions.length,3);
  assert.equal(copied.content.summary,content.summary);
});
test('manual plan approval cancels pending AI plan atomically',async()=>{
  const {id}=await result('/api/wikis',{title:'Kézi terv',scope:'Kis munkafolyamat.'},201);
  const root='/api/wikis/'+id;
  await result(root+'/plan',{plan,approve:true});
  assert.equal((await result(root)).jobs[0].status,'cancelled');
  assert.equal((await result(root+'/jobs/claim',{})).request.kind,'article');
});
test('rendering rejects script, events and javascript URLs',()=>{
  const html=sanitize('<h1>Title</h1><p onclick="alert(1)">Text<a href="javascript:alert(1)">link</a><script>hidden</script></p>');
  assert.equal(html,'<h2>Title</h2><p>Textlink</p>');
  assert.equal(safeUrl('https://user@example.com/'),null);
});
