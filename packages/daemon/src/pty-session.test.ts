import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { setTimeout as sleep } from 'node:timers/promises';
import fs from 'node:fs';
import path from 'node:path';
import { mkTemp, removeTemps } from '@emerald/shared/test-temp';
import { PROMPT_WRAPPER } from './launchers/shell.ts';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { PtySession, clampPtySize, conptyChoice, stampEnv, type PtyHandle } from './pty-session.ts';

// A scriptable stand-in for node-pty so the batching rules can be tested
// without a real process.
class FakePty implements PtyHandle {
  readonly pid = 4242;
  writes: string[] = [];
  resizes: Array<[number, number]> = [];
  killed = 0;
  paused = 0;
  resumed = 0;
  private dataListeners: Array<(d: string) => void> = [];
  private exitListeners: Array<(ev: { exitCode: number }) => void> = [];

  onData(listener: (data: string) => void) {
    this.dataListeners.push(listener);
    return { dispose: () => {} };
  }
  onExit(listener: (ev: { exitCode: number }) => void) {
    this.exitListeners.push(listener);
    return { dispose: () => {} };
  }
  write(data: string) { this.writes.push(data); }
  resize(cols: number, rows: number) { this.resizes.push([cols, rows]); }
  kill() {
    this.killed++;
    if (this.exitListeners.length === 0) return;
    // Real node-pty reports exit asynchronously.
    setImmediate(() => this.emitExit(0));
  }
  pause() { this.paused++; }
  resume() { this.resumed++; }

  emitData(s: string) { for (const l of this.dataListeners) l(s); }
  emitExit(code: number) { for (const l of this.exitListeners) l({ exitCode: code }); }
}

function collector() {
  const chunks: Array<{ text: string; replay: boolean }> = [];
  const sink = (chunk: Buffer, replay: boolean) => chunks.push({ text: chunk.toString(), replay });
  return { chunks, sink };
}

test('stampEnv adds identity and strips inherited supervisor markers', () => {
  const env = stampEnv(
    { PATH: 'x', EMERALD_SESSION_ID: 'old', EMERALD_HOOK_PORT: '1', ELECTRON_RUN_AS_NODE: '1', UNDEF: undefined },
    { sessionId: 'new' },
  );
  assert.deepEqual(env, { PATH: 'x', TERM: 'xterm-256color', COLORTERM: 'truecolor', EMERALD_SESSION_ID: 'new' });
  const nested = stampEnv(
    {
      CLAUDECODE: '1',
      CLAUDE_CODE_CHILD_SESSION: '1',
      CLAUDE_CODE_SESSION_ID: 'parent',
      CLAUDE_JOB_DIR: 'C:/jobs/x',
      CLAUDE_EFFORT: 'xhigh',
      AI_AGENT: 'agent',
      TRACEPARENT: '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01',
      CLAUDE_CODE_USE_BEDROCK: '1',
      CLAUDE_CODE_MAX_OUTPUT_TOKENS: '8000',
      ORCA_AGENT_HOOK_PORT: '5555',
      ORCA_PANE_KEY: 'p',
    },
    { sessionId: 's' },
  );
  assert.deepEqual(nested, {
    CLAUDE_CODE_USE_BEDROCK: '1',
    CLAUDE_CODE_MAX_OUTPUT_TOKENS: '8000',
    TERM: 'xterm-256color',
    COLORTERM: 'truecolor',
    EMERALD_SESSION_ID: 's',
  });
  const withHook = stampEnv({}, { sessionId: 's', hookPort: 47123, hookToken: 't' });
  assert.deepEqual(withHook, {
    TERM: 'xterm-256color',
    COLORTERM: 'truecolor',
    EMERALD_SESSION_ID: 's',
    EMERALD_HOOK_PORT: '47123',
    EMERALD_HOOK_TOKEN: 't',
  });
  // M9 fix 351: the daemon's own home and pipe pass through, so an emerald
  // command typed into a pane reaches this daemon; every other EMERALD_* is
  // still stripped, and an empty one is not passed.
  const privatePair = stampEnv(
    { EMERALD_HOME: 'C:/tmp/home', EMERALD_PIPE: '\\\\.\\pipe\\emmerd-private', EMERALD_WINDOW: 'background', EMERALD_CLAUDE_HOME: 'x', EMERALD_SESSION_ID: 'old' },
    { sessionId: 's' },
  );
  assert.deepEqual(privatePair, {
    TERM: 'xterm-256color',
    COLORTERM: 'truecolor',
    EMERALD_HOME: 'C:/tmp/home',
    EMERALD_PIPE: '\\\\.\\pipe\\emmerd-private',
    EMERALD_SESSION_ID: 's',
  });
  assert.equal('EMERALD_PIPE' in stampEnv({ EMERALD_PIPE: '' }, { sessionId: 's' }), false);
});

