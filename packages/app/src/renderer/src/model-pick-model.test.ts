import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AFTER_TURN, MID_TURN, TITLE_PICK_BLOCKED, pickBlock, pickMenuItems } from './model-pick-model.ts';
import { EFFORT_LEVELS, MODEL_CHOICES } from './chat-model.ts';
import type { MenuHeading, MenuItem, MenuSegments } from './Menu.tsx';

type Item = MenuItem | MenuHeading | MenuSegments;
const isRow = (i: Item): i is MenuItem => 'label' in i;
const isSegs = (i: Item): i is MenuSegments => 'segments' in i;

test('pickMenuItems: unblocked, the heading, the six rows with the named one ticked and five segments with the shown one lit', () => {
  const items = pickMenuItems('Opus 5.5', {}, 'high', null, () => {}, () => {});
  assert.deepEqual(items[0], { heading: 'Model' });
  const rows = items.filter(isRow);
  assert.equal(rows.length, MODEL_CHOICES.length);
  assert.deepEqual(rows.map((r) => r.label), ['Default', 'Opus 5.5', 'Sonnet 5.5', 'Haiku 5.5', 'Fable 5.2', 'Opus Plan']);
  assert.deepEqual(rows.filter((r) => r.checked).map((r) => r.label), ['Opus 5.5']);
  assert.ok(rows.every((r) => r.disabled !== true));
  const segs = items.find(isSegs)!;
  assert.deepEqual(segs.options.map((o) => o.word), [...EFFORT_LEVELS]);
  assert.deepEqual(segs.options.filter((o) => o.active).map((o) => o.word), ['high']);
  assert.ok(segs.options.every((o) => o.disabled !== true));
});

test('pickMenuItems: an unlisted model comes first as the disabled Current model row', () => {
  const rows = pickMenuItems('Opus 9', {}, null, null, () => {}, () => {}).filter(isRow);
  assert.equal(rows[0]!.label, 'Opus 9');
  assert.equal(rows[0]!.line, 'Current model');
  assert.equal(rows[0]!.disabled, true);
  assert.equal(rows.length, MODEL_CHOICES.length + 1);
});

test('pickMenuItems: blocked disables every row and segment with the reason as title, the heading untouched', () => {
  const items = pickMenuItems('Opus 5.5', {}, 'high', AFTER_TURN, () => {}, () => {});
  assert.deepEqual(items[0], { heading: 'Model' });
  for (const r of items.filter(isRow)) {
    assert.equal(r.disabled, true);
    assert.equal(r.title, AFTER_TURN);
  }
  for (const o of items.find(isSegs)!.options) {
    assert.equal(o.disabled, true);
    assert.equal(o.title, AFTER_TURN);
  }
});

test('pickMenuItems: a row calls onModel with its alias and a segment onEffort with its word', () => {
  const picked: string[] = [];
  const items = pickMenuItems(null, {}, null, null, (a) => picked.push(`m:${a}`), (l) => picked.push(`e:${l}`));
  items.filter(isRow).find((r) => r.label === 'Sonnet 5.5')!.onClick();
  items.find(isSegs)!.options.find((o) => o.word === 'low')!.onPick();
  assert.deepEqual(picked, ['m:sonnet', 'e:low']);
});

test('pickMenuItems: a learned name heals its row', () => {
  const rows = pickMenuItems('Fable 5.3', { fable: 'Fable 5.3' }, null, null, () => {}, () => {}).filter(isRow);
  assert.deepEqual(rows.filter((r) => r.checked).map((r) => r.label), ['Fable 5.3']);
});

test('pickBlock: the title refuses needs-input and exited, and gates working by MID_TURN', () => {
  assert.equal(pickBlock('title', { state: 'needs-input' }), 'Answer what it is waiting on first');
  assert.equal(pickBlock('title', { state: 'exited' }), 'Resume it first');
  assert.equal(pickBlock('title', { state: 'idle' }), null);
  assert.equal(pickBlock('title', { state: 'waiting' }), null);
  assert.equal(pickBlock('title', { state: 'working' }), MID_TURN === 'after' ? AFTER_TURN : null);
});

test('pickBlock: the chat keeps its own path for needs-input and exited, and gates working as the title', () => {
  assert.equal(pickBlock('chat', { state: 'needs-input' }), null);
  assert.equal(pickBlock('chat', { state: 'exited' }), null);
  assert.equal(pickBlock('chat', { state: 'working' }), pickBlock('title', { state: 'working' }));
});

test('TITLE_PICK_BLOCKED reads as the corner note says', () => {
  assert.equal(TITLE_PICK_BLOCKED, "Claude Code's input holds text; send or clear it first");
});
