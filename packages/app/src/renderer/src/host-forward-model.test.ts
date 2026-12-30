import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { MenuItem } from './Menu.tsx';
import { forwardMenuItems, hostChipMenuTitle } from './host-forward-model.ts';

test('hostChipMenuTitle: the plain chip\'s words and what a click does (M9 fix 1285)', () => {
  assert.equal(hostChipMenuTitle('stub', 'verify@stub.invalid'), 'Runs on stub, reached by ssh as verify@stub.invalid; click for the ports forwarded from it');
});

test('forwardMenuItems: the heading, then a stop per forward (M9 fix 1285)', () => {
  const stopped: number[] = [];
  const items = forwardMenuItems('stub', [{ remote: 80, local: 10080 }, { remote: 5173, local: 5174 }], (r) => stopped.push(r));
  assert.equal(items.length, 3);
  assert.deepEqual(items[0], { heading: 'Ports forwarded from stub' });
  const row = items[2] as MenuItem;
  assert.equal(row.label, 'Stop forwarding port 5173');
  assert.equal(row.line, 'opens here at 127.0.0.1:5174');
  assert.equal(row.title, 'Ends this forward. A page open on 127.0.0.1:5174 cannot load again until you Ctrl+click its link in the pane.');
  assert.notEqual(row.disabled, true);
  row.onClick();
  assert.deepEqual(stopped, [5173], 'the port on the host, not the one here');
});

test('forwardMenuItems: none forwarded is one disabled row (M9 fix 1285)', () => {
  const items = forwardMenuItems('stub', [], () => assert.fail('nothing to stop'));
  assert.equal(items.length, 2);
  assert.deepEqual(items[0], { heading: 'Ports forwarded from stub' });
  const row = items[1] as MenuItem;
  assert.equal(row.label, 'None: Ctrl+click a localhost link in a pane on stub');
  assert.equal(row.disabled, true);
  assert.equal(row.line, undefined);
});
