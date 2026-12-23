import assert from "node:assert/strict";
import test from "node:test";
import plugin from "./index.ts";

test("only the explicit run command starts a local replay", async () => {
  const commands = [];
  plugin.setup({ registerCommand: command => commands.push(command) });
  assert.deepEqual(commands.map(command => command.name), ["csv-retry"]);
  const { handler } = commands[0];
  const help = await handler("");
  assert.match(help, /Type \/csv-retry run/);
  assert.equal(await handler("run january"), help);

  const result = await handler("run");
  assert.match(result, /recovered 100,000 rows/);
  assert.match(result, /queue was idle/);
  assert.match(result, /December was rejected/);
  assert.match(result, /passed its checksum/);
  assert.match(result, /second result/);
});
