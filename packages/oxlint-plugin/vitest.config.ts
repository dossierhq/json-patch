import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Each rule test starts a real oxlint, which loads the plugin cold: well past vitest's 5 s
    // default on a loaded runner.
    testTimeout: 30_000,
  },
});
