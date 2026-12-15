import path from "node:path";
import { DuckDBInstance } from "@duckdb/node-api";

// Phase 1: the local DuckDB file `dbt build` writes from the fake fixtures. Never a live source.
// Step 4 swaps this one function for a BigQuery client; the marts keep the same columns.
// On Vercel there's no dbt build: read the marts-only snapshot shipped with the app (data/).
const DB_PATH =
  process.env.P2D_DUCKDB_PATH ??
  (process.env.VERCEL
    ? path.join(process.cwd(), "data/marts.duckdb")
    : path.resolve(process.cwd(), "../../target/p2d_local.duckdb"));

export type Cell = string | number | boolean | null;
export type Row = Record<string, Cell>;

let instance: Promise<DuckDBInstance> | undefined;

function db(): Promise<DuckDBInstance> {
  instance ??= DuckDBInstance.fromCache(DB_PATH, {
    access_mode: "READ_ONLY",
    // Serverless file systems are read-only except /tmp.
    ...(process.env.VERCEL ? { home_directory: "/tmp", temp_directory: "/tmp" } : {}),
  });
  return instance;
}

/** Run a read-only query. Integers come back as numbers and dates as YYYY-MM-DD strings. */
export async function query<T = Row>(sql: string, params: Cell[] = []): Promise<T[]> {
  const conn = await (await db()).connect();
  try {
    const reader = await conn.runAndReadAll(sql, params as never);
    return reader.getRowObjectsJS().map((r) => normalise(r) as T);
  } finally {
    conn.closeSync();
  }
}

function normalise(r: Record<string, unknown>): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(r)) {
    if (typeof v === "bigint") out[k] = Number(v);
    else if (v instanceof Date) out[k] = v.toISOString().slice(0, 10);
    else if (v === undefined) out[k] = null;
    else out[k] = v as Cell;
  }
  return out;
}
