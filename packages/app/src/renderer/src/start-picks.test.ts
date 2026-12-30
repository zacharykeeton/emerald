import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EFFORT_LEVELS, MODEL_CHOICES } from './chat-model.ts';
import { EFFORT_DEFAULT_LINE, NO_PICKS, START_PICKS_CAP, effortPickRows, modelPickRows, parseStartPicks, picksOf, startArgs, withStartPicks } from './start-picks.ts';
import type { StartPickEntry } from './start-picks.ts';

test('the stored picks drop what is malformed or not listed (M9 fix 1283)', () => {
  const raw = JSON.stringify([
    ['', 'c:\\a', 'sonnet', 'high'],
    ['', 'c:\\b', 'gone-model', 'low'],
    ['', 'c:\\c', 'opus', 'enormous'],
    ['', 'c:\\d', 'default', ''],
    ['', 'c:\\e', 'gone-model', 'enormous'],
    ['', '', 'opus', 'low'],
    ['', 'c:\\f', 'opus'],
    ['', 'c:\\g', 'opus', 3],
    'c:\\h',
    null,
  ]);
  assert.deepEqual(parseStartPicks(raw), [
    ['', 'c:\\a', 'sonnet', 'high'],
    ['', 'c:\\b', '', 'low'],
    ['', 'c:\\c', 'opus', ''],
  ]);
  assert.deepEqual(parseStartPicks(null), []);
  assert.deepEqual(parseStartPicks('{"a":1}'), []);
  assert.deepEqual(parseStartPicks('not json'), []);
});

test('the picks are kept by folder and host, whatever the spelling (M9 fix 1283)', () => {
  let e: readonly StartPickEntry[] = [];
  e = withStartPicks(e, '', 'C:/Work/Proj/', { model: 'sonnet', effort: 'high' });
  assert.deepEqual(e, [['', 'c:\\work\\proj', 'sonnet', 'high']]);
  assert.deepEqual(picksOf(e, '', 'c:\\work\\proj'), { model: 'sonnet', effort: 'high' });
  // The other spelling replaces it rather than adding a second.
  e = withStartPicks(e, '', 'c:\\WORK\\proj', { model: 'opus', effort: '' });
  assert.equal(e.length, 1);
  assert.deepEqual(picksOf(e, '', 'C:/Work/Proj'), { model: 'opus', effort: '' });
  // The same folder on a host is its own.
  assert.deepEqual(picksOf(e, 'box', 'C:/Work/Proj'), NO_PICKS);
  e = withStartPicks(e, 'box', 'C:/Work/Proj', { model: '', effort: 'low' });
  assert.equal(e.length, 2);
  assert.deepEqual(picksOf(e, 'box', 'c:/work/proj'), { model: '', effort: 'low' });
  // A start at Default forgets that folder alone.
  e = withStartPicks(e, '', 'C:/Work/Proj', NO_PICKS);
  assert.deepEqual(e, [['box', 'c:\\work\\proj', '', 'low']]);
});

test('the oldest picks go over the cap, and a folder started again outlives them (M9 fix 1283)', () => {
  let e: readonly StartPickEntry[] = [];
  for (let i = 0; i < START_PICKS_CAP; i++) e = withStartPicks(e, '', `c:\\p${i}`, { model: 'opus', effort: '' });
  e = withStartPicks(e, '', 'c:\\p0', { model: 'haiku', effort: '' });
  e = withStartPicks(e, '', 'c:\\new', { model: 'opus', effort: '' });
  assert.equal(e.length, START_PICKS_CAP);
  assert.deepEqual(picksOf(e, '', 'c:\\p1'), NO_PICKS);
  assert.deepEqual(picksOf(e, '', 'c:\\p0'), { model: 'haiku', effort: '' });
});

test('a start sends the picked flags alone, and a typed flag wins (M9 fix 1283)', () => {
  assert.deepEqual(startArgs(NO_PICKS), []);
  assert.deepEqual(startArgs({ model: 'sonnet', effort: '' }), ['--model', 'sonnet']);
  assert.deepEqual(startArgs({ model: '', effort: 'high' }), ['--effort', 'high']);
  const both = { model: 'sonnet', effort: 'high' };
  assert.deepEqual(startArgs(both), ['--model', 'sonnet', '--effort', 'high']);
  assert.deepEqual(startArgs(both, ['--permission-mode', 'default', 'do it']), ['--model', 'sonnet', '--effort', 'high', '--permission-mode', 'default', 'do it']);
  assert.deepEqual(startArgs(both, ['--model', 'opus']), ['--effort', 'high', '--model', 'opus']);
  assert.deepEqual(startArgs(both, ['--effort=low']), ['--model', 'sonnet', '--effort=low']);
  // A prompt that only begins with the word, and anything after a bare --, is no flag.
  assert.deepEqual(startArgs(both, ['--model is broken']), ['--model', 'sonnet', '--effort', 'high', '--model is broken']);
  assert.deepEqual(startArgs(both, ['--', '--model']), ['--model', 'sonnet', '--effort', 'high', '--', '--model']);
});

test('the menus put Default first and tick one row (M9 fix 1283)', () => {
  const models = modelPickRows('', {});
  assert.deepEqual(models[0], { value: '', label: 'Default', line: 'Use the default model', checked: true });
  assert.deepEqual(models.map((r) => r.value), ['', ...MODEL_CHOICES.slice(1).map((c) => c.alias)]);
  assert.deepEqual(models.filter((r) => r.checked).map((r) => r.value), ['']);
  const picked = modelPickRows('fable', { fable: 'Fable 99' });
  assert.deepEqual(picked.filter((r) => r.checked).map((r) => [r.value, r.label]), [['fable', 'Fable 99']]);
  const efforts = effortPickRows('max');
  assert.deepEqual(efforts[0], { value: '', label: 'Default', line: EFFORT_DEFAULT_LINE, checked: false });
  assert.deepEqual(efforts.map((r) => r.value), ['', ...EFFORT_LEVELS]);
  assert.deepEqual(efforts.filter((r) => r.checked).map((r) => r.value), ['max']);
  assert.deepEqual(effortPickRows('').filter((r) => r.checked).map((r) => r.value), ['']);
});
