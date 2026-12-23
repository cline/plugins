# csv-retry-lab

Your CSV worker saved a file, but the caller missed the reply. Should the caller
reuse the request ID? Try both choices against a local SQLite worker before
wiring retries into your app.

## Install

Use a plugin-enabled Cline CLI with a trusted Node 24.20 or later on the 24.x
line on `PATH`, npm and a writable temporary directory. From this repository
after reviewing the plugin and its dependency, run

```sh
cline plugin install ./plugins/csv-retry-lab --cwd .
```

Start a new interactive Cline session in that directory. Check that Cline lists
`/csv-retry` as a plugin command before using it.

## Try it

```text
/csv-retry
/csv-retry run
```

The first command shows help. The second queues a synthetic November export
and ignores the worker's successful reply. Check three outcomes.

- Repeat `report-1` for November. You recover 100,000 rows and no pending work.
- Reuse `report-1` for December. The worker rejects the changed input.
- Submit November under `report-2`. You get two saved results with the same digest.

The command reads the original CSV back and verifies its byte count and SHA-256.
In your app, persist one ID per export request before dispatch and scope lookups
to the caller. Test that a conflicting retry leaves the original file intact.
Concurrent workers can still repeat computation. This exercise checks saved
results after sequential retries.

To adapt the example, start with [the worker source](https://github.com/primitivesystemsdev/examples/blob/d4dea3a4e5e0606033374d96331bca10a6dedfd2/examples/first-export/worker.mjs).
Replace `buildExport` with your calculation. Keep `saveRequest` and the
conditional update in `finishExport` together with their retry tests.

## What runs locally

Installation uses npm to fetch `@primitivesystemsdev/first-worker@0.1.1`.
Only `/csv-retry run` starts Node processes, with fixed arguments and a fresh
temporary directory. The plugin removes that directory on return. Abrupt
termination can leave a `cline-csv-` directory in temporary storage.

The command takes no project data, credentials or paths. It needs no external
service, registers no model tools or hooks and returns a summary without CSV
contents. It never submits a prompt.

## Test from a checkout

To run the same checks without a Cline session, copy this plugin directory
outside the collection and run these commands in the copy. Keep `node_modules`
out of the collection so its validator can run.

```sh
npm install --ignore-scripts --no-package-lock
node --test index.test.mjs
```
