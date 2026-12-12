import { Miniflare } from 'miniflare';
import { readFile } from 'node:fs/promises';
const mf = new Miniflare({
  modules: true, scriptPath: 'dist/server/index.js', compatibilityDate: '2025-11-25',
  port: Number(process.env.LWIKI_PORT || 5524), host: '127.0.0.1',
  d1Databases: { DB: 'lwiki' }, r2Buckets: { BUCKET: 'lwiki' },
  bindings: { LWIKI_DEV_OWNER: 'local-preview' },
  d1Persist: '.wrangler/d1', r2Persist: '.wrangler/r2',
});
const db = await mf.getD1Database('DB');
if (!(await db.prepare("SELECT name FROM sqlite_master WHERE name='wiki'").first())) {
  for (const statement of (await readFile('drizzle/0000_lwiki.sql','utf8')).split('--> statement-breakpoint')) {
    await db.prepare(statement.trim()).run();
  }
}
for (const name of ['0001_study.sql','0002_device.sql','0003_ai_activation.sql','0004_ai_setup.sql']) {
  for (const sql of (await readFile('drizzle/'+name,'utf8')).split('--> statement-breakpoint')) {
    await db.prepare(sql.trim()).run();
  }
}
console.log('Local LWiki: ' + await mf.ready);