test("stampEnv lays the registry's variables over the base, every spelling the base had dropped and a stripped name dropped from either (M9 fixes 971 and 996)", () => {
  assert.deepEqual(
    stampEnv(
      { PATH: 'old', path: 'older', pathext: '.Y', X: '1', EMERALD_HOME: 'C:\\h' },
      { sessionId: 's', registry: { Path: 'C:\\fresh', PATHEXT: '.X', NO_COLOR: '1', EMERALD_PIPE: 'p' } },
    ),
    {
      X: '1',
      Path: 'C:\\fresh',
      PATHEXT: '.X',
      TERM: 'xterm-256color',
      COLORTERM: 'truecolor',
      EMERALD_HOME: 'C:\\h',
      EMERALD_SESSION_ID: 's',
    },
  );
});

test('stampEnv drops an inherited emerald mod from CLAUDE_CODE_PLUGIN_DIRS and keeps the rest (M9 fix 833)', () => {
  const root = mkTemp('emerald-833-');
  const mod = path.join(root, 'mod');
  const other = path.join(root, 'other');
  for (const [dir, name] of [[mod, 'emerald'], [other, 'other']] as const) {
    fs.mkdirSync(path.join(dir, '.claude-plugin'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), JSON.stringify({ name }));
  }
  // Claude Code splits the variable on path.delimiter (M9 fix 1018).
  assert.equal(stampEnv({ PATH: 'x', CLAUDE_CODE_PLUGIN_DIRS: [mod, other].join(path.delimiter) }, { sessionId: 's' })['CLAUDE_CODE_PLUGIN_DIRS'], other);
  const alone = stampEnv({ PATH: 'x', claude_code_plugin_dirs: mod }, { sessionId: 's' });
  assert.deepEqual(Object.keys(alone).filter((k) => k.toUpperCase() === 'CLAUDE_CODE_PLUGIN_DIRS'), [], 'no such key in any case');
});

test('stampEnv strips the terminal the daemon was born in and says what the pane is', () => {
  const env = stampEnv(
    {
      PATH: 'x',
      NO_COLOR: '1',
      FORCE_COLOR: '0',
      CLICOLOR: '1',
      CLICOLOR_FORCE: '1',
      TERM_PROGRAM: 'WindowsTerminal',
      TERM_PROGRAM_VERSION: '1.22',
      WT_SESSION: 'abc',
      WT_PROFILE_ID: 'def',
      CLAUDE_CODE_SESSION_ATTENDED: '1',
      TERM: 'dumb',
      COLORTERM: 'no',
    },
    { sessionId: 's' },
  );
  assert.deepEqual(env, { PATH: 'x', TERM: 'xterm-256color', COLORTERM: 'truecolor', EMERALD_SESSION_ID: 's' });
});

test('stampEnv keeps SSH_CONNECTION, which the relay puts on the daemon for every session (M9 fix 1091)', () => {
  assert.equal(stampEnv({ PATH: 'x', SSH_CONNECTION: '10.0.0.5 51234 10.0.0.9 22' }, { sessionId: 's' })['SSH_CONNECTION'], '10.0.0.5 51234 10.0.0.9 22');
});

test('output is batched until the flush tick', async () => {
  const fake = new FakePty();
  const s = new PtySession(fake, { flushIntervalMs: 20, earlyFlushBytes: 1000 });
  const { chunks, sink } = collector();
  s.attach(sink);
  assert.deepEqual(chunks, [{ text: '', replay: true }]);

  fake.emitData('a');
  fake.emitData('b');
  fake.emitData('c');
  assert.equal(chunks.length, 1, 'nothing delivered before the tick');
  await sleep(40);
  assert.deepEqual(chunks[1], { text: 'abc', replay: false });
  assert.equal(s.ring.readAll().toString(), 'abc');
});

test('reaching the early flush threshold delivers immediately', () => {
  const fake = new FakePty();
  const s = new PtySession(fake, { flushIntervalMs: 10_000, earlyFlushBytes: 8 });
  const { chunks, sink } = collector();
  s.attach(sink);
  fake.emitData('1234');
  assert.equal(chunks.length, 1);
  fake.emitData('5678');
  assert.deepEqual(chunks[1], { text: '12345678', replay: false });
});

test('attach replays scrollback including bytes still pending in the batch', () => {
  const fake = new FakePty();
  const s = new PtySession(fake, { flushIntervalMs: 10_000, earlyFlushBytes: 1000 });
  fake.emitData('early ');
  fake.emitData('output');
  const { chunks, sink } = collector();
  s.attach(sink);
  assert.deepEqual(chunks, [{ text: 'early output', replay: true }]);
  fake.emitData('more');
  s.detach(sink);
  fake.emitData('!');
  const second = collector();
  s.attach(second.sink);
  assert.deepEqual(second.chunks, [{ text: 'early outputmore!', replay: true }]);
  assert.equal(chunks.length, 1, 'detached sink saw nothing further');
});

