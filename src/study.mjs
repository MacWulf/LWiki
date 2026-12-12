import { parseDocument, DomUtils } from 'htmlparser2';
import { safeUrl, sanitize } from './content.mjs';

const heading = node => /^h[2-6]$/.test(node.name ?? '');
const key = value => String(value ?? '').normalize('NFC').trim().toLocaleLowerCase('hu');

function confluencePage(value) {
  const safe = safeUrl(value);
  if (!safe) return null;
  const url = new URL(safe);
  const page = url.pathname.match(/\/pages\/(\d+)(?:\/|$)/)?.[1];
  return page ? url.hostname+'/'+page : null;
}

function sourceSections(html) {
  const sections=[];
  let section=null;
  function collect(node) {
    if (heading(node)) {
      section={name:key(DomUtils.textContent(node)),nodes:[]};
      sections.push(section);
    } else if (node.type==='tag' && node.children.some(child=>heading(child) || DomUtils.findOne(heading,child.children??[]))) {
      node.children.forEach(collect);
    } else if (section) section.nodes.push(node);
  }
  parseDocument(html).children.forEach(collect);
  return sections;
}

export function conceptLinks(articles, documents) {
  const ids=new Set(articles.filter(a=>a.head).map(a=>a.id));
  const prereqs=new Map([...ids].map(id=>[id,new Set()]));
  const edges=[];
  const related=new Map();
  function add(from,to,type) {
    if (from===to || !ids.has(from) || !ids.has(to)) return;
    if (type==='reference') {
      related.set(from+'|'+to,{from,to,type});
      return;
    }
    const dependencies=prereqs.get(to);
    if (dependencies.has(from)) return;
    const visited=new Set();
    function reaches(id) {
      if (id===to) return true;
      if (visited.has(id)) return false;
      visited.add(id);
      return [...prereqs.get(id)].some(reaches);
    }
    if (reaches(from)) return add(to,from,'reference');
    dependencies.add(from);
    edges.push({from,to,type});
  }
  for (const article of articles) for (const dependency of JSON.parse(article.requires)) {
    add(dependency,article.id,'prerequisite');
  }
  const sources=new Map();
  for (const entry of documents) {
    const content=entry.revisions.at(-1)?.content;
    for (const source of content?.sources??[]) {
      const page=confluencePage(source.url);
      if (page && key(source.title).startsWith('eredeti confluence')) sources.set(page,entry.id);
    }
  }
  for (const entry of documents) {
    const html=entry.revisions.at(-1)?.content?.html;
    if (!html) continue;
    const sections=sourceSections(html).filter(section=>/^előfeltételek?$|^prerequisites?$/.test(section.name));
    for (const section of sections) for (const node of DomUtils.findAll(element=>element.name==='a',section.nodes)) {
      add(sources.get(confluencePage(node.attribs.href)),entry.id,'prerequisite');
    }
    for (const node of DomUtils.findAll(element=>element.name==='a',parseDocument(html).children)) {
      const to=sources.get(confluencePage(node.attribs.href));
      if (to && !prereqs.get(entry.id)?.has(to)) add(entry.id,to,'reference');
    }
  }
  return [...edges,...related.values()].filter(edge=>edge.type!=='reference' || !prereqs.get(edge.from).has(edge.to));
}

export function storedExercises(content) {
  if (content.exercises?.length || !content.html) return content.exercises??[];
  const result=[];
  let pending=null;
  for (const section of sourceSections(content.html)) {
    const text=DomUtils.textContent(section.nodes).replace(/\s+/g,' ').trim();
    if (/^(önellenőrzés|gyakorlófeladat|self-check|exercise)$/.test(section.name)) {
      pending=text?{question:text.slice(0,2000),hint:''}:null;
    } else if (pending && /^(segítség|tipp|hint)$/.test(section.name)) {
      pending.hint=text.slice(0,1000);
    } else if (pending && /^(megoldás|solution)$/.test(section.name)) {
      if (text) result.push({...pending,answer:text.slice(0,8000),html:sanitize(DomUtils.getOuterHTML(section.nodes))});
      pending=null;
    } else if (text) {
      pending=null;
    }
  }
  return result;
}

const scalar = value => {
  const normalized=value.trim().replace(/^\*\*|\*\*$/g,'').trim().replace('−','-').replace(',','.');
  return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized) && Number.isFinite(Number(normalized))
    ? Number(normalized) : null;
};
export function numericFeedback(expected, value) {
  const target=scalar(expected);
  if (target===null) return null;
  const actual=scalar(value);
  if (actual===null) return { invalid:true };
  const correct=Math.abs(actual-target)<=Math.max(1e-9,Math.abs(target)*1e-9);
  return {correct,feedback:correct?'A megadott számérték egyezik az elvárttal.':
    'A megadott érték eltér. Ellenőrizd a behelyettesítést és a műveleti sorrendet.'};
}
