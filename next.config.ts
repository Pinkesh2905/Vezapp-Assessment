import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The SQL sandbox reads these files from disk at run time, so the build cannot see that they are
  // needed. Without this, "Run Query" and SQL auto-scoring fail on Vercel.
  outputFileTracingIncludes: {
    "/api/**": ["./sandbox/**/*", "./node_modules/sql.js/dist/sql-wasm.js", "./node_modules/sql.js/dist/sql-wasm.wasm"],
  },
};

export default nextConfig;
