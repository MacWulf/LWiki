import { readFile } from 'node:fs/promises';

export async function initializeDatabase(db) {
  const files = ['0001_study.sql','0002_device.sql','0003_ai_activation.sql','0004_ai_setup.sql'];
  if (!(await db.prepare("SELECT name FROM sqlite_master WHERE name='wiki'").first())) files.unshift('0000_lwiki.sql');
  for (const name of files) {
    const sql = await readFile('drizzle/'+name,'utf8');
    for (const statement of sql.split('--> statement-breakpoint')) await db.prepare(statement.trim()).run();
  }
}
