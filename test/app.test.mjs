import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import { localWorker } from '../scripts/miniflare.mjs';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { safeUrl,sanitize } from '../src/content.mjs';
import { unzipSync,zipSync,strFromU8,strToU8 } from 'fflate';
import { inspectZip } from '../src/archive-zip.mjs';

let app;
before(async()=>{
  await mkdir('.wrangler',{recursive:true});
  const dir=await mkdtemp(resolve('.wrangler','test-'));
  app=await localWorker({storage:dir,resource:'test'});
  const db=await app.getD1Database('DB');
  for (const sql of (await readFile('drizzle/0000_lwiki.sql','utf8')).split('--> statement-breakpoint')) {
    await db.prepare(sql.trim()).run();
  }
  for (const name of ['0001_study.sql','0002_device.sql','0003_ai_activation.sql','0004_ai_setup.sql']) {
    for (const sql of (await readFile('drizzle/'+name,'utf8')).split('--> statement-breakpoint')) {
      await db.prepare(sql.trim()).run();
    }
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
test('ZIP preflight accepts importable packages and serves the worker only to signed-in readers',async()=>{
  assert.doesNotThrow(()=>inspectZip(zipSync({'pages/basic.md':strToU8('# Basic')})));
  assert.doesNotThrow(()=>inspectZip(zipSync({'lwiki.json':strToU8('{}')})));
  assert.throws(()=>inspectZip(zipSync({'index.html':strToU8('<title>Index</title>')})),/HTML- vagy Markdown-oldal/);
  assert.throws(()=>inspectZip(strToU8('not a zip')),/nem olvasható ZIP/);
  const page=await request('/');
  assert.match(page.headers.get('content-security-policy'),/worker-src 'self'/);
  const worker=await request('/archive-preflight.js');
  assert.match(worker.headers.get('content-type'),/^text\/javascript/);
  assert.equal((await request('/archive-preflight.js',undefined,null)).status,401);
});
test('generated plan rejects self references and cycles, then orders a valid retry without losing dependencies',async()=>{
  const {id}=await result('/api/wikis',{title:'Függőségek',scope:'Tervezési regresszió',locale:'hu'},201);
  const root='/api/wikis/'+id;
  const names=['Alkalmazás','Közös alap','Másik alap'];
  const row=(i, prerequisites)=>({title:names[i],objective:names[i],prerequisiteTitles:prerequisites});
  const p=await result(root+'/jobs/claim',{});
  assert.ok(p.request.schema.properties.items.items.properties.prerequisiteTitles);
  const invalid=async items=>result(root+'/jobs/'+p.id+'/complete',{
    lease:p.lease,model:'gpt-6-luna',response:{overview:'Terv',items},
  },400);
  assert.match((await invalid([row(0,[names[0]])])).error,/saját magára/);
  assert.match((await invalid([row(0,[names[1]]),row(1,[names[0]])])).error,/kört alkotnak/);
  assert.match((await invalid([row(0,['Ismeretlen'])])).error,/Nem szerepel/);
  await result(root+'/jobs/'+p.id+'/fail',{lease:p.lease,error:'Tesztelt tervezési hiba'});
  assert.equal((await result(root)).wiki.plan,null);
  await result(root+'/jobs/'+p.id+'/retry',{});
  const retry=await result(root+'/jobs/claim',{id:p.id});
  await finish(root,retry,{overview:'Átrendezhető terv',items:[
    row(0,[names[1],names[2]]),row(1,[]),row(2,[names[1]]),
  ]});
  const saved=(await result(root)).wiki.plan;
  assert.deepEqual(saved.items.map(item=>item.title),[names[1],names[2],names[0]]);
  assert.deepEqual(saved.items.map(item=>item.prerequisiteIndices),[[],[0],[0,1]]);
  await result(root+'/plan',{plan:saved,approve:true});
  const first=await result(root+'/jobs/claim',{});
  assert.equal(JSON.parse(first.request.input).task.title,names[1]);
  assert.equal(await result(root+'/jobs/claim',{}),null);
});
test('approved wiki changes append dependent articles and edit an existing revision once',async()=>{
  const {id}=await result('/api/wikis',{title:'Bővítés',scope:'Tartós tudástár',locale:'hu'},201);
  const root='/api/wikis/'+id;
  const basePlan={overview:'Alap',items:[{title:'Alapok',objective:'Bevezetés',prerequisiteIndices:[]}]};
  await result(root+'/plan',{plan:basePlan,approve:true});
  const initial=await result(root+'/jobs/claim',{});
  await finish(root,initial,content,[url]);
  const original=(await result(root)).articles[0];
  const {id:proposal}=await result(root+'/changes',{question:'Adj példákat és utalj vissza rájuk.'},201);
  const job=await result(root+'/jobs/claim',{id:proposal});
  assert.equal(job.request.kind,'wiki_change');
  assert.deepEqual(JSON.parse(job.request.input).task.catalog,[{title:'Alapok',published:true,prerequisites:[]}]);
  await finish(root,job,{summary:'Bővítési terv',additions:[
    {title:'Haladó példa',objective:'Gyakorlás',prerequisiteTitles:['Kezdő példa']},
    {title:'Kezdő példa',objective:'Kipróbálás',prerequisiteTitles:['Alapok']},
  ],edits:[{title:'Alapok',instruction:'Hivatkozz a kezdő és a haladó példára.',relatedNewTitles:['Kezdő példa','Haladó példa']}]});
  assert.equal((await result(root)).articles.length,1);
  await result(root+'/changes/'+proposal+'/approve',{},404,'bob');
  const approvals=await Promise.all([1,2].map(()=>request(root+'/changes/'+proposal+'/approve',{})));
  assert.ok(approvals.every(response=>[200,409].includes(response.status)));
  const approval=await approvals.find(response=>response.ok).json();
  assert.deepEqual(approval,{added:2,edited:1});
  assert.deepEqual(await result(root+'/changes/'+proposal+'/approve',{}),approval);
  const {articles}=await result(root);
  assert.equal(articles[0].head,original.head);
  assert.deepEqual(articles.map(a=>a.title),['Alapok','Kezdő példa','Haladó példa']);
  const first=await result(root+'/jobs/claim',{});
  assert.equal(JSON.parse(first.request.input).task.title,'Kezdő példa');
  assert.equal(await result(root+'/jobs/claim',{}),null);
  await finish(root,first,content,[url]);
  const second=await result(root+'/jobs/claim',{});
  assert.equal(JSON.parse(second.request.input).task.title,'Haladó példa');
  assert.equal(await result(root+'/jobs/claim',{}),null);
  await finish(root,second,content,[url]);
  const edit=await result(root+'/jobs/claim',{});
  assert.equal(edit.request.kind,'edit');
  await finish(root,edit,{...content,sections:[{heading:'Hivatkozás',body:'Lásd [[Kezdő példa]].'}]},[url]);
  const revised=await result(root+'/articles/'+original.id);
  assert.equal(revised.versions.length,2);
  assert.match(revised.content.sections[0].html,new RegExp(articles[1].id));
  assert.match(revised.content.sections[1].html,new RegExp(articles[2].id));
  assert.doesNotMatch(revised.content.sections[1].html,new RegExp(articles[1].id));
});
test('wiki changes support more than twelve approved operations in dependency order',async()=>{
  const {id}=await result('/api/wikis',{title:'Nagyobb bővítés',scope:'Tartós tudástár',locale:'hu'},201);
  const root='/api/wikis/'+id;
  await result(root+'/plan',{plan:{overview:'Alap',items:[
    {title:'Alapok',objective:'Bevezetés',prerequisiteIndices:[]},
  ]},approve:true});
  await finish(root,await result(root+'/jobs/claim',{}),content,[url]);
  const {id:proposal}=await result(root+'/changes',{question:'Kérek tizenhárom új szócikket.'},201);
  const job=await result(root+'/jobs/claim',{id:proposal});
  const additions=Array.from({length:13},(_,i)=>({
    title:'Szócikk '+(i+1),objective:'Szemléltetés',prerequisiteTitles:[i?'Szócikk '+i:'Alapok'],
  })).reverse();
  await finish(root,job,{summary:'Tizenhárom szócikk terve',additions,edits:[]});
  assert.deepEqual(await result(root+'/changes/'+proposal+'/approve',{}),{added:13,edited:0});
  const first=await result(root+'/jobs/claim',{});
  assert.equal(JSON.parse(first.request.input).task.title,'Szócikk 1');
  assert.equal(await result(root+'/jobs/claim',{}),null);
});
test('wiki changes can use a prior suggestion and reject approval after an article changes',async()=>{
  const {id}=await result('/api/wikis',{title:'Bővítés',scope:'Tartós tudástár',locale:'hu'},201);
  const root='/api/wikis/'+id;
  await result(root+'/plan',{plan:{overview:'Alap',items:[
    {title:'Alapok',objective:'Bevezetés',prerequisiteIndices:[]},
  ]},approve:true});
  const initial=await result(root+'/jobs/claim',{});
  await finish(root,initial,content,[url]);
  const article=(await result(root)).articles[0];
  const {id:ask}=await result(root+'/ask',{question:'Legyen részletesebb.'},201);
  const suggestion=await result(root+'/jobs/claim',{id:ask});
  await finish(root,suggestion,{answer:'További magyarázat az Alapok szócikkben.',sources:[]});
  const {id:proposal}=await result(root+'/changes',{basedOn:ask},201);
  const job=await result(root+'/jobs/claim',{id:proposal});
  const input=JSON.parse(job.request.input).task;
  assert.match(input.earlierSuggestion,/További magyarázat/);
  await finish(root,job,{summary:'Szerkesztési terv',additions:[],
    edits:[{title:'Alapok',instruction:'Készíts részletes példát.',relatedNewTitles:[]}]});
  await result(root+'/articles/'+article.id+'/refresh',{});
  await finish(root,await result(root+'/jobs/claim',{}),{...content,summary:'Közben készült változat'},[url]);
  const error=await result(root+'/changes/'+proposal+'/approve',{},409);
  assert.match(error.error,/Kérj friss változtatási tervet/);
  assert.equal(await result(root+'/jobs/claim',{}),null);
});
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

test('assistant uses targeted execution and a fixed article revision; edits are versioned and conflict safe',async()=>{
  const {id}=await result('/api/wikis',{title:'Assistant',scope:'Célzott próba.'},201);
  const root='/api/wikis/'+id;
  await result(root+'/plan',{plan,approve:true});
  const first=await result(root+'/jobs/claim',{});
  await finish(root,first,content,[url]);
  const {articles}=await result(root);
  const a=articles[0];
  const selection='fogalom';
  const ask=await result(root+'/ask',{article:a.id,version:a.head,question:'Mit jelent?',selection},201);
  const queued=(await result(root)).jobs.find(j=>j.id===ask.id);
  assert.equal(queued.message,'Mit jelent?');
  assert.equal(queued.revision,a.head);
  const explanation=await result(root+'/jobs/claim',{id:ask.id});
  assert.equal(explanation.id,ask.id);
  assert.equal(JSON.parse(explanation.request.input).task.selection,selection);
  assert.equal(explanation.request.research,false);
  await finish(root,explanation,{answer:'Ellenőrzött tesztválasz.',sources:[]});
  assert.equal((await result(root+'/articles/'+a.id)).versions.length,1);
  const startEdit=async()=>{
    const job=await result(root+'/ask',{article:a.id,version:a.head,question:'Bővítsd a szócikket.',edit:true},201);
    return result(root+'/jobs/claim',{id:job.id});
  };
  const edit=await startEdit();
  const competing=await startEdit();
  const changed={...content,summary:'Célzottan módosított összefoglaló.'};
  await finish(root,edit,changed,[url]);
  await result(root+'/jobs/'+competing.id+'/complete',{lease:competing.lease,model:'gpt-6-luna',response:content,citations:[url]},409);
  const updated=await result(root+'/articles/'+a.id);
  assert.equal(updated.versions.length,2);
  assert.equal(updated.content.summary,changed.summary);
  assert.equal(JSON.parse((await result(root)).jobs.find(j=>j.id===edit.id).result).previous,a.head);
});

test('practice attempts and reading position are separate from reading and confidence',async()=>{
  const {id}=await result('/api/wikis',{title:'Gyakorlás',scope:'Tesztelt gyakorlatok.'},201);
  const root='/api/wikis/'+id;
  await result(root+'/plan',{plan,approve:true});
  const job=await result(root+'/jobs/claim',{});
  await finish(root,job,{...content,exercises:[...content.exercises,{question:'Magyarázd meg az okot!',answer:'Egy szöveges megoldás.'}]},[url]);
  const [a]= (await result(root)).articles;
  const practice={article:a.id,version:a.head,exercise:0};
  await result(root+'/assess',{...practice,answer:'rossz'},400);
  const ratio=await result(root+'/assess',{...practice,answer:'42,0',assisted:true},201);
  assert.equal(ratio.complete,true);
  const open=await result(root+'/assess',{...practice,exercise:1,answer:'Az okot indoklom.'},201);
  const assessment=await result(root+'/jobs/claim',{id:open.id});
  assert.equal(assessment.request.research,false);
  await finish(root,assessment,{correct:true,uncertain:true,feedback:'Nem ellenőrizhető teljesen.'});
  const now=Date.now();
  const point={index:5,offset:12,top:513};
  await result(root+'/position',{...practice,mode:'reader',point,updated:now});
  await result(root+'/position',{...practice,mode:'reader',point:{index:1,offset:0,top:0},updated:now-1000});
  await result(root+'/confidence',{article:a.id,level:'confident'});
  const saved=await result(root);
  assert.equal(saved.articles[0].done,0);
  assert.deepEqual(JSON.parse(saved.positions[0].point),point);
  assert.equal(saved.confidence[0].level,'confident');
  assert.equal(saved.jobs.find(j=>j.id===ratio.id).assisted,true);
  assert.equal(JSON.parse(saved.jobs.find(j=>j.id===open.id).result).correct,false);
});

test('Sites device activation is one time, cookie-bound and isolated across owners',async()=>{
  const device='test-device-key-00000000001';
  const other='test-device-key-00000000002';
  async function poll(code,body) {
    const response=await app.dispatchFetch(base+'/api/device-worker',{method:'POST',
      headers:{'content-type':'application/json','x-lwiki-device':code},body:JSON.stringify(body)});
    assert.equal(response.status,200,await response.clone().text());
    return response.json();
  }
  async function browser(owner,cookie,body,expected=200) {
    const response=await app.dispatchFetch(base+'/api/device',{method:'POST',
      headers:{'content-type':'application/json',origin:base,'oai-authenticated-user-id':owner,cookie},
      body:JSON.stringify(body)});
    assert.equal(response.status,expected,await response.clone().text());
    return {body:await response.json(),cookie:response.headers.get('set-cookie')};
  }
  assert.deepEqual((await browser('alice','',{action:'status'})).body,
    {connected:false,online:false,setupAvailable:false});
  assert.deepEqual(await poll(device,{action:'setup'}),{ok:true});
  assert.deepEqual((await browser('alice','',{action:'status'})).body,
    {connected:false,online:false,setupAvailable:true});
  assert.equal(await poll(device,{action:'claim'}),null);
  const {ticket}=await poll(device,{action:'offer'});
  const activated=await browser('alice','',{action:'activate',ticket});
  assert.match(activated.cookie,/^__Host-lwiki-ai=.*Secure; HttpOnly; SameSite=Lax/);
  const cookie=activated.cookie.split(';')[0];
  assert.deepEqual((await browser('alice',cookie,{action:'status'})).body,{connected:true,online:true,setupAvailable:true});
  assert.deepEqual((await browser('alice','',{action:'status'})).body,{connected:false,online:false,setupAvailable:true});
  assert.deepEqual((await browser('bob',cookie,{action:'status'})).body,{connected:false,online:false,setupAvailable:false});
  await browser('alice','',{action:'activate',ticket},409);
  const next=await poll(device,{action:'offer'});
  await browser('bob','',{action:'activate',ticket:next.ticket},409);
  await result('/api/device-worker',{action:'claim'},403);
  const task={kind:'ask',model:'gpt-6-luna',input:'Cikk kérdés.',instructions:'Válaszolj.',schema:{type:'object'}};
  const {body:{id}}=await browser('alice',cookie,{action:'send',body:task},201);
  assert.equal(await poll(other,{action:'claim'}),null);
  assert.deepEqual(await poll(device,{action:'claim'}),{id,body:task});
  assert.equal(await poll(device,{action:'claim'}),null);
  await browser('bob',cookie,{action:'result',id},403);
  await poll(device,{action:'finish',id,result:{answer:'A válasz.'}});
  assert.deepEqual((await browser('alice',cookie,{action:'result',id})).body,{state:'done',result:{answer:'A válasz.'}});
  await browser('alice',cookie,{action:'disconnect'});
  await browser('alice',cookie,{action:'result',id},403);
});

test('visual asset generated automatically, rendered and preserved through crate export/import',async()=>{
  const {id}=await result('/api/wikis',{title:'Vizuális próba',scope:'ReLU grafikon',locale:'hu'},201);
  const root='/api/wikis/'+id;
  await result(root+'/plan',{plan:{overview:'Grafikon.',items:[{title:'ReLU',objective:'Görbe megértése.',prerequisiteIndices:[]}]},approve:true});
  const j=await result(root+'/jobs/claim',{});
  assert.ok(j.request.schema.properties.visuals);
  const visual={section:0,caption:'ReLU grafikon',alt:'Negatív bemenetnél nulla',required:true,commonsTitle:'',kind:'function',fn:'relu',min:-5,max:5,xLabel:'x',yLabel:'ReLU(x)',points:[],nodes:[],edges:[]};
  await finish(root,j,{...content,visuals:[visual]},[url]);
  const {articles}=await result(root);
  const path=root+'/articles/'+articles[0].id;
  const article=await result(path);
  assert.match(article.content.sections[0].html,/data:image\/svg\+xml;base64,/);
  assert.match(article.content.sections[0].html,/data-visual-zoom/);
  assert.match(article.content.sections[0].html,/ReLU grafikon/);
  const archive=await request(root+'/export?format=crate');
  const imported=await result('/api/import?title=visuals',new Uint8Array(await archive.arrayBuffer()),201);
  await result('/api/import/'+imported.id,{});
  const copy=await result('/api/wikis/'+imported.id);
  const copied=await result('/api/wikis/'+imported.id+'/articles/'+copy.articles[0].id);
  assert.equal(copied.content.sections[0].html,article.content.sections[0].html);
  const crate=unzipSync(new Uint8Array(await (await request(root+'/export?format=crate')).arrayBuffer()));
  const exported=JSON.parse(strFromU8(crate['lwiki.json']));
  const idBefore=exported.entries[0].revisions.at(-1).content.visuals[0].assetId;
  assert.match(idBefore,/^[a-f0-9]{64}$/);
  const exportedCopy=unzipSync(new Uint8Array(await (await request('/api/wikis/'+imported.id+'/export?format=crate')).arrayBuffer()));
  assert.deepEqual(JSON.parse(strFromU8(exportedCopy['lwiki.json'])).entries[0].revisions.at(-1).content.visuals,
    exported.entries[0].revisions.at(-1).content.visuals);
  const exportMarkdown=unzipSync(new Uint8Array(await (await request(root+'/export?format=markdown')).arrayBuffer()));
  assert.match(strFromU8(exportMarkdown['articles/'+articles[0].id+'.md']),/data:image\/svg\+xml/);

  await result(root+'/ask',{article:articles[0].id,version:articles[0].head,question:'Egészítsd ki.',edit:true},201);
  const edit=await result(root+'/jobs/claim',{});
  const textChanged={...content,sections:[{...content.sections[0],body:'Bővített magyarázat.'}]};
  const addition={section:0,caption:'Hálózat',alt:'Két csomópont',kind:'graph',nodes:['A','B'],edges:[{from:0,to:1}]};
  await finish(root,edit,{...textChanged,visuals:[addition]},[url]);
  const edited=await result(path);
  assert.match(edited.content.sections[0].html,/Bővített magyarázat/);
  assert.match(edited.content.sections[0].html,/Hálózat/);
  assert.match(edited.content.sections[0].html,/ReLU grafikon/);
  await result(path+'/restore',{version:articles[0].head});
  const restored=await result(path);
  assert.equal(restored.content.sections[0].html,article.content.sections[0].html);
  await result(path,undefined,404,'bob');

  exported.entries[0].revisions.at(-1).content.visuals[0].asset={origin:'external',mime:'image/svg+xml',payload:'abc'};
  crate['lwiki.json']=strToU8(JSON.stringify(exported));
  await result('/api/import?title=corrupt',zipSync(crate),400);
});