test('replay is capped at the ring buffer size', () => {
  const fake = new FakePty();
  const s = new PtySession(fake, { flushIntervalMs: 10_000, earlyFlushBytes: 1000, ringBufferBytes: 5 });
  fake.emitData('abcdefgh');
  const { chunks, sink } = collector();
  s.attach(sink);
  assert.deepEqual(chunks, [{ text: 'defgh', replay: true }]);
});

test('exit flushes pending output first, then emits exit once, and later calls are no-ops', async () => {
  const fake = new FakePty();
  const s = new PtySession(fake, { flushIntervalMs: 10_000, earlyFlushBytes: 1000 });
  const { chunks, sink } = collector();
  s.attach(sink);
  const order: string[] = [];
  s.on('exit', (code) => order.push(`exit:${code}`));
  fake.emitData('bye');
  fake.emitExit(3);
  fake.emitExit(3);
  assert.deepEqual(chunks[1], { text: 'bye', replay: false });
  assert.deepEqual(order, ['exit:3']);
  assert.equal(s.exited, true);
  assert.equal(s.exitCode, 3);

  s.write('ignored');
  s.resize(10, 10);
  s.kill();
  s.pause();
  assert.deepEqual(fake.writes, []);
  assert.deepEqual(fake.resizes, []);
  assert.equal(fake.killed, 0);
  assert.equal(fake.paused, 0);
});

test('write, resize, pause and resume pass through while alive', () => {
  const fake = new FakePty();
  const s = new PtySession(fake);
  s.write('dir\r');
  s.resize(120, 40);
  s.resize(0, -5);
  s.pause();
  s.pause();
  s.resume();
  s.resume();
  assert.deepEqual(fake.writes, ['dir\r']);
  assert.deepEqual(fake.resizes, [[120, 40], [1, 1]]);
  assert.equal(fake.paused, 1);
  assert.equal(fake.resumed, 1);
});

test('a resize past 1000 by 1000 is clamped and said once (fix 504)', () => {
  const fake = new FakePty();
  const told: string[] = [];
  const s = new PtySession(fake, { onClamp: (t) => told.push(t) });
  s.resize(40000, 20000);
  assert.deepEqual(fake.resizes, [[1000, 1000]]);
  assert.deepEqual(told, ['resize clamped to 1000x1000 from 40000x20000']);
  s.resize(5000, 10);
  assert.deepEqual(fake.resizes, [[1000, 1000], [1000, 10]]);
  assert.equal(told.length, 1, 'told once for the session');
});

test('a spawn size past the ceiling is clamped by the constructor, and the floor is 1 (fix 504)', () => {
  const told: string[] = [];
  new PtySession(new FakePty(), { cols: 5000, rows: 24, onClamp: (t) => told.push(t) });
  assert.deepEqual(told, ['resize clamped to 1000x24 from 5000x24']);
  assert.deepEqual(clampPtySize(0, 0), { cols: 1, rows: 1 });
  assert.deepEqual(clampPtySize(80.7, 24.2), { cols: 80, rows: 24 });
});

// A test that spawns PowerShell or reads ConPTY runs on Windows alone (M9
// fix 1018); its assertions are as they were.
// M9 fix 1245: a Windows build under 22000 takes node-pty's bundled ConPTY,
// and EMERALD_CONPTY_DLL forces either way on Windows alone.
test('conptyChoice takes the bundled ConPTY below build 22000 and honours the override on Windows alone (fix 1245)', () => {
  assert.deepEqual(conptyChoice('win32', '10.0.19045', undefined), { dll: true, build: 19045, forced: false });
  assert.deepEqual(conptyChoice('win32', '10.0.21999', undefined), { dll: true, build: 21999, forced: false });
  assert.deepEqual(conptyChoice('win32', '10.0.22000', undefined), { dll: false, build: 22000, forced: false });
  assert.deepEqual(conptyChoice('win32', '10.0.26300', undefined), { dll: false, build: 26300, forced: false });
  assert.deepEqual(conptyChoice('win32', '10.0.26300', '1'), { dll: true, build: 26300, forced: true });
  assert.deepEqual(conptyChoice('win32', '10.0.19045', '0'), { dll: false, build: 19045, forced: true });
  assert.deepEqual(conptyChoice('win32', '10.0.26300', 'yes'), { dll: false, build: 26300, forced: false });
  assert.deepEqual(conptyChoice('darwin', '24.1.0', '1'), { dll: false, build: 0, forced: false });
  assert.equal(conptyChoice('win32', 'nonsense', undefined).build, 0);
});

// M9 fix 1245: the headless terminal's replies to a query go to the
// program when no window was attached as the query's chunk arrived, and
// never otherwise.
test('the daemon answers a query whose chunk came with no window attached, and only then (fix 1245)', async () => {
  const fake = new FakePty();
  const s = new PtySession(fake, { cols: 20, rows: 4 });
  fake.emitData('\x1b[c');
  await s.screen();
  assert.deepEqual(fake.writes, ['\x1b[?1;2c']);

  fake.writes = [];
  const { sink } = collector();
  s.attach(sink);
  fake.emitData('\x1b[c\x1b[6n');
  await s.screen();
  assert.deepEqual(fake.writes, [], 'a window attached answers for itself');

  s.detach(sink);
  fake.emitData('\x1b[2;3H\x1b[6n');
  await s.screen();
  assert.deepEqual(fake.writes, ['\x1b[2;3R']);
});

