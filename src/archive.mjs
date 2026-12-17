import { restoreVisuals, visualsFor } from './visuals.mjs';
import { zipSync, strFromU8, strToU8 } from 'fflate';
import { parseDocument, DomUtils } from 'htmlparser2';
import { check, escape, markdown, plainText, safeUrl, sanitize, string } from './content.mjs';

import { archiveLimit as cap, isDocumentPage, readZip, requireDocumentPages } from './archive-zip.mjs';

const marker = 'lwiki-ro-crate/1';
const lines = (content) => content.html ? sanitize(content.html) : content.sections.map(
  (s,i) => '<h2>' + escape(s.heading) + '</h2>' + markdown(s.body) + visualsFor(content,i)).join('');
const wrap = (title, body, lang) => '<!doctype html><html lang="' + escape(lang) +
  '"><meta charset="utf-8"><title>' + escape(title) + '</title><main><h1>' +
  escape(title) + '</h1>' + body + '</main></html>';
const heading = (html) => {
  const title = DomUtils.findOne(x => x.name === 'title' || x.name === 'h1',parseDocument(html).children);
  return title ? DomUtils.textContent(title).trim().slice(0,140) : '';
};

export async function exportWiki(data,wiki,format) {
  const entries = [];
  const output = {};
  const labels = [];
  const assets = [];
  const selected=await data.archiveArticles(wiki,format==='crate');
  let length=0;
  for(let i=0;i<selected.length;i+=8){
    const group=await Promise.all(selected.slice(i,i+8).map(async({article,revisions})=>({article,
      revisions:await Promise.all(revisions.map(async rev=>({...rev,content:await data.bodyFor(rev.digest)})))
    })));
    for(const {article,revisions} of group){
      const content=revisions.find(rev=>rev.id===article.head)?.content;
      if(!content)continue;
      const ext=format==='markdown'?'.md':'.html';
      const path='articles/'+article.id+ext;
      const body='<p>'+escape(content.summary)+'</p>'+lines(content);
      output[path]=strToU8(format==='markdown'?'# '+article.title+'\n\n'+content.summary+
        '\n\n'+(content.html?plainText(content.html):content.sections.map((s,i)=>'## '+s.heading+'\n\n'+s.body+'\n\n'+visualsFor(content,i)).join('\n\n')):
        wrap(article.title,body,wiki.locale));
      length+=output[path].length;
      check(length<=cap,'A kért export túl nagy.',413);
      labels.push('<li><a href="'+path+'">'+escape(article.title)+'</a></li>');
      assets.push({'@id':path,'@type':'File',name:article.title});
      if(format==='crate')entries.push({key:article.id,title:article.title,requires:JSON.parse(article.requires),
        mark:Boolean(article.mark),done:Boolean(article.done),revisions});
    }
  }
  output['index.html'] = strToU8(wrap(wiki.title,'<ul>' + labels.join('') + '</ul>',wiki.locale));
  if (format === 'crate') {
    output['lwiki.json'] = strToU8(JSON.stringify({ format:marker,
      wiki:{ title:wiki.title,scope:wiki.scope,level:wiki.level,locale:wiki.locale },entries }));
    check(length+output['lwiki.json'].length<=cap,'A kért export túl nagy.',413);
    output['ro-crate-metadata.json'] = strToU8(JSON.stringify({
      '@context':'https://w3id.org/ro/crate/1.1/context','@graph':[
        { '@id':'ro-crate-metadata.json','@type':'CreativeWork',
          conformsTo:{'@id':'https://w3id.org/ro/crate/1.1'},about:{'@id':'./'} },
        { '@id':'./','@type':'Dataset',name:wiki.title,description:wiki.scope,
          datePublished:new Date(wiki.created+'Z').toISOString(),
          license:'Rights retained by the respective authors',
          hasPart:[...assets.map(x=>({'@id':x['@id']})),{'@id':'lwiki.json'}] },
        ...assets,{'@id':'lwiki.json','@type':'File',encodingFormat:'application/json'}
      ]
    },null,2));
  }
  return zipSync(output,{mtime:new Date('2020-01-01T00:00:00Z')});
}

