import { visualsFor } from './visuals.mjs';
import { store } from './store.mjs';
import { exchange } from './device-exchange.mjs';
import { check, escape, hash, json, markdown, safeUrl, sanitize, string } from './content.mjs';
import { exportWiki,readArchive } from './archive.mjs';
import { archiveLimit } from './archive-zip.mjs';
import { numericFeedback, storedExercises } from './study.mjs';
import studyClient from './study.client';
import page from './index.html';
import css from './style.css';
import client from './app.client';

const policy = "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
function asset(body,type) {
  return new Response(body,{headers:{ 'content-type':type+'; charset=utf-8','cache-control':'no-store',
    'content-security-policy':policy,'referrer-policy':'no-referrer','x-content-type-options':'nosniff' }});
}
async function requestJson(request) {
  const raw = await request.text();
  check(raw.length <= 600000,'Túl nagy kérés.',413);
  try { return JSON.parse(raw); } catch { check(false,'Érvénytelen JSON-kérés.'); }
}
function formatArticle(detail, articles) {
  const titles = new Map(articles.filter(a=>a.head).map(a=>[a.title.toLowerCase(),a.id]));
  const sourceUrls = new Set((detail.content.sources ?? []).map(s=>s.url));
  const vettedLink = value => { const url=safeUrl(value); return sourceUrls.has(url) ? url : null; };
  function render(text) {
    const links = [];
    const source = text.replace(/\[\[([^\[\]\n]{1,140})\]\]/g,(_match,title)=>{
      const key = 'Lwikilink' + links.length + 'end';
      links.push({ key,title,id:titles.get(title.toLowerCase()) });
      return key;
    });
    let html = markdown(source,vettedLink);
    for (const link of links) html = html.replace(link.key, () => link.id ?
      '<a href="#/wiki/' + detail.article.wiki + '/article/' + link.id + '">' + escape(link.title) + '</a>' : escape(link.title));
    return html;
  }
  const {content} = detail;
  return { ...detail, content:{ ...content, visuals:undefined, html:content.html ? sanitize(content.html) : null,
    sections:(content.sections ?? []).map((s,i)=>({ heading:s.heading,html:render(s.body)+visualsFor(content,i,true),anchor:'section-'+(i+1) })),
    exercises:storedExercises(content).map(e=>({question:e.question,html:e.html||render(e.answer),hint:e.hint||'',
      numeric:numericFeedback(e.answer,'0')!==null})) } };
}