test('a window attaching before the parse gets the query as a replay and the daemon answers it once (fix 1245)', async () => {
  const fake = new FakePty();
  const s = new PtySession(fake, { cols: 20, rows: 4 });
  const { chunks, sink } = collector();
  fake.emitData('\x1b[c');
  s.attach(sink);
  await s.screen();
  assert.deepEqual(fake.writes, ['\x1b[?1;2c']);
  assert.deepEqual(chunks, [{ text: '\x1b[c', replay: true }]);
});

test('a window attached when the query came and gone before the parse leaves it unanswered, the accepted case (fix 1245)', async () => {
  const fake = new FakePty();
  const s = new PtySession(fake, { cols: 20, rows: 4 });
  const { sink } = collector();
  s.attach(sink);
  fake.emitData('\x1b[c');
  s.detach(sink);
  await s.screen();
  assert.deepEqual(fake.writes, []);
});

test('nothing is answered after the exit (fix 1245)', async () => {
  const fake = new FakePty();
  const s = new PtySession(fake, { cols: 20, rows: 4 });
  fake.emitExit(0);
  fake.emitData('\x1b[c');
  await s.screen();
  await sleep(50);
  assert.deepEqual(fake.writes, []);
});

const windowsOnly = { skip: process.platform !== 'win32' };

// M9 fix 1270: node-pty closes the pseudoconsole at every kill() until the
// process has gone, and the second close frees it twice.
test('a second kill before the exit, and a resize after the kill, never reach node-pty (fix 1270)', windowsOnly, () => {
  const fake = new FakePty();
  fake.kill = () => { fake.killed++; };
  const s = new PtySession(fake, { cols: 80, rows: 24 });
  s.resize(90, 30);
  s.kill();
  s.kill();
  s.resize(100, 40);
  assert.equal(fake.killed, 1);
  assert.deepEqual(fake.resizes, [[90, 30]]);
  fake.emitExit(0);
  assert.equal(s.exited, true);
  s.kill();
  assert.equal(fake.killed, 1);
});

test('a kill node-pty threw on can be tried again (fix 1270)', windowsOnly, () => {
  const fake = new FakePty();
  fake.kill = () => {
    fake.killed++;
    if (fake.killed === 1) throw new Error('no');
  };
  const s = new PtySession(fake);
  const warnings: unknown[] = [];
  s.on('warning', (err) => warnings.push(err));
  s.kill();
  s.kill();
  s.kill();
  assert.equal(warnings.length, 1);
  assert.equal(fake.killed, 2);
});

// A node script in a temp folder, for the bundled ConPTY tests below.
function scriptFile(prefix: string, body: string): string {
  const dir = fs.realpathSync.native(mkTemp('emerald-1245-'));
  const file = path.join(dir, `${prefix}-${randomBytes(4).toString('hex')}.js`);
  fs.writeFileSync(file, body);
  return file;
}

async function ringHolds(s: PtySession, re: RegExp, ms: number): Promise<boolean> {
  const deadline = Date.now() + ms;
  for (;;) {
    await s.screen();
    if (re.test(s.ring.readAll().toString('utf8'))) return true;
    if (Date.now() > deadline) return false;
    await sleep(25);
  }
}

test('the bundled ConPTY starts a program with no window attached at once, the daemon answering its DA1 (fix 1245)', windowsOnly, async () => {
  const file = scriptFile('ready', "process.stdout.write('ready-1245\\r\\n'); setTimeout(() => process.exit(0), 1500);\n");
  const t0 = Date.now();
  const s = PtySession.spawn({ file: process.execPath, args: [file], cwd: path.dirname(file), env: stampEnv(process.env, { sessionId: 'test-1245-c' }), cols: 80, rows: 24, useConptyDll: true });
  const exit = once(s, 'exit');
  try {
    assert.ok(await ringHolds(s, /ready-1245/, 2000), `no ready-1245 within 2000 ms of the spawn; got ${JSON.stringify(s.ring.readAll().toString('utf8'))}`);
    assert.ok(Date.now() - t0 < 2500);
    const [code] = await exit;
    assert.equal(code, 0);
  } finally {
    s.kill();
  }
});

const CURSOR_CHILD =
  "const E = String.fromCharCode(27);\n" +
  "process.stdin.setRawMode(true);\n" +
  "process.stdin.on('data', (d) => process.stdout.write('GOT:' + Buffer.from(d).toString('hex') + '\\r\\n'));\n" +
  "process.stdout.write(E + '[6n');\n" +
  "setTimeout(() => process.exit(0), 1500);\n";

