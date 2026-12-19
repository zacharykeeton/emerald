import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import type { SessionInfo } from '@emerald/shared';
import { KEEP_AWAKE_LINGER_MS, holderCommand, keepAwakeLingerMs, wireKeepAwake } from './keep-awake.ts';
import type { KeepAwakeClient } from './keep-awake.ts';

// M9 fix 1242: the keep-awake hold, with a fake blocker, a fake pipe client
// and node's mock timers for the linger.

const session = (id: string, over: Partial<SessionInfo> = {}): SessionInfo =>
  ({ id, kind: 'agent', state: 'idle', claudeSessionId: 'c-' + id, command: null, removedAt: null, ...over }) as SessionInfo;

class FakeClient extends EventEmitter {
  list: SessionInfo[] = [];
  fail = false;
  level = 89;
  sent: unknown[] = [];
  request(type: string, body: unknown): Promise<unknown> {
    if (type === 'awake.set') this.sent.push(body);
    if (this.fail) return Promise.reject(new Error('pipe closed'));
    if (type === 'session.list') return Promise.resolve({ sessions: this.list });
    return Promise.resolve({});
  }
}

const HOLDER = { exe: 'C:/x/Emerald.exe', args: ['--emerald-keep-awake-holder'] };

function rig(lingerMs = KEEP_AWAKE_LINGER_MS) {
  let next = 1;
  const started = new Set<number>();
  const blocker = {
    starts: 0,
    start(_type: 'prevent-app-suspension') {
      this.starts++;
      const id = next++;
      started.add(id);
      return id;
    },
    stop(id: number) {
      return started.delete(id);
    },
    isStarted(id: number) {
      return started.has(id);
    },
  };
  let handler: ((event: unknown, arg: unknown) => unknown) | null = null;
  let quit: (() => void) | null = null;
  const client = new FakeClient();
  const lines: string[] = [];
  const ka = wireKeepAwake(
    client as unknown as KeepAwakeClient,
    {
      blocker,
      ipc: { handle: (_channel, fn) => (handler = fn) },
      app: { on: (_event, fn) => (quit = fn) },
    },
    (msg) => lines.push(msg),
    { level: () => client.level, holder: HOLDER },
    lingerMs,
  );
  const call = (arg: unknown) => handler!(null, arg);
  const push = (s: SessionInfo) => client.emit('message', { type: 'session.changed', session: s });
  const connect = async () => {
    client.emit('connected');
    // The subscribe, then the list, then the apply: a few microtask turns.
    for (let i = 0; i < 5; i++) await Promise.resolve();
  };
  return { ka, blocker, client, lines, call, push, connect, quit: () => quit!() };
}

beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
afterEach(() => mock.timers.reset());

test('keep awake: a switch dialog raised mid-turn keeps the hold past the linger, and one left with nothing live lets go (M9 fix 1261)', async () => {
  const r = rig();
  r.client.list = [session('a', { state: 'working' })];
  await r.connect();
  r.call('working');
  const dialog = { state: 'needs-input' as const, needsInputReason: 'switch' as const, liveReply: null, liveTool: null };
  r.push(session('a', { ...dialog, liveVerb: 'Grinding' }));
  mock.timers.tick(KEEP_AWAKE_LINGER_MS * 2);
  assert.equal(r.ka.state().held, true);
  assert.equal(r.blocker.starts, 1);
  assert.ok(!r.lines.some((l) => l.includes('let go')));
  r.push(session('a', { ...dialog, liveVerb: null }));
  mock.timers.tick(KEEP_AWAKE_LINGER_MS);
  assert.equal(r.lines.at(-1), 'keep awake: let go (blocker 1, isStarted false), nothing worked for 60 s');
});

test('keep awake: nothing is held before a window says the mode, then one hold under While a session works (M9 fix 1242)', async () => {
  const r = rig();
  r.client.list = [session('a', { state: 'working' })];
  await r.connect();
  assert.equal(r.blocker.starts, 0);
  assert.equal(r.ka.state().held, false);
  assert.equal(r.ka.state().working, 1);
  r.call('working');
  assert.equal(r.blocker.starts, 1);
  assert.deepEqual(r.lines, ['keep awake: set to while a session works', 'keep awake: held (blocker 1, isStarted true), 1 working']);
  assert.deepEqual(r.call(null), { mode: 'working', held: true, started: true, working: 1 });
});

test('keep awake: the hold lingers a minute after the last session stops working, then lets go (M9 fix 1242)', async () => {
  const r = rig();
  r.client.list = [session('a', { state: 'working' })];
  await r.connect();
  r.call('working');
  r.push(session('a', { state: 'done' }));
  assert.equal(r.ka.state().held, true);
  mock.timers.tick(KEEP_AWAKE_LINGER_MS - 1);
  assert.equal(r.ka.state().held, true);
  mock.timers.tick(1);
  assert.equal(r.lines.at(-1), 'keep awake: let go (blocker 1, isStarted false), nothing worked for 60 s');
  assert.deepEqual(r.ka.state(), { mode: 'working', held: false, started: false, working: 0 });
});

test('keep awake: a session working again inside the linger keeps the same blocker (M9 fix 1242)', async () => {
  const r = rig();
  await r.connect();
  r.call('working');
  r.push(session('a', { state: 'working' }));
  r.push(session('a', { state: 'done' }));
  mock.timers.tick(KEEP_AWAKE_LINGER_MS / 2);
  r.push(session('a', { state: 'working' }));
  mock.timers.tick(KEEP_AWAKE_LINGER_MS);
  assert.equal(r.ka.state().held, true);
  assert.equal(r.blocker.starts, 1);
  assert.ok(!r.lines.some((l) => l.includes('let go')));
});

