import { randomBytes, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { localWorker } from './miniflare.mjs';
import { initializeDatabase } from './local-database.mjs';
import { setupPage } from '../device/setup-page.mjs';
import { siteDevice } from '../device/sites-client.mjs';
import { inferLuna } from '../device/luna.mjs';

const profile = JSON.parse(await readFile('.wrangler/local-profile.json','utf8').catch(error=>{
  if (error.code === 'ENOENT') return '{}';
  throw error;
}));
const deviceKey = randomBytes(32).toString('base64url');
const deviceCode = randomBytes(24).toString('base64url');
let worker, origin, login, session, attempt, active, authController, OpenAI, kit, refresh;

async function send(body) {
  const response = await worker.dispatchFetch(origin+'/api/device-worker',{
    method:'POST', headers:{'content-type':'application/json','x-lwiki-device':deviceCode,'x-lwiki-local-key':deviceKey},
    body:JSON.stringify(body),
  });
  if (!response.ok) throw Error('A helyi AI-eszközkapu válaszkódja: '+response.status);
  return response.json();
}

async function infer(job) {
  if (!session?.credentials) throw Error('Az AI-eszköz nincs bejelentkezve.');
  if (session.credentials.expiresAt <= Date.now()+60000) {
    refresh ||= kit.refreshConnection(session,AbortSignal.timeout(25000),async ()=>{})
      .then(replacement=>{session=replacement;}).finally(()=>{refresh=null;});
    await refresh;
  }
  const token = session.credentials.accessToken;
  const client = new OpenAI({
    apiKey:token,baseURL:'https://api.openai.com/v1',organization:null,project:null,maxRetries:0,logLevel:'off',
    fetchOptions:{redirect:'error'},
    defaultHeaders:{authorization:'Bearer '+token,'openai-project':null,'openai-organization':null},
  });
  return inferLuna(client,job);
}

async function signOut() {
  authController?.abort();
  active?.abort();
  login = undefined;
  await Promise.allSettled([attempt,refresh]);
  active?.abort();
  const previous = session;
  session = null;
  active = null;
  if (previous?.credentials?.refreshToken) await kit.revokeConnection(previous);
}

function begin() {
  if (attempt || active) return;
  authController = new AbortController();
  const signal = AbortSignal.any([authController.signal,AbortSignal.timeout(600000)]);
  attempt = (async()=>{
    const root = resolve(process.env.LWIKI_DEVICE_DIR||'.device','devkit');
    const fromKit = name=>import(pathToFileURL(resolve(root,name)));
    kit = await fromKit('dist/oauth.js');
    ({default:OpenAI}=await fromKit('node_modules/openai/index.mjs'));
    session = await kit.authorize({appName:'LWiki',appId:'lwiki',redirectPort:0,sendHostId:true,
      openBrowser:async target=>{login=target;}},undefined,'urn:uuid:'+randomUUID(),signal);
    if (!session.scopes.includes('chatgpt.tokens.use.direct') || !session.credentials) {
      throw Error('A ChatGPT-előfizetés használata nem kapott engedélyt.');
    }
    active = new AbortController();
    void siteDevice({send,infer,signal:active.signal});
  })().catch(error=>{
    if (!signal.aborted) console.error('LWiki: '+(error.code||error.message));
  }).finally(()=>{login=undefined;attempt=null;});
}

const setup = setupPage({origin:()=>origin,begin,stop:signOut,
  state:()=>({ready:Boolean(active),login,offer:()=>send({action:'offer'})})});
try {
  await new Promise((ok,fail)=>{setup.once('error',fail);setup.listen(0,'127.0.0.1',ok);});
  worker = await localWorker({
    storage:profile.storage||'.wrangler',resource:profile.resource||'lwiki',owner:profile.owner||'local-preview',
    host:'127.0.0.1',port:Number(process.env.LWIKI_PORT||5524),
    deviceKey,setupUrl:'http://127.0.0.1:'+setup.address().port+'/connect',
  });
  await initializeDatabase(await worker.getD1Database('DB'));
  origin = (await worker.ready).origin;
  console.log('LWiki: '+origin+'/');
  if (process.argv.includes('--open-browser') && process.platform==='win32') {
    const opener = spawn('powershell.exe',['-NoProfile','-NonInteractive','-Command',
      'Start-Process -FilePath $env:LWIKI_FULL_WIKI_URL -ErrorAction Stop'],{
      stdio:'ignore',windowsHide:true,env:{...process.env,LWIKI_FULL_WIKI_URL:origin+'/'},
    });
    opener.on('error',()=>console.warn('Nyisd meg kézzel a fenti LWiki-címet.'));
    opener.on('exit',code=>{if(code!==0)console.warn('Nyisd meg kézzel a fenti LWiki-címet.');});
    opener.unref();
  }
  async function stop() {
    await signOut().catch(()=>console.warn('Az AI-hozzáférés visszavonása nem igazolható.'));
    setup.close();
    await worker.dispose();
  }
  process.once('SIGINT',()=>void stop());
  process.once('SIGTERM',()=>void stop());
} catch (error) {
  await worker?.dispose();
  setup.close();
  throw error;
}
