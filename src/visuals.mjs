import { escape, hash, safeUrl } from './content.mjs';
import { base64, bounded, externalAsset, matchesSection, rasterSize, sourceAdapters } from './visual-sources.mjs';
export { commonsAsset } from './visual-sources.mjs';

const finite=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1000000;
const functions={
  relu:x=>Math.max(0,x), sigmoid:x=>1/(1+Math.exp(-x)), tanh:Math.tanh,
  square:x=>x*x, sine:Math.sin, cosine:Math.cos, identity:x=>x
};
function spec(raw){
  if(!raw||typeof raw!=='object')return null;
  if(raw.kind==='function'&&Object.hasOwn(functions,raw.fn)&&finite(raw.min)&&finite(raw.max)&&raw.max>raw.min&&raw.max-raw.min>=0.001){
    return {kind:'function',fn:raw.fn,min:raw.min,max:raw.max,xLabel:bounded(raw.xLabel,50)||'x',yLabel:bounded(raw.yLabel,50)||'y'};
  }
  if(raw.kind==='data'&&Array.isArray(raw.points)&&raw.points.length>=2&&raw.points.length<=100&&raw.points.every(p=>finite(p?.x)&&finite(p?.y))&&raw.points.every((p,i)=>!i||p.x>raw.points[i-1].x)){
    const source=safeUrl(raw.source??raw.dataSource),hypothetical=(raw.hypothetical??raw.dataHypothetical)===true;
    if(!source&&!hypothetical)return null;
    return {kind:'data',points:raw.points.map(p=>({x:p.x,y:p.y})),xLabel:bounded(raw.xLabel,50)||'x',yLabel:bounded(raw.yLabel,50)||'y',...(raw.plot==='scatter'?{plot:'scatter'}:{}),source:hypothetical?null:source,hypothetical};
  }
  if(raw.kind==='graph'&&Array.isArray(raw.nodes)&&raw.nodes.length>=2&&raw.nodes.length<=8&&raw.nodes.every(n=>typeof n==='string'&&n.trim()&&n.length<=30)&&new Set(raw.nodes.map(n=>n.trim().toLowerCase())).size===raw.nodes.length&&Array.isArray(raw.edges)&&raw.edges.length<=16&&raw.edges.every(e=>Number.isInteger(e?.from)&&Number.isInteger(e?.to)&&e.from>=0&&e.to>=0&&e.from<e.to&&e.to<raw.nodes.length)){
    const edges=raw.edges.map(e=>({from:e.from,to:e.to}));
    if(new Set(edges.map(e=>e.from+':'+e.to)).size!==edges.length)return null;
    return {kind:'graph',nodes:raw.nodes.map(n=>n.trim()),edges};
  }
  return null;
}
const renderer = 'lwiki-svg/2';
const formulas = {relu:'max(0, x)',sigmoid:'1 / (1 + exp(-x))',tanh:'tanh(x)',square:'x^2',
  sine:'sin(x)',cosine:'cos(x)',identity:'x'};

function annotations(raw) {
  if (!Array.isArray(raw) || !raw.length || raw.length > 6) return null;
  const labels = raw.map(v=>({x:v?.x,y:v?.y,label:bounded(v?.label,35)}));
  return labels.every(v=>Number.isInteger(v.x)&&Number.isInteger(v.y)&&v.x>=0&&v.x<=100&&v.y>=0&&v.y<=100&&v.label)&&
    new Set(labels.map(v=>v.x+':'+v.y)).size===labels.length ? labels : null;
}

