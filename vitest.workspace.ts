import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  "packages/shared/vitest.config.ts",
  "packages/sdk/vitest.config.ts",
  "apps/api/vitest.config.ts",
  "apps/worker/vitest.config.ts",
]);
