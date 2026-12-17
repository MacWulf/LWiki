import { escape, hash, plainText, safeUrl } from './content.mjs';

const MAX_BYTES=350000;
const bounded=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const finite=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=1000000;
const functions={
  relu:x=>Math.max(0,x), sigmoid:x=>1/(1+Math.exp(-x)), tanh:Math.tanh,
  square:x=>x*x, sine:Math.sin, cosine:Math.cos, identity:x=>x
};
const licenseUrl=value=>{
  const url=safeUrl(String(value??'').replace(/^http:/,'https:'));
  return url&&/^https:\/\/creativecommons\.org\/(?:licenses\/by(?:-sa)?\/(?:2\.0|2\.5|3\.0|4\.0)\/|publicdomain\/zero\/1\.0\/)(?:legalcode)?$/.test(url)?url:null;
};
const base64=bytes=>btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''));
function raster(data,mime){
  if(typeof data!=='string'||data.length>Math.ceil(MAX_BYTES/3)*4)return false;
  try{
    const b=atob(data);
    return b.length<=MAX_BYTES&&((mime==='image/png'&&b.startsWith('\x89PNG\r\n\x1a\n'))||
      (mime==='image/jpeg'&&b.startsWith('\xff\xd8\xff')&&b.endsWith('\xff\xd9')));
  }catch{return false;}
}
function commonsName(url){
  try{
    const u=new URL(url);
    if(u.origin!=='https://commons.wikimedia.org'||!u.pathname.startsWith('/wiki/File:'))return '';
    return decodeURIComponent(u.pathname.slice(6)).replace(/_/g,' ');
  }catch{return '';}
}
function spec(raw){
  if(!raw||typeof raw!=='object')return null;
  if(raw.kind==='function'&&Object.hasOwn(functions,raw.fn)&&finite(raw.min)&&finite(raw.max)&&raw.max>raw.min&&raw.max-raw.min>=0.001){
    return {kind:'function',fn:raw.fn,min:raw.min,max:raw.max,xLabel:bounded(raw.xLabel,50)||'x',yLabel:bounded(raw.yLabel,50)||'y'};
  }
  if(raw.kind==='data'&&Array.isArray(raw.points)&&raw.points.length>=2&&raw.points.length<=100&&raw.points.every(p=>finite(p?.x)&&finite(p?.y))&&raw.points.every((p,i)=>!i||p.x>raw.points[i-1].x)){
    const source=safeUrl(raw.source??raw.dataSource),hypothetical=(raw.hypothetical??raw.dataHypothetical)===true;
    if(!source&&!hypothetical)return null;
    return {kind:'data',points:raw.points.map(p=>({x:p.x,y:p.y})),xLabel:bounded(raw.xLabel,50)||'x',yLabel:bounded(raw.yLabel,50)||'y',source:hypothetical?null:source,hypothetical};
  }
  if(raw.kind==='graph'&&Array.isArray(raw.nodes)&&raw.nodes.length>=2&&raw.nodes.length<=8&&raw.nodes.every(n=>typeof n==='string'&&n.trim()&&n.length<=30)&&new Set(raw.nodes).size===raw.nodes.length&&Array.isArray(raw.edges)&&raw.edges.length<=16&&raw.edges.every(e=>Number.isInteger(e?.from)&&Number.isInteger(e?.to)&&e.from>=0&&e.to>=0&&e.from<e.to&&e.to<raw.nodes.length)){
    const edges=raw.edges.map(e=>({from:e.from,to:e.to}));
    if(new Set(edges.map(e=>e.from+':'+e.to)).size!==edges.length)return null;
    return {kind:'graph',nodes:raw.nodes,edges};
  }
  return null;
}
export function normalizeVisualRequests(raw,sectionCount){
  if(!Array.isArray(raw))return [];
  return raw.slice(0,6).flatMap(v=>{
    if(!v||!Number.isInteger(v.section)||v.section<0||v.section>=sectionCount)return [];
    const caption=bounded(v.caption,400),alt=bounded(v.alt,400);
    if(!caption||!alt)return [];
    return [{section:v.section,caption,alt,required:v.required===true,commonsTitle:bounded(v.commonsTitle,250),spec:spec(v)}];
  });
}
const svgOpen='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="420" viewBox="0 0 720 420"><rect width="720" height="420" fill="#ffffff"/>';
const txt=(x,y,label,extra='')=>'<text x="'+x+'" y="'+y+'" font-family="sans-serif" font-size="13" fill="#17283c" '+extra+'>'+escape(label)+'</text>';
export function draw(raw){
  const s=spec(raw);if(!s)return null;
  if(s.kind==='graph'){
    const spacing=600/(s.nodes.length-1),xs=s.nodes.map((_,i)=>60+i*spacing);
    const edges=s.edges.map(({from,to},i)=>{
      const x=xs[from],y=xs[to],h=25+i*18;
      return '<path d="M '+x+' 225 Q '+((x+y)/2)+' '+h+' '+y+' 225" fill="none" stroke="#355c8a" stroke-width="2" marker-end="url(#arrow)"/>';
    }).join('');
    const nodes=s.nodes.map((label,i)=>'<circle cx="'+xs[i]+'" cy="245" r="20" fill="#dbeafe" stroke="#355c8a"/>'+txt(xs[i],250,i+1,'text-anchor="middle"')+txt(25+(i%2)*350,290+Math.floor(i/2)*28,(i+1)+'. '+label)).join('');
    return svgOpen+'<defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto"><path d="M0 0 L7 3 L0 6 Z" fill="#355c8a"/></marker></defs>'+edges+nodes+'</svg>';
  }
  const points=s.kind==='function'?Array.from({length:201},(_,i)=>{const x=s.min+(s.max-s.min)*i/200;return {x,y:functions[s.fn](x)}}):s.points;
  if(s.kind==='function'&&s.fn==='relu'&&s.min<0&&s.max>0&&!points.some(p=>p.x===0)){points.push({x:0,y:0});points.sort((a,b)=>a.x-b.x);}
  const xmin=points[0].x,xmax=points.at(-1).x;
  let ymin=Math.min(...points.map(p=>p.y)),ymax=Math.max(...points.map(p=>p.y));
  if(ymin===ymax){ymin-=1;ymax+=1;}
  const pad=(ymax-ymin)*0.07;ymin-=pad;ymax+=pad;
  const X=x=>85+580*(x-xmin)/(xmax-xmin),Y=y=>345-300*(y-ymin)/(ymax-ymin);
  let axes='';
  for(let i=0;i<=5;i++){
    const x=xmin+(xmax-xmin)*i/5,y=ymin+(ymax-ymin)*i/5;
    axes+='<path d="M '+X(x)+' 45 V345 M85 '+Y(y)+' H665" stroke="#d7dee8" fill="none"/>'+txt(X(x),365,Number(x.toPrecision(7)),'text-anchor="middle"')+txt(78,Y(y)+4,Number(y.toPrecision(7)),'text-anchor="end"');
  }
  const coords=points.map(p=>X(p.x).toFixed(2)+','+Y(p.y).toFixed(2)).join(' ');
  return svgOpen+axes+'<path d="M85 45 V345 H665" fill="none" stroke="#17283c" stroke-width="2"/><polyline points="'+coords+'" fill="none" stroke="#1261a0" stroke-width="3"/>'+txt(375,400,s.xLabel,'text-anchor="middle"')+txt(85,30,s.yLabel)+'</svg>';
}
async function boundedResponse(response,max){
  if(!response.ok||Number(response.headers.get('content-length'))>max||!response.body)throw Error('download');
  const reader=response.body.getReader(),chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max)throw Error('size');chunks.push(value);}}
  finally{await reader.cancel().catch(()=>{});}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}return bytes;
}
export async function commonsAsset(title,fetcher=fetch){
  const u=new URL('https://commons.wikimedia.org/w/api.php');
  u.search=new URLSearchParams({action:'query',format:'json',formatversion:'2',titles:title,prop:'imageinfo',iiprop:'url|mime|size|extmetadata|thumbmime',iiurlwidth:'960'});
  const opts={redirect:'error',headers:{'User-Agent':'LWiki/1.0 (https://github.com/MacWulf/LWiki)'},signal:AbortSignal.timeout(6000)};
  const data=JSON.parse(new TextDecoder().decode(await boundedResponse(await fetcher(u.href,opts),250000)));
  const page=data.query?.pages?.[0],info=page?.imageinfo?.[0],m=info?.extmetadata;
  if(!info||!m||page.title?.replace(/_/g,' ')!==title)return null;
  const license=licenseUrl(m.LicenseUrl?.value),author=bounded(plainText(m.Artist?.value||''),300);
  if(!license||!author||m.Restrictions?.value||!info.thumburl)return null;
  const image=new URL(info.thumburl);
  if(image.origin!=='https://upload.wikimedia.org'||image.username||image.password||!image.pathname.startsWith('/wikipedia/commons/'))return null;
  const response=await fetcher(image.href,{...opts,signal:AbortSignal.timeout(6000)});
  const mime=response.headers.get('content-type')?.split(';')[0];
  if(!['image/png','image/jpeg'].includes(mime)||!(info.thumbwidth>=400)||!(info.thumbheight>=100))return null;
  const payload=base64(await boundedResponse(response,MAX_BYTES));
  if(!raster(payload,mime))return null;
  return {origin:'external',title,author,license,source:'https://commons.wikimedia.org/wiki/'+encodeURIComponent(title).replace('%3A',':'),mime,payload};
}
export function validatedAsset(raw){
  if(raw?.origin==='deterministic'){
    const s=spec(raw.spec);return s?{origin:'deterministic',spec:s}:null;
  }
  if(raw?.origin==='external'&&raster(raw.payload,raw.mime)&&licenseUrl(raw.license)&&bounded(raw.author,300)&&commonsName(raw.source)===raw.title&&raw.title){
    return {origin:'external',title:raw.title,author:bounded(raw.author,300),license:licenseUrl(raw.license),source:safeUrl(raw.source),mime:raw.mime,payload:raw.payload};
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
export async function resolveVisuals(requests,evidence,bucket,owner,fetcher=fetch){
  const visuals=[],issues=[];
  const names=new Set(evidence.map(commonsName).filter(Boolean));
  async function lookup(key){
    const index='visual-index/'+owner+'/'+await hash(key);
    const old=await bucket.get(index);
    if(old){
      const id=await old.text();
      if(/^[a-f0-9]{64}$/.test(id)){
        const object=await bucket.get('visuals/'+owner+'/'+id);
        if(object){const asset=validatedAsset(await object.json());if(asset)return asset;}
      }
    }
    return null;
  }
  async function save(key,asset){
    const id=await hash(JSON.stringify(asset));
    const index='visual-index/'+owner+'/'+await hash(key);
    if(!await bucket.get('visuals/'+owner+'/'+id))await bucket.put('visuals/'+owner+'/'+id,JSON.stringify(asset));
    await bucket.put(index,id);return asset;
  }
  for(const v of requests){
    let asset=null;
    const title=v.commonsTitle.replace(/_/g,' ');
    const externalKey=names.has(title)?'commons:'+title:null;
    const supported=v.spec&&(v.spec.kind!=='data'||v.spec.hypothetical||evidence.map(safeUrl).includes(v.spec.source));
    const chartKey=supported?'spec:'+JSON.stringify(v.spec):null;
    // Reuse an existing appropriate asset before initiating network requests or rendering.
    if(externalKey)asset=await lookup(externalKey);
    if(!asset&&chartKey)asset=await lookup(chartKey);
    if(!asset&&externalKey){
      try{
        const candidate=await commonsAsset(title,fetcher);
        if(candidate)asset=await save(externalKey,candidate);
      }catch{ /* fall back on denied, unavailable or invalid downloads */ }
    }
    if(!asset&&chartKey)asset=await save(chartKey,{origin:'deterministic',spec:v.spec});
    if(asset)visuals.push({section:v.section,caption:v.caption,alt:v.alt,assetId:await hash(JSON.stringify(asset)),asset});
    else if(v.required)issues.push({section:v.section,caption:v.caption});
  }
  return {visuals,visualIssues:issues};
}
export function visualHtml(v,interactive=false){
  const a=validatedAsset(v.asset);if(!a)return '';
  const src=a.origin==='external'?'data:'+a.mime+';base64,'+a.payload:'data:image/svg+xml;base64,'+base64(new TextEncoder().encode(draw(a.spec)));
  const attribution=a.origin==='external'?' · '+escape(a.author)+' · <a href="'+escape(a.source)+'" rel="noopener noreferrer">'+escape(a.title)+'</a> · <a href="'+escape(a.license)+'" rel="noopener noreferrer">Licenc / License</a> · Wikimedia Commons (thumbnail)':
    ' · LWiki – saját számított / sematikus ábra'+(a.spec.kind==='data'?(a.spec.hypothetical?' · Szemléltető, nem mért adatok / Hypothetical data':' · <a href="'+escape(a.spec.source)+'" rel="noopener noreferrer">Adatforrás / Data source</a>'):'');
  const img='<img loading="lazy" decoding="async" src="'+src+'" alt="'+escape(v.alt)+'">';
  return '<figure class="lwiki-visual">'+(interactive?'<button type="button" class="visual-toggle" data-visual-zoom aria-expanded="false" aria-label="Ábra nagyítása / Enlarge illustration">'+img+'</button>':img)+'<figcaption>'+escape(v.caption)+attribution+'</figcaption></figure>';
}
export function visualsFor(content,i,interactive=false){
  return restoreVisuals(content.visuals,content.sections?.length||0).filter(v=>v.section===i).map(v=>visualHtml(v,interactive)).join('')+
    (content.visualIssues??[]).filter(v=>v.section===i).map(v=>'<p class="visual-warning">'+escape(v.caption)+' — Hiányzó szükséges ábra / Required illustration unavailable.</p>').join('');
}
