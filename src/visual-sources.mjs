import { plainText, safeUrl } from './content.mjs';

export const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0/';
export const MAX_IMAGE_BYTES = 350000;
export const bounded = (value, limit) => typeof value === 'string' ? value.trim().slice(0, limit) : '';
export const base64 = bytes => btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
const MIN_WIDTH = 400;
const MIN_HEIGHT = 100;
const MAX_PIXELS = 12000000;
const userAgent = 'LWiki/1.0 (https://github.com/MacWulf/LWiki)';

export function licenseUrl(value) {
  const canonical = String(value ?? '').trim().replace(/^http:/, 'https:')
    .replace(/(creativecommons\.org\/(?:licenses\/[^/]+|publicdomain\/zero)\/[0-9.]+)$/, '$1/');
  const url = safeUrl(canonical);
  return /^https:\/\/creativecommons\.org\/(?:licenses\/by(?:-sa)?\/(?:2\.0|2\.5|3\.0|4\.0)\/|publicdomain\/zero\/1\.0\/)(?:legalcode)?$/.test(url ?? '') ? url : null;
}

const crcTable = Uint32Array.from({length:256},(_,byte)=>{
  let state=byte;
  for(let bit=0;bit<8;bit++)state=(state>>>1)^((state&1)?0xedb88320:0);
  return state;
});
function pngCrc(bytes,start,end){
  let state=0xffffffff;
  for(let i=start;i<end;i++)state=(state>>>8)^crcTable[(state^bytes.charCodeAt(i))&255];
  return (state^0xffffffff)>>>0;
}

function pngSize(bytes) {
  if (bytes.length < 45 || bytes.slice(0, 8) !== '\x89PNG\r\n\x1a\n') return null;
  const uint32 = offset => ((bytes.charCodeAt(offset) * 256 + bytes.charCodeAt(offset + 1)) * 256
    + bytes.charCodeAt(offset + 2)) * 256 + bytes.charCodeAt(offset + 3);
  if (uint32(8) !== 13 || bytes.slice(12, 16) !== 'IHDR' || pngCrc(bytes,12,29)!==uint32(29)) return null;
  let hasPixels = false;
  for (let offset = 33; offset + 12 <= bytes.length;) {
    const size = uint32(offset);
    const kind = bytes.slice(offset + 4, offset + 8);
    const end=offset+size+8;
    if (end+4 > bytes.length || pngCrc(bytes,offset+4,end)!==uint32(end)) return null;
    offset=end+4;
    if (kind === 'IDAT' && size) hasPixels = true;
    if (kind === 'IEND') return !size && hasPixels && offset === bytes.length
      ? [uint32(16), uint32(20)] : null;
  }
  return null;
}

function jpegSize(bytes) {
  if (!bytes.startsWith('\xff\xd8\xff') || !bytes.endsWith('\xff\xd9')) return null;
  const uint16 = i => bytes.charCodeAt(i) * 256 + bytes.charCodeAt(i + 1);
  let frame;
  for (let i = 2; i + 4 < bytes.length;) {
    if (bytes.charCodeAt(i++) !== 255) return null;
    while (bytes.charCodeAt(i) === 255) i++;
    const marker = bytes.charCodeAt(i++);
    const size = uint16(i);
    if (size < 2 || i + size >= bytes.length - 2) return null;
    if ([0xc0, 0xc1, 0xc2].includes(marker) && size >= 8) frame = [uint16(i+5), uint16(i+3)];
    if (marker === 0xda) return frame ?? null;
    i += size;
  }
  return null;
}

export function rasterSize(payload, mime, display=true) {
  if (typeof payload !== 'string' || payload.length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4) return null;
  try {
    const bytes = atob(payload);
    if (bytes.length > MAX_IMAGE_BYTES) return null;
    const size = mime === 'image/png' ? pngSize(bytes) : mime === 'image/jpeg' ? jpegSize(bytes) : null;
    if (!size) return null;
    const [width, height] = size;
    return width >= (display?MIN_WIDTH:1) && height >= (display?MIN_HEIGHT:1) && width * height <= MAX_PIXELS ? {width, height} : null;
  } catch { return null; }
}

export function commonsName(value) {
  try {
    const url = new URL(safeUrl(value) ?? '');
    if (url.origin !== 'https://commons.wikimedia.org' || !url.pathname.startsWith('/wiki/File:')) return '';
    return decodeURIComponent(url.pathname.slice(6)).replace(/_/g, ' ');
  } catch { return ''; }
}

function metId(value) {
  try {
    const url = new URL(safeUrl(value) ?? '');
    return url.origin === 'https://www.metmuseum.org' ? /^\/art\/collection\/search\/(\d{1,9})\/?$/.exec(url.pathname)?.[1] : null;
  } catch { return null; }
}

const commonsSource = title => 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(title).replace('%3A', ':');
const metSource = id => 'https://www.metmuseum.org/art/collection/search/' + id;

async function readBounded(response, max) {
  if (!response.ok || Number(response.headers.get('content-length')) > max || !response.body) throw Error('download');
  const reader = response.body.getReader(), chunks = [];
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.length;
      if (size > max) throw Error('size');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return bytes;
}

function get(fetcher, url) {
  return fetcher(url, {redirect:'manual', headers:{'User-Agent':userAgent}, signal:AbortSignal.timeout(6000)});
}