export function normalizeVisualRequests(raw,sectionCount){
  if(!Array.isArray(raw))return [];
  return raw.slice(0,6).flatMap(v=>{
    if(!v||!Number.isInteger(v.section)||v.section<0||v.section>=sectionCount)return [];
    const caption=bounded(v.caption,400),alt=bounded(v.alt,400);
    if(!caption||!alt)return v.required===true ? [{section:v.section,caption:caption||alt||'Ábra / Illustration',
      alt:'',required:true,subject:'',externalSources:[],spec:null,labels:null}] : [];
    const commonsTitle=bounded(v.commonsTitle,250);
    const externalSources=Array.isArray(v.externalSources)?v.externalSources.slice(0,3).map(safeUrl).filter(Boolean):[];
    return [{section:v.section,caption,alt,required:v.required===true,subject:bounded(v.subject,100),
      externalSources:[...externalSources,...(commonsTitle.startsWith('File:')?
        ['https://commons.wikimedia.org/wiki/'+encodeURIComponent(commonsTitle).replace('%3A',':')]:[])],
      spec:spec(v),labels:annotations(v.labels),illustrative:v.illustrative===true}];
  });
}
const chartOpen='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="420" viewBox="0 0 720 420"><rect width="720" height="420" fill="#ffffff"/>';
const txt=(x,y,label,extra='')=>'<text x="'+x+'" y="'+y+'" font-family="sans-serif" font-size="13" fill="#17283c" '+extra+'>'+escape(label)+'</text>';
export function draw(raw){
  const s=spec(raw);if(!s)return null;
  if(s.kind==='graph'){
    const spacing=600/(s.nodes.length-1),xs=s.nodes.map((_,i)=>60+i*spacing);
    const edges=s.edges.map(({from,to},i)=>{
      const x=xs[from],y=xs[to],h=Math.max(18,107-(to-from)*10-(i%3)*12);
      return '<path d="M '+x+' 125 Q '+((x+y)/2)+' '+h+' '+y+' 125" fill="none" stroke="#355c8a" stroke-width="2" marker-end="url(#arrow)"/>';
    }).join('');
    const nodes=s.nodes.map((label,i)=>'<circle cx="'+xs[i]+'" cy="145" r="20" fill="#dbeafe" stroke="#355c8a"/>'+txt(xs[i],150,i+1,'text-anchor="middle"')+txt(25+(i%2)*350,186+Math.floor(i/2)*24,(i+1)+'. '+label)).join('');
    return chartOpen.replaceAll('420','276')+'<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 Z" fill="#355c8a"/></marker></defs>'+edges+nodes+'</svg>';
  }
  const points=s.kind==='function'?Array.from({length:201},(_,i)=>{const x=s.min+(s.max-s.min)*i/200;return {x,y:functions[s.fn](x)}}):s.points;
  if(s.kind==='function'&&s.fn==='relu'&&s.min<0&&s.max>0&&!points.some(p=>p.x===0)){points.push({x:0,y:0});points.sort((a,b)=>a.x-b.x);}
  const xmin=points[0].x,xmax=points.at(-1).x;
  let ymin=Math.min(...points.map(p=>p.y)),ymax=Math.max(...points.map(p=>p.y));
  if(ymin===ymax){ymin-=1;ymax+=1;}
  const pad=(ymax-ymin)*0.07;ymin-=pad;ymax+=pad;
  const X=x=>85+580*(x-xmin)/(xmax-xmin),Y=y=>345-300*(y-ymin)/(ymax-ymin);
  const ticks=(min,max)=>{
    const exponent=Math.pow(10,Math.floor(Math.log10((max-min)/5)));
    const guess=(max-min)/5/exponent;
    const step=exponent*([1,2,2.5,5,10].find(candidate=>candidate>=guess)??10);
    if(!Number.isFinite(step)||step<=0||Math.abs(min/step)>1e12)return [min,max];
    const start=Math.ceil(min/step),end=Math.floor(max/step);
    return Array.from({length:Math.min(9,end-start+1)},(_,i)=>(start+i)*step);
  };
  const xTicks=ticks(xmin,xmax).map(x=>'<path d="M '+X(x)+' 45 V345" stroke="#d7dee8"/>'+
    txt(X(x),365,Number(x.toPrecision(6)),'text-anchor="middle"')).join('');
  const yTicks=ticks(ymin,ymax).map(y=>'<path d="M85 '+Y(y)+' H665" stroke="#d7dee8"/>'+
    txt(78,Y(y)+4,Number(y.toPrecision(6)),'text-anchor="end"')).join('');
  const coords=points.map(p=>X(p.x).toFixed(2)+','+Y(p.y).toFixed(2)).join(' ');
  const series=s.plot==='scatter'
    ? points.map(p=>'<circle cx="'+X(p.x)+'" cy="'+Y(p.y)+'" r="4" fill="#1261a0"/>').join('')
    : '<polyline points="'+coords+'" fill="none" stroke="#1261a0" stroke-width="3"/>';
  const zeroX=xmin<0&&xmax>0?'<path d="M'+X(0)+' 45 V345" stroke="#8a9ab0"/>':'';
  const zeroY=ymin<0&&ymax>0?'<path d="M85 '+Y(0)+' H665" stroke="#8a9ab0"/>':'';
  return chartOpen+xTicks+yTicks+zeroX+zeroY+'<path d="M85 45 V345 H665" fill="none" stroke="#17283c" stroke-width="2"/>'+
    series+txt(375,400,s.xLabel,'text-anchor="middle"')+txt(85,30,s.yLabel)+'</svg>';
}
export function validatedAsset(raw){
  if(raw?.origin==='deterministic'){
    const value=spec(raw.spec);
    return value?{origin:'deterministic',spec:value,...(raw.renderer===renderer?{renderer}: {})}:null;
  }
  if(raw?.origin==='external')return externalAsset(raw);
  if(raw?.origin==='hybrid'){
    const base=externalAsset(raw.base);
    const labels=annotations(raw.labels);
    return base&&labels&&raw.renderer===renderer?{origin:'hybrid',base,labels,renderer}:null;
  }
  if(raw?.origin==='generative'){
    const provider=bounded(raw.provider,120), model=bounded(raw.model,120), prompt=bounded(raw.prompt,2000);
    return provider&&model&&prompt&&raw.illustrative===true&&rasterSize(raw.payload,raw.mime)
      ? {origin:'generative',provider,model,prompt,illustrative:true,mime:raw.mime,payload:raw.payload} : null;
  }
  return null;
}
export function restoreVisuals(raw,count){
  if(!Array.isArray(raw))return [];
  return raw.slice(0,6).flatMap(v=>{
    const a=validatedAsset(v?.asset),caption=bounded(v?.caption,400),alt=bounded(v?.alt,400);
    return a&&caption&&alt&&Number.isInteger(v.section)&&v.section>=0&&v.section<count?[{section:v.section,caption,alt,...(/^[a-f0-9]{64}$/.test(v.assetId??'')?{assetId:v.assetId}:{}),asset:a}]:[];
  });
}
const deterministicKey = value => 'spec:'+JSON.stringify(value);
function externalKey(adapter, id, subject) {
  return JSON.stringify([adapter.id,id,subject]);
}

