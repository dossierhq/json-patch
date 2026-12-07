import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test, vi } from "vitest";

const PLUGIN = fileURLToPath(new URL("./docblocks.ts", import.meta.url));
const OXLINT = fileURLToPath(new URL("../../../node_modules/.bin/oxlint", import.meta.url));

// Each test starts a real oxlint, which loads the plugin cold: well past vitest's 5 s default on a
// loaded runner. A hung oxlint is killed at 20 s, so the test fails with the spawn's own error.
vi.setConfig({ testTimeout: 30_000 });
const OXLINT_TIMEOUT_MS = 20_000;

/**
 * Runs the real oxlint with only `no-stacked-docblocks` on `source`, and returns the lines it
 * flags.
 */
function flaggedLines(source: string): number[] {
  const dir = mkdtempSync(join(tmpdir(), "no-stacked-docblocks-"));
  let output: string;
  try {
    writeFileSync(
      join(dir, ".oxlintrc.json"),
      JSON.stringify({
        plugins: [],
        jsPlugins: [{ name: "json-patch", specifier: PLUGIN }],
        rules: { "json-patch/no-stacked-docblocks": "error" },
      }),
    );
    writeFileSync(join(dir, "fixture.ts"), source);
    try {
      output = execFileSync(OXLINT, ["-c", ".oxlintrc.json", "--format", "json", "fixture.ts"], {
        cwd: dir,
        encoding: "utf8",
        timeout: OXLINT_TIMEOUT_MS,
      });
    } catch (error) {
      // oxlint exits 1 when it reports an error; its JSON is still on stdout. Anything else (a
      // missing binary, a config or plugin that fails to load) is a real failure.
      const { status, stdout } = error as { status?: number | null; stdout?: string };
      if (status !== 1 || !stdout) throw error;
      output = stdout;
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const report = JSON.parse(output) as {
    diagnostics: { code: string; labels: { span: { line: number } }[] }[];
  };
  // Only this rule is on, so any other diagnostic (a parse error, a rule that threw) means the
  // rule didn't run as intended: fail rather than filter it away.
  const others = report.diagnostics.filter((d) => d.code !== "json-patch(no-stacked-docblocks)");
  expect(others).toEqual([]);
  return report.diagnostics.map((d) => d.labels[0]!.span.line);
}

test("flags a docblock left above a declaration inserted with its own docblock", () => {
  const source = [
    "/** Does a. */",
    "/** The limit. */",
    "const LIMIT = 1;",
    "export function a() { return LIMIT; }",
  ].join("\n");
  expect(flaggedLines(source)).toEqual([1]);
});

test("flags stacked docblocks on a class member and in an object literal", () => {
  const source = [
    "export class A {",
    "  /**",
    "   * Does b.",
    "   */",
    "  /** Does c. */",
    "  c() {}",
    "}",
    "export const o = {",
    "  /** Does d. */",
    "  /** Does e. */",
    "  e() {},",
    "};",
  ].join("\n");
  expect(flaggedLines(source)).toEqual([2, 9]);
});

test("leaves a file header apart from the first docblock, and line comments, alone", () => {
  const source = [
    "/** What this module is for. */",
    "",
    "/** Does a. */",
    "export function a() {}",
    "// A note.",
    "/** Does b. */",
    "export function b() {}",
    "/* not a docblock */",
    "/** Does c. */",
    "export function c() {}",
    "/** Does d. */ /** Does e. */",
    "export function e() {}",
  ].join("\n");
  expect(flaggedLines(source)).toEqual([]);
});
