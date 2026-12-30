// M9 fix 1276: a kill whose console-list helper gives no list ends nothing by
// number. The repo's own three files laid over a temp copy of the installed
// node-pty lib (so it tests these copies whatever the postinstall did), with
// stub text over the copy's helper: no real pty and no native module.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { LAID_FILES } from './patch-node-pty.mjs';

const win = process.platform === 'win32';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PID = 424242;

const THROWS = "throw new Error('AttachConsole failed');\n";
const ANSWERS = 'process.send({ consoleProcessList: [11, 22] });\nprocess.exit(0);\n';
const HANGS = 'setInterval(() => {}, 1000);\n';

let WindowsPtyAgent = null;
let helper = null;
let tmp = null;
if (win) {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'emerald-agent-test-'));
  fs.cpSync(path.join(root, 'node_modules', 'node-pty', 'lib'), path.join(tmp, 'lib'), { recursive: true });
  for (const { rel } of LAID_FILES) fs.copyFileSync(path.join(root, 'scripts', 'node-pty', 'lib', rel), path.join(tmp, 'lib', rel));
  helper = path.join(tmp, 'lib', 'conpty_console_list_agent.js');
  const require = createRequire(import.meta.url);
  // The throwing helper's stack goes nowhere near the test's own output: the
  // daemon forks it silent as well (hidden-console-agent.ts).
  const cp = require('node:child_process');
  const fork = cp.fork;
  cp.fork = (file, args) => fork(file, args, { silent: true, windowsHide: true });
  WindowsPtyAgent = require(path.join(tmp, 'lib', 'windowsPtyAgent.js')).WindowsPtyAgent;
}

after(() => {
  if (tmp !== null) fs.rmSync(tmp, { recursive: true, force: true });
});

// The agent with none of its constructor run, which would start a shell.
function agent(stub) {
  fs.writeFileSync(helper, stub);
  const a = Object.create(WindowsPtyAgent.prototype);
  a._innerPid = PID;
  return a;
}

async function timed(p) {
  const t0 = Date.now();
  return { list: await p, ms: Date.now() - t0 };
}

const opts = { skip: !win };

test('a helper that throws gives an empty list as soon as it exits, not the shell pid after 5 s', opts, async () => {
  const { list, ms } = await timed(agent(THROWS)._getConsoleProcessList());
  assert.deepEqual(list, []);
  assert.ok(ms < 3000, `resolved after ${ms} ms`);
});

test('a helper that answers gives its list, whatever its exit does after', opts, async () => {
  const { list } = await timed(agent(ANSWERS)._getConsoleProcessList());
  assert.deepEqual(list, [11, 22]);
});

test('a helper that hangs gives an empty list once the 5 s timer ends it', opts, async () => {
  const { list, ms } = await timed(agent(HANGS)._getConsoleProcessList());
  assert.deepEqual(list, []);
  assert.ok(ms >= 4900 && ms < 7000, `resolved after ${ms} ms`);
});

test('kill() on the system ConPTY with a helper that throws ends no process by number', opts, async () => {
  const a = agent(THROWS);
  a._useConpty = true;
  a._useConptyDll = false;
  a._pty = 1;
  a._inSocket = {};
  a._outSocket = {};
  a._ptyNative = { kill() {} };
  a._conoutSocketWorker = { dispose() {} };
  const calls = [];
  const real = process.kill;
  // The recorder stays for the whole 6 s, so the pending kill can never reach
  // the real process.kill; the helper has long exited by then.
  process.kill = (...args) => {
    calls.push(args);
    return true;
  };
  try {
    a.kill();
    await new Promise((r) => setTimeout(r, 6000));
  } finally {
    process.kill = real;
  }
  assert.deepEqual(calls, []);
});
