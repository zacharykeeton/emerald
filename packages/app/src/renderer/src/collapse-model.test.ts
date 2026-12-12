import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { LayoutNode, LayoutTab } from '@emerald/shared';
import { closePane, cycleFocus, neighborPane, splitPane } from '@emerald/shared';
import {
  CHEVRON_PATHS,
  chevronWay,
  blockTitle,
  collapseBlock,
  collapseDirection,
  collapsedSide,
  focusSuccessor,
  liveCollapsed,
  openTree,
  parseCollapsed,
  serializeCollapsed,
  type CollapsedPanes,
} from './collapse-model.ts';

// M9 fix 1220: the collapse's rules on trees built by hand.

const pane = (id: string, sessionId: string | null = `s-${id}`): LayoutNode => ({ kind: 'pane', id, sessionId, view: null });
const split = (id: string, direction: 'row' | 'column', first: LayoutNode, second: LayoutNode, ratio = 0.5): LayoutNode => ({ kind: 'split', id, direction, ratio, first, second });
const tab = (root: LayoutNode, focusedPaneId: string): LayoutTab => ({ id: 't', name: '1', root, focusedPaneId });
const none: CollapsedPanes = new Map();

// A beside (B over C)
const abc = () => tab(split('r', 'row', pane('A'), split('c', 'column', pane('B'), pane('C'), 0.3), 0.7), 'A');
// A beside (B beside C)
const row3 = () => tab(split('r', 'row', pane('A'), split('i', 'row', pane('B'), pane('C'))), 'A');

test('collapseDirection is the nearest parent split, null for a lone pane', () => {
  assert.equal(collapseDirection(tab(split('r', 'row', pane('A'), pane('B')), 'A'), 'B'), 'row');
  assert.equal(collapseDirection(abc(), 'B'), 'column');
  assert.equal(collapseDirection(abc(), 'A'), 'row');
  assert.equal(collapseDirection(tab(pane('A'), 'A'), 'A'), null);
});

test('collapseBlock gives each block in order, and null when allowed', () => {
  const lone = tab(pane('A'), 'A');
  assert.equal(collapseBlock(lone, none, 'A', null), 'only-pane');
  assert.equal(collapseBlock(lone, none, 'A', 'A'), 'only-pane', 'a zoomed lone pane is the only pane');
  const withEmpty = tab(split('r', 'row', pane('A'), pane('E', null)), 'A');
  assert.equal(collapseBlock(withEmpty, none, 'E', null), 'empty-pane');
  assert.equal(collapseBlock(abc(), none, 'B', 'B'), 'zoomed');
  assert.equal(collapseBlock(abc(), new Map([['C', 'c']]), 'B', null), 'sibling-collapsed');
  assert.equal(collapseBlock(abc(), new Map([['C', 'other']]), 'B', null), null, 'an entry under another split blocks nothing');
  assert.equal(collapseBlock(abc(), new Map([['C', 'c']]), 'A', null), null, 'a subtree sibling never blocks');
  assert.equal(collapseBlock(abc(), none, 'A', null), null);
  assert.equal(blockTitle('sibling-collapsed'), 'The last open pane of this split');
  assert.equal(blockTitle('only-pane'), 'Already the only pane');
});

test('collapsedSide reads the stored split id', () => {
  const t = abc();
  const inner = t.root.kind === 'split' && t.root.second.kind === 'split' ? t.root.second : null;
  assert.ok(inner !== null);
  assert.equal(collapsedSide(inner, new Map([['B', 'c']])), 'first');
  assert.equal(collapsedSide(inner, new Map([['C', 'c']])), 'second');
  assert.equal(collapsedSide(inner, new Map([['B', 'r']])), null, 'an entry under another split is no side');
  assert.equal(collapsedSide(inner, none), null);
});

test('a row of three: B collapsed is the inner split\'s first side and none of the outer\'s', () => {
  const t = row3();
  const collapsed = new Map([['B', 'i']]);
  assert.ok(t.root.kind === 'split' && t.root.second.kind === 'split');
  assert.equal(collapsedSide(t.root.second, collapsed), 'first');
  assert.equal(collapsedSide(t.root, collapsed), null);
});

