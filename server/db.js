import pg from 'pg';
import { newDb } from 'pg-mem';
import { schema } from './schema.js';
import { seed } from './seed.js';

let poolPromise;

/**
 * Returns a pg-compatible pool.
 * - With DATABASE_URL set, connects to a real PostgreSQL database.
 * - Without it, runs an in-memory PostgreSQL (pg-mem) with demo data, so the
 *   app works locally and in tests with zero setup.
 */
export function getPool() {
  if (!poolPromise) poolPromise = createPool();
  return poolPromise;
}

async function createPool() {
  let pool;
  if (process.env.DATABASE_URL) {
    const url = process.env.DATABASE_URL;
    const local = /localhost|127\.0\.0\.1|@db:/.test(url);
    pool = new pg.Pool({
      connectionString: url,
      ssl: local ? false : { rejectUnauthorized: false },
      max: 3,
    });
  } else {
    const mem = newDb({ autoCreateForeignKeyIndices: true });
    const { Pool } = mem.adapters.createPg();
    pool = new Pool();
  }
  if (process.env.DATABASE_URL) {
    // Several serverless instances can cold-start at once: let only one create tables and seed.
    const client = await pool.connect();
    try {
      await client.query('SELECT pg_advisory_lock(727001)');
      await client.query(schema);
      await seed(client);
    } finally {
      await client.query('SELECT pg_advisory_unlock(727001)').catch(() => {});
      client.release();
    }
  } else {
    await pool.query(schema);
    await seed(pool);
  }
  return pool;
}

export async function query(text, params = []) {
  const pool = await getPool();
  return pool.query(text, params);
}

export function usingMemoryDb() {
  return !process.env.DATABASE_URL;
}