async function api(request,url,data) {
  const [,,collection,id,sub,child,action] = url.pathname.split('/');
  const read = request.method === 'GET';
  if (!read) {
    check(request.method === 'POST','Nem támogatott művelet.',405);
    check(request.headers.get('origin') === url.origin,'A kérés eredete érvénytelen.',403);
  }
  if (collection === 'search' && read) return json(await data.search(url.searchParams.get('q')?.slice(0,240) ?? '',url.searchParams.get('wiki')));
  if (collection === 'bookmarks' && read) return json(await data.bookmarks());
  if (collection === 'import' && read && !id) return json(await data.imports());
  if (collection === 'import' && !read && id) return json(await data.advanceImport(id));
  if (collection === 'import' && !read) {
    check(Number(request.headers.get('content-length')) <= archiveLimit,'Túl nagy csomag.',413);
    const result = readArchive(new Uint8Array(await request.arrayBuffer()),url.searchParams.get('title') || 'Importált tudástár');
    return json(await data.beginImport(result.wiki,result.entries),201);
  }
  check(collection === 'wikis','Az oldal nem található.',404);
  if (!id) {
    if (read) return json(await data.list());
    const body = await requestJson(request);
    return json({ id:await data.create({ title:string(body.title,140),scope:string(body.scope,8000),
      level:string(body.level ?? '',500,0),locale:body.locale==='en'?'en':'hu' }) },201);
  }
  const wiki = await data.owned(id);
  if (!sub && read) return json(await data.detail(wiki));
  if (sub === 'export' && read) {
    const format = url.searchParams.get('format');
    check(['crate','html','markdown'].includes(format),'Ismeretlen exportformátum.');
    const bytes=await exportWiki(data,wiki,format);
    return new Response(bytes,{headers:{'content-type':'application/zip',
      'content-disposition':'attachment; filename="lwiki-'+format+'.zip"','cache-control':'no-store'}});
  }
  if (sub === 'graph' && read) return json(await data.graph(wiki));
  if (sub === 'sources' && read) return json(await data.sources(wiki));
  if (sub === 'articles' && child && read) {
    const detail = await data.article(wiki,child,url.searchParams.get('version'));
    return json(formatArticle(detail,await data.articleRows(wiki.id)));
  }
  check(!read,'Az oldal nem található.',404);
  const body = await requestJson(request);
  if (sub === 'plan') await data.updatePlan(wiki,body.plan,body.approve === true);
  else if (sub === 'remove') {
    check(body.confirm === true,'Erősítsd meg a törlést.');
    await data.remove(wiki);
  } else if (sub === 'jobs' && child === 'claim') return json(await data.claim(wiki,body.id?string(body.id,80):null));
  else if (sub === 'jobs' && child && action === 'complete') await data.complete(wiki,child,body);
  else if (sub === 'jobs' && child && action === 'fail') await data.fail(wiki,child,string(body.lease,80),string(body.error,1000));
  else if (sub === 'jobs' && child && action === 'retry') await data.retry(wiki,child);
  else if (sub === 'changes' && child && action === 'approve') return json(await data.approveChange(wiki,child));
  else if (sub === 'changes' && !child) return json(await data.proposeChange(wiki,string(body.question??'',1600,0),
    body.basedOn?string(body.basedOn,80):null),201);
  else if (sub === 'ask') return json(await data.ask(wiki,body.article?string(body.article,80):null,
    body.version?string(body.version,80):null,string(body.question,1600),string(body.selection??'',1600,0),body.edit===true),201);
  else if (sub === 'assess') {
    check(Number.isInteger(body.exercise)&&body.exercise>=0&&body.exercise<50,'Ismeretlen gyakorlat.');
    return json(await data.assess(wiki,string(body.article,80),string(body.version,80),body.exercise,
      string(body.answer,4000),body.assisted===true),201);
  } else if (sub === 'confidence') {
    check(['','unsure','developing','confident'].includes(body.level),'Ismeretlen önértékelési szint.');
    await data.confidence(wiki,string(body.article,80),body.level);
  } else if (sub === 'position') {
    check(['reader','practice'].includes(body.mode),'Ismeretlen folytatási mód.');
    const {index,offset,top}=body.point??{};
    check(Number.isInteger(index)&&index>=-1&&index<=10000&&Number.isFinite(offset)&&Number.isFinite(top),'Érvénytelen olvasási pozíció.');
    const now=Date.now();
    const updated=Number.isFinite(body.updated)?Math.max(now-60000,Math.min(now+5000,Math.trunc(body.updated))):now;
    await data.position(wiki,body.mode,string(body.article,80),string(body.version,80),
      {index,offset:Math.max(-100000,Math.min(100000,offset)),top:Math.max(0,Math.min(1000000,top))},updated);
  }
  else if (sub === 'articles' && child && action === 'refresh') await data.queueArticle(wiki,child);
  else if (sub === 'articles' && child && action === 'restore') await data.rollback(wiki,child,string(body.version,80));
  else if (sub === 'articles' && child && action === 'learning') await data.learning(wiki,child,body.field,body.value === true);
  else check(false,'Az oldal nem található.',404);
  return json({ ok:true });
}

export default {
  async fetch(request,env) {
    const identity = env.LWIKI_DEV_OWNER || request.headers.get('oai-authenticated-user-id');
    const url = new URL(request.url);
    try {
      if (env.LWIKI_LOCAL_DEVICE_KEY) {
        check(url.hostname === '127.0.0.1','Érvénytelen helyi LWiki-cím.',403);
      }
      if (['/api/device','/api/device-worker'].includes(url.pathname)) {
        const local = env.LWIKI_DEV_OWNER && url.hostname === '127.0.0.1';
        const service = url.pathname === '/api/device-worker';
        if (local && service) {
          check(env.LWIKI_LOCAL_DEVICE_KEY && request.headers.get('x-lwiki-local-key') === env.LWIKI_LOCAL_DEVICE_KEY,
            'Érvénytelen helyi eszközkapcsolat.',403);
        }
        return await exchange(request,url,env,identity&&!(local&&service)?await hash(identity):null,
          local ? env.LWIKI_LOCAL_SETUP_URL : undefined);
      }
      if (!identity) return json({error:'Jelentkezz be a privát tudástárhoz.'},401);
      if (url.pathname === '/style.css') return asset(css,'text/css');
      if (url.pathname === '/archive-preflight.js') return asset(__ARCHIVE_PREFLIGHT__,'text/javascript');
      if (url.pathname === '/app.js') return asset(client+'\n'+studyClient,'text/javascript');
      if (url.pathname === '/') return asset(page,'text/html');
      if (url.pathname.startsWith('/api/')) return await api(request,url,store(env,await hash(identity)));
      return json({error:'Az oldal nem található.'},404);
    } catch (error) {
      if (!error.status) console.error('lwiki.request',error.name,error.message?.slice(0,200));
      return json({error:error.status ? error.message : 'A művelet nem sikerült. Próbáld újra.'},error.status || 500);
    }
  }
};
