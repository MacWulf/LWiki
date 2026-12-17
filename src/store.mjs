import { check, hash, plainText, markdown } from './content.mjs';
import { method, model, normalize, task } from './provider.mjs';
import { preserveVisuals, resolveVisuals, restoreVisuals, visualRepository } from './visuals.mjs';
import { conceptLinks, numericFeedback, storedExercises } from './study.mjs';
import { ensureWikiChangeLinks, normalizeWikiChange } from './wiki-change.mjs';
const uuid = () => crypto.randomUUID();
const current = () => Math.floor(Date.now() / 1000);

export function store(env, owner) {
  const { DB, BUCKET } = env;
  const stmt = (sql, ...args) => DB.prepare(sql).bind(...args);
  const all = async (sql, ...args) => (await stmt(sql, ...args).all()).results;
  const first = (sql, ...args) => stmt(sql, ...args).first();
  const run = (sql, ...args) => stmt(sql, ...args).run();
  const batch = (statements) => DB.batch(statements);
  const queue = (wiki, kind, input, article = null, jobId = uuid()) => stmt(
    'INSERT INTO job (id,wiki,article,kind,input) VALUES (?,?,?,?,?)',
    jobId,wiki,article,kind,JSON.stringify(input)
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
        jobs: (await all("SELECT id,article,kind,status,attempt,error,result,created,expires, CASE WHEN kind IN ('ask','edit','assess','wiki_change') THEN input END AS input FROM job WHERE wiki=? ORDER BY created,rowid",wiki.id))
          .map(({input,...job})=>{
            if (!input) return job;
            const data=JSON.parse(input);
            return {...job,message:job.kind==='assess'?data.answer:data.question??data.instruction,
              context:data.contextArticle,revision:data.contextVersion,exercise:data.exercise,assisted:data.assisted,
              waitForArticles:data.waitForArticles};
          }),
        positions: await all('SELECT mode,article,version,point FROM study_position WHERE owner=? AND wiki=?',owner,wiki.id),
        confidence: await all('SELECT article,level FROM study_confidence WHERE owner=? AND wiki=?',owner,wiki.id),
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
    async claim(wiki,jobId=null) {
      const rows = await all(
        `WITH candidate AS (
          SELECT j.id FROM job j
          LEFT JOIN article a ON a.id=j.article
          WHERE j.wiki=? AND (? IS NULL OR j.id=?) AND (j.status='queued' OR (j.status='running' AND j.expires<?))
          AND NOT EXISTS (SELECT 1 FROM json_each(COALESCE(a.requires,'[]')) p
            LEFT JOIN article d ON d.id=p.value WHERE d.head IS NULL)
          AND NOT EXISTS (SELECT 1 FROM json_each(json_extract(j.input,'$.waitForArticles')) p
            LEFT JOIN article d ON d.id=p.value AND d.wiki=j.wiki WHERE d.head IS NULL)
          ORDER BY j.created,j.rowid LIMIT 1
        )
        UPDATE job SET status='running', attempt=attempt+1, lease=?, expires=?, error=NULL
        WHERE id=(SELECT id FROM candidate)
        RETURNING id,kind,input,lease,expires`,
        wiki.id,jobId,jobId,current(),uuid(),current()+180
      );
      const job = rows[0];
      if (!job) return null;
      const input = JSON.parse(job.input);
      if (job.kind === 'wiki_change') {
        input.catalog = input.catalog.map(({title,head,prerequisites})=>({title,published:Boolean(head),prerequisites}));
      }
      if (job.kind !== 'plan') {
        if (job.kind==='ask' || job.kind==='edit') {
          const earlier=await all("SELECT input,result FROM job WHERE wiki=? AND kind='ask' AND status='completed' " +
            "AND rowid<(SELECT rowid FROM job WHERE id=?) ORDER BY rowid DESC LIMIT 4",wiki.id,job.id);
          input.conversation=earlier.reverse().map(row=>({question:JSON.parse(row.input).question,
            answer:JSON.parse(row.result).answer.slice(0,2500)}));
        }
        if (job.kind !== 'assess') {
          input.availableArticles = (await articleRows(wiki.id)).filter(a => a.head).map(a => a.title);
          if (input.contextArticle) {
            const context = await wikiArticle(wiki.id,input.contextArticle);
            const version=input.contextVersion||context.head;
            if (version) {
              const rev = await first('SELECT digest FROM revision WHERE id=? AND article=?',version,context.id);
              if (rev) {
                input.context = await bodyFor(rev.digest);
                if(input.context.visuals)input.context.visuals=input.context.visuals.map(({asset,...v})=>
                  ({...v,asset:{...asset,payload:undefined,base:undefined}}));
              }
            }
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
      const input=JSON.parse(job.input);
      const base=job.kind==='edit'?input.contextVersion:null;
      const previousVersion=base||(job.kind==='article'&&input.contextArticle?(await wikiArticle(wiki.id,job.article)).head:null);
      const prior=previousVersion?(await this.article(wiki,job.article,previousVersion)).content:null;
      const evidence=Array.isArray(result.citations)?result.citations.slice(0,100):[];
      const priorEvidence=prior||(job.kind==='ask'&&input.contextVersion?
        (await this.article(wiki,input.contextArticle,input.contextVersion)).content:null);
      if(priorEvidence)evidence.push(...(priorEvidence.sources??[]).map(source=>source.url));
      const content = job.kind==='wiki_change' ? normalizeWikiChange(result.response,input.catalog) :
        normalize(job.kind==='edit'?'article':job.kind,result.response,evidence,{generatedPlan:job.kind==='plan'});
      const receipt = uuid();
      const guard = "EXISTS (SELECT 1 FROM job WHERE id=? AND status='completed' AND lease=?)";
      const history=job.kind==='edit'?{version:receipt,previous:base}:['ask','assess','wiki_change'].includes(job.kind)?content:null;
      const finish = () => stmt("UPDATE job SET status='completed',lease=?,expires=NULL,result=? WHERE id=? AND status='running' AND lease=? AND expires>=? AND (? IS NULL OR EXISTS (SELECT 1 FROM article WHERE article.id=job.article AND article.head=?))",
        receipt,history?JSON.stringify(history):null,id,result.lease,current(),previousVersion,previousVersion);
      const statements = [];
      if (job.kind === 'plan') {
        statements.push(stmt("UPDATE wiki SET plan=? WHERE id=? AND status='draft' AND " + guard,JSON.stringify(content),wiki.id,id,receipt));
      }
      if (job.kind === 'article' || job.kind === 'edit') {
        if (job.kind==='edit' && input.relatedArticles?.length) {
          ensureWikiChangeLinks(content.sections,input.relatedArticles,wiki.locale);
        }
        const {visualRequests,removeVisualIds}=content;
        delete content.visualRequests;
        delete content.removeVisualIds;
        const timeout=AbortSignal.timeout(25000);
        const fetcher=(url,options)=>fetch(url,{...options,signal:AbortSignal.any([timeout,options.signal])});
        Object.assign(content,await resolveVisuals(visualRequests,evidence,BUCKET,owner,fetcher,
          {sections:content.sections,prior:prior?.visuals}));
        if(prior)preserveVisuals(prior,content,new Set(removeVisualIds));
        const digest = await putBody(content);
        const article = await wikiArticle(wiki.id,job.article);
        statements.push(
          stmt('INSERT INTO revision (id,article,digest,model,method) SELECT ?,?,?,?,? WHERE ' + guard,receipt,job.article,digest,model,method,id,receipt),
          stmt('UPDATE article SET head=? WHERE id=? AND ' + guard,receipt,job.article,id,receipt),
          stmt('DELETE FROM search WHERE id=? AND ' + guard,job.article,id,receipt),
          stmt('INSERT INTO search (id,wiki,title,words) SELECT ?,?,?,? WHERE '+guard,job.article,wiki.id,article.title,searchable(content),id,receipt)
        );
      }
      const [updated] = await batch([finish(),...statements]);
      check(updated.meta.changes, base?'A szócikk időközben változott. Nyisd meg az aktuális verziót, majd küldd el újra a kérést.':'A feladat közben lejárt vagy már lezárult.', 409);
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
    async proposeChange(wiki,question,basedOn) {
      check(['active','imported'].includes(wiki.status),'Előbb hagyd jóvá a tudástár alapját.',409);
      let earlierSuggestion;
      let clarification;
      if (basedOn) {
        const earlier = await first("SELECT input,result FROM job WHERE id=? AND wiki=? AND kind='ask' AND article IS NULL AND status='completed'",basedOn,wiki.id);
        check(earlier && !JSON.parse(earlier.input).contextArticle,'A kiinduló tudástárjavaslat nem érhető el.',404);
        question = JSON.parse(earlier.input).question;
        earlierSuggestion = JSON.parse(earlier.result).answer.slice(0,12000);
      } else {
        const latest = await first("SELECT input,result FROM job WHERE wiki=? AND kind='wiki_change' AND status='completed' ORDER BY rowid DESC LIMIT 1",wiki.id);
        if (latest) {
          const previous=JSON.parse(latest.result);
          if (!previous.additions.length && !previous.edits.length) {
            clarification={originalRequest:JSON.parse(latest.input).question,assistantQuestion:previous.summary};
          }
        }
      }
      check(question,'Add meg, hogyan változzon a tudástár.');
      const articles = await articleRows(wiki.id);
      const titles = new Map(articles.map(article=>[article.id,article.title]));
      const catalog = articles.map(({id,title,head,requires})=>({
        id,title,head,prerequisites:JSON.parse(requires).map(id=>titles.get(id)).filter(Boolean),
      }));
      const id = uuid();
      await queue(wiki.id,'wiki_change',{question,catalog,earlierSuggestion,clarification},null,id).run();
      return {id};
    },
    async approveChange(wiki,id) {
      const job = await first("SELECT input,result FROM job WHERE id=? AND wiki=? AND kind='wiki_change' AND status='completed'",id,wiki.id);
      check(job?.result,'A változtatási terv még nem készült el.',409);
      const plan = JSON.parse(job.result);
      if (plan.approved) return {added:plan.additions.length,edited:plan.edits.length};
      check(plan.additions.length||plan.edits.length,'A tervben nincs jóváhagyható művelet.');
      const {catalog} = JSON.parse(job.input);
      const ids = new Map(catalog.map(article=>[article.title,article.id]));
      for (const row of plan.additions) ids.set(row.title,uuid());
      const receipt = uuid();
      const approval = stmt(`UPDATE job SET result=?
        WHERE id=? AND wiki=? AND result=?
        AND EXISTS (SELECT 1 FROM wiki w WHERE w.id=job.wiki AND w.status IN ('active','imported'))
        AND (SELECT COUNT(*) FROM article WHERE article.wiki=job.wiki)=?
        AND NOT EXISTS (SELECT 1 FROM json_each(?) p LEFT JOIN article a
          ON a.id=json_extract(p.value,'$.id') AND a.wiki=job.wiki
          WHERE a.id IS NULL OR a.title<>json_extract(p.value,'$.title'))
        AND NOT EXISTS (SELECT 1 FROM json_each(?) p JOIN article a ON a.id=json_extract(p.value,'$.article')
          WHERE a.head IS NOT json_extract(p.value,'$.version') OR EXISTS
            (SELECT 1 FROM job pending WHERE pending.article=a.id AND pending.status IN ('queued','running')))`,
        JSON.stringify({...plan,approved:receipt}),id,wiki.id,job.result,catalog.length,JSON.stringify(catalog),JSON.stringify(plan.edits));
      const guard = "EXISTS (SELECT 1 FROM job WHERE id=? AND json_extract(result,'$.approved')=?)";
      const queueApproved = (kind,input,article)=>stmt(
        'INSERT INTO job (id,wiki,article,kind,input) SELECT ?,?,?,?,? WHERE '+guard,
        uuid(),wiki.id,article,kind,JSON.stringify(input),id,receipt);
      const additions = plan.additions.map(row=>ids.get(row.title));
      const writes = plan.additions.flatMap((row,index)=>{
        const article = additions[index];
        return [
          stmt('INSERT INTO article (id,wiki,title,pos,requires) SELECT ?,?,?,(SELECT COALESCE(MAX(pos),-1)+1 FROM article WHERE wiki=?),? WHERE '+guard,
            article,wiki.id,row.title,wiki.id,JSON.stringify(row.prerequisites.map(title=>ids.get(title))),id,receipt),
          queueApproved('article',{title:row.title,objective:row.objective,prerequisites:row.prerequisites},article),
        ];
      });
      for (const edit of plan.edits) writes.push(queueApproved('edit',{
        contextArticle:edit.article,contextVersion:edit.version,instruction:edit.instruction,
        waitForArticles:edit.related.map(title=>ids.get(title)), relatedArticles:edit.related,
      },edit.article));
      const [saved] = await batch([approval,...writes]);
      check(saved.meta.changes,'A tudástár vagy a szerkesztési sor megváltozott. Kérj friss változtatási tervet.',409);
      return {added:plan.additions.length,edited:plan.edits.length};
    },
    async queueArticle(wiki,id) {
      const row = await wikiArticle(wiki.id,id);
      const exists = await first("SELECT id FROM job WHERE article=? AND status IN ('queued','running')",id);
      check(!exists,'Már várakozik feladat ehhez a szócikkhez.',409);
      await queue(wiki.id,'article',{ title:row.title, contextArticle:id,
        objective:'Ellenőrizd és aktualizáld a meglévő szócikket a módszertan alapján.' },id).run();
    },
    async ask(wiki,id,version,question,selection,edit) {
      let contextVersion=null;
      if (id) {
        const article=await wikiArticle(wiki.id,id);
        contextVersion=(await this.article(wiki,id,version)).version;
        check(!edit || article.head===contextVersion,'A módosításhoz nyisd meg a szócikk aktuális verzióját.',409);
      }
      check(!edit || id,'A módosításhoz először nyiss meg egy szócikket.');
      const jobId=uuid();
      const input={contextArticle:id,contextVersion,selection};
      if (edit) input.instruction=question;
      else input.question=question;
      await queue(wiki.id,edit?'edit':'ask',input,edit?id:null,jobId).run();
      return {id:jobId};
    },
    async graph(wiki) {
      const object=wiki.status==='imported'?await BUCKET.get('imports/'+wiki.id):null;
      return conceptLinks(await articleRows(wiki.id),object?await object.json():[]);
    },
    async position(wiki, mode,id, version, point, updated) {
      const article=await wikiArticle(wiki.id,id);
      check(article.head===version,'A szócikk új verziója elérhető.',409);
      await run('INSERT INTO study_position (owner,wiki,mode,article,version,point,updated) VALUES (?,?,?,?,?,?,?) '+
        'ON CONFLICT(owner,wiki,mode) DO UPDATE SET article=excluded.article,version=excluded.version,point=excluded.point,updated=excluded.updated '+
        'WHERE study_position.updated<=excluded.updated',owner,wiki.id,mode,id,version,JSON.stringify(point),updated);
    },
    async confidence(wiki,id,level) {
      await wikiArticle(wiki.id,id);
      await run('INSERT INTO study_confidence (owner,wiki,article,level) VALUES (?,?,?,?) '+
        'ON CONFLICT(owner,article) DO UPDATE SET level=excluded.level',owner,wiki.id,id,level);
    },
    async assess(wiki,id,version,index,answer,assisted) {
      const detail=await this.article(wiki,id,version);
      check(detail.article.head===detail.version,'A gyakorlat új verziója elérhető. Frissítsd az oldalt.',409);
      const exercise=storedExercises(detail.content)[index];
      check(exercise,'A gyakorlat nem található.',404);
      const result=numericFeedback(exercise.answer,answer);
      check(!result?.invalid,'Adj meg egy számértéket.');
      const jobId=uuid();
      const input={contextArticle:id,contextVersion:detail.version,exercise:index,question:exercise.question,
        expected:exercise.answer,answer,assisted};
      if (result) {
        await run("INSERT INTO job (id,wiki,kind,input,status,result) VALUES (?,?,'assess',?,'completed',?)",
          jobId,wiki.id,JSON.stringify(input),JSON.stringify(result));
      } else {
        await queue(wiki.id,'assess',input,null,jobId).run();
      }
      return {id:jobId,complete:Boolean(result)};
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
        const repository=visualRepository(BUCKET,owner);
        const revs=await Promise.all(entry.revisions.map(async rev=>{
          const content=rev.content;
          if(content.visuals?.length){
            content.visuals=await Promise.all(restoreVisuals(content.visuals,content.sections.length).map(async v=>
              ({...v,assetId:await repository.save(v.asset,v.asset.origin==='deterministic'?
                'spec:'+JSON.stringify(v.asset.spec):undefined)})));
          }
          return {...rev,digest:await putBody(content)};
        }));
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
