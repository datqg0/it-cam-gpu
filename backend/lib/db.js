// Lazy Neon Serverless Postgres client (an toàn khi build/chưa gắn DATABASE_URL)
import { neon } from '@neondatabase/serverless';

let cachedSql = null;
let cachedUrl = '';
let schemaPromise = null;

function getConnectionString() {
  return String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

export function hasDatabaseConfig() {
  return Boolean(getConnectionString());
}

export function getSql() {
  const url = getConnectionString();
  if (!url) {
    const err = new Error('Backend chưa gắn biến môi trường DATABASE_URL (Neon Postgres).');
    err.status = 503;
    throw err;
  }
  if (!cachedSql || cachedUrl !== url) {
    cachedSql = neon(url);
    cachedUrl = url;
    schemaPromise = null;
  }
  return cachedSql;
}

export async function ensureSchema() {
  const sql = getSql();
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          sub TEXT PRIMARY KEY,
          email TEXT NOT NULL DEFAULT '',
          name TEXT NOT NULL,
          picture TEXT NOT NULL DEFAULT '',
          avatar_color SMALLINT NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS user_progress (
          user_sub TEXT PRIMARY KEY REFERENCES users(sub) ON DELETE CASCADE,
          data JSONB NOT NULL DEFAULT '{}'::jsonb,
          version INTEGER NOT NULL DEFAULT 1,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS user_stats (
          user_sub TEXT PRIMARY KEY REFERENCES users(sub) ON DELETE CASCADE,
          display_name TEXT NOT NULL,
          picture TEXT NOT NULL DEFAULT '',
          avatar_color SMALLINT NOT NULL DEFAULT 0,
          total_score INTEGER NOT NULL DEFAULT 0,
          rounds_done INTEGER NOT NULL DEFAULT 0,
          modules_touched INTEGER NOT NULL DEFAULT 0,
          total_time_sec INTEGER NOT NULL DEFAULT 0,
          lessons_done INTEGER NOT NULL DEFAULT 0,
          per_module JSONB NOT NULL DEFAULT '{}'::jsonb,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_user_stats_score
        ON user_stats (total_score DESC, total_time_sec ASC)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_user_stats_lessons
        ON user_stats (lessons_done DESC, total_score DESC)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          user_sub TEXT NOT NULL REFERENCES users(sub) ON DELETE CASCADE,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_sessions_user
        ON sessions (user_sub)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_sessions_exp
        ON sessions (expires_at)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS auth_tokens (
          id TEXT PRIMARY KEY,
          user_sub TEXT NOT NULL REFERENCES users(sub) ON DELETE CASCADE,
          access_hash TEXT UNIQUE NOT NULL,
          access_expires_at TIMESTAMPTZ NOT NULL,
          refresh_hash TEXT UNIQUE NOT NULL,
          refresh_expires_at TIMESTAMPTZ NOT NULL,
          revoked_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_auth_tokens_user
        ON auth_tokens (user_sub)
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_auth_tokens_refresh_exp
        ON auth_tokens (refresh_expires_at)
      `;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  await schemaPromise;
  return sql;
}
