import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BROWSER_FILTER_REF, BROWSER_VERBS, askWaitOf, browserPartition, dragOffset, pagePoint, isBrowserAnswer, isBrowserPartition, viewportFits, viewportOf, withViewport } from './browser-drive.ts';

test('viewportOf reads <w>x<h>, <w> and fit, and viewportFits holds each side to 200 to 3840 whole pixels (M9 fix 1206)', () => {
  assert.deepEqual(viewportOf('390x844'), { width: 390, height: 844 });
  assert.deepEqual(viewportOf('390X844'), { width: 390, height: 844 });
  assert.deepEqual(viewportOf('390'), { width: 390 });
  assert.equal(viewportOf('fit'), 'fit');
  assert.equal(viewportOf('FIT'), 'fit');
  for (const s of ['', 'x844', '390x', '390 x 844', '-390', '390.5', 'wide']) assert.equal(viewportOf(s), null, JSON.stringify(s));
  assert.equal(viewportFits({ width: 200 }), true);
  assert.equal(viewportFits({ width: 3840, height: 200 }), true);
  assert.equal(viewportFits({ width: 390, height: 3840 }), true);
  for (const n of [199, 3841, 390.5]) {
    assert.equal(viewportFits({ width: n }), false, `width ${n}`);
    assert.equal(viewportFits({ width: 390, height: n }), false, `height ${n}`);
  }
  const view = { kind: 'browser', url: 'http://a/', profile: 'b', toolbar: false, openedBy: 'abc-1', zoom: 2 } as const;
  assert.deepEqual(withViewport(view, { width: 390 }), { ...view, viewport: { width: 390 } });
  const fit = withViewport({ ...view, viewport: { width: 390, height: 844 } }, undefined);
  assert.deepEqual(fit, view);
  assert.equal(Object.hasOwn(fit, 'viewport'), false);
});

test('the verbs are listed in the order the usage names them (M9 fixes 672 and 673)', () => {
  assert.deepEqual([...BROWSER_VERBS], ['snapshot', 'click', 'hover', 'drag', 'fill', 'key', 'eval', 'screenshot', 'wait', 'navigate', 'upload', 'events', 'resume', 'ask']);
});

test('askWaitOf takes whole seconds 1 to 60 as digits alone (M9 fix 1235)', () => {
  assert.equal(askWaitOf('1'), 1);
  assert.equal(askWaitOf('60'), 60);
  for (const s of ['0', '61', '5.5', '', 'x']) assert.equal(askWaitOf(s), null, JSON.stringify(s));
});

test('dragOffset takes dx,dy with a sign and a decimal point, nothing else (M9 fix 874)', () => {
  assert.deepEqual(dragOffset('0,-60'), { dx: 0, dy: -60 });
  assert.deepEqual(dragOffset('-20.5,3'), { dx: -20.5, dy: 3 });
  for (const s of ['', '1,2,3', 'a,b', ' 1,2', '1;2', '1,', '@e3']) assert.equal(dragOffset(s), null, JSON.stringify(s));
});

test('pagePoint takes x,y with a decimal point and no sign, nothing else (M9 fixes 915 and 935)', () => {
  assert.deepEqual(pagePoint('120,300'), { x: 120, y: 300 });
  assert.deepEqual(pagePoint('0.5,2'), { x: 0.5, y: 2 });
  for (const s of ['-1,2', '1,-2', '', '1,2,3', 'a,b', ' 1,2', '1,', '@e3']) assert.equal(pagePoint(s), null, JSON.stringify(s));
});

test('a snapshot filter\'s within is a region\'s or a control\'s ref (M9 fix 875)', () => {
  for (const s of ['@r1', 'r12', '@e3']) assert.equal(BROWSER_FILTER_REF.test(s), true, s);
  for (const s of ['@x1', '@r', '@r1234567890']) assert.equal(BROWSER_FILTER_REF.test(s), false, s);
});

test('a profile is a partition of its own beside the shared one (M9 fix 673)', () => {
  assert.equal(browserPartition(), 'persist:emerald-browser');
  assert.equal(browserPartition('b'), 'persist:emerald-browser-b');
  assert.equal(isBrowserPartition('persist:emerald-browser'), true);
  assert.equal(isBrowserPartition('persist:emerald-browser-viewer'), true);
  for (const p of ['persist:emerald-browser-B', 'persist:emerald-browser-', `persist:emerald-browser-${'a'.repeat(33)}`, 'persist:emerald-browserx', 'persist:other', undefined]) {
    assert.equal(isBrowserPartition(p), false, String(p));
  }
  assert.equal(isBrowserPartition(`persist:emerald-browser-${'a'.repeat(32)}`), true);
});

test('isBrowserAnswer takes { ok, text } and wants a reason exactly when not ok (M9 fix 672)', () => {
  assert.equal(isBrowserAnswer({ ok: true, text: 'clicked @e1 button "Go"' }), true);
  assert.equal(isBrowserAnswer({ ok: true, text: '3', data: 3 }), true);
  assert.equal(isBrowserAnswer({ ok: false, text: 'gave up', reason: 'timeout' }), true);
  assert.equal(isBrowserAnswer({ ok: false, text: 'paused by the person', reason: 'paused' }), true);
  assert.equal(isBrowserAnswer({ ok: true }), false);
  assert.equal(isBrowserAnswer({ ok: false, text: 'no reason' }), false);
  assert.equal(isBrowserAnswer({ ok: false, text: 'odd', reason: 'frob' }), false);
  assert.equal(isBrowserAnswer({ ok: true, text: 'x', reason: 'failed' }), false);
  assert.equal(isBrowserAnswer(null), false);
});
