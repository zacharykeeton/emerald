import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import type { SessionInfo } from '@emerald/shared';
import { KEEP_AWAKE_LINGER_MS, keepAwakeLingerMs, sessionWorks, wireKeepAwake } from './keep-awake.ts';
import type { KeepAwakeClient } from './keep-awake.ts';

// M9 fix 1242: the keep-awake hold, with a fake blocker, a fake pipe client
// and node's mock timers for the linger.

const session = (id: string, over: Partial<SessionInfo> = {}): SessionInfo =>
  ({ id, kind: 'agent', state: 'idle', claudeSessionId: 'c-' + id, command: null, removedAt: null, ...over }) as SessionInfo;

class FakeClient extends EventEmitter {
  list: SessionInfo[] = [];
  fail = false;
  request(type: string, _body: unknown): Promise<unknown> {
    if (this.fail) return Promise.reject(new Error('pipe closed'));
    if (type === 'session.list') return Promise.resolve({ sessions: this.list });
    return Promise.resolve({});
  }
}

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

test('sessionWorks: working and waiting hold; needs-input, idle, done, starting, exited and removed do not; a plain shell holds while its command runs (M9 fix 1242)', () => {
  assert.equal(sessionWorks(session('a', { state: 'working' })), true);
  assert.equal(sessionWorks(session('a', { state: 'waiting' })), true);
  for (const state of ['needs-input', 'idle', 'done', 'starting'] as const) assert.equal(sessionWorks(session('a', { state })), false, state);
  const running = { state: 'running', exitCode: null, startedAt: 1, endedAt: null } as NonNullable<SessionInfo['command']>;
  const plain = { kind: 'shell' as const, claudeSessionId: null };
  assert.equal(sessionWorks(session('a', { ...plain, state: 'exited', command: running })), false);
  assert.equal(sessionWorks(session('a', { ...plain, state: 'idle', command: running })), true);
  assert.equal(sessionWorks(session('a', { ...plain, state: 'idle', command: { ...running, state: 'ok' } })), false);
  assert.equal(sessionWorks(session('a', { kind: 'shell', claudeSessionId: 'c', state: 'idle', command: running })), false);
  assert.equal(sessionWorks(session('a', { state: 'working', removedAt: 5 })), false);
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

test('keepAwakeLingerMs: EMERALD_KEEP_AWAKE_LINGER_MS when a positive number, else a minute (M9 fix 1242)', () => {
  assert.equal(keepAwakeLingerMs({}), 60000);
  assert.equal(keepAwakeLingerMs({ EMERALD_KEEP_AWAKE_LINGER_MS: '1500' }), 1500);
  for (const v of ['0', '-5', 'x']) assert.equal(keepAwakeLingerMs({ EMERALD_KEEP_AWAKE_LINGER_MS: v }), 60000, v);
});
