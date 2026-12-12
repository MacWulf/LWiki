import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile,mkdir,writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { deviceServer,pairing } from './server.mjs';
import { relay } from './relay.mjs';
import { siteDevice } from './sites-client.mjs';
import { createInterface } from 'node:readline/promises';

const origin=new URL(process.argv[2] || 'https://lwiki.cosmicgiant128.chatgpt.site');
if (origin.protocol !== 'https:' || origin.href !== origin.origin+'/' || !origin.hostname.endsWith('.chatgpt.site')) {
  throw Error('A privát ChatGPT Site pontos HTTPS-címét add meg.');
}
let siteCredential=process.env.LWIKI_SITES_ACCESS;
if (process.argv.includes('--sites-stdin')) {
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  const terminal=createInterface({input:process.stdin,terminal:false});
  const reader=terminal[Symbol.asyncIterator]();
  console.log('A privát Sites szolgáltatáskapcsolat adatára vár az eszköz.');
  siteCredential=(await reader.next()).value?.trim();
  terminal.close();
  if (process.stdin.isTTY) process.stdin.setRawMode(false);
}
const background=new AbortController();
const dir=resolve(process.env.LWIKI_DEVICE_DIR || '.device');
const local=resolve(dir,'devkit');
const imported=path=>import(pathToFileURL(resolve(local,path)));
const {authorize,revokeConnection,refreshConnection}=await imported('dist/oauth.js');
const {listModels}=await imported('dist/models.js');
const {default:OpenAI}=await imported('node_modules/openai/index.mjs');

