import { test } from 'node:test';
import assert from 'node:assert/strict';
import { giveBackTo, nextHolder } from './ask-strip-model.ts';

// M9 fix 1249: whom the ask's strip gives the keyboard back to.

const el = (name: string) => ({ name, isConnected: true });
const page = el('page');
const body = el('body');
const shell = el('shell');

test('giveBackTo: the installed exe order, the body active after the press, gives the page back', () => {
  assert.equal(giveBackTo(page, body, body), page);
});

test('giveBackTo: nothing active gives the page back', () => {
  assert.equal(giveBackTo(page, null, body), page);
});

test('giveBackTo: the person clicking elsewhere wins', () => {
  assert.equal(giveBackTo(page, shell, body), null);
});

test('giveBackTo: the page already active needs nothing', () => {
  assert.equal(giveBackTo(page, page, body), null);
});

test('giveBackTo: a holder gone from the document is not given the keyboard', () => {
  assert.equal(giveBackTo({ name: 'gone', isConnected: false }, body, body), null);
});

test('giveBackTo: nothing kept gives nothing', () => {
  assert.equal(giveBackTo(null, body, body), null);
});

test('nextHolder: the body and nothing never replace the kept holder', () => {
  assert.equal(nextHolder(page, body, (e) => e === body), page);
  assert.equal(nextHolder(page, null, () => false), page);
});

test('nextHolder: a node of the strip never replaces the kept holder', () => {
  const button = el('button');
  assert.equal(nextHolder(page, button, (e) => e === button), page);
});

test('nextHolder: a newer holder replaces the kept one', () => {
  assert.equal(nextHolder(page, shell, () => false), shell);
});
