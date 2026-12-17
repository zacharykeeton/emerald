import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sleepItem } from './sleep-model.ts';

test('sleepItem: enabled on a Claude at done or idle, with a title saying why not on anything else (M9 fix 1256)', () => {
  assert.deepEqual(sleepItem({ kind: 'claude', state: 'done', name: 'web' }, 88, 'done'), {
    disabled: false,
    title: "End web's process to free memory; any touch wakes it with claude --resume (emmer sleep)",
  });
  assert.equal(sleepItem({ kind: 'claude', state: 'idle', name: 'web' }, 88, 'idle').disabled, false);
  assert.deepEqual(sleepItem({ kind: 'shell', state: 'idle', name: 'sh' }, 88, 'idle'), { disabled: true, title: 'Only a Claude session sleeps' });
  assert.deepEqual(sleepItem({ kind: 'claude', state: 'asleep', name: 'web' }, 88, 'asleep 3h'), { disabled: true, title: 'Already asleep' });
  assert.deepEqual(sleepItem({ kind: 'claude', state: 'needs-input', name: 'web' }, 88, 'needs input: permission'), {
    disabled: true,
    title: 'Only a session at done or idle sleeps; this one is needs input: permission',
  });
  assert.deepEqual(sleepItem({ kind: 'claude', state: 'done', name: 'web' }, 87, 'done'), {
    disabled: true,
    title: 'The daemon is older than this window; restart it to put a session to sleep',
  });
});
