import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumePlan } from './resume-plan.ts';
import { withoutStartPicks } from './start-picks.ts';

test('withoutStartPicks drops the model flag in each of its forms and nothing else (M9 fix 1283)', () => {
  assert.deepEqual(withoutStartPicks(['--model', 'opus', '--permission-mode', 'default']), ['--permission-mode', 'default']);
  assert.deepEqual(withoutStartPicks(['--verbose', '--model=opus']), ['--verbose']);
  assert.deepEqual(withoutStartPicks(['--verbose', '--model']), ['--verbose'], 'a flag with no value');
  assert.deepEqual(withoutStartPicks(['--model', 'opus', '--verbose', '--model', 'sonnet']), ['--verbose'], 'every occurrence');
  assert.deepEqual(withoutStartPicks(['--model', 'opus', '--', '--model', 'x']), ['--', '--model', 'x'], 'nothing after a bare --');
  assert.deepEqual(withoutStartPicks(['--model', '--', 'x']), ['--', 'x'], 'the bare -- is no value');
  assert.deepEqual(withoutStartPicks(['--model is broken']), ['--model is broken'], 'a first prompt that begins with the word');
  assert.deepEqual(withoutStartPicks(['--effort', 'low']), ['--effort', 'low'], 'a resume does not restore the effort');
});

test('resumePlan leaves out the model a Claude was started on and keeps its effort (M9 fix 1283)', () => {
  const args = ['--model', 'sonnet', '--effort', 'low', '--permission-mode', 'default'];
  const conv = { id: 'abc', cwd: '/work/sub', args };
  assert.deepEqual(resumePlan({ kind: 'claude', claudeSessionId: 'abc', args, spawnCwd: '/work', conversation: conv }), {
    cwd: '/work/sub',
    args: ['--effort', 'low', '--permission-mode', 'default', '--resume', 'abc'],
    typed: null,
  });
  // No conversation to come back to: the start again, picks and all.
  assert.deepEqual(resumePlan({ kind: 'claude', claudeSessionId: null, args, spawnCwd: '/work', conversation: null }), { cwd: '/work', args, typed: null });
});
