import { check, hash, json } from './content.mjs';

const activeSeconds=12;
const maxJobSeconds=185;
const activateSeconds=180;
const browserSeconds=2592000;
const cookieName='__Host-lwiki-ai';
const makeSecret=()=>crypto.randomUUID()+crypto.randomUUID();
const cookieValue=request=>request.headers.get('cookie')?.split(';').map(part=>part.trim())
  .find(part=>part.startsWith(cookieName+'='))?.slice(cookieName.length+1);
const withCookie=(body,code,maxAge)=>{
  const response=json(body);
  response.headers.append('Set-Cookie',cookieName+'='+code+'; Path=/; Max-Age='+maxAge+'; Secure; HttpOnly; SameSite=Lax');
  return response;
};
const keyPattern=/^[A-Za-z0-9_-]{24,96}$/;
const now=()=>Math.floor(Date.now()/1000);
const requiredKey=value=>{
  check(typeof value==='string' && keyPattern.test(value),'Érvénytelen AI-eszközkód.');
  return value;
};

export async function exchange(request, url, env, owner, setupUrl) {
  const worker=url.pathname==='/api/device-worker';
  check(request.method==='POST','Nem támogatott AI-eszköz művelet.',405);
  if (!worker) {
    check(owner,'Jelentkezz be a privát tudástárhoz.',401);
    check(request.headers.get('origin')===url.origin,'A kérés eredete érvénytelen.',403);
  } else {
    check(!owner,'Ehhez az úthoz szolgáltatáskapcsolat szükséges.',403);
  }
  const raw=await request.text();
  check(raw.length<=600000,'Túl nagy AI-eszköz kérés.',413);
  let input;
  try {input=JSON.parse(raw);} catch {check(false,'Érvénytelen JSON-kérés.');}
  check(input&&typeof input==='object','Érvénytelen AI-eszköz kérés.');
  let device=worker?await hash(requiredKey(request.headers.get('x-lwiki-device'))):null;
  const db=env.DB;
  const stmt=(sql,...args)=>db.prepare(sql).bind(...args);
  const t=now();

  if (worker&&input.action==='setup') {
    await db.batch([
      stmt('INSERT OR IGNORE INTO ai_device (id,seen) VALUES (?,0)',device),
      stmt('INSERT INTO ai_setup_state (device,seen) VALUES (?,?) ON CONFLICT(device) DO UPDATE SET seen=excluded.seen',device,t)
    ]);
    return json({ok:true});
  }
  if (worker&&input.action==='offer') {
    const ticket=makeSecret();
    await db.batch([
      stmt('INSERT INTO ai_device (id,seen) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET seen=excluded.seen',device,t),
      stmt('DELETE FROM ai_activation WHERE expires<?',t),
      stmt('INSERT INTO ai_activation (id,device,expires) VALUES (?,?,?)',await hash(ticket),device,t+activateSeconds)
    ]);
    return json({ticket});
  }
  if (worker&&input.action==='claim') {
    await db.batch([
      stmt('INSERT INTO ai_device (id,seen) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET seen=excluded.seen',device,t),
      stmt('DELETE FROM ai_exchange WHERE device=? AND expires<?',device,t)
    ]);
    const result=await stmt(
      "UPDATE ai_exchange SET state='running' WHERE id=(SELECT id FROM ai_exchange WHERE device=? AND state='queued' AND expires>=? ORDER BY rowid LIMIT 1) RETURNING id,body",
      device,t).first();
    return json(result?{id:result.id,body:JSON.parse(result.body)}:null);
  }
  if (worker&&input.action==='finish') {
    check(typeof input.id==='string' && input.id.length<=80,'Ismeretlen AI-eszköz feladat.');
    const status=typeof input.error==='string'?'failed':'done';
    const result=status==='failed'?{error:input.error.slice(0,1000)}:input.result;
    check(result&&typeof result==='object','Hiányzik az AI-eszköz eredménye.');
    const saved=await stmt("UPDATE ai_exchange SET state=?,result=?,body=NULL WHERE id=? AND device=? AND state='running' AND expires>=?",
      status,JSON.stringify(result),input.id,device,t).run();
    check(saved.meta.changes,'Az AI-eszköz feladat már lezárult vagy lejárt.',409);
    return json({ok:true});
  }
  check(!worker,'Ismeretlen AI-eszköz művelet.',404);
  if (input.action==='activate') {
    const ticket=await hash(requiredKey(input.ticket));
    const code=makeSecret();
    const browser=await hash(code);
    const [claimed]=await db.batch([
      stmt('UPDATE ai_activation SET browser=? WHERE id=? AND browser IS NULL AND expires>=? AND EXISTS '+
        '(SELECT 1 FROM ai_device WHERE ai_device.id=ai_activation.device AND seen>=? AND (owner IS NULL OR owner=?))',
        browser,ticket,t,t-activeSeconds,owner),
      stmt('UPDATE ai_device SET owner=? WHERE id=(SELECT device FROM ai_activation WHERE id=? AND browser=?)',
        owner,ticket,browser),
      stmt('INSERT INTO ai_browser (id,owner,device,expires) SELECT ?,?,device,? FROM ai_activation WHERE id=? AND browser=?',
        browser,owner,t+browserSeconds,ticket,browser)
    ]);
    check(claimed.meta.changes,'A csatlakozási link lejárt, vagy másik fiókhoz tartozik. Nyisd meg újra az AI-eszközből.',409);
    return withCookie({connected:true,online:true,setupAvailable:true},code,browserSeconds);
  }
  const cookie=cookieValue(request);
  const browser=keyPattern.test(cookie??'')?await hash(cookie):null;
  const link=browser?await stmt(
    'SELECT d.id,d.seen FROM ai_browser b JOIN ai_device d ON d.id=b.device AND d.owner=b.owner WHERE b.id=? AND b.owner=? AND b.expires>=?',
    browser,owner,t).first():null;
  if (input.action==='status') {
    const setup=link?await stmt('SELECT 1 FROM ai_setup_state WHERE device=? AND seen>=?',link.id,t-activeSeconds).first():
      await stmt('SELECT 1 FROM ai_device d LEFT JOIN ai_setup_state s ON s.device=d.id '+
        'WHERE (d.owner IS NULL OR d.owner=?) AND (d.seen>=? OR s.seen>=?) LIMIT 1',owner,t-activeSeconds,t-activeSeconds).first();
    return json({connected:Boolean(link),online:Boolean(link&&link.seen>=t-activeSeconds),setupAvailable:Boolean(setup),
      ...(setupUrl ? { setupUrl } : {})});
  }
  if (input.action==='disconnect') {
    if (browser) await stmt('DELETE FROM ai_browser WHERE id=? AND owner=?',browser,owner).run();
    return withCookie({connected:false,online:false,setupAvailable:false},'',0);
  }
  check(link,'Az AI-eszköz nincs csatlakoztatva ehhez a böngészőhöz.',403);
  device=link.id;
  if (input.action==='send') {
    check(link.seen>=t-activeSeconds,'A már csatlakoztatott AI-eszköz leállt. Indítsd újra.',409);
    const task=input.body;
    check(task&&task.model==='gpt-6-luna'&&['plan','article','ask','edit','assess','wiki_change'].includes(task.kind)&&
      typeof task.input==='string'&&typeof task.instructions==='string'&&task.schema?.type==='object',
      'Érvénytelen AI-eszköz feladat.');
    const id=crypto.randomUUID();
    await stmt('INSERT INTO ai_exchange (id,device,body,expires) VALUES (?,?,?,?)',id,device,JSON.stringify(task),t+maxJobSeconds).run();
    return json({id},201);
  }
  if (input.action==='result') {
    check(typeof input.id==='string'&&input.id.length<=80,'Ismeretlen AI-eszköz feladat.');
    const row=await stmt('SELECT state,result FROM ai_exchange WHERE id=? AND device=? AND expires>=?',input.id,device,t).first();
    check(row,'Az AI-eszköz feladat elévült.',409);
    return json({state:row.state,result:row.result?JSON.parse(row.result):null});
  }
  return json({error:'Ismeretlen AI-eszköz művelet.'},404);
}