export function visualRepository(bucket, owner) {
  const index = async key => 'visual-index/'+owner+'/'+await hash(key);
  const object = id => 'visuals/'+owner+'/'+id;
  return {
    async lookup(key) {
      const row = await bucket.get(await index(key));
      const id = row && await row.text();
      if (!id || !/^[a-f0-9]{64}$/.test(id)) return null;
      const blob = await bucket.get(object(id));
      if (!blob) return null;
      try {
        const raw = await blob.json();
        if (await hash(JSON.stringify(raw)) !== id) return null;
        return validatedAsset(raw);
      } catch (error) {
        if (error instanceof SyntaxError) return null;
        throw error;
      }
    },
    async save(asset,key) {
      const serialized=JSON.stringify(asset);
      const id=await hash(serialized);
      await bucket.put(object(id),serialized);
      if(key)await bucket.put(await index(key),id);
      return id;
    }
  };
}

export async function resolveVisuals(requests,evidence,bucket,owner,fetcher=fetch,
  {sections=[], sources=sourceAdapters, generate, reviewGenerated, prior=[]}={}) {
  const visuals=[],visualIssues=[];
  const cited=new Set(evidence.map(safeUrl).filter(Boolean));
  const repository=visualRepository(bucket,owner);
  for(const v of requests){
    const hasSubject=v.alt&&matchesSection(v,sections[v.section]);
    const candidates=hasSubject ? v.externalSources.flatMap(url=>
      sources.flatMap(adapter=>{
        const id=adapter.identify(url);
        return id&&[...cited].some(ref=>adapter.identify(ref)===id)
          ? [{adapter,id,key:externalKey(adapter,id,v.subject)}] : [];
      })).slice(0,3) : [];
    const supported=v.spec&&(v.spec.kind!=='data'||v.spec.hypothetical||cited.has(v.spec.source));
    const chartKey=supported?deterministicKey(v.spec):null;
    const discovery=hasSubject&&candidates.length===0&&!v.spec
      ? sources.filter(adapter=>adapter.search).map(adapter=>
        ({adapter,key:externalKey(adapter,'discovery',v.subject)})) : [];
    let asset=null, assetId, key, basis;
    // Reuse a suitable article snapshot or repository entry before new acquisition.
    for(const candidate of [...candidates,...discovery]) {
      basis=await repository.lookup(candidate.key);
      if(basis?.origin==='external'){
        if(!v.labels)asset=basis;
        break;
      }
      basis=null;
    }
    if(!asset&&chartKey)asset=prior.find(v=>v.asset?.origin==='deterministic'&&
      deterministicKey(v.asset.spec)===chartKey)?.asset ?? await repository.lookup(chartKey);

    if(!asset&&!basis){
      for(const candidate of candidates) {
        try {
          basis=await candidate.adapter.acquire(candidate.id,fetcher,v.subject);
          if(basis){key=candidate.key;break;}
        } catch { /* Continue with the next candidate. */ }
      }
      if(!basis){
        for(const candidate of discovery){
          try {
            for(const id of await candidate.adapter.search(v.subject,fetcher)){
              basis=await candidate.adapter.acquire(id,fetcher,v.subject);
              if(basis){key=candidate.key;break;}
            }
          } catch { /* Continue with the next source. */ }
          if(basis)break;
        }
      }
      if(basis){
        await repository.save(basis,key);
        key=undefined;
        if(!v.labels)asset=basis;
      }
    }
    if(!asset&&chartKey&&draw(v.spec)){
      asset={origin:'deterministic',spec:v.spec,renderer};
      key=chartKey;
    }
    if(!asset&&basis&&v.labels)asset={origin:'hybrid',base:basis,labels:v.labels,renderer};
    if(!asset&&v.illustrative&&v.alt&&generate&&reviewGenerated){
      try {
        const candidate=validatedAsset(await generate(v));
        if(candidate?.origin==='generative'&&await reviewGenerated(candidate,v))asset=candidate;
      } catch { /* Generation or independent review did not complete. */ }
    }
    if(asset){
      assetId=key?await repository.save(asset,key):await hash(JSON.stringify(asset));
      if(asset.origin==='generative'||asset.origin==='hybrid')await repository.save(asset);
      visuals.push({section:v.section,caption:v.caption,alt:v.alt,assetId,asset});
    } else if(v.required)visualIssues.push({section:v.section,caption:v.caption});
  }
  return {visuals,visualIssues};
}