test("the daemon answers a program's cursor query on the bundled ConPTY with no window, and not with one (fix 1245)", windowsOnly, async () => {
  const file = scriptFile('cursor', CURSOR_CHILD);
  const spawnIt = () => PtySession.spawn({ file: process.execPath, args: [file], cwd: path.dirname(file), env: stampEnv(process.env, { sessionId: 'test-1245-d' }), cols: 80, rows: 24, useConptyDll: true });
  const alone = spawnIt();
  try {
    assert.ok(await ringHolds(alone, /GOT:1b5b[0-9a-f]*52/, 3000), `no cursor reply read; got ${JSON.stringify(alone.ring.readAll().toString('utf8'))}`);
  } finally {
    alone.kill();
  }
  const watched = spawnIt();
  const { sink } = collector();
  watched.attach(sink);
  const exit = once(watched, 'exit');
  try {
    const timeout = sleep(15_000).then(() => 'timeout');
    assert.notEqual(await Promise.race([exit, timeout]), 'timeout', 'the child exits by itself');
    assert.doesNotMatch(watched.ring.readAll().toString('utf8'), /GOT:/);
  } finally {
    watched.kill();
  }
});

// Lines of `name|parent|path|command line` for every process whose name or
// command line the filter takes, read through a script file (as
// kill-guard.ts does), never by a pid remembered alone.
function runPs(script: string): string[] {
  const dir = mkTemp('emerald-1245-ps-');
  const file = path.join(dir, 'run.ps1');
  fs.writeFileSync(file, script + '\r\n');
  const r = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file], { encoding: 'utf8', windowsHide: true, timeout: 30_000 });
  return (r.stdout ?? '').split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== '');
}

function processLines(filter: string): string[] {
  return runPs(`Get-CimInstance Win32_Process | Where-Object { ${filter} } | ForEach-Object { "$($_.Name)|$($_.ParentProcessId)|$($_.ExecutablePath)|$($_.CommandLine)" }`);
}

async function until(read: () => boolean, ms: number): Promise<boolean> {
  const deadline = Date.now() + ms;
  for (;;) {
    if (read()) return true;
    if (Date.now() > deadline) return false;
    await sleep(250);
  }
}

for (const dll of [true, false]) {
  test(`a kill ends a shell's child on the ${dll ? 'bundled' : 'system'} ConPTY and leaves no OpenConsole.exe of ours (fix 1245)`, windowsOnly, async () => {
    const marker = `sleeper-1245-${randomBytes(4).toString('hex')}`;
    const dir = fs.realpathSync.native(mkTemp('emerald-1245-kill-'));
    const sleeper = path.join(dir, `${marker}.js`);
    fs.writeFileSync(sleeper, 'setTimeout(() => {}, 600000);\n');
    const s = PtySession.spawn({ file: 'powershell.exe', args: ['-NoProfile', '-NoExit'], cwd: dir, env: stampEnv(process.env, { sessionId: 'test-1245-f' }), cols: 120, rows: 30, useConptyDll: dll });
    const exit = once(s, 'exit');
    const sleepers = () => processLines(`$_.CommandLine -like '*${marker}*' -and $_.Name -eq 'node.exe'`);
    const consoles = () => processLines(`$_.Name -eq 'OpenConsole.exe' -and $_.ParentProcessId -eq ${process.pid} -and $_.ExecutablePath -like '*node-pty\\prebuilds*'`);
    try {
      s.write(`& '${process.execPath}' '${sleeper}'\r`);
      assert.ok(await until(() => sleepers().length > 0, 30_000), 'the sleeper started');
      if (dll) assert.ok(consoles().length > 0, 'the bundled ConPTY runs an OpenConsole.exe of ours');
      s.kill();
      const timeout = sleep(10_000).then(() => 'timeout');
      assert.notEqual(await Promise.race([exit, timeout]), 'timeout', 'exit within 10 s of the kill');
      assert.ok(await until(() => sleepers().length === 0, 10_000), `the sleeper outlived the kill: ${sleepers().join(' / ')}`);
      assert.ok(await until(() => consoles().length === 0, 10_000), `an OpenConsole.exe outlived the kill: ${consoles().join(' / ')}`);
    } finally {
      s.kill();
      // A sleeper the kill missed is ended here, found again by its
      // marker at this moment, so a failing run leaves nothing behind.
      runPs(`Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like '*${marker}*' } | ForEach-Object { taskkill /pid $_.ProcessId /t /f | Out-Null }`);
    }
  });
}

test('spawns powershell, captures its output and exit code', windowsOnly, async () => {
  const s = PtySession.spawn({
    file: 'powershell.exe',
    args: ['-NoProfile', '-NoLogo', '-Command', 'echo hi'],
    cwd: process.cwd(),
    env: stampEnv(process.env, { sessionId: 'test-session' }),
    cols: 80,
    rows: 24,
  });
  assert.ok(s.pid > 0);
  const { chunks, sink } = collector();
  s.attach(sink);
  const [code] = await once(s, 'exit');
  assert.equal(code, 0);
  const text = chunks.map((c) => c.text).join('');
  assert.match(text, /hi/);
  assert.match(s.ring.readAll().toString(), /hi/);
  // Attaching after exit still replays the full scrollback.
  const late = collector();
  s.attach(late.sink);
  assert.equal(late.chunks.length, 1);
  assert.equal(late.chunks[0]!.replay, true);
  assert.match(late.chunks[0]!.text, /hi/);
  // The M0 gotcha: kill after exit must not throw.
  assert.doesNotThrow(() => s.kill());
});

