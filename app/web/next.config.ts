import type { NextConfig } from "next";

const config: NextConfig = {
  // DuckDB is a native module: load it from node_modules at runtime, don't bundle it.
  serverExternalPackages: ["@duckdb/node-api"],
};

export default config;
