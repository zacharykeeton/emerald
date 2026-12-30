import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detachedDaemonArgs } from './daemon-process.ts';

test('detachedDaemonArgs: the home and the pipe, with the ssh value when there is one (M9 fix 1275)', () => {
  assert.deepEqual(detachedDaemonArgs('C:\\h', 'p', undefined, false), ['--home', 'C:\\h', '--pipe', 'p']);
  assert.deepEqual(detachedDaemonArgs('C:\\h', 'p', '', false), ['--home', 'C:\\h', '--pipe', 'p']);
  assert.deepEqual(detachedDaemonArgs('C:\\h', 'p', '1.2.3.4 5 6.7.8.9 22', false), ['--home', 'C:\\h', '--pipe', 'p', '--ssh-connection', '1.2.3.4 5 6.7.8.9 22']);
});

test('detachedDaemonArgs: an ssh value holding a double quote is left off (M9 fix 1275)', () => {
  assert.deepEqual(detachedDaemonArgs('/h', '/p', 'a "b"', false), ['--home', '/h', '--pipe', '/p']);
});

test('detachedDaemonArgs: --resume-stopped comes last, with and without the ssh value (M9 fix 1275)', () => {
  assert.deepEqual(detachedDaemonArgs('/h', '/p', undefined, true), ['--home', '/h', '--pipe', '/p', '--resume-stopped']);
  assert.deepEqual(detachedDaemonArgs('/h', '/p', '1 2 3 4', true), ['--home', '/h', '--pipe', '/p', '--ssh-connection', '1 2 3 4', '--resume-stopped']);
});
