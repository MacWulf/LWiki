import { check, string } from './content.mjs';

const key = title => title.trim().toLowerCase().normalize('NFC');
export const MAX_WIKI_CHANGE_OPERATIONS = 32;

export function ensureWikiChangeLinks(sections, titles, locale) {
  const search = /\[\[([^\[\]\n]{1,140})\]\]/g;
  const links = new Set(sections.flatMap(section=>[...section.body.matchAll(search)].map(match=>key(match[1]))));
  const missing = titles.filter(title=>!links.has(key(title)) && !/[\[\]\n]/.test(title));
  if (!missing.length) return;
  const heading = locale==='en'?'Related articles':'Kapcsolódó szócikkek';
  const body = missing.map(title=>'- [['+title+']]').join('\n');
  if (sections.length<18) sections.push({heading,body});
  else sections.at(-1).body+='\n\n### '+heading+'\n\n'+body;
}

export function normalizeWikiChange(result, catalog) {
  check(Array.isArray(result?.additions) && Array.isArray(result?.edits), 'A változtatási terv műveletei hiányoznak.');
  check(result.additions.length + result.edits.length <= MAX_WIKI_CHANGE_OPERATIONS,
    'Egy tervben legfeljebb '+MAX_WIKI_CHANGE_OPERATIONS+' művelet lehet.');
  const existing = new Map();
  for (const article of catalog) {
    const name=key(article.title);
    existing.set(name,existing.has(name)?null:article);
  }
  const proposed = new Map();
  for (const row of result.additions) {
    const title = string(row?.title,140);
    check(!existing.has(key(title)) && !proposed.has(key(title)), 'A szócikk címe már szerepel a tudástárban vagy a tervben: '+title+'.');
    check(Array.isArray(row.prerequisiteTitles) && row.prerequisiteTitles.length<=24, 'Érvénytelen előfeltétellista: '+title+'.');
    proposed.set(key(title),{
      title, objective:string(row.objective,500),
      prerequisites:[...new Set(row.prerequisiteTitles.map(name=>key(string(name,140))))],
    });
  }
  for (const row of proposed.values()) {
    check(row.prerequisites.every(name=>existing.get(name)||proposed.has(name)), 'Ismeretlen vagy többértelmű előfeltétel: '+row.title+'.');
  }
  const ordered = new Map();
  while (ordered.size<proposed.size) {
    const next = [...proposed].find(([name,row])=>!ordered.has(name) &&
      row.prerequisites.every(prerequisite=>existing.has(prerequisite)||ordered.has(prerequisite)));
    check(next, 'A javasolt előfeltételek kört alkotnak.');
    ordered.set(...next);
  }
  const additions = [...ordered.values()].map(row=>({...row,prerequisites:row.prerequisites.map(name=>
    (existing.get(name)||proposed.get(name)).title)}));
  const seen = new Set();
  const edits = result.edits.map(row=>{
    const title = string(row?.title,140);
    const article = existing.get(key(title));
    check(article?.head && !seen.has(article.id), 'A módosításhoz egy meglévő, elkészült szócikk pontos címe szükséges: '+title+'.');
    check(Array.isArray(row.relatedNewTitles)&&row.relatedNewTitles.length<=12,'Érvénytelen kapcsolódó szócikklista: '+title+'.');
    const related = [...new Set(row.relatedNewTitles.map(name=>{
      const target = proposed.get(key(string(name,140)));
      check(target,'Nem szerepel a bővítési tervben egy kapcsolódó új szócikk ehhez a módosításhoz: '+title+'.');
      return target.title;
    }))];
    seen.add(article.id);
    return {title:article.title,article:article.id,version:article.head,instruction:string(row.instruction,1600),related};
  });
  return {summary:string(result.summary,3000),additions,edits};
}
