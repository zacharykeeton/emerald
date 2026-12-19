import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEEP_AWAKE_LINGER_MS, keepAwakeLingerMs, sessionWorks } from './keep-awake.ts';
import type { SessionInfo } from './session.ts';

const session = (over: Partial<SessionInfo> = {}): SessionInfo =>
  ({ id: 'a', kind: 'agent', state: 'idle', claudeSessionId: 'c-a', command: null, removedAt: null, ...over }) as SessionInfo;

test('sessionWorks: working and waiting hold; needs-input, idle, done, starting, exited and removed do not; a plain shell holds while its command runs (M9 fix 1242)', () => {
  assert.equal(sessionWorks(session({ state: 'working' })), true);
  assert.equal(sessionWorks(session({ state: 'waiting' })), true);
  for (const state of ['needs-input', 'idle', 'done', 'starting'] as const) assert.equal(sessionWorks(session({ state })), false, state);
  const running = { state: 'running', exitCode: null, startedAt: 1, endedAt: null } as NonNullable<SessionInfo['command']>;
  const plain = { kind: 'shell' as const, claudeSessionId: null };
  assert.equal(sessionWorks(session({ ...plain, state: 'exited', command: running })), false);
  assert.equal(sessionWorks(session({ ...plain, state: 'idle', command: running })), true);
  assert.equal(sessionWorks(session({ ...plain, state: 'idle', command: { ...running, state: 'ok' } })), false);
  assert.equal(sessionWorks(session({ kind: 'shell', claudeSessionId: 'c', state: 'idle', command: running })), false);
  assert.equal(sessionWorks(session({ state: 'working', removedAt: 5 })), false);
});

test('sessionWorks: a switch dialog raised mid-turn holds by any one live field; one raised at rest and a permission do not (M9 fix 1261)', () => {
  const dialog = (over: Partial<SessionInfo> = {}) => session({ state: 'needs-input', needsInputReason: 'switch', ...over });
  const none = { liveReply: null, liveTool: null, liveVerb: null };
  assert.equal(sessionWorks(dialog({ ...none, liveVerb: 'Grinding' })), true);
  assert.equal(sessionWorks(dialog({ ...none, liveReply: 'text' })), true);
  assert.equal(sessionWorks(dialog({ ...none, liveTool: 'Reading a file' })), true);
  assert.equal(sessionWorks(dialog(none)), false);
  assert.equal(sessionWorks(dialog()), false, 'the live fields absent');
  assert.equal(sessionWorks(session({ state: 'needs-input', needsInputReason: 'permission', liveTool: 'Reading a file' })), false);
});

test('keepAwakeLingerMs: EMERALD_KEEP_AWAKE_LINGER_MS when a positive number, else a minute (M9 fix 1242)', () => {
  assert.equal(KEEP_AWAKE_LINGER_MS, 60000);
  assert.equal(keepAwakeLingerMs({}), 60000);
  assert.equal(keepAwakeLingerMs({ EMERALD_KEEP_AWAKE_LINGER_MS: '1500' }), 1500);
  for (const v of ['0', '-5', 'x']) assert.equal(keepAwakeLingerMs({ EMERALD_KEEP_AWAKE_LINGER_MS: v }), 60000, v);
});