async function metadata(fetcher, url) {
  return JSON.parse(new TextDecoder().decode(await readBounded(await get(fetcher,url),250000)));
}

async function download(fetcher, url) {
  const response = await get(fetcher, url);
  const mime = response.headers.get('content-type')?.split(';')[0];
  if (!['image/png','image/jpeg'].includes(mime)) return null;
  const payload = base64(await readBounded(response, MAX_IMAGE_BYTES));
  return rasterSize(payload,mime) ? {mime,payload} : null;
}

const normalized = value => String(value ?? '').normalize('NFKD').toLowerCase()
  .replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const includesTerm = (text, term) => (' '+normalized(text)+' ').includes(' '+normalized(term)+' ');
export function matchesSection(request, section) {
  return request.subject.length >= 3 && section && includesTerm(section.heading+' '+section.body,request.subject);
}
function relevant(subject, ...terms) {
  return subject.length >= 3 && terms.some(term => includesTerm(term,subject));
}

export async function commonsAsset(title, fetcher=fetch, subject='') {
  const url = new URL('https://commons.wikimedia.org/w/api.php');
  url.search = new URLSearchParams({action:'query',format:'json',formatversion:'2',titles:title,
    prop:'imageinfo',iiprop:'url|mime|size|extmetadata|thumbmime',iiurlwidth:'960'});
  const data = await metadata(fetcher,url.href);
  const page = data.query?.pages?.[0], info = page?.imageinfo?.[0], fields = info?.extmetadata;
  if (!fields || page.title?.replace(/_/g,' ') !== title) return null;
  const license = licenseUrl(fields.LicenseUrl?.value);
  const author = bounded(plainText(fields.Artist?.value || ''),300);
  const description = bounded(plainText(fields.ImageDescription?.value || ''),2000);
  if (!license || !author || fields.Restrictions?.value || !info.thumburl ||
      (subject && !relevant(subject,title,description))) return null;
  const image = new URL(info.thumburl);
  const acceptedHost=image.origin==='https://upload.wikimedia.org' ||
    (image.origin==='https://thumb.wikimedia.org'&&image.pathname.startsWith('/wikipedia/commons/thumb/'));
  if (!acceptedHost || image.username || image.password || !image.pathname.startsWith('/wikipedia/commons/')) return null;
  const raster = await download(fetcher,image.href);
  return raster && {origin:'external',provider:'commons',title,author,license,source:commonsSource(title),
    modification:image.pathname.includes('/thumb/')?'resized':'none',...raster};
}

export async function metAsset(id, fetcher=fetch, subject='') {
  if (!/^\d{1,9}$/.test(id)) return null;
  const data = await metadata(fetcher,'https://collectionapi.metmuseum.org/public/collection/v1/objects/'+id);
  const title = bounded(data.title,250), author = bounded(data.artistDisplayName,300);
  if (String(data.objectID) !== id || data.isPublicDomain !== true || !title || !author ||
      metId(data.objectURL) !== id || !data.primaryImageSmall ||
      (subject && !relevant(subject,title, ...(data.tags ?? []).map(tag=>tag.term)))) return null;
  const image = new URL(data.primaryImageSmall);
  if (image.origin !== 'https://images.metmuseum.org' || image.username || image.password ||
      !image.pathname.startsWith('/CRDImages/')) return null;
  const raster = await download(fetcher,image.href);
  return raster && {origin:'external',provider:'met',title,author,license:CC0,source:metSource(id),
    modification:'resized',...raster};
}

async function commonsSearch(subject,fetcher) {
  const url=new URL('https://commons.wikimedia.org/w/api.php');
  url.search=new URLSearchParams({action:'query',list:'search',srnamespace:'6',srlimit:'2',
    srsearch:'"'+normalized(subject)+'"',format:'json',formatversion:'2'});
  const data=await metadata(fetcher,url.href);
  return (data.query?.search??[]).map(hit=>bounded(hit.title,250)).filter(title=>title.startsWith('File:')).slice(0,2);
}

async function metSearch(subject,fetcher) {
  const url=new URL('https://collectionapi.metmuseum.org/public/collection/v1.1/search');
  url.search=new URLSearchParams({q:subject,title:'true',hasImages:'true',limit:'2'});
  const data=await metadata(fetcher,url.href);
  return (data.objectIDs??[]).slice(0,2).map(String);
}

export const sourceAdapters = [
  {id:'commons',identify:commonsName,acquire:commonsAsset,search:commonsSearch},
  {id:'met',identify:metId,acquire:metAsset,search:metSearch}
];

export function externalAsset(raw) {
  const license = licenseUrl(raw?.license), author = bounded(raw?.author,300), title = bounded(raw?.title,250);
  if (!license || !author || !title || !rasterSize(raw.payload,raw.mime,Boolean(raw.provider))) return null;
  const provider = raw.provider ?? 'commons';
  const source = provider === 'commons' && commonsName(raw.source) === title ? commonsSource(title)
    : provider === 'met' && metId(raw.source) && license === CC0 ? metSource(metId(raw.source)) : null;
  if (!source) return null;
  return {origin:'external',...(raw.provider ? {provider} : {}),title,author,license,source,
    ...(raw.modification ? {modification:raw.modification === 'none' ? 'none' : 'resized'} : {}),
    mime:raw.mime,payload:raw.payload};
}
