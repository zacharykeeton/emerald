// M9 fixes 1156 and 1276: the root postinstall's decision, on planCopy alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planCopy, NODE_PTY_VERSION, LAID_FILES } from './patch-node-pty.mjs';

const ours = ['conn text', 'worker text', 'agent text'];

test('no node-pty installed is missing', () => {
  assert.equal(planCopy({ version: null, installed: [null, null, null], ours }), 'missing');
});

test('another node-pty version is left as it is', () => {
  assert.equal(planCopy({ version: '1.2.0', installed: ['x', 'y', 'z'], ours }), 'version');
});

test('all three texts already ours is nothing to do', () => {
  assert.equal(planCopy({ version: NODE_PTY_VERSION, installed: [...ours], ours }), 'already');
});

test('one text differing or missing is a copy', () => {
  assert.equal(planCopy({ version: NODE_PTY_VERSION, installed: ['npm text', ours[1], ours[2]], ours }), 'copy');
  assert.equal(planCopy({ version: NODE_PTY_VERSION, installed: [ours[0], null, ours[2]], ours }), 'copy');
  // A checkout patched by fix 1156 alone still has npm's agent.
  assert.equal(planCopy({ version: NODE_PTY_VERSION, installed: [ours[0], ours[1], 'npm agent'], ours }), 'copy');
});

test('the three files and their marks', () => {
  assert.equal(NODE_PTY_VERSION, '1.1.0');
  assert.deepEqual(LAID_FILES, [
    { rel: 'windowsConoutConnection.js', mark: 'emerald fix 1156' },
    { rel: 'worker/conoutSocketWorker.js', mark: 'emerald fix 1156' },
    { rel: 'windowsPtyAgent.js', mark: 'emerald fix 1276' },
  ]);
});
