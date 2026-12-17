import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { SessionInfo } from '@emerald/shared';
import { closeTitle, collapseTitle, expandBarTitle, hideTitle, menuHint, paneOnlyItems, sessionPaneMenu, viewPaneMenu, zoomTitle, copyRow } from './pane-menu-model.ts';
import { aSession } from './test-support.ts';

const session = (over: Partial<SessionInfo> = {}): SessionInfo => aSession({ id: 's1', kind: 'claude', name: 'emerald', cwd: 'C:\\work\\emerald', ...over });

// M9 fix 202: the menu's items as one list, the items with a key naming
// their binding so the palette lists them under Keys and only the rest
// under Pane.
test('a session pane lists the menu in order, the key items naming their bindings', () => {
  const items = sessionPaneMenu({ session: session(), sessionId: 's1', zoomed: false, onlyPane: false, splitKind: 'shell', atDefaultFontSize: true });
  assert.deepEqual(
    items.map((i) => i.label),
    ['Split right', 'Split down', 'Focus', 'Collapse', 'Reset text size', 'New shell here', 'New Claude session here', 'Rename session', 'Show a session here', 'Find in scrollback', 'Review changes', 'Hide pane', 'Close session'],
  );
  assert.equal(items.find((i) => i.run === 'split-right')?.action, 'split-vertical');
  assert.equal(items.find((i) => i.run === 'split-right')?.title, 'A shell in this folder, beside');
  assert.equal(items.find((i) => i.run === 'split-down')?.title, 'A shell in this folder, below');
  assert.equal(menuHint(items.find((i) => i.run === 'split-right')!, 'Ctrl+B'), 'Ctrl+Shift+E');
  assert.equal(menuHint(items.find((i) => i.run === 'rename')!, 'Ctrl+B'), undefined);
  // M9 fix 390: always shown, disabled at the default with a title saying
  // so. Since fix 900 the reset has the prefix's 0 alone, Ctrl+0 being the
  // window's zoom, so the item shows the prefix's chord (M9 fix 1253).
  assert.equal(menuHint(items.find((i) => i.run === 'text-reset')!, 'Ctrl+B'), 'Ctrl+B 0');
  assert.equal(items.find((i) => i.run === 'text-reset')?.disabled, true);
  assert.equal(items.find((i) => i.run === 'text-reset')?.title, 'Already at 14 px');
  const changed = sessionPaneMenu({ session: session(), sessionId: 's1', zoomed: false, onlyPane: false, splitKind: 'shell', atDefaultFontSize: false });
  assert.equal(changed.find((i) => i.run === 'text-reset')?.disabled, false);
  assert.equal(changed.find((i) => i.run === 'text-reset')?.title, undefined);
  assert.deepEqual(
    paneOnlyItems(items).map((i) => i.run),
    ['new-claude', 'rename', 'close-session'],
  );
  assert.equal(items.find((i) => i.run === 'new-shell')?.separator, true);
  assert.equal(items.find((i) => i.run === 'close-session')?.title, 'Close: kill emerald and close the pane; it waits under exited for 10 seconds, where Resume brings it back, then leaves the list');
  // The default's Claude, so the title changes though the label does not.
  const claudeDefault = sessionPaneMenu({ session: session(), sessionId: 's1', zoomed: false, onlyPane: false, splitKind: 'claude', atDefaultFontSize: true });
  assert.equal(claudeDefault.find((i) => i.run === 'split-right')?.title, 'A Claude in this folder, beside');
  assert.equal(claudeDefault.find((i) => i.run === 'split-right')?.label, 'Split right');
});

test('an empty pane offers no review or close session, says Close pane, and its only pane has nothing to close', () => {
  const items = sessionPaneMenu({ session: undefined, sessionId: null, zoomed: false, onlyPane: true, splitKind: 'shell', atDefaultFontSize: true });
  assert.ok(!items.some((i) => i.run === 'review' || i.run === 'close-session'));
  const hide = items.find((i) => i.run === 'hide')!;
  assert.equal(hide.label, 'Close pane');
  assert.equal(hide.disabled, true);
  assert.equal(hide.title, 'Nothing to close');
  assert.equal(items.find((i) => i.run === 'zoom')?.disabled, true);
  assert.equal(items.find((i) => i.run === 'rename')?.disabled, true);
  // Always on show, even on an empty pane: its size is its own.
  assert.equal(items.find((i) => i.run === 'text-reset')?.disabled, true);
  // No session, so the split titles drop the folder.
  assert.equal(items.find((i) => i.run === 'split-right')?.title, 'A shell beside');
  assert.equal(items.find((i) => i.run === 'split-down')?.title, 'A shell below');
  // Rename is disabled, so the palette's Pane group would list only the
  // Claude session; the palette leaves the group out for an empty pane.
  assert.deepEqual(
    paneOnlyItems(items).map((i) => i.run),
    ['new-claude'],
  );
  assert.equal(sessionPaneMenu({ session: session(), sessionId: 's1', zoomed: true, onlyPane: true, splitKind: 'shell', atDefaultFontSize: true }).find((i) => i.run === 'zoom')?.label, 'Unfocus');
});

