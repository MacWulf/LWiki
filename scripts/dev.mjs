import { localWorker } from './miniflare.mjs';
import { initializeDatabase } from './local-database.mjs';
const mf = await localWorker({
  port: Number(process.env.LWIKI_PORT || 5524), host: '127.0.0.1',
  resource: 'lwiki', owner: 'local-preview', storage: '.wrangler',
});
await initializeDatabase(await mf.getD1Database('DB'));
console.log('Local LWiki: ' + await mf.ready);
