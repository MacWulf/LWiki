import { setTimeout as wait } from 'node:timers/promises';

export function siteRequest({origin,credential,code,signal}) {
  const endpoint=new URL('/api/device-worker',origin);
  const headers={'content-type':'application/json','OAI-Sites-Authorization':'Bearer '+credential,'x-lwiki-device':code};
  return async body=>{
    const response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(body),redirect:'error',
      signal:AbortSignal.any([signal,AbortSignal.timeout(10000)])});
    if (!response.ok) throw Object.assign(Error('A Sites AI-eszközkapu válaszkódja: '+response.status),{status:response.status});
    return response.json();
  };
}

export async function siteDevice({send,infer,signal}) {
  const active=new Set();
  let first=true;
  let previousError='';
  while (!signal.aborted) {
    try {
      if (active.size<3) {
        const job=await send({action:'claim'});
        if (first) {console.log('A Sites háttérkapcsolat elérhető.');first=false;}
        previousError='';
        if (job) {
          const task=(async()=>{
            let outcome;
            try {outcome={result:await infer(job.body)};}
            catch(error) {outcome={error:error.message};}
            await send({action:'finish',id:job.id,...outcome});
          })();
          active.add(task);
          task.catch(error=>{if (!signal.aborted) console.warn(error.message);}).finally(()=>active.delete(task));
        }
      }
    } catch(error) {
      if (!signal.aborted&&previousError!==error.message) console.warn(error.message);
      previousError=error.message;
    }
    await wait(1800,undefined,{signal}).catch(()=>{});
  }
}
