import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { mkdir } from 'node:fs/promises';

let instance;
export async function getDb() {
  if (instance) return instance;
  if (process.env.DATABASE_URL) {
    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    instance = {
      query: (sql, params=[]) => pool.query(sql,params),
      exec: sql => pool.query(sql),
      transaction: async fn => {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          const result = await fn(client);
          await client.query('COMMIT');
          return result;
        } catch (error) {
          await client.query('ROLLBACK');
          throw error;
        } finally { client.release(); }
      },
      close: () => pool.end()
    };
  } else {
    const path = process.env.PGLITE_DIR || '.data/artspace';
    if (path !== 'memory://') await mkdir(path,{recursive:true});
    const database = new PGlite(path);
    await database.waitReady;
    instance = {
      query: (sql,params=[]) => database.query(sql,params),
      exec: sql => database.exec(sql),
      transaction: fn => database.transaction(fn),
      close: () => database.close()
    };
  }
  return instance;
}
export async function closeDb() {
  if (instance) { await instance.close(); instance = undefined; }
}
