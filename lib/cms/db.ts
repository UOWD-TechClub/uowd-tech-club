import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// The D1 binding the admin portal uses (wrangler.jsonc). The project does not
// ship the Workers runtime types, so these describe just the parts of D1 that
// are called here.

export type D1Result<T> = { results: T[]; success: boolean; meta: { changes?: number; last_row_id?: number } };

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result<never>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch(statements: D1PreparedStatement[]): Promise<D1Result<unknown>[]>;
}

type Bindings = { DB?: D1Database };

async function bindings(): Promise<Bindings> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as Bindings;
}

export class StorageUnavailableError extends Error {
  constructor(binding: string) {
    super(
      `The ${binding} binding is not available. Check wrangler.jsonc and, locally, run \`npm run db:migrate:local\`.`,
    );
    this.name = "StorageUnavailableError";
  }
}

/** The D1 database. Throws when the binding is missing. */
export async function getDb(): Promise<D1Database> {
  const { DB } = await bindings();
  if (!DB) throw new StorageUnavailableError("DB");
  return DB;
}

/** The D1 database, or null when it is not configured (public pages fall back to built-in content). */
export async function tryGetDb(): Promise<D1Database | null> {
  try {
    return (await bindings()).DB ?? null;
  } catch {
    return null;
  }
}