test('keep awake: Always holds with nothing working, Off lets go at once, and Always to While a session works with nothing working lets go at once (M9 fix 1242)', async () => {
  const r = rig();
  await r.connect();
  r.call('always');
  assert.deepEqual(r.lines, ['keep awake: set to always while Emerald is open', 'keep awake: held (blocker 1, isStarted true), always while Emerald is open']);
  r.call('off');
  assert.deepEqual(r.lines.slice(2), ['keep awake: set to off', 'keep awake: let go (blocker 1, isStarted false), set to off']);
  r.push(session('a', { state: 'working' }));
  assert.equal(r.ka.state().held, false, 'Off holds nothing while a session works');
  r.push(session('a', { state: 'done' }));
  r.call('always');
  r.call('working');
  assert.deepEqual(r.lines.slice(-2), ['keep awake: set to while a session works', 'keep awake: let go (blocker 2, isStarted false), set to while a session works with nothing working']);
  assert.equal(r.ka.state().held, false);
});

test('keep awake: two windows sending the same mode write one line and start one blocker (M9 fix 1242)', async () => {
  const r = rig();
  r.client.list = [session('a', { state: 'working' })];
  await r.connect();
  r.call('working');
  r.call('working');
  assert.equal(r.blocker.starts, 1);
  assert.equal(r.lines.filter((l) => l.startsWith('keep awake: set to')).length, 1);
});

test('keep awake: a disconnect under a hold starts the linger, and a reconnect with a session working keeps the same blocker (M9 fix 1242)', async () => {
  const r = rig();
  r.client.list = [session('a', { state: 'working' })];
  await r.connect();
  r.call('working');
  r.client.emit('disconnected');
  assert.equal(r.ka.state().working, 0);
  assert.equal(r.ka.state().held, true);
  mock.timers.tick(KEEP_AWAKE_LINGER_MS / 2);
  await r.connect();
  mock.timers.tick(KEEP_AWAKE_LINGER_MS);
  assert.equal(r.ka.state().held, true);
  assert.equal(r.blocker.starts, 1);
  assert.equal(r.ka.state().working, 1);
});

test('keep awake: a failed session read is logged and reads nothing working (M9 fix 1242)', async () => {
  const r = rig();
  r.client.fail = true;
  await r.connect();
  assert.ok(r.lines.includes('keep awake: session read failed: pipe closed'));
  assert.equal(r.ka.state().working, 0);
});

test('keep awake: will-quit under a hold lets go and clears the linger (M9 fix 1242)', async () => {
  const r = rig(3000);
  r.client.list = [session('a', { state: 'working' })];
  await r.connect();
  r.call('working');
  r.push(session('a', { state: 'done' }));
  r.quit();
  assert.equal(r.lines.at(-1), 'keep awake: let go (blocker 1, isStarted false), the app is quitting');
  mock.timers.tick(3000);
  assert.equal(r.lines.filter((l) => l.includes('let go')).length, 1, 'the linger was cleared');
});

test('keep awake: the linger line prints the seconds as JavaScript does (M9 fix 1242)', async () => {
  const r = rig(1500);
  await r.connect();
  r.call('working');
  r.push(session('a', { state: 'working' }));
  r.push(session('a', { state: 'done' }));
  mock.timers.tick(1500);
  assert.equal(r.lines.at(-1), 'keep awake: let go (blocker 1, isStarted false), nothing worked for 1.5 s');
});

test('keep awake: the daemon at level 89 is told the mode and the holder at a change and at each connect, an older one nothing (M9 fix 1262)', async () => {
  const r = rig();
  await r.connect();
  assert.deepEqual(r.client.sent, [], 'no window has said a mode');
  r.call('working');
  assert.deepEqual(r.client.sent, [{ mode: 'working', holder: HOLDER }]);
  r.call('working');
  assert.equal(r.client.sent.length, 1, 'the same mode again sends nothing');
  r.client.emit('disconnected');
  await r.connect();
  assert.deepEqual(r.client.sent, [{ mode: 'working', holder: HOLDER }, { mode: 'working', holder: HOLDER }]);

  const old = rig();
  old.client.level = 88;
  await old.connect();
  old.call('working');
  await old.connect();
  assert.deepEqual(old.client.sent, []);
});

test('keep awake: an awake.set that fails is one line (M9 fix 1262)', async () => {
  const r = rig();
  await r.connect();
  r.client.fail = true;
  r.call('always');
  for (let i = 0; i < 3; i++) await Promise.resolve();
  assert.equal(r.lines.at(-1), 'keep awake: awake.set failed: pipe closed');
});

test('holderCommand: the packaged exe takes the flag alone, an unpackaged one boot.js before it (M9 fix 1262)', () => {
  assert.deepEqual(holderCommand('C:/x/Emerald.exe', true, 'C:/r/out/main'), { exe: 'C:/x/Emerald.exe', args: ['--emerald-keep-awake-holder'] });
  assert.deepEqual(holderCommand('C:/x/electron.exe', false, 'C:/r/out/main'), { exe: 'C:/x/electron.exe', args: [path.join('C:/r/out/main', 'boot.js'), '--emerald-keep-awake-holder'] });
});

test('keepAwakeLingerMs: EMERALD_KEEP_AWAKE_LINGER_MS when a positive number, else a minute (M9 fix 1242)', () => {
  assert.equal(keepAwakeLingerMs({}), 60000);
  assert.equal(keepAwakeLingerMs({ EMERALD_KEEP_AWAKE_LINGER_MS: '1500' }), 1500);
  for (const v of ['0', '-5', 'x']) assert.equal(keepAwakeLingerMs({ EMERALD_KEEP_AWAKE_LINGER_MS: v }), 60000, v);
});