test('a stamped env var is visible inside the spawned shell', windowsOnly, async () => {
  const s = PtySession.spawn({
    file: 'powershell.exe',
    args: ['-NoProfile', '-NoLogo', '-Command', 'echo ("ID=" + $env:EMERALD_SESSION_ID)'],
    cwd: process.cwd(),
    env: stampEnv(process.env, { sessionId: 'abc-123' }),
    cols: 80,
    rows: 24,
  });
  await once(s, 'exit');
  assert.match(s.ring.readAll().toString(), /ID=abc-123/);
});

// M9 fix 505: the wrapper's Enter writes the C mark and then calls the
// profile's own Enter handler. $PROFILE cannot be moved on 5.1, so the
// profile is dot-sourced ahead of the wrapper, the order a real launch has.
// The shell starts in the profile's own folder at 200 columns (fix 912), so
// the typed line and the profile's marker never reach the right edge,
// whatever the checkout's path: at 120 columns in process.cwd(), a worktree
// with a 22 to 35 character branch name wrapped the marker and the read
// failed.
// History is set to save nothing before anything is typed (fix 1271): the
// lines these tests type went to the person's own PSReadLine history file on
// every run.
async function shellWithProfile(profile: string, shell = 'powershell.exe'): Promise<{ s: PtySession; out: () => string; waitFor: (re: RegExp, from: number, ms: number) => Promise<number> }> {
  const dir = fs.realpathSync.native(mkTemp('emerald-505-'));
  const file = path.join(dir, 'profile.ps1');
  fs.writeFileSync(file, profile);
  const s = PtySession.spawn({
    file: shell,
    args: ['-NoProfile', '-NoLogo', '-NoExit', '-Command', `Set-PSReadLineOption -HistorySaveStyle SaveNothing; . '${file}'; ` + PROMPT_WRAPPER],
    cwd: dir,
    env: {
      ...stampEnv(process.env, { sessionId: 'test-505' }),
      ...(shell === 'powershell.exe' ? {} : { POWERSHELL_TELEMETRY_OPTOUT: '1', POWERSHELL_UPDATECHECK: 'Off' }),
    },
    cols: 200,
    rows: 30,
  });
  let text = '';
  s.on('data', (chunk: Buffer) => { text += chunk.toString('utf8'); });
  const waitFor = async (re: RegExp, from: number, ms: number): Promise<number> => {
    const deadline = Date.now() + ms;
    for (;;) {
      const at = text.slice(from).search(re);
      if (at !== -1) return from + at;
      if (Date.now() > deadline) throw new Error(`no ${re} after ${from} in ${ms} ms; got ${JSON.stringify(text.slice(from))}`);
      await sleep(25);
    }
  };
  return { s, out: () => text, waitFor };
}

test.after(removeTemps);

const MARK_A = /\x1b\]133;A\x07/;
const MARK_C = /\x1b\]133;C\x07/;

// M9 fix 1272: the three Enter tests run on Windows PowerShell, and again on
// pwsh 7 when EMERALD_TEST_PWSH names a pwsh.exe. It is a variable rather
// than a PATH lookup so no box needs a pwsh for the suite to pass; the gate
// of a change to the wrapper names a portable one.
const testPwsh = process.env['EMERALD_TEST_PWSH'] ?? '';
const pwshOnly = { skip: process.platform !== 'win32' || (fs.existsSync(testPwsh) ? false : 'EMERALD_TEST_PWSH names no pwsh.exe') };