test('focusSuccessor goes to the open neighbour in the sibling subtree', () => {
  // From A in A beside (B over C), with C collapsed, B whatever the ratios.
  assert.equal(focusSuccessor(abc(), new Map([['C', 'c']]), 'A'), 'B');
  const lower = tab(split('r', 'row', pane('A'), split('c', 'column', pane('B'), pane('C'), 0.9), 0.2), 'A');
  assert.equal(focusSuccessor(lower, new Map([['B', 'c']]), 'A'), 'C');
  assert.equal(focusSuccessor(abc(), none, 'B'), 'C');
  assert.equal(focusSuccessor(abc(), none, 'C'), 'B');
  assert.equal(focusSuccessor(row3(), none, 'C'), 'B');
});

test('focusSuccessor always lands on an open pane of the sibling subtree', () => {
  // X over (A beside B): collapsing X lands in the sibling subtree.
  const t = tab(split('o', 'column', pane('X'), split('r', 'row', pane('A'), pane('B'), 0.5)), 'X');
  const next = focusSuccessor(t, none, 'X');
  assert.ok(next === 'A' || next === 'B');
  // The sibling subtree with a collapsed pane of its own: the open one.
  const t2 = tab(split('o', 'row', pane('A'), split('r', 'row', pane('B'), pane('C'))), 'A');
  assert.equal(focusSuccessor(t2, new Map([['B', 'r']]), 'A'), 'C');
});

test('liveCollapsed drops a closed sibling, a split pane and a gone pane, and keeps the same map otherwise', () => {
  const t = abc();
  const collapsed = new Map([['B', 'c']]);
  assert.equal(liveCollapsed(collapsed, [t]), collapsed, 'the same object when nothing goes');
  assert.equal(liveCollapsed(collapsed, [closePane(t, 'C')]).size, 0, 'the sibling closed');
  let n = 0;
  assert.equal(liveCollapsed(collapsed, [splitPane(t, 'B', 'row', () => `n${++n}`)]).size, 0, 'the pane split again');
  assert.equal(liveCollapsed(collapsed, [closePane(t, 'B')]).size, 0, 'the pane gone');
  const other: LayoutTab = { ...tab(split('x', 'row', pane('P'), pane('Q')), 'P'), id: 't2' };
  assert.equal(liveCollapsed(new Map([['Q', 'x']]), [t, other]).size, 1, 'a pane in another tab stays');
});

test('openTree closes every collapsed pane out, the walks skip it', () => {
  const t = row3();
  assert.equal(openTree(t, none), t, 'nothing collapsed is the tab unchanged');
  const open = openTree(t, new Map([['B', 'i']]));
  assert.equal(neighborPane(open, 'A', 'right')?.id, 'C');
  assert.equal(cycleFocus(open, 1).focusedPaneId, 'C');
});

test('parseCollapsed reads garbage as empty and round-trips', () => {
  assert.equal(parseCollapsed(null).size, 0);
  assert.equal(parseCollapsed('not json').size, 0);
  assert.equal(parseCollapsed('["a"]').size, 0);
  assert.equal(parseCollapsed('{"a":1}').size, 0);
  const map = new Map([['p1', 's1'], ['p2', 's2']]);
  assert.deepEqual(parseCollapsed(serializeCollapsed(map)), map);
});

test('chevronWay points away from the neighbour open and toward it collapsed (M9 fix 1234)', () => {
  assert.equal(chevronWay('row', 'first', false), 'left');
  assert.equal(chevronWay('row', 'second', false), 'right');
  assert.equal(chevronWay('column', 'first', false), 'up');
  assert.equal(chevronWay('column', 'second', false), 'down');
  assert.equal(chevronWay('row', 'first', true), 'right');
  assert.equal(chevronWay('row', 'second', true), 'left');
  assert.equal(chevronWay('column', 'first', true), 'down');
  assert.equal(chevronWay('column', 'second', true), 'up');
  assert.deepEqual(Object.keys(CHEVRON_PATHS).sort(), ['down', 'left', 'right', 'up']);
});
