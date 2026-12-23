import type { AgentPlugin, AgentPluginCommand } from "@cline/sdk";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const exec = promisify(execFile);
const usage = [
  "What if your worker commits an export but you miss its reply?",
  "Type /csv-retry run to launch local Node processes with synthetic data.",
  "They use a fresh temporary SQLite database and remove it afterwards.",
].join("\n");

async function replay() {
  const worker = createRequire(import.meta.url).resolve(
    "@primitivesystemsdev/first-worker/examples/first-export/worker.mjs",
  );
  const cwd = await mkdtemp(join(tmpdir(), "cline-csv-"));
  try {
    // The Cline host can be a compiled executable. Use Node on PATH.
    const run = (args: string[], maxBuffer = 8_192) => exec("node", args, {
      cwd, env: { PATH: process.env.PATH }, timeout: 4_000, maxBuffer,
    });
    const minor = /^v24\.(\d+)\./.exec((await run(["--version"])).stdout)?.[1];
    if (!minor || Number(minor) < 20) {
      return "The CSV worker needs Node 24.20 or later on the 24.x line on PATH.";
    }
    const call = async (...args: string[]) =>
      JSON.parse((await run([worker, ...args])).stdout);

    const first = "report-1";
    const month = "2026-11";
    const pending = await call("request", first, month);
    assert.equal(pending.status, "pending");
    await run([worker, "work-next"]); // Ignore the reply after the worker commits.

    const saved = await call("request", first, month);
    assert.deepEqual(saved, {
      id: first, month, status: "succeeded", rows: 100_000, bytes: 2_377_880,
      sha256: "0521686ea4ff8ff6890666933705c377ba11b5cbc4a9bc39f91a015d6b43b10e",
    });
    assert.equal((await call("work-next")).status, "idle");
    await assert.rejects(call("request", first, "2026-12"), {
      code: 1, stderr: /report-1 is already saved for 2026-11/,
    });

    const second = "report-2";
    assert.equal((await call("request", second, month)).status, "pending");
    const duplicate = await call("work-next");
    assert.deepEqual(duplicate, { ...saved, id: second });
    assert.deepEqual(await call("status", first), saved);

    // Read the actual file back after the retries. Keep its contents out of chat.
    const { stdout: csv } = await run([worker, "csv", first], 2_500_000);
    assert.equal(Buffer.byteLength(csv), saved.bytes);
    assert.equal(createHash("sha256").update(csv).digest("hex"), saved.sha256);

    return [
      "Ignored the completion reply for report-1.",
      `Same ID and month recovered ${saved.rows.toLocaleString("en-US")} rows. The queue was idle.`,
      "Same ID with December was rejected. The saved November CSV passed its checksum.",
      `New ID saved a second result. ${saved.id} and ${duplicate.id} have the same SHA-256.`,
      "Save the request ID before submitting. Reuse it on retry and reject changed inputs.",
    ].join("\n");
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}

const plugin: AgentPlugin = {
  name: "csv-retry-lab",
  manifest: { capabilities: ["commands"] },
  setup(api: { registerCommand(command: AgentPluginCommand): void }) {
    api.registerCommand({
      name: "csv-retry",
      description: "Compare two ways to retry a local CSV export after losing the reply.",
      async handler(input: string) {
        if (input.trim() !== "run") return usage;
        try {
          return await replay();
        } catch (error) {
          if (error instanceof assert.AssertionError) {
            return "CSV replay failed a retry or file integrity check. Run the plugin test to reproduce it.";
          }
          return "CSV replay failed. Check the plugin install, Node 24.20+ (24.x) on PATH and a writable temp directory.";
        }
      },
    });
  },
};

export default plugin;