for (const { shell, options, pwsh } of [
  { shell: 'powershell.exe', options: windowsOnly, pwsh: false },
  { shell: testPwsh, options: pwshOnly, pwsh: true },
]) {
  test(pwsh ? "a profile's script-block Enter runs after the wrapper's C mark on pwsh 7 (fix 505, fix 1272)" : "a profile's script-block Enter runs after the wrapper's C mark (fix 505)", options, async () => {
    const { s, out, waitFor } = await shellWithProfile(
      "Set-PSReadLineKeyHandler -Key Enter -ScriptBlock { [Console]::Write('[profile-enter]'); [Microsoft.PowerShell.PSConsoleReadLine]::ValidateAndAcceptLine() }\r\n",
      shell,
    );
    try {
      await waitFor(MARK_A, 0, 20_000);
      const from = out().length;
      s.write("Write-Host ('hi' + '-505')\r");
      const c = await waitFor(MARK_C, from, 10_000);
      const p = await waitFor(/\[profile-enter\]/, c, 10_000);
      await waitFor(/hi-505/, p, 10_000);
    } finally {
      s.kill();
    }
  });

  test(pwsh ? "a profile's named Enter function is called after the C mark on pwsh 7 (fix 505, fix 1272)" : "a profile's named Enter function is called after the C mark (fix 505)", options, async () => {
    const { s, out, waitFor } = await shellWithProfile('Set-PSReadLineKeyHandler -Key Enter -Function ValidateAndAcceptLine\r\n', shell);
    try {
      await waitFor(MARK_A, 0, 20_000);
      const from = out().length;
      s.write('Get-Nothing505\r');
      const c = await waitFor(MARK_C, from, 10_000);
      // ValidateAndAcceptLine refuses an unknown command: no prompt follows.
      await sleep(3000);
      assert.equal(out().slice(c).search(MARK_A), -1, 'the refused line did not run');
      const again = out().length;
      s.write('\x1b');
      await sleep(300);
      s.write("Write-Host ('ok' + '-505')\r");
      const ok = await waitFor(/ok-505/, again, 10_000);
      await waitFor(MARK_A, ok, 10_000);
    } finally {
      s.kill();
    }
  });

  test(pwsh ? "a profile's script-block Enter with its own -BriefDescription runs after the wrapper's C mark on pwsh 7 (fix 1271, fix 1272)" : "a profile's script-block Enter with its own -BriefDescription runs after the wrapper's C mark (fix 1271)", options, async () => {
    const { s, out, waitFor } = await shellWithProfile(
      "Set-PSReadLineKeyHandler -Key Enter -BriefDescription MyEnter -ScriptBlock { [Console]::Write('[profile-enter]'); [Microsoft.PowerShell.PSConsoleReadLine]::ValidateAndAcceptLine() }\r\n",
      shell,
    );
    try {
      await waitFor(MARK_A, 0, 20_000);
      const from = out().length;
      s.write("Write-Host ('hi' + '-1271')\r");
      const c = await waitFor(MARK_C, from, 10_000);
      const p = await waitFor(/\[profile-enter\]/, c, 10_000);
      await waitFor(/hi-1271/, p, 10_000);
    } finally {
      s.kill();
    }
  });
}

test('screen renders what a terminal would show, not the bytes as they came', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { cols: 20, rows: 4, flushIntervalMs: 5 });
  // A prompt redrawn PSReadLine style: the first letter, a backspace, the
  // whole word, then the cursor moved back and the rest of the line erased.
  pty.emitData('PS> c\bclear\x1b[5D\x1b[K');
  pty.emitData('dir\r\nfile.txt\r\n');
  const screen = await session.screen();
  assert.deepEqual(screen.rows, ['PS> dir', 'file.txt']);
  assert.deepEqual(screen.cursor, { x: 0, y: 2 });
  // The frame flushed the ring, so the cursor it hands out is current.
  assert.equal(screen.seq, session.ring.seq);
  assert.equal(session.readSince(screen.seq).data.length, 0);
});

test('screen follows a resize', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { cols: 20, rows: 4 });
  session.resize(5, 2);
  pty.emitData('abcdefgh');
  const screen = await session.screen();
  assert.deepEqual(screen.rows, ['abcde', 'fgh']);
});

test('the exit disposes the screen terminal and later reads answer the frame taken then (fix 502)', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { cols: 20, rows: 4 });
  pty.emitData('PS> dir\r\n');
  pty.emitExit(0);
  const first = await session.screen();
  assert.deepEqual(first.rows, ['PS> dir']);
  assert.equal(session.screenDisposed, true);
  // Output that lands after the exit touches no disposed terminal.
  assert.doesNotThrow(() => pty.emitData('late\r\n'));
  const second = await session.screen();
  assert.deepEqual(second.rows, first.rows);
  // Each read gets copies, so one reader cannot change another's frame.
  second.rows.push('mutated');
  assert.deepEqual((await session.screen()).rows, ['PS> dir']);
});

// M9 fix 779: Claude Code draws a suggested prompt, a stock placeholder and
// an inline completion through one renderer, the first character inverse
// (the drawn cursor) and the rest SGR 2 dim; the frame reports that run.
test('the frame reports the dim run on the prompt row, the inverse cursor cell first (fix 779)', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { cols: 40, rows: 4 });
  pty.emitData('❯ \x1b[7mR\x1b[27m\x1b[2mun the tests\x1b[22m');
  const screen = await session.screen();
  assert.deepEqual(screen.ghost, { y: 0, x: 2, text: 'Run the tests' });
  assert.ok(screen.rows[0]!.slice(screen.ghost!.x).startsWith(screen.ghost!.text));
});

test('an inline completion after typed text is a dim run too (fix 779)', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { cols: 40, rows: 4 });
  pty.emitData('❯ /comp\x1b[2mact\x1b[22m');
  assert.deepEqual((await session.screen()).ghost, { y: 0, x: 7, text: 'act' });
});

