import { marked } from 'marked';
import { parseDocument, DomUtils } from 'htmlparser2';

export const escape = (value) => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const tags = new Set('p h2 h3 h4 h5 h6 ul ol li pre code strong em b i blockquote table thead tbody tr th td hr br dl dt dd sup sub a figure figcaption'.split(' '));
const drop = new Set(['script','style','iframe','object','form','template','svg','math','head','noscript']);
const voids = new Set(['hr','br']);

export function safeUrl(value) {
  if (typeof value !== 'string' || value.length > 2000) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

export function sanitize(html, link = safeUrl) {
  function render(node) {
    if (node.type === 'text') return escape(node.data);
    if (!node.name || drop.has(node.name)) return '';
    const children = (node.children ?? []).map(render).join('');
    const tag = node.name === 'h1' ? 'h2' : node.name;
    if (!tags.has(tag)) return children;
    if (voids.has(tag)) return '<' + tag + '>';
    let attributes = '';
    if (tag === 'a') {
      const href = link(node.attribs.href);
      if (!href) return children;
      attributes = ' href="' + escape(href) + '" rel="noopener noreferrer"';
    }
    const label = /^h[2-6]$/.test(tag) ? node.attribs.id : null;
    if (label && /^[a-zA-Z0-9_.-]{1,120}$/.test(label)) attributes = ' id="' + label + '"';
    return '<' + tag + attributes + '>' + children + '</' + tag + '>';
  }
  return parseDocument(html).children.map(render).join('');
}

export const markdown = (body,link) => sanitize(marked.parse(body),link);
export const plainText = (html) => DomUtils.textContent(parseDocument(html).children);
export const json = (content, status = 200) =>
  Response.json(content, { status, headers: { 'cache-control': 'no-store' } });
export const httpError = (status, message) => Object.assign(new Error(message), { status });
export const check = (condition, message, status = 400) => {
  if (!condition) throw httpError(status, message);
};
export const string = (value, max, min = 1) => {
  check(typeof value === 'string' && value.trim().length >= min && value.length <= max,
    'Hiányzó vagy túl hosszú szöveg.');
  return value.trim();
};

export async function hash(string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(string));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
