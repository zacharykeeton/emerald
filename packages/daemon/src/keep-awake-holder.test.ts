import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn as nodeSpawn, spawnSync } from 'node:child_process';
import type { SpawnOptions } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { SessionInfo } from '@emerald/shared';
import { processIdentity } from '@emerald/shared/process-identity';
import { mkTemp, removeTemps } from '@emerald/shared/test-temp';
import { HOLDER_STOP_GRACE_MS, KeepAwakeHolder } from './keep-awake-holder.ts';
import type { HolderChild } from './keep-awake-holder.ts';

// M9 fix 1262: the daemon's keep-awake helper, with a fake spawner and
// node's mock timers; the last case runs real processes.

const COMMAND = { exe: 'C:\\x\\Emerald.exe', args: ['--emerald-keep-awake-holder'] };
const HOME = path.join('C:\\h', '.emerald');

const session = (id: string, over: Partial<SessionInfo> = {}): SessionInfo =>
  ({ id, kind: 'agent', state: 'idle', claudeSessionId: 'c-' + id, command: null, removedAt: null, ...over }) as SessionInfo;

class FakeChild extends EventEmitter {
  readonly pid: number | undefined;
  connected = true;
  kills = 0;
  constructor(pid: number | undefined) {
    super();
    this.pid = pid;
  }
  disconnect(): void {
    this.connected = false;
  }
  kill(): void {
    this.kills++;
  }
}

function rig(platform: NodeJS.Platform = 'win32', lingerMs = 3000) {
  const lines: string[] = [];
  const spawns: Array<{ command: string; args: string[]; options: SpawnOptions; child: FakeChild }> = [];
  const add = (msg: string) => void lines.push(msg);
  const holder = new KeepAwakeHolder({
    log: { info: add, warn: add, error: add },
    platform,
    home: HOME,
    daemonPid: 77,
    lingerMs,
    spawn: (command, args, options) => {
      const child = new FakeChild(100 + spawns.length);
      if (platform !== 'win32') child.connected = false;
      spawns.push({ command, args, options, child });
      return child as unknown as HolderChild;
    },
  });
  const work = (id = 'a') => holder.sessionChanged(session(id, { state: 'working' }));
  const rest = (id = 'a') => holder.sessionChanged(session(id, { state: 'done' }));
  // A window said the setting and has closed, the state the helper is for.
  const closedWindow = (mode: 'off' | 'working' | 'always' = 'working') => {
    const window = {};
    holder.set(window, mode, COMMAND);
    holder.detach(window);
  };
  return { holder, lines, spawns, work, rest, closedWindow };
}

const runAsNode = process.env['ELECTRON_RUN_AS_NODE'];
beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
afterEach(async () => {
  mock.timers.reset();
  if (runAsNode === undefined) delete process.env['ELECTRON_RUN_AS_NODE'];
  else process.env['ELECTRON_RUN_AS_NODE'] = runAsNode;
  await removeTemps();
});

test('holder: a daemon no window has told holds nothing while a session works (M9 fix 1262)', () => {
  const r = rig();
  r.work();
  assert.equal(r.spawns.length, 0);
  assert.deepEqual(r.lines, []);
});

test('holder: nothing starts while a window is attached; its close starts one windowless holder, not detached and not as Node (M9 fix 1262)', () => {
  process.env['ELECTRON_RUN_AS_NODE'] = '1';
  const r = rig();
  const window = {};
  r.work();
  r.holder.set(window, 'working', COMMAND);
  assert.equal(r.spawns.length, 0);
  assert.deepEqual(r.lines, ['keep awake: a window says while a session works']);
  r.holder.detach(window);
  assert.equal(r.spawns.length, 1);
  const { command, args, options } = r.spawns[0]!;
  assert.equal(command, COMMAND.exe);
  assert.deepEqual(args, ['--emerald-keep-awake-holder', '--user-data-dir=' + path.join(HOME, 'keep-awake-holder')]);
  assert.deepEqual(options.stdio, ['ignore', 'ignore', 'ignore', 'ipc']);
  assert.equal(options.windowsHide, true);
  assert.ok(!options.detached, 'the job object is what ends it with the daemon');
  assert.ok(!('ELECTRON_RUN_AS_NODE' in options.env!));
  assert.equal(Object.keys(options.env!).length, Object.keys(process.env).length - 1, 'the rest of the environment goes along');
  assert.equal(r.lines.at(-1), 'keep awake: holder started (pid 100), 1 working with no window');
  r.spawns[0]!.child.emit('message', { held: 1, started: true });
  assert.match(r.lines.at(-1)!, /^keep awake: holder held \(pid 100, isStarted true\) in \d+ ms$/);
});

