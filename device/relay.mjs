import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const relayOrigin='http://127.0.0.1:5533';
const maxBody=360000;

export function relay(siteOrigin) {
  const script=`
    const site = ${JSON.stringify(siteOrigin)};
    const peer=window.parent===window?window.opener:window.parent;
    const label=document.querySelector('[role=status]');
    if (!peer) label.textContent='Nyisd ezt az ablakot az LWiki · AI-eszköz csatlakoztatása gombbal.';
    window.addEventListener('message',async event=>{
      if(!peer || event.source!==peer || event.origin!==site) return;
      const {id,path,code,body}=event.data||{};
      if(typeof id!=='string' || typeof code!=='string' || !['/health','/run'].includes(path))return;
      try{
        const response=await fetch(path,{method:'POST',
          headers:{'content-type':'application/json','x-lwiki-pair':code},
          body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(155000)});
        const result=await response.json();
        if(response.ok) label.textContent='Az AI-eszköz csatlakoztatva van.';
        else label.textContent='Az LWiki kérése nem teljesült.';
        peer.postMessage({id,ok:response.ok,result},site);
      }catch{peer.postMessage({id,ok:false,result:{error:'A helyi AI-eszköz nem válaszolt.'}},site);}
    });
    if(peer)peer.postMessage({ready:true},site);
  `;
  return createServer(async (req,res)=>{
    const send=(code,body,type='application/json')=>{
      res.writeHead(code,{'content-type':type+'; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer',
        'content-security-policy':"default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors "+siteOrigin});
      res.end(body);
    };
    if(req.headers.host!=='127.0.0.1:5533')return send(403,'{}');
    if(req.method==='GET' && req.url==='/') return send(200,
      '<!doctype html><meta charset=utf-8><title>LWiki AI-eszköz</title><h1>LWiki AI-eszköz</h1><p role="status">Kapcsolódás az LWikihez…</p><p>A kapcsolat állapota az LWiki felületén látható.</p><script src="/relay.js" defer></script>','text/html');
    if(req.method==='GET' && req.url==='/relay.js')return send(200,script,'text/javascript');
    if(req.method!=='POST' || req.headers.origin!==relayOrigin || !['/health','/run'].includes(req.url))return send(403,'{}');
    try{
      const data=[];let size=0;
      for await(const part of req){
        size+=part.length;
        if(size>maxBody)return send(413,JSON.stringify({error:'Túl nagy helyi kérés.'}));
        data.push(part);
      }
      const result=await fetch('http://127.0.0.1:5532'+req.url,{method:'POST',redirect:'error',
        headers:{origin:siteOrigin,'content-type':'application/json','x-lwiki-pair':String(req.headers['x-lwiki-pair']||'')},
        body:Buffer.concat(data),signal:AbortSignal.timeout(153000)});
      send(result.status,await result.text());
    }catch{send(502,JSON.stringify({error:'A helyi Luna-adapter nem válaszolt.'}));}
  });
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const site=new URL(process.argv[2]||'https://lwiki.cosmicgiant128.chatgpt.site');
  if(site.protocol!=='https:' || !site.hostname.endsWith('.chatgpt.site'))throw Error('Érvénytelen Sites-cím.');
  relay(site.origin).listen(5533,'127.0.0.1',()=>console.log('LWiki: '+relayOrigin));
}