await mkdir(dir,{recursive:true});
const hostFile=resolve(dir,'host-id.txt');
try { await writeFile(hostFile,'urn:uuid:'+randomUUID(),{flag:'wx'}); }
catch(error) { if(error.code!=='EEXIST') throw error; }
const code=pairing();
const expire=AbortSignal.timeout(600000);
let session, refresh, openai, authPage, available=false, running=0, closing;
const relayServer=siteCredential?null:relay(origin.origin);
const bridge=siteCredential?null:deviceServer({origin:origin.origin,code,ready:()=>available,run:infer});
async function stop() {
  if(closing)return closing;
  closing=(async()=>{
    available=false;
    background.abort();
    bridge?.close();
    relayServer?.close();
    authPage?.close();
    if(session?.credentials?.refreshToken) {
      try { await revokeConnection(session); }
      catch { console.warn('Az adapter bezárt. A teszt-hozzáférés visszavonása a ChatGPT-fiókban ellenőrizhető.'); }
    }
  })();
  return closing;
}
process.once('SIGINT',()=>{stop().finally(()=>process.exit());});
process.once('SIGTERM',()=>{stop().finally(()=>process.exit());});
const readHost=await readFile(hostFile,'utf8');
try {
  session=await authorize({appName:'LWiki',appId:'lwiki',redirectPort:0,sendHostId:true,
    openBrowser:async target=>{
      const safe=target.replaceAll('&','&amp;').replaceAll('"','&quot;');
      authPage=createServer((req,res)=>{
        if(req.url!=='/' || req.method!=='GET') return res.writeHead(404).end();
        res.writeHead(200,{'content-type':'text/html;charset=utf-8','referrer-policy':'no-referrer',
          'cache-control':'no-store','content-security-policy':"default-src 'none'; frame-ancestors 'none'"});
        res.end('<!doctype html><meta charset=utf-8><title>LWiki AI-eszköz</title><h1>LWiki AI-eszköz</h1><p>A helyi adapter a ChatGPT-előfizetésedhez csatlakozik.</p><a href="'+safe+'">Continue with ChatGPT</a>');
      });
      await new Promise((ok,fail)=>{authPage.once('error',fail);authPage.listen(0,'127.0.0.1',ok);});
      console.log('ChatGPT-bejelentkezés: http://127.0.0.1:'+authPage.address().port+'/');
    }
  },undefined,readHost,expire);
  authPage?.close();
  if (!session.scopes.includes('chatgpt.tokens.use.direct') || !session.credentials) throw Error('Az előfizetéses modellhasználat engedélye hiányzik.');
  const availableModels=await listModels(session.credentials.accessToken,AbortSignal.timeout(20000));
  if(!availableModels.some(entry=>entry.slug==='gpt-6-luna')) throw Error('A gpt-6-luna nem elérhető ezen a ChatGPT-fiókon.');
  if (bridge) {
    await new Promise((ok,reject)=>{bridge.once('error',reject);bridge.listen(5532,'127.0.0.1',ok);});
    await new Promise((ok,reject)=>{relayServer.once('error',reject);relayServer.listen(5533,'127.0.0.1',ok);});
  }
  available=true;
  if (siteCredential) {
    siteDevice({origin:origin.origin,credential:siteCredential,code,infer,signal:background.signal});
  }
  console.log('LWiki: '+origin.origin);
  console.log('Párosítási kód: '+code);
} catch(error) {
  console.error(error.code || error.message);
  await stop();
  process.exitCode=1;
}
async function provider() {
  if (session.credentials.expiresAt <= Date.now()+60000) {
    refresh ||= refreshConnection(session,AbortSignal.timeout(25000),async ()=>{})
      .then(replacement=>{session=replacement;openai=null;}).finally(()=>{refresh=null;});
    await refresh;
  }
  const accessToken=session.credentials.accessToken;
  openai ||= new OpenAI({apiKey:accessToken,baseURL:'https://api.openai.com/v1',organization:null,project:null,
    maxRetries:0,logLevel:'off',fetchOptions:{redirect:'error'},
    defaultHeaders:{authorization:'Bearer '+accessToken,'openai-project':null,'openai-organization':null}});
  return openai;
}
async function infer(job) {
  if (running>=8) throw Object.assign(Error('Túl sok párhuzamos AI-kérés.'),{status:429});
  running++;
  try {
    const client=await provider();
    const response=await client.responses.create({ model:'gpt-6-luna',stream:true,store:false,
      input:[{ role:'user',content:job.input }],instructions:job.instructions,
      text:{format:{type:'json_schema',name:'lwiki_'+job.kind,strict:true,schema:job.schema}},
      ...(job.research?{tools:[{type:'web_search'}],tool_choice:{type:'web_search'}}:{}) },
    {signal:AbortSignal.timeout(145000)});
    let completed, searched=false, text='';
    const citations=new Set();
    for await(const event of response){
      if(event.type==='response.output_text.delta') text+=event.delta;
      if(text.length>500000) throw Error('Oversized model response.');
      if(event.type==='response.web_search_call.completed') searched=true;
      if(event.type==='response.output_text.annotation.added'&&event.annotation?.type==='url_citation') citations.add(event.annotation.url);
      if(['error','response.failed','response.incomplete'].includes(event.type)) throw Error('Model stream failed.');
      if(event.type==='response.completed'){completed=event.response;break;}
    }
    if(!completed) throw Error('Missing completion.');
    for(const item of completed.output??[]){
      if(item.type==='web_search_call'&&item.status==='completed') searched=true;
      if(item.type!=='message') continue;
      for(const part of item.content??[]) for(const annotation of part.annotations??[]) {
        if(annotation.type==='url_citation')citations.add(annotation.url);
      }
    }
    if(job.research&&!searched) throw Error('Missing web search.');
    const result=JSON.parse(text);
    if(job.research && Array.isArray(result.sources)) {
      if(!result.sources.length) result.sources=[...citations].slice(0,8).map(url=>({title:new URL(url).hostname,url}));
    }
    console.log(JSON.stringify({ kind:job.kind,status:'completed',model:completed.model,
      research:searched, citations:citations.size, usage:completed.usage }));
    return {model:'gpt-6-luna',response:result,citations:[...citations]};
  } catch(error) {
    if(error.status===429) throw Object.assign(Error('A ChatGPT-keret pillanatnyilag korlátozza a kéréseket.'),{status:429});
    if(error.status===401||error.code==='invalid_grant') {
      available=false;
      throw Object.assign(Error('A ChatGPT-hozzáférés lejárt. Indítsd újra az adaptert.'),{status:401});
    }
    throw error;
  } finally { running--; }
}
