import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_WINDOW_ID, addTab, currentTab, defaultLayout, openWindow, replaceTab, setPaneSession, setPaneView, splitPane, switchTab, windowView } from '@emerald/shared';
import { activityPaneHover, folderTabName, inAnotherWindow, isShowOffscreen, newTabNameFor, viewName, wouldReplace } from './show-model.ts';

function counter(): () => string {
  let n = 0;
  return () => `n${++n}`;
}

const sessions = new Map([
  ['a', { state: 'working' as const }],
  ['b', { state: 'idle' as const }],
  ['gone', { state: 'exited' as const }],
]);

test('wouldReplace names the live session in the focused pane when the clicked one is on no pane', () => {
  const ids = counter();
  let layout = defaultLayout(ids); // pane n1, tab n2
  layout = replaceTab(layout, setPaneSession(currentTab(layout), 'n1', 'a'));
  assert.deepEqual(wouldReplace(layout, sessions, 'b'), { kind: 'session', sessionId: 'a' });
  // Nothing to ask about with no layout yet.
  assert.equal(wouldReplace(null, sessions, 'b'), null);
});

test('no question for an empty focused pane, an exited session there, or the same session', () => {
  const ids = counter();
  let layout = defaultLayout(ids);
  assert.equal(wouldReplace(layout, sessions, 'b'), null);
  layout = replaceTab(layout, setPaneSession(currentTab(layout), 'n1', 'gone'));
  assert.equal(wouldReplace(layout, sessions, 'b'), null);
  layout = replaceTab(layout, setPaneSession(currentTab(layout), 'n1', 'a'));
  assert.equal(wouldReplace(layout, sessions, 'a'), null);
  // A session the store has forgotten counts as nothing to lose.
  layout = replaceTab(layout, setPaneSession(currentTab(layout), 'n1', 'unknown'));
  assert.equal(wouldReplace(layout, sessions, 'b'), null);
});

test('a session already on a pane, on any tab, is jumped to rather than asked about', () => {
  const ids = counter();
  let layout = defaultLayout(ids); // pane n1, tab n2
  layout = replaceTab(layout, splitPane(currentTab(layout), 'n1', 'row', ids)); // pane n3 focused, split n4
  layout = replaceTab(layout, setPaneSession(currentTab(layout), 'n1', 'b'));
  layout = replaceTab(layout, setPaneSession(currentTab(layout), 'n3', 'a'));
  assert.equal(wouldReplace(layout, sessions, 'b'), null);
  layout = addTab(layout, ids); // pane n5, tab n6 on show
  layout = replaceTab(layout, setPaneSession(currentTab(layout), 'n5', 'a'));
  assert.equal(wouldReplace(layout, sessions, 'b'), null);
  assert.equal(wouldReplace(switchTab(layout, 'n2'), sessions, 'b'), null);
});

test('a view in the focused pane is asked about too, named by its folder (fix 95)', () => {
  const ids = counter();
  let layout = defaultLayout(ids); // pane n1, tab n2
  layout = replaceTab(layout, setPaneView(currentTab(layout), 'n1', { kind: 'commits', folder: 'C:\\Users\\z\\code\\emerald' }));
  assert.deepEqual(wouldReplace(layout, sessions, 'b'), { kind: 'view', name: 'Commits · emerald' });
  // A session already on another pane is still jumped to.
  layout = replaceTab(layout, splitPane(currentTab(layout), 'n1', 'row', ids)); // pane n3 focused
  layout = replaceTab(layout, setPaneSession(currentTab(layout), 'n3', 'b'));
  layout = replaceTab(layout, { ...currentTab(layout), focusedPaneId: 'n1' });
  assert.equal(wouldReplace(layout, sessions, 'b'), null);
});

test('isShowOffscreen accepts the three words only', () => {
  assert.equal(isShowOffscreen('ask'), true);
  assert.equal(isShowOffscreen('replace'), true);
  assert.equal(isShowOffscreen('beside'), true);
  // A new tab is a one-off and is never remembered (fix 578).
  assert.equal(isShowOffscreen('tab'), false);
  assert.equal(isShowOffscreen('always'), false);
  assert.equal(isShowOffscreen(null), false);
});

test('newTabNameFor names the tab as the folder heading reads (fix 578)', () => {
  assert.equal(newTabNameFor({ groupCwd: 'C:\\work\\repo', name: 'shell 3' }, new Map()), 'repo');
  assert.equal(newTabNameFor({ groupCwd: 'C:\\work\\repo', name: 'shell 3' }, new Map([['C:\\work\\repo', 'Main']])), 'Main');
  assert.equal(newTabNameFor({ groupCwd: '', name: 'shell 3' }, new Map()), 'shell 3');
});

