import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

const refreshScript=`
const activation=document.querySelector('[data-activate]');
if (activation) location.replace(activation.href);
else {
  const awaitingLogin=Boolean(document.querySelector('[data-login]'));
  const watch=setInterval(async()=>{
    try {
      const response=await fetch('/ready',{cache:'no-store'});
      const status=await response.json();
      if (status.ready || (!awaitingLogin && status.signInAvailable)) {
        clearInterval(watch);
        location.reload();
      }
    } catch {}
  },1200);
}
`;
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const shell=(heading,body)=>'<!doctype html><html lang="hu"><meta charset="utf-8">'+
  '<meta name="viewport" content="width=device-width,initial-scale=1"><title>LWiki AI-eszköz</title>'+
  '<link rel="stylesheet" href="/style.css"><main><h1>'+heading+'</h1>'+body+'</main></html>';
const css='body{margin:0;background:#f4f6fa;color:#17263a;font:16px/1.6 system-ui,sans-serif}main{max-width:34rem;margin:10vh auto;padding:1.75rem;background:white;border:1px solid #dce3ed;border-radius:12px}h1{font-size:1.6rem;line-height:1.2}a,button{display:inline-block;background:#234ba3;color:white;padding:.65rem .95rem;border-radius:8px;font:inherit;text-decoration:none;border:0;cursor:pointer}form{margin-top:1.3rem}form button{background:#edf3ff;color:#234ba3}';

export function setupPage({origin,state,stop,begin}) {
  const closeKey=randomUUID();
  const server=createServer(async (req,res)=>{
    const send=(status,html,type='text/html;charset=utf-8')=>{
      res.writeHead(status,{'content-type':type,'cache-control':'no-store','referrer-policy':'no-referrer',
        'content-security-policy':"default-src 'none'; style-src 'self'; script-src 'self'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'"});
      res.end(html);
    };
    const host='127.0.0.1:'+server.address()?.port;
    if (req.headers.host!==host) return send(403,'Érvénytelen eszközcím.');
    const local='http://'+host;
    const url=new URL(req.url,local);
    if (req.method==='POST'&&url.pathname==='/disconnect'&&req.headers.origin===local&&url.searchParams.get('key')===closeKey) {
      try {
        await stop();
        return send(200,shell('Kijelentkeztél','<p>A helyi AI-eszköz megszüntette a ChatGPT-kapcsolatot. Ez a lap bezárható.</p>'));
      } catch {
        return send(502,shell('A visszavonás nem igazolható','<p>Ellenőrizd a kapcsolódó alkalmazásokat a ChatGPT-fiókod beállításaiban.</p>'));
      }
    }
    if(req.method!=='GET') return send(405,'Ismeretlen művelet.');
    if(url.pathname==='/style.css') return send(200,css,'text/css;charset=utf-8');
    if(url.pathname==='/refresh.js') return send(200,refreshScript,'text/javascript;charset=utf-8');
    if(url.pathname==='/ready') {
      const device=state();
      return send(200,JSON.stringify({app:'lwiki-ai',ready:device.ready,signInAvailable:Boolean(device.login)}),'application/json');
    }
    if(url.pathname!=='/'&&url.pathname!=='/connect') return send(404,'Ismeretlen oldal.');
    const device=state();
    const autoConnect=url.searchParams.get('start')==='1';
    if (!device.ready) {
      if(!device.login) begin?.();
      return send(200,shell('LWiki AI-eszköz','<p>A csatlakozáshoz jelentkezz be a saját ChatGPT-fiókoddal.</p>'+
        (device.login?'<a href="'+escape(device.login)+'" target="_blank" rel="noopener noreferrer" data-login>Bejelentkezés a ChatGPT-be</a>':
          '<p role="status">A bejelentkezés előkészítése…</p>')+
        '<p>A bejelentkezés után itt jelenik meg a folytatás.</p><script src="/refresh.js" defer></script>'));
    }
    try {
      const offer=await device.offer();
      const returnTo=url.searchParams.get('return');
      const hash='#/ai-connect?'+new URLSearchParams({ticket:offer.ticket,return:returnTo?.startsWith('#/')?returnTo:(autoConnect?'#/ai-ready':'#/')});
      const href=new URL(hash,typeof origin==='function'?origin():origin).href;
      if (autoConnect) return send(200,shell('Az AI-eszköz csatlakozik',
        '<a href="'+escape(href)+'" data-activate>Csatlakozás az LWikihez</a><script src="/refresh.js" defer></script>'));
      return send(200,shell('Az AI-eszköz készen áll','<p>A kapcsolat erre a böngészőre lesz érvényes.</p>'+
        '<a href="'+escape(href)+'">Megnyitás az LWiki-ben</a>'+
        '<form method="post" action="/disconnect?key='+closeKey+'"><button>Kijelentkezés a ChatGPT-ből</button></form>'));
    } catch {
      return send(503,shell('A Sites-kapcsolat még nem elérhető','<p>Az eszköz fut. Ellenőrizd az internetkapcsolatot, majd frissítsd ezt a lapot.</p>'));
    }
  });
  return server;
}