export function preserveVisuals(previous, current, removed) {
  function destination(section) {
    const old=previous.sections?.[section];
    if(!old)return -1;
    const matches=current.sections.flatMap((s,i)=>s.heading===old.heading||s.body===old.body?[i]:[]);
    return matches.length===1 ? matches[0] : -1;
  }
  for(const visual of previous.visuals??[]){
    if(removed.has(visual.assetId))continue;
    const section=destination(visual.section);
    if(section<0||current.visuals.length>=6)continue;
    if(current.visuals.some(v=>v.section===section&&v.assetId===visual.assetId))continue;
    current.visuals.push({...visual,section});
  }
  for(const issue of previous.visualIssues??[]){
    const section=destination(issue.section);
    if(section<0||current.visualIssues.length>=6)continue;
    if([...current.visuals,...current.visualIssues].some(v=>v.section===section&&v.caption===issue.caption))continue;
    current.visualIssues.push({...issue,section});
  }
}

function chartDetails(s) {
  if(s.kind==='function')return 'f(x) = '+escape(formulas[s.fn])+'; x ∈ ['+s.min+', '+s.max+']';
  if(s.kind==='graph')return s.edges.map(({from,to})=>escape(s.nodes[from])+' → '+escape(s.nodes[to])).join('<br>');
  return '<table><thead><tr><th scope="col">'+escape(s.xLabel)+'</th><th scope="col">'+escape(s.yLabel)+
    '</th></tr></thead><tbody>'+s.points.map(({x,y})=>'<tr><td>'+x+'</td><td>'+y+'</td></tr>').join('')+'</tbody></table>';
}

