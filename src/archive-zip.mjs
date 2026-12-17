import { unzipSync } from 'fflate';
import { check } from './content.mjs';

export const archiveLimit=24*1024*1024;
export const isDocumentPage=name=>/\.(html?|md)$/i.test(name)&&!/(^|\/)index\.html?$/i.test(name);

export function requireDocumentPages(count) {
  check(count>0 && count<=250,'A csomagban 1-250 HTML- vagy Markdown-oldal szükséges.');
}

export function readZip(bytes, include) {
  check(bytes.length && bytes.length<=archiveLimit,'Az importcsomag túl nagy vagy üres.',413);
  let total=0;
  try {
    return unzipSync(bytes,{filter({name,originalSize}) {
      check(!/(^\/|\\|(^|\/)\.\.(\/|$))/.test(name),'Tiltott fájlútvonal az importcsomagban.');
      total+=originalSize;
      check(total<=archiveLimit,'Az importcsomag kibontva túl nagy.',413);
      return include(name);
    }});
  } catch(error) {
    if (error.status) throw error;
    check(false,'A fájl nem olvasható ZIP-csomag.');
  }
}

export function inspectZip(bytes) {
  let manifest=false;
  const pages=new Set();
  readZip(bytes,name=>{
    if (name==='lwiki.json') manifest=true;
    if (isDocumentPage(name)) pages.add(name);
    return false;
  });
  if (!manifest) requireDocumentPages(pages.size);
}
