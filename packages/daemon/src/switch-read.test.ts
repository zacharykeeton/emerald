import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SwitchRead } from './switch-read.ts';

// M9 fix 976: the switch confirmation as Claude Code 2.1.310's bundle draws
// it, cut to its title and options, which is all the reader needs.
const DIALOG = [' Change effort level?', '', ' ❯ 1. Yes, switch to high', '   2. No, go back'];
const PLAIN = ['❯ ', '  ? for shortcuts'];
// M9 fix 1247: Claude Code 2.1.346's real mid-turn screen (shared's
// trust-dialog.test.ts REAL_2_1_346), the dialog over an empty prompt box.
const RULE = '─'.repeat(73);
const MID_TURN = [
  '',
  '✶ Ionizing… (1s · ↓ 18 tokens · thinking)',
  '  ⎿  Tip: Use /voice for push-to-talk dictation',
  '',
  RULE,
  '  Switch model?',
  '  Your next response will be slower and use more tokens',
  '',
  '  This conversation is cached for the current model. Switching to Opus',
  '  5.5 means the full history gets re-read.',
  '',
  '  ❯ 1. Yes, switch to Opus 5.5',
  '    2. No, go back',
  '',
  '  enter to confirm · esc to cancel',
  '',
  RULE,
  '❯',
  RULE,
  '  ⏸ manual mode on                                   ◐ medium · /effort',
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function harness(rows: string[], gate: 'look' | 'switch' | null, timing: { delayMs?: number; maxWaitMs?: number } = {}) {
  const applied: boolean[] = [];
  let reads = 0;
  const reader = new SwitchRead({
    read: async () => {
      reads++;
      return { rows };
    },
    gate: () => gate,
    apply: (shown) => applied.push(shown),
    delayMs: timing.delayMs ?? 10,
    ...(timing.maxWaitMs === undefined ? {} : { maxWaitMs: timing.maxWaitMs }),
  });
  return { reader, applied, reads: () => reads };
}

test('three pokes close together make one read (M9 fix 976)', async () => {
  const h = harness(PLAIN, 'look');
  h.reader.poke();
  h.reader.poke();
  h.reader.poke();
  await sleep(60);
  assert.equal(h.reads(), 1);
  h.reader.dispose();
});

test('a dialog under a look gate applies shown once', async () => {
  const h = harness(DIALOG, 'look');
  h.reader.poke();
  await sleep(60);
  assert.deepEqual(h.applied, [true]);
  h.reader.dispose();
});

test('a frame without the dialog under a switch gate applies gone', async () => {
  const h = harness(PLAIN, 'switch');
  h.reader.poke();
  await sleep(60);
  assert.deepEqual(h.applied, [false]);
  h.reader.dispose();
});

test('a null gate applies nothing, and a look gate with no dialog nothing either', async () => {
  const none = harness(DIALOG, null);
  none.reader.poke();
  const plain = harness(PLAIN, 'look');
  plain.reader.poke();
  await sleep(60);
  assert.deepEqual(none.applied, []);
  assert.deepEqual(plain.applied, []);
  none.reader.dispose();
  plain.reader.dispose();
});

test('the mid-turn dialog over a prompt box under a look gate applies shown once (M9 fix 1247)', async () => {
  const h = harness(MID_TURN, 'look');
  h.reader.poke();
  await sleep(60);
  assert.deepEqual(h.applied, [true]);
  h.reader.dispose();
});

test('steady output reads at the ceiling, not only once it pauses (M9 fix 1247)', async () => {
  const h = harness(PLAIN, 'look', { delayMs: 100, maxWaitMs: 300 });
  const started = Date.now();
  while (Date.now() - started < 700) {
    h.reader.poke();
    await sleep(50);
  }
  const during = h.reads();
  h.reader.dispose();
  assert.ok(during >= 2, `at least two reads while the pokes ran, got ${during}`);
});
