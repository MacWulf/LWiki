import test from 'node:test';
import assert from 'node:assert/strict';
import { crc32, deflateSync } from 'node:zlib';
import { rasterSize } from '../src/visual-sources.mjs';
import { draw, normalizeVisualRequests, resolveVisuals, restoreVisuals, visualHtml, commonsAsset } from '../src/visuals.mjs';
const store=()=>{const m=new Map();return {async get(k){const v=m.get(k);return v===undefined?null:{text:async()=>v,json:async()=>JSON.parse(v)}},async put(k,v){m.set(k,v)},m}};
const context={sections:[{heading:'Unknown ReLU curve',body:'Unknown graph.'}]};
const request={section:0,subject:'Unknown',caption:'ReLU görbe',alt:'Negatív x esetén nulla, pozitív x esetén x',required:true,commonsTitle:'File:Unknown.png',kind:'function',fn:'relu',min:-5,max:5,xLabel:'x',yLabel:'ReLU(x)'};
test('deterministic fallback, same-spec reuse, owner isolation',async()=>{
  const b=store(),r=normalizeVisualRequests([request],1);
  let calls=0;
  const fail=async()=>{calls++;throw Error('network')};
  const first=await resolveVisuals(r,[],b,'alice',fail);
  assert.equal(first.visuals[0].asset.origin,'deterministic');
  assert.equal(first.visualIssues.length,0);
  assert.equal(calls,0);
  const size=b.m.size;
  assert.deepEqual(await resolveVisuals(r,[],b,'alice',fail),first);
  assert.equal(b.m.size,size);
  await resolveVisuals(r,[],b,'bob',fail);
  assert.equal(b.m.size,size*2);
  assert.match(visualHtml(first.visuals[0]),/data:image\/svg\+xml;base64,/);
  assert.match(draw(r[0].spec),/polyline/);
});
test('unsafe graph/function and malformed imported assets rejected',()=>{
  assert.equal(draw({kind:'function',fn:'constructor',min:0,max:1}),null);
  assert.equal(draw({kind:'graph',nodes:['a','b'],edges:[{from:1,to:0}]}),null);
  assert.deepEqual(restoreVisuals([{section:0,alt:'a',caption:'b',asset:{origin:'external',mime:'image/svg+xml',payload:'abc'}}],1),[]);
  assert.doesNotMatch(draw({kind:'graph',nodes:['<script>','b'],edges:[{from:0,to:1}]}),/<script>/);
});
test('citation-gated Commons failure falls back; missing required image visible',async()=>{
  let calls=0;
  const fetcher=async()=>{calls++;throw Error('network')};
  const r=normalizeVisualRequests([request,{...request,kind:'none'}],1);
  const result=await resolveVisuals(r,['https://commons.wikimedia.org/wiki/File:Unknown.png'],store(),'alice',fetcher,context);
  assert.equal(calls,2);
  assert.equal(result.visuals.length,1);
  assert.equal(result.visualIssues.length,1);
});
test('Commons license and host allowlist',async()=>{
  const info={query:{pages:[{title:'File:Unknown.png',imageinfo:[{thumburl:'https://evil.example/x.png',thumbwidth:960,thumbheight:400,extmetadata:{LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'},Artist:{value:'Author'}}}]}]}};
  let calls=0;
  const fetcher=async()=>{calls++;return new Response(JSON.stringify(info))};
  assert.equal(await commonsAsset('File:Unknown.png',fetcher),null);
  assert.equal(calls,1);
  info.query.pages[0].imageinfo[0].thumburl='https://upload.wikimedia.org/wikipedia/commons/a/a0/x.png';
  info.query.pages[0].imageinfo[0].extmetadata.LicenseUrl.value='https://creativecommons.org/licenses/by-nc/4.0/';
  assert.equal(await commonsAsset('File:Unknown.png',fetcher),null);
  assert.equal(calls,2);
});

test('verified Commons thumbnail and source attribution; reused before external search',async()=>{
  const title='File:Unknown.png',citation='https://commons.wikimedia.org/wiki/File:Unknown.png';
  const info={query:{pages:[{title,imageinfo:[{thumburl:'https://upload.wikimedia.org/wikipedia/commons/a/a0/x.png',thumbwidth:960,thumbheight:400,extmetadata:{LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'},Artist:{value:'<b>Author</b>'}}}]}]}};
  const png=fixturePng();
  let calls=0;
  const fetcher=async url=>{calls++;return url.includes('/w/api.php')?new Response(JSON.stringify(info)):new Response(png,{headers:{'content-type':'image/png'}})};
  const b=store(),r=normalizeVisualRequests([request],1);
  const external=await resolveVisuals(r,[citation],b,'alice',fetcher,context);
  assert.equal(external.visuals[0].asset.origin,'external');
  assert.match(external.visuals[0].assetId,/^[a-f0-9]{64}$/);
  assert.match(visualHtml(external.visuals[0]),/Author/);
  assert.equal(calls,2);
  assert.deepEqual(await resolveVisuals(r,[citation],b,'alice',fetcher,context),external);
  assert.equal(calls,2);
  await resolveVisuals(r,[],b,'bob',fetcher,context);
  const fallback=await resolveVisuals(r,[citation],b,'bob',fetcher,context);
  assert.equal(fallback.visuals[0].asset.origin,'deterministic');
  assert.equal(calls,2);
});
test('data plot requires evidence or explicit hypothetical flag',async()=>{
  const r={...request,commonsTitle:'',kind:'data',points:[{x:0,y:1},{x:1,y:2}],dataSource:'https://example.org/data',dataHypothetical:false};
  const bad=await resolveVisuals(normalizeVisualRequests([r],1),[],store(),'alice');
  assert.equal(bad.visualIssues.length,1);
  const ok=await resolveVisuals(normalizeVisualRequests([r],1),[r.dataSource],store(),'alice');
  assert.match(visualHtml(ok.visuals[0]),/Data source/);
  const illustrative=await resolveVisuals(normalizeVisualRequests([{...r,dataHypothetical:true}],1),[],store(),'alice');
  assert.match(visualHtml(illustrative.visuals[0]),/Example data/);
});

function fixturePng() {
  const width=400,height=120;
  const header=Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height,4);
  header[8]=8;
  function chunk(type,payload) {
    const data=Buffer.concat([Buffer.from(type),payload]);
    const size=Buffer.alloc(4), crc=Buffer.alloc(4);
    size.writeUInt32BE(payload.length);
    crc.writeUInt32BE(crc32(data));
    return Buffer.concat([size,data,crc]);
  }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('IDAT',deflateSync(Buffer.alloc((width+1)*height))),chunk('IEND',Buffer.alloc(0))]);
}

test('rejects fake PNG header, undersized PNG, invalid metadata subject and unsupported images',async()=>{
  const tiny='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL5sAAAAASUVORK5CYII=';
  assert.equal(rasterSize(tiny,'image/png'),null);
  const bytes=fixturePng();
  assert.equal(rasterSize(bytes.subarray(0,40).toString('base64'),'image/png'),null);
  assert.deepEqual(rasterSize(bytes.toString('base64'),'image/png'),{width:400,height:120});
  const corrupt=Buffer.from(bytes);
  corrupt[45]^=255;
  assert.equal(rasterSize(corrupt.toString('base64'),'image/png'),null);
  const result=await resolveVisuals(normalizeVisualRequests([request],1),
    ['https://commons.wikimedia.org/wiki/File:Unknown.png'],store(),'alice',()=>assert.fail('Unrelated artwork fetched'),
    {sections:[{heading:'ReLU',body:'A neural network activation function.'}]});
  assert.equal(result.visuals[0].asset.origin,'deterministic');
});

test('hybrid labels follow deterministic fallback and a generator requires independent review',async()=>{
  const base={origin:'external',provider:'commons',title:'File:Unknown.png',author:'Author',
    license:'https://creativecommons.org/licenses/by/4.0/',source:'https://commons.wikimedia.org/wiki/File:Unknown.png',
    modification:'none',mime:'image/png',payload:fixturePng().toString('base64')};
  const source={id:'fixture',identify:url=>url===base.source?'id':null,acquire:async()=>base};
  const labels=[{x:50,y:50,label:'<marker>'}];
  const options={...context,sources:[source],generate:()=>assert.fail('Generator ran too early')};
  const run=(input,overrides={})=>resolveVisuals(normalizeVisualRequests([input],1),
    [base.source],store(),'alice',fetch,{...options,...overrides});
  const chart=await run({...request,labels});
  assert.equal(chart.visuals[0].asset.origin,'deterministic');
  const hybrid=await run({...request,kind:'none',labels});
  assert.equal(hybrid.visuals[0].asset.origin,'hybrid');
  assert.match(visualHtml(hybrid.visuals[0]),/&lt;marker&gt;/);
  const generated={...base,origin:'generative',provider:'test',model:'test-image',prompt:'An example',illustrative:true};
  const noBases={sources:[],generate:async()=>generated};
  const visual={...request,kind:'none',illustrative:true};
  assert.equal((await run(visual,noBases)).visualIssues.length,1);
  assert.equal((await run(visual,{...noBases,reviewGenerated:()=>false})).visualIssues.length,1);
  assert.equal((await run(visual,{...noBases,reviewGenerated:()=>true})).visuals[0].asset.origin,'generative');
});

test('ReLU plotted values and graph links agree with the mathematical and structural inputs',()=>{
  const svg=draw({...request,min:-3,max:7});
  const coordinates=/polyline points="([^"]+)"/.exec(svg)[1].split(' ').map(value=>value.split(',').map(Number));
  for(const [px,py] of coordinates){
    const x=(px-85)*10/580-3;
    const inverted=(345-py)*7.98/300-0.49;
    assert.ok(Math.abs(inverted-Math.max(0,x))<0.0004);
  }
  const graph={kind:'graph',nodes:['Input','Hidden','Output'],edges:[{from:0,to:1},{from:1,to:2}]};
  const diagram=draw(graph);
  assert.equal((diagram.match(/marker-end=/g)||[]).length,2);
  assert.match(diagram,/M 60 125 Q .+ 360 125/);
  assert.match(diagram,/M 360 125 Q .+ 660 125/);
  const view=visualHtml({asset:{origin:'deterministic',spec:graph},caption:'Two connections',alt:'Three nodes'});
  assert.match(view,/Input → Hidden<br>Hidden → Output/);
  assert.doesNotMatch(view,/Input → Output/);
});

test('real Commons and Met acquisition, attribution and rejected matches',{skip:process.env.LWIKI_LIVE_VISUALS!=='1'},async()=>{
  const commons='https://commons.wikimedia.org/wiki/File:Sigmoid_function_01.png';
  const met='https://www.metmuseum.org/art/collection/search/436535';
  const work=async (subject,sources,extra={})=>resolveVisuals(normalizeVisualRequests([
    {...request,subject,commonsTitle:'',externalSources:sources,kind:'none',...extra}
  ],1),sources,store(),'live',fetch,{sections:[{heading:subject,body:subject}]});
  const c=await work('sigmoid',[commons]);
  assert.equal(c.visuals[0]?.asset.provider,'commons');
  assert.equal(c.visuals[0]?.asset.license,'https://creativecommons.org/licenses/by-sa/4.0/');
  assert.ok(c.visuals[0]?.asset.author);
  const m=await work('Wheat Field with Cypresses',[met]);
  assert.equal(m.visuals[0]?.asset.provider,'met');
  assert.equal(m.visuals[0]?.asset.author,'Vincent van Gogh');
  assert.equal(m.visuals[0]?.asset.license,'https://creativecommons.org/publicdomain/zero/1.0/');
  const rejected=await work('Euler',[commons]);
  assert.equal(rejected.visualIssues.length,1);
  const searched=await work('Wheat Field with Cypresses',[]);
  assert.equal(searched.visuals[0]?.asset.author,'Vincent van Gogh');
});
