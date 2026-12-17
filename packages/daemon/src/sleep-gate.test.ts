import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SessionInfo, TeamMember } from '@emerald/shared';
import { inputEmpty, pickSleeper, sleepRefusal } from './sleep-gate.ts';
import type { SleepFacts } from './sleep-gate.ts';

// M9 fix 1254: the sleep gate, the one place emerald ends a person's
// process by itself. Every rule in order with its exact words.

const ID = '0e2b6f0a-1c2d-4e5f-8a9b-0c1d2e3f4a5b';
const T0 = 10_000_000;
const AGE = 4 * 60 * 60 * 1000;
const NOW = T0 + AGE + 60_000;

function info(overrides: Partial<SessionInfo> = {}): SessionInfo {
  return {
    id: 's1',
    kind: 'claude',
    name: 'repo',
    spawnCwd: 'C:\\repo',
    args: [],
    autoName: true,
    branch: null,
    lastPrompt: null,
    lastReply: null,
    cwd: 'C:\\repo',
    groupCwd: 'C:\\repo',
    state: 'done',
    stateSince: T0,
    lastEventAt: T0,
    stale: false,
    needsInputReason: null,
    errorType: null,
    waitingOn: [],
    team: [],
    conversation: { id: ID, cwd: 'C:\\repo', args: [] },
    shellCwd: null,
    commits: [],
    model: null,
    contextPercent: null,
    contextWindow: null,
    tokens: null,
    comment: null,
    phase: null,
    color: '#61afef',
    title: null,
    transcriptPath: 'C:\\t.jsonl',
    liveReply: null,
    liveTool: null,
    claudeSessionId: ID,
    remoteSessionId: null,
    startHead: null,
    pid: 12,
    exitCode: null,
    createdAt: T0,
    ...overrides,
  };
}

function facts(overrides: Partial<SleepFacts> = {}, i: Partial<SessionInfo> = {}): SleepFacts {
  return { info: info(i), live: true, touchedAt: T0, held: false, shown: false, transcriptOnDisk: true, ...overrides };
}

const running: TeamMember = { id: 'a1', kind: 'agent', type: 'fork', description: 'x', outcome: 'running', startedAt: T0, endedAt: null } as unknown as TeamMember;

test('sleepRefusal: a session at rest, untouched past the age, may sleep (M9 fix 1254)', () => {
  assert.equal(sleepRefusal(facts(), false, NOW, AGE), null);
  assert.equal(sleepRefusal(facts({}, { state: 'idle' }), false, NOW, AGE), null);
});

test('sleepRefusal: each rule in order with its words (M9 fix 1254)', () => {
  assert.equal(sleepRefusal(facts({}, { kind: 'shell' }), false, NOW, AGE), 'only a Claude session sleeps');
  assert.equal(sleepRefusal(facts({}, { state: 'working' }), false, NOW, AGE), 'only a session at done or idle sleeps, and this one is working');
  assert.equal(sleepRefusal(facts({}, { state: 'needs-input' }), false, NOW, AGE), 'only a session at done or idle sleeps, and this one is needs-input');
  assert.equal(sleepRefusal(facts({ live: false }), false, NOW, AGE), 'its process is not running');
  assert.equal(sleepRefusal(facts({}, { conversation: null, claudeSessionId: null }), false, NOW, AGE), 'no conversation to resume');
  assert.equal(sleepRefusal(facts({ transcriptOnDisk: false }), false, NOW, AGE), 'its transcript is not on disk');
  assert.equal(sleepRefusal(facts({}, { team: [running] }), false, NOW, AGE), 'a subagent or background task is still running');
  assert.equal(sleepRefusal(facts({}, { waitingOn: [{ type: 'shell', description: 'npm test', command: null }] }), false, NOW, AGE), 'a subagent or background task is still running');
  assert.equal(sleepRefusal(facts({}, { turn: { id: 't1', stopped: false } }), false, NOW, AGE), 'a subagent or background task is still running');
  assert.equal(sleepRefusal(facts({}, { timers: 1 }), false, NOW, AGE), 'a timer of its own is set (a /loop or a scheduled prompt)');
  assert.equal(sleepRefusal(facts({ held: true }), false, NOW, AGE), 'an emmer wait or emmer prompt is holding it');
  assert.equal(sleepRefusal(facts({ shown: true }), false, NOW, AGE), 'it is on a pane in front');
  assert.match(sleepRefusal(facts({ touchedAt: NOW - 1000 }), false, NOW, AGE) ?? '', /^it was touched less than /);
});

test('sleepRefusal: the age reads the latest of the touch, the state change and the last hook (M9 fix 1254)', () => {
  assert.notEqual(sleepRefusal(facts({}, { stateSince: NOW - 1000 }), false, NOW, AGE), null);
  assert.notEqual(sleepRefusal(facts({}, { lastEventAt: NOW - 1000 }), false, NOW, AGE), null);
  assert.equal(sleepRefusal(facts({}, { lastEventAt: null }), false, NOW, AGE), null);
});

