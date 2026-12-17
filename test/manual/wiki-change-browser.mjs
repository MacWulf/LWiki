import { strict as assert } from 'node:assert';
import { mkdtemp } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright-core';
import { localWorker } from '../../scripts/miniflare.mjs';
import { initializeDatabase } from '../../scripts/local-database.mjs';
import { setupPage } from '../../device/setup-page.mjs';
import { siteDevice } from '../../device/sites-client.mjs';
const disconnect=new AbortController();
const code=randomBytes(32).toString('base64url'), key=randomBytes(32).toString('base64url');
const source='https://example.org/source';
let app, origin, browser;
const setup=setupPage({origin:()=>origin,state:()=>({ready:true,offer:()=>send({action:'offer'})}),stop:()=>{}});
await new Promise(ok=>setup.listen(0,'127.0.0.1',ok));
async function send(body) {
  const r=await app.dispatchFetch(origin+'/api/device-worker',{method:'POST',
    headers:{'content-type':'application/json','x-lwiki-device':code,'x-lwiki-local-key':key},body:JSON.stringify(body)});
  assert.ok(r.ok,await r.clone().text());
  return r.json();
}
const article={summary:'Olvasói példa.',sections:[{heading:'Példa',body:'Lásd [[Új példa]].'}],
  sources:[{title:'Próbaforrás',url:source}],visuals:[],removeVisualIds:[],exercises:[]};
try {
  app=await localWorker({storage:await mkdtemp('.wrangler/change-browser-'),resource:'change-browser',owner:'local-preview',
    host:'127.0.0.1',port:0,deviceKey:key,setupUrl:'http://127.0.0.1:'+setup.address().port+'/connect'});
  await initializeDatabase(await app.getD1Database('DB'));
  origin=(await app.ready).origin;
  async function req(path,data) {
    const r=await fetch(origin+path,{method:data===undefined?'GET':'POST',
      headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)});
    assert.ok(r.ok,await r.clone().text());
    return r.json();
  }
  const {id}=await req('/api/wikis',{title:'Bővíthető tudástár',scope:'Alapismeretek',locale:'hu'});
  const api='/api/wikis/'+id;
  await req(api+'/plan',{plan:{overview:'Alap',items:[{title:'Alapok',objective:'Bevezetés',prerequisiteIndices:[]}]},approve:true});
  const base=await req(api+'/jobs/claim',{});
  await req(api+'/jobs/'+base.id+'/complete',{lease:base.lease,model:'gpt-6-luna',response:article,citations:[source]});
  const {id:oldIdea}=await req(api+'/ask',{question:'Legyen több szócikk.'});
  const ask=await req(api+'/jobs/claim',{id:oldIdea});
  await req(api+'/jobs/'+ask.id+'/complete',{lease:ask.lease,model:'gpt-6-luna',response:{answer:'Adjunk hozzá új példát.',sources:[]}});
  let releaseSecond;
  const held=new Promise(resolve=>{releaseSecond=resolve;});
  let secondRunning=false;
  void siteDevice({signal:disconnect.signal,send,infer:async job=>{
    if(job.kind==='wiki_change') {
      if(JSON.parse(job.input).task.question==='Második terv') {
        secondRunning=true;
        await held;
        return {model:job.model,response:{summary:'Nincs további módosítás.',additions:[],edits:[]}};
      }
      assert.match(JSON.parse(job.input).task.earlierSuggestion,/új példát/);
      return {model:job.model,response:{summary:'Javaslat',additions:[
        {title:'Új példa',objective:'Gyakorlás',prerequisiteTitles:['Alapok']},
      ],edits:[{title:'Alapok',instruction:'Hivatkozz az új példára.',relatedNewTitles:['Új példa']}]}};
    }
    return {model:job.model,response:article,citations:[source]};
  }});
  browser=await chromium.launch();
  const tab=await browser.newPage();
  const root=origin+'/#/wiki/'+id;
  await tab.goto(root+'/assistant');
  await tab.getByRole('button',{name:'Változtatási terv készítése ebből'}).click();
  await tab.getByRole('link',{name:'Bejelentkezés a ChatGPT-be'}).click();
  await tab.getByText('Új szócikk · Új példa',{exact:true}).waitFor({timeout:15000});
  assert.equal((await req(api)).articles.length,1);

  await tab.getByRole('textbox',{name:'Üzenet'}).fill('Második terv');
  await tab.getByRole('button',{name:'Változtatás megtervezése',exact:true}).click();
  for(let i=0;i<30&&!secondRunning;i++)await new Promise(ok=>setTimeout(ok,200));
  assert.ok(secondRunning);
  await tab.getByRole('button',{name:'Jóváhagyás és feldolgozás'}).click();
  await tab.getByText('Terv jóváhagyva',{exact:true}).waitFor();
  assert.ok((await req(api)).jobs.some(j=>j.kind==='article'&&j.status==='queued'));
  releaseSecond();

  await tab.getByText('2 / 2 szócikk',{exact:true}).waitFor({timeout:20000});
  const wiki=await req(api);
  const old=wiki.articles.find(a=>a.title==='Alapok');
  const added=wiki.articles.find(a=>a.title==='Új példa');
  for(let i=0;i<30 && !wiki.jobs.some(j=>j.kind==='edit'&&j.status==='completed');i++){
    await new Promise(ok=>setTimeout(ok,250));
    wiki.jobs=(await req(api)).jobs;
  }
  assert.ok(wiki.jobs.some(j=>j.kind==='edit'&&j.status==='completed'));
  assert.ok(added.head);
  const updated=await req(api+'/articles/'+old.id);
  assert.match(updated.content.sections[0].html,new RegExp(added.id));
  console.log('PASS: a közben jóváhagyott terv sora a másik terv lezárásakor automatikusan elindul.');
}finally{
  disconnect.abort();
  await browser?.close();
  await app?.dispose();
  setup.close();
}
