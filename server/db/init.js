import { readFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { getDb, closeDb } from './index.js';
import { pathToFileURL } from 'node:url';

export async function initDb({seed=process.env.NODE_ENV!=='production'}={}) {
  const db = await getDb();
  await db.exec(await readFile(new URL('./schema.sql',import.meta.url),'utf8'));
  // Seed only an empty database; never restore deleted demo records on restart.
  const {rows} = await db.query('SELECT count(*)::int AS count FROM users');
  if (seed && rows[0].count === 0) {
    const hash = await bcrypt.hash('ArtDemo2026!',10);
    for (const [name,email] of [
      ['Rasul Sabitov','rasul@demo.local'],['Aliya Nur','aliya@demo.local'],
      ['Daniyar Omar','daniyar@demo.local'],['Aigerim Bek','aigerim@demo.local']
    ]) {
      await db.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT(email) DO NOTHING',[name,email,hash]);
    }
    await db.exec(await readFile(new URL('./seed.sql',import.meta.url),'utf8'));
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try { await initDb(); console.log('Database initialized.'); } finally { await closeDb(); }
}