test('holder: the last session stopping lingers, then stops it; one working again inside the linger keeps it (M9 fix 1262)', () => {
  const r = rig();
  r.closedWindow();
  r.work('a');
  r.work('b');
  r.rest('a');
  mock.timers.tick(10_000);
  assert.equal(r.spawns[0]!.child.connected, true, 'one still works');
  r.rest('b');
  mock.timers.tick(2999);
  r.work('b');
  mock.timers.tick(10_000);
  assert.equal(r.spawns.length, 1);
  assert.equal(r.spawns[0]!.child.connected, true);
  r.holder.sessionRemoved('b');
  mock.timers.tick(3000);
  assert.equal(r.spawns[0]!.child.connected, false);
  assert.equal(r.lines.at(-1), 'keep awake: holder stopped (pid 100), nothing worked for 3 s');
  r.spawns[0]!.child.emit('exit', 0);
  mock.timers.tick(HOLDER_STOP_GRACE_MS);
  assert.equal(r.spawns[0]!.child.kills, 0, 'it left by itself');
  assert.equal(r.lines.at(-1), 'keep awake: holder stopped (pid 100), nothing worked for 3 s', 'an exit asked for is no line');
});

test('holder: one that does not leave on the disconnect is killed after the grace (M9 fix 1262)', () => {
  const r = rig();
  r.closedWindow();
  r.work();
  r.holder.stopNow('the daemon is exiting');
  assert.equal(r.lines.at(-1), 'keep awake: holder stopped (pid 100), the daemon is exiting');
  mock.timers.tick(HOLDER_STOP_GRACE_MS - 1);
  assert.equal(r.spawns[0]!.child.kills, 0);
  mock.timers.tick(1);
  assert.equal(r.spawns[0]!.child.kills, 1);
});

test('holder: a window attaching stops it at once, and only the last one to close starts it again (M9 fix 1262)', () => {
  const r = rig();
  r.closedWindow();
  r.work();
  const one = {};
  const two = {};
  r.holder.set(one, 'working', COMMAND);
  assert.equal(r.lines.at(-1), 'keep awake: holder stopped (pid 100), a window attached');
  assert.equal(r.lines.filter((l) => l.includes('a window says')).length, 1, 'the same mode is one line');
  r.holder.set(two, 'working', COMMAND);
  r.holder.detach(one);
  r.holder.detach(one);
  r.holder.detach({});
  assert.equal(r.spawns.length, 1);
  r.holder.detach(two);
  assert.equal(r.spawns.length, 2);
});

test('holder: Off holds nothing, and Always with no window holds only while something works (M9 fix 1262)', () => {
  const off = rig();
  off.work();
  off.closedWindow('off');
  assert.equal(off.spawns.length, 0);
  assert.deepEqual(off.lines, ['keep awake: a window says off']);
  const always = rig();
  always.closedWindow('always');
  assert.equal(always.spawns.length, 0);
  always.work();
  assert.equal(always.spawns.length, 1);
  always.rest();
  mock.timers.tick(3000);
  assert.equal(always.lines.at(-1), 'keep awake: holder stopped (pid 100), nothing worked for 3 s');
});

test('holder: an exit nobody asked for is logged and not started again until the work has stopped and started (M9 fix 1262)', () => {
  const r = rig();
  r.closedWindow();
  r.work('a');
  r.spawns[0]!.child.emit('exit', 5);
  assert.equal(r.lines.at(-1), 'keep awake: holder exited (pid 100, code 5)');
  r.work('b');
  assert.equal(r.spawns.length, 1);
  r.rest('a');
  r.rest('b');
  r.work('a');
  assert.equal(r.spawns.length, 2);
});

test('holder: an exit inside the linger leaves the next work free to start one (M9 fix 1262)', () => {
  const r = rig();
  r.closedWindow();
  r.work();
  r.rest();
  r.spawns[0]!.child.emit('exit', 1);
  mock.timers.tick(3000);
  assert.equal(r.lines.at(-1), 'keep awake: holder exited (pid 100, code 1)', 'nothing left to stop');
  r.work();
  assert.equal(r.spawns.length, 2);
});