function imageUrl(asset) {
  if(asset.origin==='external'||asset.origin==='generative')return 'data:'+asset.mime+';base64,'+asset.payload;
  const svg=asset.origin==='deterministic'?draw(asset.spec):drawHybrid(asset);
  return 'data:image/svg+xml;base64,'+base64(new TextEncoder().encode(svg));
}

function drawHybrid(asset) {
  const {width,height}=rasterSize(asset.base.payload,asset.base.mime);
  const h=Math.max(40,Math.round(720*height/width));
  const marks=asset.labels.map(({x,y},i)=>'<circle cx="'+(16+x*6.88)+'" cy="'+(16+y*(h-32)/100)+
    '" r="14" fill="#fff" stroke="#17283c" stroke-width="2"/>'+
    txt(16+x*6.88,21+y*(h-32)/100,i+1,'text-anchor="middle"')).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="'+h+'" viewBox="0 0 720 '+h+'">'+
    '<image width="720" height="'+h+'" href="'+imageUrl(asset.base)+'"/>'+marks+'</svg>';
}

export function visualHtml(v,interactive=false){
  const asset=validatedAsset(v.asset);
  if(!asset)return '';
  const src=imageUrl(asset);
  const base=asset.origin==='hybrid'?asset.base:asset;
  const credit=base.origin==='external'?' · '+escape(base.author)+' · <a href="'+escape(base.source)+
    '" rel="noopener noreferrer">'+escape(base.title)+'</a> · <a href="'+escape(base.license)+
    '" rel="noopener noreferrer">Licenc / License</a>'+(base.modification==='none'?'':' · Kisebb kép / Preview') :
    asset.origin==='generative'?' · AI-szemléltetés / AI illustration · '+escape(asset.provider)+' '+escape(asset.model):
      ' · LWiki · Számított vagy sematikus ábra / Computed or schematic figure';
  const data=asset.origin==='deterministic'&&asset.spec.kind==='data'
    ? (asset.spec.hypothetical?' · Szemléltető adatsor / Example data':' · <a href="'+escape(asset.spec.source)+
      '" rel="noopener noreferrer">Adatforrás / Data source</a>'):'';
  const details=asset.origin==='deterministic'?chartDetails(asset.spec):
    asset.origin==='hybrid'?asset.labels.map((v,i)=>(i+1)+'. '+escape(v.label)).join('<br>'):'';
  const img='<img loading="lazy" decoding="async" src="'+src+'" alt="'+escape(v.alt)+'">';
  return '<figure class="lwiki-visual">'+(interactive?'<button type="button" class="visual-toggle" data-visual-zoom '+
    'aria-haspopup="dialog" aria-label="Ábra nagyítása / Enlarge illustration: '+escape(v.alt)+'">'+img+'</button>':img)+
    '<figcaption>'+escape(v.caption)+credit+data+(asset.origin==='hybrid'?' · Számozott jelölések / Numbered annotations':'')+
    (details?'<details><summary>Ábra részletei / Figure details</summary>'+details+'</details>':'')+'</figcaption></figure>';
}
export function visualsFor(content,i,interactive=false){
  return restoreVisuals(content.visuals,content.sections?.length||0).filter(v=>v.section===i).map(v=>visualHtml(v,interactive)).join('')+
    (content.visualIssues??[]).filter(v=>v.section===i).map(v=>'<p class="visual-warning">'+escape(v.caption)+' — Hiányzó szükséges ábra / Required illustration unavailable.</p>').join('');
}