test('folderTabName names a tab from outside by the sidebar label, else the folder (M9 fix 886)', () => {
  assert.equal(folderTabName('C:\\work\\repo', new Map()), 'repo');
  assert.equal(folderTabName('C:\\work\\repo\\', new Map()), 'repo');
  assert.equal(folderTabName('C:\\work\\repo', new Map([['C:\\work\\repo', 'Main']])), 'Main');
  assert.equal(folderTabName('', new Map()), '');
});

test('a browser view is named Browser, with its host once it has a page (M9 fix 659)', () => {
  assert.equal(viewName({ kind: 'browser', url: '' }), 'Browser');
  assert.equal(viewName({ kind: 'browser', url: 'http://localhost:3000/x' }), 'Browser · localhost:3000');
  // M9 fix 897: a page from the disk is named by its file.
  assert.equal(viewName({ kind: 'browser', url: 'emerald-file://0f1e2d3c-4b5a-4968-8776-655443322110/site/page.html', root: 'C:\\w' }), 'Browser · page.html');
});

test('an activity view is named with its scope in words, and its hover says the same (M9 fix 1217)', () => {
  const w = '2026-11-16';
  assert.equal(viewName({ kind: 'activity', window: w }), 'Activity · 2026-11-16 · every session');
  assert.equal(viewName({ kind: 'activity', window: w, scope: 'folder', folder: 'C:\\code\\emerald' }), 'Activity · 2026-11-16 · emerald');
  assert.equal(viewName({ kind: 'activity', window: w, scope: 'panes' }), 'Activity · 2026-11-16 · on the panes');
  assert.equal(viewName({ kind: 'activity', window: w, scope: 'here' }), 'Activity · 2026-11-16 · on this tab');
  assert.equal(viewName({ kind: 'activity', window: w, scope: 'folder' }), 'Activity · 2026-11-16 · every session');
  assert.equal(activityPaneHover({ kind: 'activity', window: w }), 'The activity of every session in this window');
  assert.equal(activityPaneHover({ kind: 'activity', window: w, scope: 'folder', folder: 'C:\\code\\emerald' }), 'The activity of the sessions in C:\\code\\emerald');
  assert.equal(activityPaneHover({ kind: 'activity', window: w, scope: 'panes' }), 'The activity of the sessions on the panes');
  assert.equal(activityPaneHover({ kind: 'activity', window: w, scope: 'here' }), 'The activity of the sessions on this tab');
  assert.equal(activityPaneHover({ kind: 'activity', window: w, scope: 'folder' }), 'The activity of every session in this window');
  assert.equal(activityPaneHover({ kind: 'commits', folder: 'C:\\x' }), 'The activity of every session in this window');
});

test('a context view is named Context (M9 fix 1040)', () => {
  assert.equal(viewName({ kind: 'context', sessionId: 's1' }), 'Context');
});

test('inAnotherWindow: a session on a pane of another window and of none of this one (M9 fix 1230)', () => {
  const ids = counter();
  let layout = defaultLayout(ids); // pane n1, tab n2
  layout = replaceTab(layout, setPaneSession(currentTab(layout), 'n1', 'a'));
  layout = addTab(layout, ids);
  const second = currentTab(layout);
  const secondPane = second.focusedPaneId;
  layout = replaceTab(layout, setPaneSession(second, secondPane, 'c'));
  layout = switchTab(layout, 'n2');
  const all = openWindow(layout, 'w2', second.id);
  const here = windowView(all, FIRST_WINDOW_ID);
  assert.equal(inAnotherWindow(here, all, 'c'), true);
  assert.equal(inAnotherWindow(here, all, 'a'), false, 'on a pane here');
  assert.equal(inAnotherWindow(here, all, 'z'), false, 'on no pane anywhere');
  assert.equal(inAnotherWindow(here, null, 'c'), false);
  assert.equal(inAnotherWindow(null, all, 'c'), false);
  assert.equal(inAnotherWindow(all, all, 'c'), false, 'one window: the view is the whole');
  const tabN2 = all.tabs.find((t) => t.id === 'n2')!;
  const mirrored = replaceTab(all, setPaneSession(tabN2, 'n1', 'c'));
  assert.equal(inAnotherWindow(windowView(mirrored, FIRST_WINDOW_ID), mirrored, 'c'), false, 'a mirror here too');
});