test('sleepRefusal: the hand form skips the shown pane and the age and nothing else (M9 fix 1254)', () => {
  assert.equal(sleepRefusal(facts({ shown: true, touchedAt: NOW }), true, NOW, AGE), null);
  assert.equal(sleepRefusal(facts({}, { timers: 2 }), true, NOW, AGE), 'a timer of its own is set (a /loop or a scheduled prompt)');
  assert.equal(sleepRefusal(facts({ held: true }), true, NOW, AGE), 'an emmer wait or emmer prompt is holding it');
  assert.equal(sleepRefusal(facts({}, { kind: 'shell' }), true, NOW, AGE), 'only a Claude session sleeps');
  assert.equal(sleepRefusal(facts({}, { state: 'needs-input' }), true, NOW, AGE), 'only a session at done or idle sleeps, and this one is needs-input');
});

const RULE = '─'.repeat(40);

test('inputEmpty: an empty box, and one with a ghost run, are empty (M9 fix 1254)', () => {
  assert.equal(inputEmpty({ rows: ['some reply', '', RULE, '❯ ', RULE, '  ? for shortcuts'] }), true);
  assert.equal(inputEmpty({ rows: ['some reply', RULE, '❯ Try "fix the tests"', RULE], ghost: { y: 2, x: 2, text: 'Try "fix the tests"' } }), true);
  assert.equal(inputEmpty({ rows: [RULE, '❯'] }), true, 'a box at the bottom with no rule under it');
});

test('inputEmpty: typed text, a second line, a dialog, no box and a quoted prompt are not empty (M9 fix 1254)', () => {
  assert.equal(inputEmpty({ rows: [RULE, '❯ abc', RULE] }), false, 'typed text');
  assert.equal(inputEmpty({ rows: [RULE, '❯ Try it', RULE], ghost: { y: 1, x: 4, text: 'it' } }), false, 'text before the ghost run');
  assert.equal(inputEmpty({ rows: [RULE, '❯ ', '  second line', RULE] }), false, 'a second input line');
  assert.equal(inputEmpty({ rows: [' Do you want to proceed?', ' ❯ 1. Yes', '   2. No'] }), false, 'a question dialog with its pointer');
  assert.equal(inputEmpty({ rows: ['some reply', 'more'] }), false, 'no box');
  assert.equal(inputEmpty({ rows: ['❯ an earlier prompt', 'its reply', ' Do you want to proceed?', '   1. Yes'] }), false, 'a quoted prompt with no rule over it above a dialog');
  assert.equal(inputEmpty({ rows: [] }), false);
});

test('pickSleeper: count pressure picks the oldest past the warm ones (M9 fix 1254)', () => {
  const live = Array.from({ length: 7 }, (_, i) => ({ id: `s${i}`, touched: T0 + i * 1000, claude: true }));
  const all = new Set(live.map((s) => s.id));
  assert.deepEqual(pickSleeper({ live, eligible: all, keepAwake: 6, freeBytes: 8e9, floorBytes: 2e9 }), { id: 's0', by: 'count' });
  // The oldest is not eligible: the newest six are exempt, so nothing.
  assert.equal(pickSleeper({ live, eligible: new Set(['s3']), keepAwake: 6, freeBytes: 8e9, floorBytes: 2e9 }), null);
});

test('pickSleeper: no pressure picks nothing (M9 fix 1254)', () => {
  const live = Array.from({ length: 6 }, (_, i) => ({ id: `s${i}`, touched: T0 + i, claude: true }));
  assert.equal(pickSleeper({ live, eligible: new Set(live.map((s) => s.id)), keepAwake: 6, freeBytes: 8e9, floorBytes: 2e9 }), null);
});

test('pickSleeper: under the floor the oldest eligible sleeps by memory (M9 fix 1254)', () => {
  const live = [{ id: 'a', touched: T0, claude: true }, { id: 'b', touched: T0 + 10, claude: true }];
  assert.deepEqual(pickSleeper({ live, eligible: new Set(['a', 'b']), keepAwake: 6, freeBytes: 1e9, floorBytes: 2e9 }), { id: 'a', by: 'memory' });
});

test('pickSleeper and the gate: the floor alone never skips the age (M9 fix 1254)', () => {
  // Every session touched inside the age: the gate passes none, so even
  // under the floor nothing sleeps.
  const sessions = ['a', 'b'].map((id) => facts({ touchedAt: NOW - 1000 }, { id }));
  const eligible = new Set(sessions.filter((f) => sleepRefusal(f, false, NOW, AGE) === null).map((f) => f.info.id));
  const live = sessions.map((f) => ({ id: f.info.id, touched: f.touchedAt, claude: true }));
  assert.equal(pickSleeper({ live, eligible, keepAwake: 6, freeBytes: 1e9, floorBytes: 2e9 }), null);
});
