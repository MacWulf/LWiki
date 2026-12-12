import { check, hash, plainText, markdown } from './content.mjs';
import { method, model, normalize, task } from './provider.mjs';
const uuid = () => crypto.randomUUID();
const current = () => Math.floor(Date.now() / 1000);

export function store(env, owner) {
  const { DB, BUCKET } = env;
  const stmt = (sql, ...args) => DB.prepare(sql).bind(...args);
  const all = async (sql, ...args) => (await stmt(sql, ...args).all()).results;
  const first = (sql, ...args) => stmt(sql, ...args).first();
  const run = (sql, ...args) => stmt(sql, ...args).run();
  const batch = (statements) => DB.batch(statements);
  const queue = (wiki, kind, input, article = null) => stmt(
    'INSERT INTO job (id,wiki,article,kind,input) VALUES (?,?,?,?,?)',
    uuid(),wiki,article,kind,JSON.stringify(input)
  );
  const articleRows = (id) => all(
    'SELECT a.*,COALESCE(l.mark,0) AS mark,COALESCE(l.done,0) AS done FROM article a LEFT JOIN learning l ON l.article=a.id AND l.owner=? WHERE a.wiki=? ORDER BY a.pos',
    owner,id
  );
  const owned = async (id) => {
    const row = await first('SELECT * FROM wiki WHERE owner=? AND id=? AND status NOT IN (?,?)',owner,id,'deleted','importing');
    check(row, 'A tudástár nem található.', 404);
    return row;
  };
  const wikiArticle = async (wiki,id) => {
    const row = await first('SELECT * FROM article WHERE wiki=? AND id=?',wiki,id);
    check(row, 'A szócikk nem található.', 404);
    return row;
  };
  const list = () => all(
    "SELECT w.id,w.title,w.scope,w.level,w.locale,w.status,w.created,(SELECT COUNT(a.head) FROM article a WHERE a.wiki=w.id) AS articles FROM wiki w WHERE owner=? AND status NOT IN ('deleted','importing') ORDER BY created DESC,id",
    owner
  );
  const bodyFor = async (digest) => {
    const object = await BUCKET.get('bodies/' + digest);
    check(object, 'A szócikk tartalma átmenetileg nem érhető el.', 503);
    return object.json();
  };
  const putBody = async (content) => {
    const data = JSON.stringify(content);
    const digest = await hash(data);
    await BUCKET.put('bodies/' + digest, data);
    return digest;
  };

  function searchable(content) {
    return content.summary + ' ' + (content.html ? plainText(content.html) :
      content.sections.map(s => plainText(markdown(s.heading + '\n' + s.body))).join(' '));
  }
  return {
    list, owned, articleRows, bodyFor, putBody, all, stmt, batch,
    async create({ title, scope, level, locale }) {
      const id = uuid();
      await batch([
        stmt('INSERT INTO wiki (id,owner,title,scope,level,locale) VALUES (?,?,?,?,?,?)',id,owner,title,scope,level,locale),
        queue(id,'plan',{ scope,level })
      ]);
      return id;
    },
    async detail(wiki) {
      return {
        wiki: { ...wiki, plan: wiki.plan ? JSON.parse(wiki.plan) : null, owner: undefined },
        articles: await articleRows(wiki.id),
        jobs: await all('SELECT id,article,kind,status,attempt,error,result,created,expires FROM job WHERE wiki=? ORDER BY created,rowid',wiki.id),
      };
    },
    async updatePlan(wiki, plan, approval) {
      check(wiki.status === 'draft', 'A tervet már jóváhagyták.', 409);
      const data = normalize('plan', plan);
      if (!approval) {
        const updated = await run("UPDATE wiki SET plan=? WHERE id=? AND status='draft'",JSON.stringify(data),wiki.id);
        check(updated.meta.changes, 'A terv azóta megváltozott.',409);
        return;
      }
      const ids = data.items.map(() => uuid());
      await batch([
        stmt("UPDATE wiki SET plan=?,status='active' WHERE id=? AND status='draft'",JSON.stringify(data),wiki.id),
        ...data.items.flatMap((item,i) => {
          const dependencies = JSON.stringify(item.prerequisiteIndices.map(index => ids[index]));
          const input = JSON.stringify({ title:item.title, objective:item.objective, wikiOutline:data.items,
            prerequisites:item.prerequisiteIndices.map(index => data.items[index].title) });
          return [
            stmt("INSERT INTO article (id,wiki,title,pos,requires) SELECT ?,?,?,?,? WHERE changes()>0 OR EXISTS (SELECT 1 FROM article WHERE id=?)",
              ids[i],wiki.id,item.title,i,dependencies,ids[Math.max(0,i-1)]),
            stmt("INSERT INTO job (id,wiki,article,kind,input) SELECT ?,?,?,'article',? WHERE EXISTS (SELECT 1 FROM article WHERE id=?)",
              uuid(),wiki.id,ids[i],input,ids[i])
          ];
        }),
        stmt("UPDATE job SET status='cancelled',lease=NULL,expires=NULL WHERE wiki=? AND kind='plan' AND status IN ('queued','running') AND EXISTS (SELECT 1 FROM article WHERE id=?)",wiki.id,ids[0])
      ]);
      const row = await first('SELECT id FROM article WHERE id=?',ids[0]);
      check(row, 'A terv jóváhagyása ütközött. Frissítsd az oldalt.', 409);
    },
    async claim(wiki) {
      const rows = await all(
        `WITH candidate AS (
          SELECT j.id FROM job j
          LEFT JOIN article a ON a.id=j.article
          WHERE j.wiki=? AND (j.status='queued' OR (j.status='running' AND j.expires<?))
          AND NOT EXISTS (SELECT 1 FROM json_each(COALESCE(a.requires,'[]')) p
            LEFT JOIN article d ON d.id=p.value WHERE d.head IS NULL)
          ORDER BY j.created,j.rowid LIMIT 1
        )
        UPDATE job SET status='running', attempt=attempt+1, lease=?, expires=?, error=NULL
        WHERE id=(SELECT id FROM candidate)
        RETURNING id,kind,input,lease,expires`,
        wiki.id,current(),uuid(),current()+180
      );
      const job = rows[0];
      if (!job) return null;
      const input = JSON.parse(job.input);
      if (job.kind !== 'plan') {
        input.availableArticles = (await articleRows(wiki.id)).filter(a => a.head).map(a => a.title);
        if (input.contextArticle) {
          const context = await wikiArticle(wiki.id,input.contextArticle);
          if (context.head) {
            const rev = await first('SELECT digest FROM revision WHERE id=?',context.head);
            input.context = await bodyFor(rev.digest);
          }
        }
      }
      return { id:job.id, lease:job.lease, expires:job.expires, request:task(wiki,job.kind,input) };
    },
    async complete(wiki, id, result) {
      const job = await first("SELECT * FROM job WHERE wiki=? AND id=? AND status='running' AND lease=? AND expires>=?",
        wiki.id,id,result.lease,current());
      check(job, 'A feladat már lezárult, vagy a foglalása lejárt.', 409);
      check(result.model === model, 'A válasz nem a kiválasztott modelltől érkezett.');
      const content = normalize(job.kind,result.response,Array.isArray(result.citations) ? result.citations.slice(0,100) : []);
      const receipt = uuid();
      const guard = "EXISTS (SELECT 1 FROM job WHERE id=? AND status='completed' AND lease=?)";
      const statements = [stmt("UPDATE job SET status='completed',lease=?,expires=NULL,result=? WHERE id=? AND status='running' AND lease=? AND expires>=?",
        receipt,job.kind === 'ask' ? JSON.stringify(content) : null,id,result.lease,current())];
      if (job.kind === 'plan') {
        statements.push(stmt("UPDATE wiki SET plan=? WHERE id=? AND status='draft' AND " + guard,JSON.stringify(content),wiki.id,id,receipt));
      }
      if (job.kind === 'article') {
        const digest = await putBody(content);
        const article = await wikiArticle(wiki.id,job.article);
        statements.push(
          stmt('INSERT INTO revision (id,article,digest,model,method) SELECT ?,?,?,?,? WHERE ' + guard,receipt,job.article,digest,model,method,id,receipt),
          stmt('UPDATE article SET head=? WHERE id=? AND ' + guard,receipt,job.article,id,receipt),
          stmt('DELETE FROM search WHERE id=? AND ' + guard,job.article,id,receipt),
          stmt('INSERT INTO search (id,wiki,title,words) SELECT ?,?,?,? WHERE '+guard,job.article,wiki.id,article.title,searchable(content),id,receipt)
        );
      }
      const [updated] = await batch(statements);
      check(updated.meta.changes, 'A feladat közben lejárt vagy már lezárult.', 409);
    },
    async fail(wiki,id,lease,error) {
      const result = await run("UPDATE job SET status='failed',error=?,lease=NULL,expires=NULL WHERE id=? AND wiki=? AND status='running' AND lease=?",
        error,id,wiki.id,lease);
      check(result.meta.changes, 'A feladat foglalása már érvénytelen.',409);
    },
    async retry(wiki,id) {
      const result = await run("UPDATE job SET status='queued',lease=NULL,expires=NULL,error=NULL WHERE id=? AND wiki=? AND status='failed'",id,wiki.id);
      check(result.meta.changes,'Ez a feladat jelenleg nem indítható újra.',409);
    },
    async queueArticle(wiki,id) {
      const row = await wikiArticle(wiki.id,id);
      const exists = await first("SELECT id FROM job WHERE article=? AND status IN ('queued','running')",id);
      check(!exists,'Már várakozik feladat ehhez a szócikkhez.',409);
      await queue(wiki.id,'article',{ title:row.title, contextArticle:id,
        objective:'Ellenőrizd és aktualizáld a meglévő szócikket a módszertan alapján.' },id).run();
    },
    async ask(wiki,id,question) {
      if (id) await wikiArticle(wiki.id,id);
      await queue(wiki.id,'ask',{ question, contextArticle:id }).run();
    },
    async article(wiki,id,version) {
      const article = await wikiArticle(wiki.id,id);
      const versions = await all('SELECT id,digest,model,method,created FROM revision WHERE article=? ORDER BY created DESC,rowid DESC',id);
      const rev = versions.find(row => row.id === (version || article.head));
      check(rev,'A kért szócikkverzió még nem érhető el.',404);
      return { article, versions, content:await bodyFor(rev.digest), version:rev.id };
    },
    async rollback(wiki,id,version) {
      const { content,article,versions } = await this.article(wiki,id,version);
      const snapshot = versions.find(row => row.id === version);
      const revision = uuid();
      await batch([
        stmt('INSERT INTO revision (id,article,digest,model,method) VALUES (?,?,?,?,?)',revision,id,snapshot.digest,snapshot.model,snapshot.method),
        stmt('UPDATE article SET head=? WHERE id=?',revision,id),
        stmt('DELETE FROM search WHERE id=?',id),
        stmt('INSERT INTO search (id,wiki,title,words) VALUES (?,?,?,?)',id,wiki.id,article.title,searchable(content))
      ]);
    },
    async search(query, wiki) {
      const words = query.match(/[\p{L}\p{N}]+/gu)?.slice(0,12);
      if (!words?.length) return [];
      const pattern = words.map(word => '"' + word + '"*').join(' AND ');
      return all(
        "SELECT a.id,a.wiki,a.title,w.title AS wikiTitle,snippet(search,3,'','',' … ',16) AS excerpt FROM search JOIN article a ON a.id=search.id JOIN wiki w ON w.id=a.wiki WHERE search MATCH ? AND w.owner=? AND w.status NOT IN ('deleted','importing') AND (? IS NULL OR w.id=?) ORDER BY bm25(search,0,0,12,1) LIMIT 60",
        pattern,owner,wiki,wiki
      );
    },
    async learning(wiki,id,field,value) {
      await wikiArticle(wiki.id,id);
      check(field === 'mark' || field === 'done','Ismeretlen olvasási művelet.');
      await run('INSERT INTO learning (owner,article,'+field+') VALUES (?,?,?) ON CONFLICT(owner,article) DO UPDATE SET '+field+'=excluded.'+field,
        owner,id,value ? 1 : 0);
    },
    bookmarks() {
      return all("SELECT a.id,a.wiki,a.title,w.title AS wikiTitle FROM learning l JOIN article a ON a.id=l.article JOIN wiki w ON w.id=a.wiki WHERE l.owner=? AND l.mark=1 AND w.status NOT IN ('deleted','importing') ORDER BY w.title,a.pos",owner);
    },
    remove(wiki) {
      return run("UPDATE wiki SET status='deleted' WHERE id=? AND owner=?",wiki.id,owner);
    },
    async archiveArticles(wiki,history) {
      const articles=(await articleRows(wiki.id)).filter(article=>article.head);
      const revisions=await all(
        'SELECT r.* FROM revision r JOIN article a ON a.id=r.article WHERE a.wiki=? AND (?=1 OR a.head=r.id) ORDER BY r.created,r.rowid',wiki.id,history?1:0
      );
      const grouped=new Map(articles.map(article=>[article.id,[]]));
      for(const revision of revisions) grouped.get(revision.article)?.push(revision);
      return articles.map(article=>({article,revisions:grouped.get(article.id)}));
    },
    async sources(wiki) {
      const rows=await all('SELECT r.digest FROM article a JOIN revision r ON r.id=a.head WHERE a.wiki=?',wiki.id);
      const seen=new Map();
      for(let i=0;i<rows.length;i+=12){
        const bodies=await Promise.all(rows.slice(i,i+12).map(row=>bodyFor(row.digest)));
        for(const body of bodies) for(const source of body.sources ?? []) seen.set(source.url,source);
      }
      return [...seen.values()];
    },
    imports() {
      return all("SELECT id,title,plan FROM wiki WHERE owner=? AND status='importing' ORDER BY created DESC",owner)
        .then(rows=>rows.map(row=>({id:row.id,title:row.title,...JSON.parse(row.plan)})));
    },
    async beginImport(wiki,entries) {
      const id=uuid();
      const byKey=new Map(entries.map(entry=>[entry.key,uuid()]));
      const documents=entries.map(entry=>({
        ...entry,id:byKey.get(entry.key),requires:entry.requires.map(key=>byKey.get(key)).filter(Boolean),
        revisions:entry.revisions.map(revision=>({...revision,id:uuid()}))
      }));
      await BUCKET.put('imports/'+id,JSON.stringify(documents));
      const state={cursor:0,total:entries.length};
      await run("INSERT INTO wiki (id,owner,title,scope,level,locale,status,plan) VALUES (?,?,?,?,?,?,'importing',?)",
        id,owner,wiki.title,wiki.scope,wiki.level,wiki.locale,JSON.stringify(state));
      return {id,...state,done:false};
    },
    async advanceImport(id) {
      const row=await first('SELECT status,plan FROM wiki WHERE id=? AND owner=?',id,owner);
      check(row && ['importing','imported'].includes(row.status),'Az import nem található.',404);
      const state=JSON.parse(row.plan ?? '{}');
      if(row.status==='imported') return {id,...state,done:true};
      const object=await BUCKET.get('imports/'+id);
      check(object,'Az import forrása átmenetileg nem érhető el.',503);
      const entries=await object.json();
      const end=Math.min(state.cursor+8,entries.length);
      for(let pos=state.cursor;pos<end;pos++){
        const entry=entries[pos];
        const revs=await Promise.all(entry.revisions.map(async rev=>({...rev,digest:await putBody(rev.content)})));
        const head=revs.at(-1);
        await batch([
          stmt('INSERT OR IGNORE INTO article (id,wiki,title,pos,requires,head) VALUES (?,?,?,?,?,?)',
            entry.id,id,entry.title,pos,JSON.stringify(entry.requires),head.id),
          ...revs.map(rev=>stmt('INSERT OR IGNORE INTO revision (id,article,digest,model,method) VALUES (?,?,?,?,?)',
            rev.id,entry.id,rev.digest,rev.model,rev.method)),
          stmt('DELETE FROM search WHERE id=?',entry.id),
          stmt('INSERT INTO search (id,wiki,title,words) VALUES (?,?,?,?)',entry.id,id,entry.title,searchable(head.content)),
          stmt('INSERT OR IGNORE INTO learning (owner,article,mark,done) VALUES (?,?,?,?)',owner,entry.id,entry.mark?1:0,entry.done?1:0)
        ]);
      }
      const progress={cursor:end,total:entries.length};
      const done=end===entries.length;
      await run("UPDATE wiki SET status=?,plan=? WHERE id=? AND owner=? AND status='importing' AND plan=?",
        done?'imported':'importing',JSON.stringify(progress),id,owner,row.plan);
      return {id,...progress,done};
    }
  };
}
