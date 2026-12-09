import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

export type NeonDatabase = ReturnType<typeof drizzle<typeof schema>>;

let cachedDb: NeonDatabase | null = null;
let cachedUrl: string | null = null;

export function isNeonConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.startsWith('postgres'));
}

export function getNeonSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return neon(url);
}

export function getDb(): NeonDatabase {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }

  if (cachedDb && cachedUrl === url) {
    return cachedDb;
  }

  const sql = neon(url);
  cachedDb = drizzle(sql, { schema });
  cachedUrl = url;
  return cachedDb;
}
