import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ContextBreakdown } from '@emerald/shared';
import { START_ASK_MS, START_SIZES_CAP, boundStarts, dueAsks, measuredStarts, parseStartSizes, sizeOf, startSizeText, startSizeTitle, withStartSize } from './start-size.ts';
import type { StartSizeEntry } from './start-size.ts';

type Rec = Parameters<typeof measuredStarts>[1] extends Iterable<infer R> ? R : never;

const AT = new Date(2026, 11, 28, 9, 5).getTime();
const used = (name: string, tokens: number) => ({ name, tokens, color: 'x', isDeferred: false, kind: 'used' as const });
const breakdown = (over: Partial<ContextBreakdown> = {}): ContextBreakdown => ({
  categories: [used('System prompt', 3100), used('Memory files', 40000), used('Messages', 900)],
  totalTokens: 44000,
  maxTokens: 1000000,
  rawMaxTokens: 1000000,
  autocompactSource: 'default',
  percentage: 4,
  model: 'claude-opus-5-6',
  memoryFiles: [],
  mcpTools: [],
  agents: [],
  isAutoCompactEnabled: true,
  apiUsage: null,
  at: AT,
  detail: 'summary',
  ...over,
});
const rec = (over: Partial<Rec> = {}): Rec => ({ id: 's1', kind: 'claude', state: 'idle', args: [], spawnCwd: 'C:\\work\\proj', claudeSessionId: 'c1', lastPromptAt: null, ...over });
const landed = (over: Partial<Rec> = {}) => {
  const first = measuredStarts(new Set(), [rec(over)]);
  assert.deepEqual(first.measured, []);
  return measuredStarts(first.waiting, [rec({ context: breakdown(), ...over })]);
};

test('a start is measured once, at the first breakdown, without its messages (M9 fix 1284)', () => {
  const r = landed();
  assert.deepEqual(r.measured, [{ host: '', folder: 'C:\\work\\proj', tokens: 43100, at: AT }]);
  assert.deepEqual(measuredStarts(r.waiting, [rec({ context: breakdown({ totalTokens: 90000 }) })]).measured, [], 'the next breakdown is not a start');
  assert.deepEqual(landed({ host: 'box' }).measured.map((m) => m.host), ['box']);
});

test('what is not a start is not measured (M9 fix 1284)', () => {
  assert.deepEqual(measuredStarts(new Set(), [rec({ context: breakdown() })]).measured, [], 'first seen with its breakdown, after a reload');
  assert.deepEqual(landed({ lastPromptAt: 5 }).measured, [], 'prompted');
  assert.deepEqual(landed({ kind: 'shell' }).measured, [], 'a shell');
  for (const args of [['--resume', 'x'], ['--resume=x'], ['-r', 'x'], ['--continue'], ['-c'], ['--from-pr', '7']]) assert.deepEqual(landed({ args }).measured, [], args.join(' '));
  assert.equal(landed({ args: ['--model', 'opus'] }).measured.length, 1, 'a start with picks is one');
  const empty = measuredStarts(new Set(['s1']), [rec({ context: breakdown({ totalTokens: 900 }) })]);
  assert.deepEqual(empty.measured, [], 'nothing but messages');
});

test('a bound start with no breakdown is asked for one once, after the wait (M9 fix 1284)', () => {
  const t0 = 1000;
  const bound = boundStarts(new Map(), [rec(), rec({ id: 'unbound', claudeSessionId: null }), rec({ id: 'prompted', lastPromptAt: 5 }), rec({ id: 'gone', state: 'exited' }), rec({ id: 'has', context: breakdown() }), rec({ id: 'sh', kind: 'shell' }), rec({ id: 'back', args: ['--resume', 'x'] })], t0);
  assert.deepEqual([...bound], [['s1', t0]]);
  assert.deepEqual(dueAsks(bound, new Set(), t0 + START_ASK_MS - 1), []);
  // A later read keeps the first sight.
  const later = boundStarts(bound, [rec()], t0 + 3000);
  assert.deepEqual(dueAsks(later, new Set(), t0 + START_ASK_MS), ['s1']);
  assert.deepEqual(dueAsks(later, new Set(['s1']), t0 + START_ASK_MS * 3), [], 'asked already');
  assert.deepEqual([...boundStarts(later, [rec({ context: breakdown() })], t0 + 4000)], [], 'its breakdown came');
});

test('the sizes are kept by folder and host, the newest in place of the old (M9 fix 1284)', () => {
  let e: readonly StartSizeEntry[] = withStartSize([], { host: '', folder: 'C:/Work/Proj/', tokens: 100, at: 1 });
  assert.deepEqual(e, [['', 'c:\\work\\proj', 100, 1]]);
  e = withStartSize(e, { host: 'box', folder: 'C:\\work\\proj', tokens: 300, at: 2 });
  e = withStartSize(e, { host: '', folder: 'c:\\work\\proj', tokens: 200, at: 3 });
  assert.equal(e.length, 2);
  assert.deepEqual(sizeOf(e, '', 'C:\\Work\\proj'), { tokens: 200, at: 3 });
  assert.deepEqual(sizeOf(e, 'box', 'c:/work/proj'), { tokens: 300, at: 2 });
  assert.equal(sizeOf(e, 'other', 'c:/work/proj'), null);
  for (let i = 0; i < START_SIZES_CAP; i++) e = withStartSize(e, { host: '', folder: `c:\\p${i}`, tokens: 1, at: 1 });
  assert.equal(e.length, START_SIZES_CAP);
  assert.equal(sizeOf(e, '', 'c:\\work\\proj'), null);
  assert.deepEqual(parseStartSizes(JSON.stringify(e)), e);
});

test('a malformed stored size is dropped (M9 fix 1284)', () => {
  const good = ['', 'c:\\a', 100, 1];
  assert.deepEqual(parseStartSizes(JSON.stringify([good, ['', 'c:\\b', 0, 1], ['', 'c:\\c', '5', 1], ['', 'c:\\d', 5, null], ['', '', 5, 1], ['', 'c:\\e', 5], 'x', null])), [good]);
  assert.deepEqual(parseStartSizes('nope'), []);
  assert.deepEqual(parseStartSizes(null), []);
});

test('the line and its tooltip (M9 fix 1284)', () => {
  assert.equal(startSizeText(62600), 'Last start here loaded 62.6k tokens before the first prompt');
  assert.equal(
    startSizeTitle(AT),
    "The system prompt, tools, MCP servers, agents, memory files and skills, as Claude Code estimated them on 2026-12-28 09:05. The Context tab shows a running session's by part.",
  );
});