test('holder: a spawn error and the holder saying why are one failed line each (M9 fix 1262)', () => {
  const r = rig();
  r.closedWindow();
  r.work('a');
  r.spawns[0]!.child.emit('message', { error: 'not an Electron main process' });
  assert.equal(r.lines.at(-1), 'keep awake: holder failed: not an Electron main process');
  r.spawns[0]!.child.emit('error', new Error('spawn C:\\x\\Emerald.exe ENOENT'));
  assert.equal(r.lines.at(-1), 'keep awake: holder failed: spawn C:\\x\\Emerald.exe ENOENT');
  r.work('b');
  assert.equal(r.spawns.length, 1);
});

test('holder: a Mac runs caffeinate on the daemon pid and kills it; elsewhere one line says nothing holds (M9 fix 1262)', () => {
  const mac = rig('darwin');
  mac.closedWindow();
  mac.work();
  assert.equal(mac.spawns[0]!.command, 'caffeinate');
  assert.deepEqual(mac.spawns[0]!.args, ['-i', '-w', '77']);
  mac.holder.stopNow('the daemon is exiting');
  assert.equal(mac.spawns[0]!.child.kills, 1);
  const linux = rig('linux');
  linux.closedWindow();
  linux.work('a');
  linux.work('b');
  linux.rest('a');
  linux.rest('b');
  linux.work('a');
  assert.equal(linux.spawns.length, 0);
  assert.deepEqual(linux.lines.slice(1), ['keep awake: no holder on linux']);
});

test('holder: a switch dialog raised mid-turn counts as working (M9 fix 1262)', () => {
  const r = rig();
  r.closedWindow();
  r.holder.sessionChanged(session('a', { state: 'needs-input', needsInputReason: 'switch', liveReply: null, liveTool: null, liveVerb: 'Grinding' }));
  assert.equal(r.spawns.length, 1);
});

// The real spawn under a real parent, killed hard and alone: the job object
// libuv puts a non-detached child in ends it. A `detached` here would leave
// a holder behind every daemon that crashed.
test('holder: it ends with a daemon killed hard, without its tree (M9 fix 1262)', { skip: process.platform !== 'win32' }, async () => {
  mock.timers.reset();
  const dir = mkTemp('emerald-holder-');
  const script = path.join(dir, 'daemon.mjs');
  const moduleUrl = pathToFileURL(path.join(import.meta.dirname, 'keep-awake-holder' + path.extname(import.meta.filename))).href;
  fs.writeFileSync(
    script,
    `import { KeepAwakeHolder } from ${JSON.stringify(moduleUrl)};
const say = (msg) => { const m = /holder started \\(pid (\\d+)\\)/.exec(msg); if (m) console.log(JSON.stringify({ pid: Number(m[1]), at: Date.now() })); };
const holder = new KeepAwakeHolder({ log: { info: say, warn: console.error, error: console.error }, platform: 'win32', home: ${JSON.stringify(dir)}, daemonPid: process.pid, lingerMs: 1000 });
const window = {};
holder.set(window, 'working', { exe: process.execPath, args: ['-e', 'setTimeout(() => {}, 60000)', '--'] });
holder.detach(window);
holder.sessionChanged({ id: 'a', state: 'working' });
setInterval(() => {}, 1000);
`,
  );
  const daemon = nodeSpawn(process.execPath, [script], { stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true });
  let standIn: { pid: number; at: number } | null = null;
  try {
    standIn = await new Promise<{ pid: number; at: number }>((resolve, reject) => {
      let out = '';
      daemon.stdout.on('data', (chunk: Buffer) => {
        out += chunk.toString('utf8');
        if (out.includes('\n')) resolve(JSON.parse(out) as { pid: number; at: number });
      });
      daemon.once('exit', (code) => reject(new Error(`the scratch daemon left with ${code}`)));
    });
    assert.equal(processIdentity(standIn.pid, standIn.at), 'same', 'the stand-in is up');
    spawnSync('taskkill', ['/pid', String(daemon.pid), '/f'], { windowsHide: true });
    let read = processIdentity(standIn.pid, standIn.at);
    for (const end = Date.now() + 5000; read !== 'gone' && read !== 'other' && Date.now() < end; read = processIdentity(standIn.pid, standIn.at)) await new Promise((r) => setTimeout(r, 100));
    assert.ok(read === 'gone' || read === 'other', `the stand-in went with its daemon, read ${read}`);
  } finally {
    daemon.kill();
    if (standIn !== null && processIdentity(standIn.pid, standIn.at) === 'same') process.kill(standIn.pid);
  }
});
