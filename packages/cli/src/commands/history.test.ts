import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { dayBounds } from '@emerald/shared';
import type { SearchResult, SearchSession } from '@emerald/shared';
import { mkTemp, removeTemps } from '@emerald/shared/test-temp';
import { CliError, EXIT } from '../cli-error.ts';
import { captureOutput } from '../command.ts';
import command, { renderHits, sinceOf } from './history.ts';

// M9 fix 1244: `emmer history search`, the search inside the conversations
// from a terminal, over a Claude home of the test's own.
after(removeTemps);

const HOUR = 3_600_000;

test('sinceOf: a local day, hours, days and weeks; anything else is null', () => {
  const now = Date.parse('2026-12-11T12:00:00Z');
  assert.equal(sinceOf('2026-12-01', now), dayBounds('2026-12-01')!.from);
  assert.equal(sinceOf('12h', now), now - 12 * HOUR);
  assert.equal(sinceOf('3d', now), now - 72 * HOUR);
  assert.equal(sinceOf('2w', now), now - 14 * 24 * HOUR);
  assert.equal(sinceOf('0d', now), null);
  assert.equal(sinceOf('3x', now), null);
  assert.equal(sinceOf('2026-13-40', now), null);
});

const stampOf = (ms: number) => {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

test('renderHits: two sessions, a capped result and an empty one, line by line', () => {
  const at = Date.parse('2026-12-10T09:05:00Z');
  const one: SearchSession = { id: 'aaa', path: 'p1', title: 'The ledger', cwd: 'C:\\w\\a', lastAt: at, hits: [{ who: 'you', line: 'where is the ledger', marks: [[13, 19]], at }], count: 1 };
  const two: SearchSession = {
    id: 'bbb',
    path: 'p2',
    title: null,
    cwd: null,
    lastAt: at,
    hits: [
      { who: 'agent', line: 'ledger one', marks: [], at },
      { who: 'agent', line: 'ledger two', marks: [], at },
      { who: 'you', line: 'ledger three', marks: [], at },
    ],
    count: 5,
  };
  const result: SearchResult = { sessions: [one, two], done: 7, total: 7, bytes: 0, ms: 1234, capped: false, cancelled: false };
  assert.deepEqual(renderHits(result), [
    'The ledger  aaa',
    `  C:\\w\\a · ${stampOf(at)}`,
    '  You: where is the ledger',
    '',
    '(no title)  bbb',
    `  (no folder) · ${stampOf(at)}`,
    '  Agent: ledger one',
    '  Agent: ledger two',
    '  You: ledger three',
    '  and 2 more in this conversation',
    '',
    '2 conversations of 7 hold these words (1.2 s)',
  ]);
  const capped = renderHits({ ...result, sessions: [one], capped: true });
  assert.deepEqual(capped.slice(-2), ['1 conversation of 7 holds these words (1.2 s)', 'stopped at the 50 newest with a hit; --since or --folder narrows the search']);
  assert.deepEqual(renderHits({ ...result, sessions: [] }), ['no prompt or reply in 7 conversations holds these words']);
});

test('emmer history search: end to end on a home of its own, --folder keeping one of two, and its usage errors', async () => {
  const home = mkTemp('emerald-history-cli-');
  const a = path.join(home, 'w', 'a');
  const b = path.join(home, 'w', 'b');
  fs.mkdirSync(a, { recursive: true });
  fs.mkdirSync(b, { recursive: true });
  const stamp = new Date().toISOString();
  const write = (folder: string, id: string, cwd: string, text: string) => {
    const dir = path.join(home, 'projects', folder);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `${id}.jsonl`), `${JSON.stringify({ type: 'user', cwd, timestamp: stamp, message: { role: 'user', content: text } })}\n`);
  };
  write('w-a', 'conv-a', a, 'the ledger in a');
  write('w-b', 'conv-b', b, 'the ledger in b');
  const was = process.env['EMERALD_CLAUDE_HOME'];
  process.env['EMERALD_CLAUDE_HOME'] = home;
  const run = async (argv: string[]) => {
    let text = '';
    const restore = captureOutput((t) => (text += t));
    try {
      const code = await command.run(argv);
      return { code, text };
    } finally {
      restore();
    }
  };
  try {
    const all = await run(['search', 'ledger']);
    assert.equal(all.code, EXIT.ok);
    assert.match(all.text, /conv-a/);
    assert.match(all.text, /conv-b/);
    assert.match(all.text, /^2 conversations of 2 hold these words \(\d+\.\d s\)$/m);
    const onlyA = await run(['search', 'ledger', '--folder', a]);
    assert.match(onlyA.text, /conv-a/);
    assert.doesNotMatch(onlyA.text, /conv-b/);
    assert.match(onlyA.text, /^1 conversation of 2 holds these words/m);
    await assert.rejects(command.run(['search']), (err: unknown) => err instanceof CliError && err.exitCode === EXIT.usage && err.message === 'missing words');
    await assert.rejects(command.run([]), (err: unknown) => err instanceof CliError && err.exitCode === EXIT.usage && err.message === 'missing action');
  } finally {
    if (was === undefined) delete process.env['EMERALD_CLAUDE_HOME'];
    else process.env['EMERALD_CLAUDE_HOME'] = was;
  }
});
