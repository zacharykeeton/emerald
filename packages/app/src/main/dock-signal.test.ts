import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDockSignal } from './dock-signal.ts';
import type { DockLike } from './dock-signal.ts';

// The dock on a Mac (M9 fix 1024): one badge for every window, the
// largest count, set only when its text changes; one bounce held until
// cleared.
function fakeDock(): DockLike & { calls: string[] } {
  const calls: string[] = [];
  let next = 1;
  return {
    calls,
    setBadge: (t) => calls.push(`badge ${JSON.stringify(t)}`),
    bounce: (type) => {
      const id = next++;
      calls.push(`bounce ${type} ${id}`);
      return id;
    },
    cancelBounce: (id) => calls.push(`cancel ${id}`),
  };
}

// The largest over the windows is createAppSignal's since M9 fix 1229, tested
// in taskbar-policy.test.ts on the dock policy.

test('dock signal: a null or zero count clears the badge once (M9 fix 1229)', () => {
  const dock = fakeDock();
  const w = createDockSignal(dock);
  w.setOverlay(2, true);
  w.setOverlay(null, true);
  w.setOverlay(0, true);
  assert.deepEqual(dock.calls, ['badge "2"', 'badge ""']);
});

test('dock signal: a repeated count sets the badge once', () => {
  const dock = fakeDock();
  const w = createDockSignal(dock);
  w.setOverlay(3, true);
  w.setOverlay(3, false);
  w.setOverlay(3, true);
  assert.deepEqual(dock.calls, ['badge "3"']);
});

test('dock signal: one bounce held, cancelled by its id, a second clear does nothing', () => {
  const dock = fakeDock();
  const w = createDockSignal(dock);
  w.flashFrame(true);
  w.flashFrame(true);
  assert.deepEqual(dock.calls, ['bounce informational 1']);
  w.flashFrame(false);
  w.flashFrame(false);
  assert.deepEqual(dock.calls, ['bounce informational 1', 'cancel 1']);
  w.setProgress(0.5);
  w.setTooltip('x');
  assert.equal(dock.calls.length, 2, 'the bar and the tooltip do nothing on a dock');
});
