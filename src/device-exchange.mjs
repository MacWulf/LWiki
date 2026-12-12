import { check, hash, json } from './content.mjs';

const activeSeconds=12;
const maxJobSeconds=185;
const keyPattern=/^[A-Za-z0-9_-]{24,96}$/;
const now=()=>Math.floor(Date.now()/1000);
const requiredKey=value=>{
  check(typeof value==='string' && keyPattern.test(value),'Érvénytelen AI-eszközkód.');
  return value;
};

export async function exchange(request, url, env, owner) {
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
  const device=await hash(requiredKey(worker?request.headers.get('x-lwiki-device'):input.code));
  const db=env.DB;
  const stmt=(sql,...args)=>db.prepare(sql).bind(...args);
  const t=now();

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
  if (input.action==='health') {
    const row=await stmt('UPDATE ai_device SET owner=? WHERE id=? AND seen>=? AND (owner IS NULL OR owner=?) RETURNING seen',
      owner,device,t-activeSeconds,owner).first();
    check(row,'Az AI-eszköz még nem kapcsolódott a Sites-hoz.',409);
    return json({model:'gpt-6-luna'});
  }
  const link=await stmt('SELECT seen FROM ai_device WHERE id=? AND owner=?',device,owner).first();
  check(link,'Az AI-eszköz nincs csatlakoztatva ehhez a fiókhoz.',403);
  if (input.action==='send') {
    check(link.seen>=t-activeSeconds,'Az AI-eszköz leállt. Indítsd újra, majd csatlakoztasd a panelen.',409);
    const task=input.body;
    check(task&&task.model==='gpt-6-luna'&&['plan','article','ask','edit','assess'].includes(task.kind)&&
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