function verifyEntries(raw) {
  check(Array.isArray(raw) && raw.length >= 1 && raw.length <= 250,'A csomag 1–250 szócikket tartalmazhat.');
  const seen = new Set();
  return raw.map(entry => {
    const key = string(entry.key,220);
    check(!seen.has(key),'Ismétlődő szócikkazonosító.');
    check(Array.isArray(entry.requires) && entry.requires.every(id=>seen.has(id)),'Sorrendi vagy előfeltétel-hiba az importban.');
    seen.add(key);
    check(Array.isArray(entry.revisions) && entry.revisions.length >= 1 && entry.revisions.length <= 30,'Érvénytelen verziótörténet.');
    return { key,title:string(entry.title,140),requires:entry.requires,mark:Boolean(entry.mark),done:Boolean(entry.done),
      revisions:entry.revisions.map(rev=>{
        const c = rev.content;
        check(c && (typeof c.html === 'string' || Array.isArray(c.sections)),'Hiányos importtartalom.');
        const visuals=restoreVisuals(c.visuals,Array.isArray(c.sections)?Math.min(c.sections.length,50):0);
        check(c.visuals===undefined||(Array.isArray(c.visuals)&&visuals.length===c.visuals.length),
          'Az importcsomag sérült vagy nem támogatott vizuális elemet tartalmaz.');
        return { model:string(rev.model,120),method:string(rev.method,120),content:{
          summary:string(c.summary ?? '',3000,0),
          ...(typeof c.html === 'string' ? { html:sanitize(c.html) } : {
            sections:c.sections.slice(0,50).map(s=>({ heading:string(s.heading,140), body:string(s.body,32000) }))
          }),
          visuals,
          visualIssues:Array.isArray(c.visualIssues)?c.visualIssues.slice(0,6).filter(v=>Number.isInteger(v?.section)&&v.section>=0&&v.section<Math.min(c.sections?.length??0,50)&&typeof v.caption==='string').map(v=>({section:v.section,caption:v.caption.slice(0,400)})):[],
          sources:(c.sources ?? []).filter(s=>safeUrl(s.url)).slice(0,100).map(s=>({ title:string(s.title,220),url:safeUrl(s.url) })),
          exercises:(c.exercises ?? []).slice(0,20).map(e=>({ question:string(e.question,2000),answer:string(e.answer,8000) }))
        }};
      })
    };
  });
}
export function readArchive(bytes, originTitle) {
  const files = readZip(bytes, name=>/\.(json|html?|md)$/i.test(name));
  if (files['lwiki.json']) {
    let value;
    try { value = JSON.parse(strFromU8(files['lwiki.json'])); } catch { check(false,'Sérült LWiki-adatfájl.'); }
    check(value?.format === marker,'Ismeretlen LWiki-csomagverzió.');
    const w=value.wiki;
    return { wiki:{ title:string(w.title,140),scope:string(w.scope,8000,0),
      level:string(w.level,500,0),locale:w.locale==='en'?'en':'hu' },entries:verifyEntries(value.entries) };
  }
  const pages = Object.entries(files).filter(([name])=>isDocumentPage(name));
  requireDocumentPages(pages.length);
  const entries = pages.map(([key,bytes])=>{
    const raw = strFromU8(bytes);
    const isMarkdown = /\.md$/i.test(key);
    const title = ((isMarkdown ? raw.match(/^# (.+)$/m)?.[1] : heading(raw)) ||
      key.split('/').at(-1).replace(/\.[^.]+$/,'')).slice(0,140);
    return { key,title,requires:[],revisions:[{ model:'import',method:'document-import',content:{
      summary:'',html:isMarkdown ? markdown(raw) : sanitize(raw),sources:[],exercises:[]
    }}] };
  });
  return { wiki:{ title:string(originTitle,140),scope:'Dokumentumimport',level:'',locale:'hu' },entries:verifyEntries(entries) };
}
