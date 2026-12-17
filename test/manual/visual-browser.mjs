import { chromium } from 'playwright-core';
import { localWorker } from '../../scripts/miniflare.mjs';
import { readFile,mkdir,mkdtemp } from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('.wrangler',{recursive:true});
const run=await mkdtemp('.wrangler/browser-db-');
const mf=await localWorker({storage:run,resource:'visual',host:'127.0.0.1',port:0,owner:'local-browser'});
const dir='.wrangler/visual-evidence';
await mkdir(dir,{recursive:true});
let browser;
try {
  const db=await mf.getD1Database('DB');
  for(const name of ['0000_lwiki','0001_study','0002_device','0003_ai_activation','0004_ai_setup']){
    for(const sql of (await readFile('drizzle/'+name+'.sql','utf8')).split('--> statement-breakpoint'))await db.prepare(sql.trim()).run();
  }
  const origin=(await mf.ready).origin;
  async function req(path,body){
    const res=await fetch(origin+path,{method:body===undefined?'GET':'POST',
      headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
    const result=await res.json();
    assert.ok(res.ok,JSON.stringify(result));return result;
  }
  const {id}=await req('/api/wikis',{title:'Vizuális próba',scope:'ReLU, hálózat és források',locale:'hu'});
  const root='/api/wikis/'+id;
  await req(root+'/plan',{plan:{overview:'Vizuális ellenőrzés',items:[{
    title:'Függvények és vizuális források',objective:'Az ábrák megértése.',prerequisiteIndices:[]
  }]},approve:true});
  const job=await req(root+'/jobs/claim',{});
  const c='https://commons.wikimedia.org/wiki/File:Sigmoid_function_01.png';
  const m='https://www.metmuseum.org/art/collection/search/436535';
  const sections=[
    {heading:'ReLU',body:'A függvény negatív x esetén nulla, pozitív x esetén x.'},
    {heading:'Előrecsatolt hálózat',body:'A bemenet a rejtett csomóponthoz, ez pedig a kimenethez kapcsolódik.'},
    {heading:'Szemléltető adatsor',body:'Az x másodpercben, az y méterben értendő.'},
    {heading:'Sigmoid',body:'A sigmoid alakját a Commons ábrája mutatja.'},
    {heading:'Wheat Field with Cypresses',body:'Van Gogh művében a ciprus és az előtér eltérő tömegű formákat ad.'},
    {heading:'Wheat Field with Cypresses · jelölés',body:'A ciprus helye a festmény jobb oldalán.'}
  ];
  const visual=(section,caption,alt,props)=>({section,caption,alt,required:true,...props});
  const result={summary:'Olvasói és forrásellenőrzés a vizuális alrendszerhez.',sections,
    sources:[{title:'Commons',url:c},{title:'The Met',url:m}],exercises:[],visuals:[
      visual(0,'Figyeld meg a töréspontot az origóban.','A ReLU 0 és x maximuma.',
        {kind:'function',fn:'relu',min:-3,max:7,xLabel:'x',yLabel:'ReLU(x)'}),
      visual(1,'A nyilak a jel továbbítását mutatják.','Bemenet, rejtett csomópont és kimenet.',
        {kind:'graph',nodes:['Bemenet','Rejtett csomópont','Kimenet'],edges:[{from:0,to:1},{from:1,to:2}]}),
      visual(2,'Három szemléltető pont.','A mértékegységek másodperc és méter.',
        {kind:'data',plot:'scatter',dataHypothetical:true,xLabel:'t (s)',yLabel:'s (m)',points:[{x:0,y:0},{x:1,y:2},{x:2,y:4}]}),
      visual(3,'Az S alak két lapos tartományt köt össze.','S alakú sigmoid grafikon.',
        {kind:'none',subject:'sigmoid',externalSources:[c]}),
      visual(4,'A ciprus kiemelkedik a mezőből.','Vincent van Gogh olajfestménye.',
        {kind:'none',subject:'Wheat Field with Cypresses',externalSources:[m]}),
      visual(5,'Az 1-es a ciprust mutatja.','Számozott részlet Van Gogh festményén.',
        {kind:'none',subject:'Wheat Field with Cypresses',externalSources:[m],labels:[{x:84,y:43,label:'Ciprus'}]})
    ]};
  await req(root+'/jobs/'+job.id+'/complete',{lease:job.lease,model:'gpt-6-luna',response:result,citations:[c,m]});
  const {articles}=await req(root);
  const api=await req(root+'/articles/'+articles[0].id);
  console.log('Runtime images:',api.content.sections.map(x=>x.html.match(/data:image\/[^;]+/)?.[0]));
  const article=origin+'/#/wiki/'+id+'/article/'+articles[0].id;
  browser=await chromium.launch({headless:true,
    args:['--no-sandbox','--disable-gpu']});
  for(const [name,viewport] of Object.entries({desktop:{width:1440,height:960},mobile:{width:390,height:844}})){
    const page=await browser.newPage({viewport,isMobile:name==='mobile',hasTouch:name==='mobile'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(article);
    const images=page.locator('figure.lwiki-visual img');
    await images.first().waitFor();
    assert.equal(await images.count(),6,JSON.stringify(api.content.visualIssues));
    const sizes=[];
    for(const img of await images.all()){
      await img.scrollIntoViewIfNeeded();
      sizes.push(await img.evaluate(async element=>{await element.decode();return [element.naturalWidth,element.naturalHeight,element.alt]}));
    }
    assert.ok(sizes.every(([w,h,alt])=>w>0&&h>0&&alt));
    assert.equal(await page.locator('figure.lwiki-visual figcaption').filter({hasText:'Vincent van Gogh'}).count(),2);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
    if(name==='desktop'){
      for(const index of [1,2,3,5])await page.locator('figure.lwiki-visual').nth(index)
        .screenshot({path:dir+'/figure-'+index+'.png'});
    }
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:dir+'/'+name+'-article.png',fullPage:true});
    const zoom=page.locator('[data-visual-zoom]').first();
    const initialWidth=(await zoom.boundingBox()).width;
    await zoom.focus();
    await page.keyboard.press('Enter');
    const dialog=page.getByRole('dialog',{name:/töréspontot/});
    await dialog.waitFor();
    const viewportInfo=await dialog.locator('.visual-viewport').evaluate(e=>[e.clientWidth,e.scrollWidth]);
    if(name==='desktop')assert.ok((await dialog.locator('img').boundingBox()).width > initialWidth*1.15);
    if(name==='mobile'){
      assert.ok(viewportInfo[1]>viewportInfo[0]);
      const viewport=dialog.locator('.visual-viewport');
      assert.ok(await viewport.evaluate(e=>{e.scrollLeft=e.scrollWidth;return e.scrollLeft>0;}));
      await viewport.evaluate(e=>{e.scrollLeft=0;});
    }
    await page.screenshot({path:dir+'/'+name+'-zoom.png'});
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'detached'});
    assert.ok(await zoom.evaluate(e=>document.activeElement===e));
    assert.deepEqual(errors,[]);
    console.log(name, JSON.stringify({sizes,viewportInfo}));
    await page.close();
  }
} finally { await browser?.close(); await mf.dispose(); }
