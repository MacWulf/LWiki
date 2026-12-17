import { createServer } from 'node:http';
import { randomBytes,timingSafeEqual } from 'node:crypto';

const sizeLimit = 350000;
const fail = (status,message) => Object.assign(new Error(message),{status});

export function deviceServer({origin,code,run,ready}) {
  const secret=Buffer.from(code);
  return createServer(async (req,res)=>{
    const send=(status,body)=>{
      res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});
      res.end(JSON.stringify(body));
    };
    if (req.headers.host !== '127.0.0.1:5532' || req.headers.origin !== origin) {
      return send(403,{error:'Ez az eredet számára nincs eszközkapcsolat.'});
    }
    res.setHeader('access-control-allow-origin',origin);
    res.setHeader('vary','Origin');
    if (!['/health','/run'].includes(req.url)) return send(404,{error:'Ismeretlen végpont.'});
    if (req.method==='OPTIONS') {
      if (req.headers['access-control-request-private-network']==='true') {
        res.setHeader('access-control-allow-private-network','true');
      }
      res.writeHead(204,{'access-control-allow-methods':'POST','access-control-allow-headers':'content-type,x-lwiki-pair'});
      return res.end();
    }
    if (req.method!=='POST' || !req.headers['content-type']?.startsWith('application/json')) {
      return send(405,{error:'Érvénytelen eszközkérés.'});
    }
    const candidate=Buffer.from(String(req.headers['x-lwiki-pair']||''));
    if (candidate.length!==secret.length || !timingSafeEqual(secret,candidate)) return send(401,{error:'Hibás vagy lejárt párosítási kód.'});
    if (!ready()) return send(503,{error:'Az adapterben még nem fejeződött be a ChatGPT-bejelentkezés.'});
    if (req.url==='/health') return send(200,{model:'gpt-6-luna'});
    try {
      const length=Number(req.headers['content-length'] || 0);
      if (length>sizeLimit) throw fail(413,'Túl nagy AI-kérés.');
      const parts=[];
      let bytes=0;
      for await (const part of req) {
        bytes+=part.length;
        if(bytes>sizeLimit) throw fail(413,'Túl nagy AI-kérés.');
        parts.push(part);
      }
      let job;
      try{job=JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{throw fail(400,'Érvénytelen AI-kérés.');}
      if (!['plan','article','ask','edit','assess','wiki_change'].includes(job?.kind) || job.model!=='gpt-6-luna' ||
          typeof job.input!=='string' || typeof job.instructions!=='string' ||
          job.schema?.type!=='object' || job.schema.additionalProperties!==false) {
        throw fail(400,'A kért művelet vagy modell nem támogatott.');
      }
      const result=await run(job);
      send(200,result);
    } catch (error) {
      send(error.status || 502,{error:error.status ? error.message : 'A Luna-hívás nem fejeződött be. Ismételd meg a feladatot.'});
    }
  });
}
export const pairing = () => randomBytes(18).toString('base64url');
