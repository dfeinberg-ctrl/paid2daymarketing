import type { NextConfig } from "next";

const config: NextConfig = {
  // DuckDB is a native module: load it from node_modules at runtime, don't bundle it.
  serverExternalPackages: ["@duckdb/node-api"],
  // Ship the marts snapshot with every server function (Vercel).
  outputFileTracingIncludes: { "/**": ["./data/marts.duckdb", "./node_modules/@duckdb/node-bindings-linux-x64/**"] },
};

export default config;
