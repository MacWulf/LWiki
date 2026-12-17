import test from 'node:test';
import assert from 'node:assert/strict';
import { draw, normalizeVisualRequests, resolveVisuals, restoreVisuals, visualHtml, commonsAsset } from '../src/visuals.mjs';
const store=()=>{const m=new Map();return {async get(k){const v=m.get(k);return v===undefined?null:{text:async()=>v,json:async()=>JSON.parse(v)}},async put(k,v){m.set(k,v)},m}};
const request={section:0,caption:'ReLU görbe',alt:'Negatív x esetén nulla, pozitív x esetén x',required:true,commonsTitle:'File:Unknown.png',kind:'function',fn:'relu',min:-5,max:5,xLabel:'x',yLabel:'ReLU(x)'};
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
  const result=await resolveVisuals(r,['https://commons.wikimedia.org/wiki/File:Unknown.png'],store(),'alice',fetcher);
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
  const png=Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL5sAAAAASUVORK5CYII='),x=>x.charCodeAt(0));
  let calls=0;
  const fetcher=async url=>{calls++;return url.includes('/w/api.php')?new Response(JSON.stringify(info)):new Response(png,{headers:{'content-type':'image/png'}})};
  const b=store(),r=normalizeVisualRequests([request],1);
  const external=await resolveVisuals(r,[citation],b,'alice',fetcher);
  assert.equal(external.visuals[0].asset.origin,'external');
  assert.match(external.visuals[0].assetId,/^[a-f0-9]{64}$/);
  assert.match(visualHtml(external.visuals[0]),/Author/);
  assert.equal(calls,2);
  assert.deepEqual(await resolveVisuals(r,[citation],b,'alice',fetcher),external);
  assert.equal(calls,2);
  await resolveVisuals(r,[],b,'bob',fetcher);
  const fallback=await resolveVisuals(r,[citation],b,'bob',fetcher);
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
  assert.match(visualHtml(illustrative.visuals[0]),/Hypothetical data/);
});
