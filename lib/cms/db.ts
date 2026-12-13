import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// The Cloudflare bindings the admin portal uses (wrangler.jsonc). The project
// does not ship the Workers runtime types, so these describe just the parts of
// D1 and R2 that are called here.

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

export interface R2ObjectBody {
  body: ReadableStream;
  httpEtag: string;
  size: number;
  httpMetadata?: { contentType?: string };
}

export interface R2Bucket {
  put(
    key: string,
    value: ArrayBuffer | ReadableStream | string,
    options?: { httpMetadata?: { contentType?: string; cacheControl?: string } },
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBody | null>;
  delete(key: string | string[]): Promise<void>;
}

type Bindings = { DB?: D1Database; MEDIA?: R2Bucket };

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

/** The R2 bucket for uploaded images. Throws when the binding is missing. */
export async function getMediaBucket(): Promise<R2Bucket> {
  const { MEDIA } = await bindings();
  if (!MEDIA) throw new StorageUnavailableError("MEDIA");
  return MEDIA;
}