test('a view pane offers its own items first: the chrome toggle, the file as a tab, the folder', () => {
  const commits = viewPaneMenu({ kind: 'commits', folder: 'C:\\work', zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell' });
  assert.deepEqual(
    commits.map((i) => i.label),
    ['Hide the chrome', 'Split right', 'Split down', 'Focus', 'Collapse', 'Set folder…', 'Show a session here', 'Close pane'],
  );
  assert.equal(commits.find((i) => i.run === 'split-right')?.title, 'A shell in this folder, beside');
  assert.deepEqual(
    paneOnlyItems(commits).map((i) => i.run),
    ['toggle-chrome', 'set-folder'],
  );
  const old = viewPaneMenu({ kind: 'activity', folder: null, zoomed: false, onlyPane: false, chrome: false, stateKept: false, splitKind: 'claude' });
  assert.equal(old[0]?.label, 'Split right', 'no chrome item on a daemon that does not keep the flag');
  assert.equal(old.find((i) => i.run === 'split-right')?.title, 'A Claude beside', 'the folderless form, on the Claude default');
  assert.ok(!old.some((i) => i.run === 'set-folder'));
  assert.equal(old.find((i) => i.run === 'pick')?.separator, true);
  const file = viewPaneMenu({ kind: 'file', folder: null, zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell' });
  assert.equal(file[0]?.run, 'open-as-tab');
  assert.equal(file.find((i) => i.run === 'hide')?.title, 'Close this pane; the file stays in the rail');
  // M9 fix 899: a file pane's text follows the pane's size, with the
  // session pane's way back right after Focus; no other view has it.
  const sized = viewPaneMenu({ kind: 'file', folder: null, zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell', atDefaultFontSize: false });
  const zoomAt = sized.findIndex((i) => i.run === 'zoom');
  assert.equal(sized[zoomAt + 2]?.run, 'text-reset');
  assert.equal(sized[zoomAt + 2]?.disabled, false);
  assert.equal(sized[zoomAt + 2]?.title, undefined);
  const reset = file.find((i) => i.run === 'text-reset');
  assert.equal(reset?.disabled, true, 'the fact absent reads as at the default');
  assert.equal(reset?.title, 'Already at 14 px');
  for (const kind of ['commits', 'activity', 'browser'] as const) {
    const items = viewPaneMenu({ kind, folder: kind === 'commits' ? 'C:\\w' : null, zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell', atDefaultFontSize: false });
    assert.ok(!items.some((i) => i.run === 'text-reset'), `no Reset text size on a ${kind} pane`);
  }
});

test('the close, hide and zoom tooltips (fix 1046)', () => {
  assert.equal(zoomTitle(false), 'Focus, this pane alone in the tab (Ctrl+Shift+Z)');
  assert.equal(zoomTitle(true), 'Unfocus, back to the layout (Ctrl+Shift+Z)');
  assert.equal(closeTitle(undefined, true), 'Nothing to close');
  assert.equal(closeTitle(session({ kind: 'shell' }), true), 'Close: kill emerald and leave the pane empty');
  assert.equal(closeTitle(session({ state: 'exited' }), false), 'Close: forget emerald and close the pane');
  assert.equal(hideTitle(false, true), "Close this pane (Ctrl+Shift+W); the view can be opened again from the rail's Activity tab");
  assert.equal(hideTitle(true, false), 'Empty this pane (Ctrl+Shift+W); the session keeps running and stays in the sidebar');
});

test('copyRow: enabled on a selection, Nothing selected without one (fix 1047)', () => {
  assert.deepEqual(copyRow('abc'), { label: 'Copy', hint: 'Ctrl+Shift+C', disabled: false, title: 'Copy the selection' });
  assert.deepEqual(copyRow('abc', 'darwin'), { label: 'Copy', hint: 'Cmd+C', disabled: false, title: 'Copy the selection' });
  assert.deepEqual(copyRow(''), { label: 'Copy', hint: 'Ctrl+Shift+C', disabled: true, title: 'Nothing selected' });
});

// M9 fix 537: a split gives an empty pane by default, whatever the folder.
test('the Split items say an empty pane on the empty default', () => {
  for (const s of [session(), undefined]) {
    const items = sessionPaneMenu({ session: s, sessionId: s?.id ?? null, zoomed: false, onlyPane: false, splitKind: 'empty', atDefaultFontSize: true });
    assert.equal(items.find((i) => i.run === 'split-right')?.title, 'An empty pane beside');
    assert.equal(items.find((i) => i.run === 'split-down')?.title, 'An empty pane below');
  }
  const view = viewPaneMenu({ kind: 'commits', folder: 'C:\work', zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'empty' });
  assert.equal(view.find((i) => i.run === 'split-right')?.title, 'An empty pane beside');
  assert.equal(view.find((i) => i.run === 'split-down')?.title, 'An empty pane below');
});

test('a browser pane has no chrome item and no Open as a tab, and its close says the page goes (M9 fix 659)', () => {
  const page = viewPaneMenu({ kind: 'browser', folder: null, zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell' });
  assert.deepEqual(page.map((i) => i.label), ['Split right', 'Split down', 'Focus', 'Collapse', 'Reset page zoom', 'Show a session here', 'Close pane']);
  assert.equal(page.at(-1)!.title, 'Close this pane and its page');
});

test('a context pane has no chrome item, and its close says the rail still has it (M9 fix 1040)', () => {
  const items = viewPaneMenu({ kind: 'context', folder: null, zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell' });
  assert.equal(items.some((i) => i.run === 'toggle-chrome'), false);
  assert.equal(items.at(-1)!.title, 'Close this pane; the Context tab of the files rail still has it');
});

// M9 fix 647: the installed shells past the default are items of the
// list, so the menu's Other shell here and the palette read one list.
test('others add a New <shell> here item each after New shell here, none without', () => {
  const gitbash = { id: 'gitbash', label: 'Git Bash', file: 'bash.exe' } as const;
  const cmd = { id: 'cmd', label: 'Command Prompt', file: 'cmd.exe' } as const;
  const base = { session: session(), sessionId: 's1', zoomed: false, onlyPane: false, splitKind: 'shell', atDefaultFontSize: true } as const;
  const items = sessionPaneMenu({ ...base, others: [gitbash, cmd] });
  const labels = items.map((i) => i.label);
  assert.deepEqual(labels.slice(5, 9), ['New shell here', 'New Git Bash here', 'New Command Prompt here', 'New Claude session here']);
  assert.deepEqual(items[6], { run: 'new-shell', shell: 'gitbash', label: 'New Git Bash here', action: null, title: 'Git Bash, bash.exe' });
  assert.deepEqual(
    paneOnlyItems(items).map((i) => i.run),
    ['new-shell', 'new-shell', 'new-claude', 'rename', 'close-session'],
  );
  assert.deepEqual(sessionPaneMenu(base).map((i) => i.label), sessionPaneMenu({ ...base, others: [] }).map((i) => i.label));
  assert.equal(sessionPaneMenu(base).some((i) => i.shell !== undefined), false);
});

test('a browser pane on a daemon at level 71 leads with Hide browser chrome, and Show once hidden (M9 fix 839)', () => {
  const facts = { kind: 'browser', folder: null, zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell' } as const;
  const page = viewPaneMenu({ ...facts, toolbarKept: true });
  assert.deepEqual(page.map((i) => i.label), ['Hide browser chrome', 'Split right', 'Split down', 'Focus', 'Collapse', 'Reset page zoom', 'Show a session here', 'Close pane']);
  assert.equal(page[0]!.run, 'toggle-toolbar');
  assert.equal(page[0]!.title, "Hide the toolbar row (Back, Forward, Reload, the address and the rest); the pane's header stays");
  assert.ok(paneOnlyItems(page).some((i) => i.run === 'toggle-toolbar'));
  const hidden = viewPaneMenu({ ...facts, toolbarKept: true, toolbar: false });
  assert.equal(hidden[0]!.label, 'Show browser chrome');
  assert.equal(hidden[0]!.title, 'The toolbar row back');
  const commits = viewPaneMenu({ kind: 'commits', folder: 'C:/r', zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell', toolbarKept: true });
  assert.equal(commits.some((i) => i.run === 'toggle-toolbar'), false);
});

test('a browser pane offers Reset page zoom after Focus, disabled at the default (M9 fix 931)', () => {
  const facts = { kind: 'browser', folder: null, zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell' } as const;
  for (const atDefaultPageZoom of [undefined, true]) {
    const items = viewPaneMenu({ ...facts, atDefaultPageZoom });
    const reset = items[items.findIndex((i) => i.run === 'zoom') + 2];
    assert.equal(reset?.run, 'page-zoom-reset');
    assert.equal(reset?.disabled, true);
    assert.equal(reset?.title, 'Already at 100%');
    assert.ok(!paneOnlyItems(items).some((i) => i.run === 'page-zoom-reset'), `not in the palette at ${atDefaultPageZoom}`);
  }
  const off = viewPaneMenu({ ...facts, atDefaultPageZoom: false });
  const reset = off[off.findIndex((i) => i.run === 'zoom') + 2];
  assert.equal(reset?.run, 'page-zoom-reset');
  assert.equal(reset?.label, 'Reset page zoom');
  assert.equal(reset?.disabled, false);
  assert.equal(reset?.title, undefined);
  assert.ok(paneOnlyItems(off).some((i) => i.run === 'page-zoom-reset'));
  for (const kind of ['commits', 'activity', 'file'] as const) {
    const items = viewPaneMenu({ ...facts, kind, folder: kind === 'commits' ? 'C:/r' : null, atDefaultPageZoom: false });
    assert.ok(!items.some((i) => i.run === 'page-zoom-reset'), `no Reset page zoom on a ${kind} pane`);
  }
});

// M9 fix 1220: the Collapse row after Focus, Expand while collapsed, and
// disabled with the reason when the pane cannot collapse; none on an empty pane.
test('the Collapse row follows Focus and says why it cannot collapse', () => {
  const base = { session: session(), sessionId: 's1', zoomed: false, onlyPane: false, splitKind: 'shell', atDefaultFontSize: true } as const;
  const open = sessionPaneMenu(base).find((i) => i.run === 'collapse');
  assert.deepEqual(open, { run: 'collapse', label: 'Collapse', action: 'toggle-collapse', disabled: false, title: undefined });
  const blocked = sessionPaneMenu({ ...base, collapse: { collapsed: false, block: 'sibling-collapsed' } }).find((i) => i.run === 'collapse');
  assert.equal(blocked?.disabled, true);
  assert.equal(blocked?.title, 'The last open pane of this split');
  const collapsed = sessionPaneMenu({ ...base, collapse: { collapsed: true, block: 'sibling-collapsed' } }).find((i) => i.run === 'collapse');
  assert.equal(collapsed?.label, 'Expand');
  assert.equal(collapsed?.disabled, false);
  assert.equal(sessionPaneMenu({ ...base, session: undefined, sessionId: null }).some((i) => i.run === 'collapse'), false);
  const view = viewPaneMenu({ kind: 'commits', folder: 'C:/r', zoomed: false, onlyPane: true, chrome: true, stateKept: true, splitKind: 'shell', collapse: { collapsed: false, block: 'only-pane' } });
  assert.equal(view.find((i) => i.run === 'collapse')?.title, 'Already the only pane');
});

test('a row whose binding has the prefixed chord alone shows the live prefix and its key (M9 fix 1253)', () => {
  const items = sessionPaneMenu({ session: session(), sessionId: 's1', zoomed: false, onlyPane: false, splitKind: 'shell', atDefaultFontSize: false });
  assert.equal(menuHint(items.find((i) => i.run === 'text-reset')!, 'Ctrl+A'), 'Ctrl+A 0');
  const file = viewPaneMenu({ kind: 'file', folder: null, zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell', atDefaultFontSize: false });
  assert.equal(menuHint(file.find((i) => i.run === 'text-reset')!, 'Ctrl+B'), 'Ctrl+B 0');
  assert.equal(menuHint(items.find((i) => i.run === 'split-right')!, 'Ctrl+A'), 'Ctrl+Shift+E');
  assert.equal(menuHint(items.find((i) => i.run === 'rename')!, 'Ctrl+A'), undefined);
});

test('the collapse names Ctrl+Shift+X on its row, its button and its bar (M9 fix 1233)', () => {
  const base = { session: session(), sessionId: 's1', zoomed: false, onlyPane: false, splitKind: 'shell', atDefaultFontSize: true } as const;
  assert.equal(menuHint(sessionPaneMenu(base).find((i) => i.run === 'collapse')!, 'Ctrl+B'), 'Ctrl+Shift+X');
  const view = viewPaneMenu({ kind: 'commits', folder: 'C:/r', zoomed: false, onlyPane: false, chrome: true, stateKept: true, splitKind: 'shell' });
  assert.equal(menuHint(view.find((i) => i.run === 'collapse')!, 'Ctrl+B'), 'Ctrl+Shift+X');
  assert.equal(collapseTitle(false, 'row', null), 'Collapse to a bar beside its neighbour (Ctrl+Shift+X)');
  assert.equal(collapseTitle(false, 'column', null), 'Collapse to its title bar (Ctrl+Shift+X)');
  assert.equal(collapseTitle(true, 'column', 'sibling-collapsed'), 'Expand, back to its size (Ctrl+Shift+X)');
  assert.equal(collapseTitle(false, 'row', 'sibling-collapsed'), 'The last open pane of this split');
  assert.equal(expandBarTitle('emerald'), 'Expand emerald (Ctrl+Shift+X)');
});