test('the ghost is read off the last prompt row (fix 779)', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { cols: 40, rows: 6 });
  pty.emitData('❯ first\r\nreply\r\n❯ \x1b[2mnext one\x1b[22m');
  const screen = await session.screen();
  assert.deepEqual(screen.ghost, { y: 2, x: 2, text: 'next one' });
});

test('a row with no prompt or no dim run has no ghost, and nor does the exit frame (fix 779)', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { cols: 40, rows: 4 });
  pty.emitData('PS> dir');
  assert.equal((await session.screen()).ghost, null);
  pty.emitData('\r\n❯ \x1b[2mlater\x1b[22m');
  assert.equal((await session.screen()).ghost?.text, 'later');
  pty.emitExit(0);
  assert.equal((await session.screen()).ghost, null);
});

// The probe of whether ConPTY passes SGR 2 and 7 through to the headless
// terminal; a real Claude Code on Windows draws through ConPTY too.
// Both ConPTYs on this PC (fix 1245): build 26300's own keeps the dim too,
// so the bundled form is what proves the screen read on the DLL path.
for (const dll of [false, true]) test(`a real ConPTY passes the dim run through (fix 779) ${dll ? '(bundled, fix 1245)' : '(system)'}`, windowsOnly, async () => {
  const s = PtySession.spawn({
    file: 'powershell.exe',
    args: ['-NoProfile', '-NoLogo', '-NoExit', '-Command', '$null'],
    cwd: process.cwd(),
    env: stampEnv(process.env, { sessionId: 'test-779' }),
    cols: 120,
    rows: 30,
    useConptyDll: dll,
  });
  try {
    s.write("Write-Host ([char]0x276F + ' ' + [char]27 + '[7mR' + [char]27 + '[27m' + [char]27 + '[2mun the tests' + [char]27 + '[22m')\r");
    const deadline = Date.now() + 20_000;
    let ghost = null as Awaited<ReturnType<PtySession['screen']>>['ghost'];
    let rows: string[] = [];
    while (Date.now() < deadline) {
      const frame = await s.screen();
      rows = frame.rows;
      ghost = frame.ghost;
      if (ghost !== null) break;
      await sleep(200);
    }
    assert.equal(ghost?.text, 'Run the tests', `no ghost on ${JSON.stringify(rows)}`);
  } finally {
    s.kill();
  }
});

test('readSince hands back only the new output and the next cursor', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { flushIntervalMs: 5 });
  pty.emitData('one');
  const first = session.readSince(0);
  assert.equal(first.data.toString(), 'one');
  pty.emitData('two');
  const second = session.readSince(first.next);
  assert.equal(second.data.toString(), 'two');
  assert.equal(session.readSince(second.next).data.length, 0);
});

test('activity fires on the first byte, then at most once per interval with a trailing one', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { activityIntervalMs: 60 });
  const seen: number[] = [];
  session.on('activity', (at: number) => seen.push(at));
  assert.equal(session.lastOutputAt, null);
  pty.emitData('a');
  assert.equal(seen.length, 1);
  pty.emitData('b');
  pty.emitData('c');
  assert.equal(seen.length, 1);
  await sleep(90);
  // The trailing one carries when the last byte came.
  assert.equal(seen.length, 2);
  assert.equal(seen[1], session.lastOutputAt);
  await sleep(90);
  assert.equal(seen.length, 2);
  pty.emitData('d');
  assert.equal(seen.length, 3);
});

test('rate reports the bytes of each window, oldest first, and stops after a set of empty ones', async () => {
  const pty = new FakePty();
  const session = new PtySession(pty, { rateWindowMs: 40, rateSamples: 4 });
  const seen: number[][] = [];
  session.on('rate', (samples: number[]) => seen.push(samples));
  // Nothing ticks while the PTY is quiet.
  await sleep(100);
  assert.equal(seen.length, 0);
  pty.emitData('abc');
  pty.emitData('de');
  await sleep(60);
  // The first window closed with the burst's bytes in it.
  assert.equal(seen.length, 1);
  assert.deepEqual(seen[0], [0, 0, 0, 5]);
  pty.emitData('x');
  await sleep(40);
  assert.equal(seen.length, 2);
  assert.deepEqual(seen[1], [0, 0, 5, 1]);
  // Four empty windows shift the burst out, the last report is all zeros,
  // and then the timer stops: no more reports however long we wait.
  // Windows timers drift, so the wait is for the zeros, not a count.
  for (let i = 0; i < 20 && !(seen[seen.length - 1] ?? [1]).every((n) => n === 0); i++) await sleep(20);
  const count = seen.length;
  assert.deepEqual(seen[count - 1], [0, 0, 0, 0]);
  assert.equal(count, 6, `reports: ${JSON.stringify(seen)}`);
  await sleep(120);
  assert.equal(seen.length, count);
  // A new burst starts the timer again from the zeros.
  pty.emitData('yz');
  await sleep(60);
  assert.equal(seen.length, count + 1);
  assert.deepEqual(seen[count], [0, 0, 0, 2]);
  pty.emitExit(0);
  await sleep(100);
  assert.equal(seen.length, count + 1);
});
