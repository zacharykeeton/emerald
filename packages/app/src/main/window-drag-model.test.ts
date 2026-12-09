import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DropWaits, dropWindowBounds, handOut, landedArg, toClient, toScreen, windowAt } from './window-drag-model.ts';

// A hand-driven timer for DropWaits: fire() runs every timer not cancelled.
function handTimer() {
  const timers: { fn: () => void; cancelled: boolean }[] = [];
  return {
    start: (fn: () => void) => {
      const t = { fn, cancelled: false };
      timers.push(t);
      return () => {
        t.cancelled = true;
      };
    },
    fire: () => {
      for (const t of timers.splice(0)) if (!t.cancelled) t.fn();
    },
    live: () => timers.filter((t) => !t.cancelled).length,
  };
}

test('DropWaits answers the target\'s pane id, and a second answer changes nothing (M9 fix 1225)', async () => {
  const timer = handTimer();
  const waits = new DropWaits(timer.start, 3000);
  const p = waits.wait(7);
  assert.equal(waits.answer(7, 'pane-1'), true);
  assert.equal(waits.answer(7, 'pane-2'), false);
  waits.gone(7);
  timer.fire();
  assert.equal(await p, 'pane-1');
  assert.equal(timer.live(), 0);
});

test('DropWaits answers null at the deadline and says so once (M9 fix 1225)', async () => {
  const timer = handTimer();
  const late: number[] = [];
  const waits = new DropWaits(timer.start, 3000, (key) => late.push(key));
  const p = waits.wait(7);
  timer.fire();
  assert.equal(await p, null);
  assert.deepEqual(late, [7]);
  assert.equal(waits.answer(7, 'pane-1'), false);
});

test('DropWaits answers null when the target goes before it answers (M9 fix 1225)', async () => {
  const timer = handTimer();
  const late: number[] = [];
  const waits = new DropWaits(timer.start, 3000, (key) => late.push(key));
  const p = waits.wait(7);
  const other = waits.wait(8);
  waits.gone(7);
  assert.equal(await p, null);
  assert.equal(waits.answer(8, 'pane-8'), true);
  assert.equal(await other, 'pane-8');
  timer.fire();
  assert.deepEqual(late, []);
});

test('landedArg reads a pane id only from a string (M9 fix 1225)', () => {
  assert.equal(landedArg('p1'), 'p1');
  assert.equal(landedArg(null), null);
  assert.equal(landedArg(undefined), null);
  assert.equal(landedArg(42), null);
  assert.equal(landedArg({ id: 'p1' }), null);
});

test('handOut hands a drag\'s files to the OS only with no window under the point, and never a drag that carries none (M9 fix 1122)', () => {
  const payload = { kind: 'view', view: { kind: 'file', path: 'C:\\r\\a.json' } } as const;
  const file = { kind: 'pane', payload, fromPaneId: null, files: ['C:\\r\\a.json'] } as const;
  assert.deepEqual(handOut(file, null), ['C:\\r\\a.json']);
  assert.equal(handOut(file, 7), null);
  assert.equal(handOut({ kind: 'pane', payload, fromPaneId: 'p1' }, null), null);
  assert.equal(handOut({ kind: 'pane', payload, fromPaneId: null, files: [] }, null), null);
  assert.equal(handOut({ kind: 'tab', tabId: 't1' }, null), null);
  const set = { kind: 'files', files: ['C:\\r\\a.json', 'C:\\r\\b.txt'] } as const;
  assert.deepEqual(handOut(set, null), ['C:\\r\\a.json', 'C:\\r\\b.txt']);
  assert.equal(handOut(set, 7), null);
});

test('windowAt picks the window under a screen point, the shared edge going right (M9 fix 927)', () => {
  const two = [
    { key: 1, bounds: { x: 0, y: 0, width: 1200, height: 800 }, focusedAt: 0 },
    { key: 2, bounds: { x: 1200, y: 0, width: 1200, height: 800 }, focusedAt: 0 },
  ];
  assert.equal(windowAt(two, { x: 1199, y: 10 }, null), 1);
  assert.equal(windowAt(two, { x: 1200, y: 10 }, null), 2);
  assert.equal(windowAt(two, { x: 3000, y: 10 }, null), null);
  assert.equal(windowAt(two, { x: 100, y: 900 }, null), null);
});

test('windowAt takes the window focused last where two overlap, and leaves out the one excepted', () => {
  const overlap = [
    { key: 1, bounds: { x: 0, y: 0, width: 1200, height: 800 }, focusedAt: 5 },
    { key: 2, bounds: { x: 600, y: 0, width: 1200, height: 800 }, focusedAt: 9 },
  ];
  assert.equal(windowAt(overlap, { x: 700, y: 10 }, null), 2);
  assert.equal(windowAt([{ ...overlap[0]!, focusedAt: 10 }, overlap[1]!], { x: 700, y: 10 }, null), 1);
  assert.equal(windowAt(overlap, { x: 700, y: 10 }, 2), 1);
});

test('toScreen and toClient round trip a point at zoom 1 and 1.25', () => {
  const content = { x: 2000, y: 50, width: 1184, height: 770 };
  assert.deepEqual(toScreen(content, 1, { x: 100, y: 40 }), { x: 2100, y: 90 });
  assert.deepEqual(toClient(content, 1, { x: 2100, y: 90 }), { x: 100, y: 40 });
  assert.deepEqual(toScreen(content, 1.25, { x: 100, y: 40 }), { x: 2125, y: 100 });
  assert.deepEqual(toClient(content, 1.25, { x: 2125, y: 100 }), { x: 100, y: 40 });
});

test('dropWindowBounds puts the title row under the drop point, kept inside the work area (M9 fix 928)', () => {
  const size = { width: 1200, height: 800 };
  const area = { x: 0, y: 0, width: 1920, height: 1040 };
  assert.deepEqual(dropWindowBounds({ x: 500, y: 100 }, size, area), { x: 380, y: 87, width: 1200, height: 800 });
  // 880 + 1200 and 487 + 800 would cross the area's right and bottom edges.
  assert.deepEqual(dropWindowBounds({ x: 1000, y: 500 }, size, area), { x: 720, y: 240, width: 1200, height: 800 });
  assert.deepEqual(dropWindowBounds({ x: 1900, y: 1030 }, size, area), { x: 720, y: 240, width: 1200, height: 800 });
  assert.deepEqual(dropWindowBounds({ x: 5, y: 5 }, size, area), { x: 0, y: 0, width: 1200, height: 800 });
  const second = { x: 1920, y: 0, width: 2560, height: 1400 };
  assert.deepEqual(dropWindowBounds({ x: 2500, y: 300 }, size, second), { x: 2380, y: 287, width: 1200, height: 800 });
});
