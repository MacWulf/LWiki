import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile,mkdir,writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { pairing } from './server.mjs';
import { setupPage } from './setup-page.mjs';
import { siteDevice,siteRequest } from './sites-client.mjs';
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
if (!siteCredential) throw Error('A privát Sites szolgáltatáskapcsolatát még be kell állítani az eszközön.');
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
const keyFile=resolve(dir,'site-device-key.txt');
try { await writeFile(keyFile,pairing(),{flag:'wx',mode:0o600}); }
catch(error) { if(error.code!=='EEXIST') throw error; }
const code=(await readFile(keyFile,'utf8')).trim();
const send=siteRequest({origin:origin.origin,credential:siteCredential,code,signal:background.signal});
const expire=AbortSignal.timeout(600000);
let session, refresh, openai, authLink, available=false, running=0, closing, setupTimer;
function reportSetup() {
  send({action:'setup'}).catch(error=>{if(!background.signal.aborted) console.warn(error.message);});
}
const setup=setupPage({origin:origin.origin,state:()=>({ready:available,login:authLink,offer:()=>send({action:'offer'})}),stop});
async function stop() {
  if(closing)return closing;
  closing=(async()=>{
    available=false;
    clearInterval(setupTimer);
    background.abort();
    if(session?.credentials?.refreshToken) {
      await revokeConnection(session);
      console.log('A ChatGPT-hozzáférés visszavonva.');
    }
    setup.close();
  })();
  return closing;
}
function shutdown() {
  stop().then(()=>process.exit()).catch(()=>{
    console.warn('A helyi eszköz leállt. A ChatGPT-fiókban végzett visszavonás nem igazolható.');
    process.exitCode=1;
    setup.close();
  });
}
process.once('SIGINT',shutdown);
process.once('SIGTERM',shutdown);
const readHost=await readFile(hostFile,'utf8');
try {
  await new Promise((ok,fail)=>{setup.once('error',fail);setup.listen(5533,'127.0.0.1',ok);});
  console.log('AI-eszköz beállítása: http://127.0.0.1:5533/connect');
  reportSetup();
  setupTimer=setInterval(reportSetup,4000);
  session=await authorize({appName:'LWiki',appId:'lwiki',redirectPort:0,sendHostId:true,
    openBrowser:async target=>{authLink=target;}
  },undefined,readHost,expire);
  authLink=null;
  if (!session.scopes.includes('chatgpt.tokens.use.direct') || !session.credentials) throw Error('Az előfizetéses modellhasználat engedélye hiányzik.');
  const availableModels=await listModels(session.credentials.accessToken,AbortSignal.timeout(20000));
  if(!availableModels.some(entry=>entry.slug==='gpt-6-luna')) throw Error('A gpt-6-luna nem elérhető ezen a ChatGPT-fiókon.');
  available=true;
  siteDevice({send,infer,signal:background.signal});
} catch(error) {
  console.error(error.code || error.message);
  await stop().catch(()=>{console.warn('A ChatGPT-hozzáférés visszavonása nem igazolható.');setup.close();});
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
