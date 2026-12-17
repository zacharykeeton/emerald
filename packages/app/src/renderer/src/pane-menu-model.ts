import type { SessionInfo, ShellId, ShellOption, SplitDirection } from '@emerald/shared';
import { hostPlatform, plainKeyFor, prefixedKeyFor } from './keys-model.ts';
import type { Action } from './keys-model.ts';
import { blockTitle } from './collapse-model.ts';
import type { CollapseBlock } from './collapse-model.ts';

// The pane menu's items as facts (M9 fix 202): one list the right-click
// menu in Pane.tsx and ViewPane.tsx draws and the action palette lists,
// so the two cannot drift. Pure, with no closures: each item names what
// it does (`run`) and the pane maps that to its own handler; an item
// that doubles a key names its binding (`action`), and the palette lists
// those under Keys with their chords and only the rest under Pane. No
// DOM, so node:test covers it.

export type PaneMenuRun =
  | 'split-right'
  | 'split-down'
  | 'zoom'
  | 'collapse'
  | 'text-reset'
  | 'page-zoom-reset'
  | 'new-shell'
  | 'new-claude'
  | 'rename'
  | 'pick'
  | 'find'
  | 'review'
  | 'hide'
  | 'close-session'
  | 'open-as-tab'
  | 'toggle-chrome'
  | 'toggle-toolbar'
  | 'set-folder';

// What a split gives (M9 fix 537): an empty pane unless the person picked a
// shell or a Claude as the default.
export type SplitKind = 'empty' | 'shell' | 'claude';

export interface PaneMenuItem {
  run: PaneMenuRun;
  label: string;
  // The binding this item doubles, or null for an item only the menu and
  // the palette's Pane group offer.
  action: Action | null;
  title?: string | undefined;
  disabled?: boolean | undefined;
  separator?: boolean | undefined;
  // M9 fix 647: the shell a new-shell item starts, when it is not the daemon's default.
  shell?: ShellId | undefined;
}

// The key hint the menu shows at the right, off the binding: its plain chord, else the prefix the person set and the key after it (M9 fix 1253), as the palette's rows print it.
export function menuHint(item: PaneMenuItem, prefix: string): string | undefined {
  if (item.action === null) return undefined;
  const plain = plainKeyFor(item.action);
  return plain !== '' ? plain : prefixedKeyFor(item.action, prefix);
}

// The Split items' title (M9 fixes 343, 537): what a split gives by
// default, and where, in the shape the folderless views already used.
function splitTitle(kind: SplitKind, hasFolder: boolean, where: 'beside' | 'below'): string {
  if (kind === 'empty') return `An empty pane ${where}`;
  const who = kind === 'claude' ? 'A Claude' : 'A shell';
  return hasFolder ? `${who} in this folder, ${where}` : `${who} ${where}`;
}

export interface SessionPaneFacts {
  // undefined while the pane is empty or the session is not in the store.
  session: SessionInfo | undefined;
  sessionId: string | null;
  zoomed: boolean;
  onlyPane: boolean;
  // What a split gives by default (M9 fix 343): the title says the kind.
  splitKind: SplitKind;
  // Whether this pane's text is already at its default size (M9 fix 390):
  // only then is Reset text size disabled, with a title saying so.
  atDefaultFontSize: boolean;
  // The installed shells past the default (M9 fix 647): one New <shell> here
  // item each, for the menu's Other shell here and the palette alike.
  others?: readonly ShellOption[] | undefined;
  // M9 fix 1220: whether the pane is collapsed and why it cannot be;
  // absent reads as open and free to collapse.
  collapse?: CollapseFacts | undefined;
}

export interface CollapseFacts {
  collapsed: boolean;
  block: CollapseBlock | null;
}

// The Collapse row (M9 fix 1220), right after Focus in both menus: Expand
// while collapsed, and disabled with the reason when the pane cannot go.
function collapseRow({ collapsed, block }: CollapseFacts): PaneMenuItem {
  const refused = block !== null && !collapsed;
  return { run: 'collapse', label: collapsed ? 'Expand' : 'Collapse', action: 'toggle-collapse', disabled: refused, title: refused ? blockTitle(block) : undefined };
}

const OPEN: CollapseFacts = { collapsed: false, block: null };

// A session pane's menu, empty pane included. The Colour row (M29) is not
// an item but a row of swatches; Pane.tsx puts it after Rename.
export function sessionPaneMenu({ session, sessionId, zoomed, onlyPane, splitKind, atDefaultFontSize, others = [], collapse = OPEN }: SessionPaneFacts): PaneMenuItem[] {
  const items: PaneMenuItem[] = [
    { run: 'split-right', label: 'Split right', action: 'split-vertical', title: splitTitle(splitKind, session !== undefined, 'beside') },
    { run: 'split-down', label: 'Split down', action: 'split-horizontal', title: splitTitle(splitKind, session !== undefined, 'below') },
    { run: 'zoom', label: zoomed ? 'Unfocus' : 'Focus', action: 'toggle-focus', disabled: onlyPane && !zoomed, title: onlyPane && !zoomed ? 'Already the only pane' : undefined },
    // An empty pane has no title to collapse to, so no row.
    ...(sessionId === null ? [] : [collapseRow(collapse)]),
    // M9 fix 390: the wheel's only way back used to be the Ctrl+0 chord,
    // which no menu showed. Always on show, since a pane's size is its
    // own whether or not there is a session in it.
    { run: 'text-reset', label: 'Reset text size', action: 'text-reset', disabled: atDefaultFontSize, title: atDefaultFontSize ? 'Already at 14 px' : undefined },
    // M9 fix 419: the shell no longer takes the pane from the session
    // showing in it; it is started in room made beside it.
    { run: 'new-shell', label: 'New shell here', action: 'new-session', title: "A shell in this session's folder, beside it", separator: true },
    ...others.map((o): PaneMenuItem => ({ run: 'new-shell', shell: o.id, label: `New ${o.label} here`, action: null, title: `${o.label}, ${o.file}` })),
    { run: 'new-claude', label: 'New Claude session here', action: null },
    { run: 'rename', label: 'Rename session', action: null, disabled: session === undefined, title: 'An empty name follows the folder again' },
    { run: 'pick', label: 'Show a session here', action: 'pick-session' },
    { run: 'find', label: 'Find in scrollback', action: 'find', disabled: sessionId === null, title: sessionId === null ? 'Nothing to search' : 'Search what this session has written' },
  ];
  // M64: the session's changes as a diff to comment on; only offered when
  // there is a session, so an empty pane's menu is unchanged.
  if (session !== undefined) items.push({ run: 'review', label: 'Review changes', action: 'review', title: `The changes in ${session.cwd} as a diff, with comments sent back as one prompt` });
  items.push({
    // On an empty pane there is nothing to keep, so the same action is
    // plainly "close". The last pane empties instead of going, so only
    // an empty last pane has nothing to do.
    run: 'hide',
    label: sessionId === null ? 'Close pane' : 'Hide pane',
    action: 'close-pane',
    disabled: onlyPane && sessionId === null,
    title: onlyPane && sessionId === null ? 'Nothing to close' : hideTitle(onlyPane, false),
    separator: true,
  });
  if (sessionId !== null) items.push({ run: 'close-session', label: 'Close session', action: null, title: closeTitle(session, onlyPane) });
  return items;
}

export interface ViewPaneFacts {
  // M9 fix 1040: 'context', the context of one session in a pane.
  kind: 'commits' | 'activity' | 'file' | 'browser' | 'context';
  // The commits view's folder; null for the others.
  folder: string | null;
  zoomed: boolean;
  onlyPane: boolean;
  // Whether the header and controls are showing, and whether the daemon
  // keeps that flag (only then is the item offered).
  chrome: boolean;
  stateKept: boolean;
  // A browser pane's toolbar row (M9 fix 839): whether the record shows it
  // (default true) and whether the daemon keeps the flag (default false).
  toolbar?: boolean | undefined;
  toolbarKept?: boolean | undefined;
  // What a split gives by default (M9 fix 343): the title says the kind.
  splitKind: SplitKind;
  // A file pane's text size (M9 fix 899), for its Reset text size item; absent reads as at the default.
  atDefaultFontSize?: boolean | undefined;
  // A browser page's own zoom (M9 fix 931), for its Reset page zoom item; absent reads as at the default.
  atDefaultPageZoom?: boolean | undefined;
  // M9 fix 1220, as SessionPaneFacts' collapse.
  collapse?: CollapseFacts | undefined;
}

export function viewPaneMenu({ kind, folder, zoomed, onlyPane, chrome, stateKept, splitKind, toolbar = true, toolbarKept = false, atDefaultFontSize, atDefaultPageZoom, collapse = OPEN }: ViewPaneFacts): PaneMenuItem[] {
  const items: PaneMenuItem[] = [];
  // A file pane has no controls rows to fold; its header is the tab's,
  // and the same file as a tab is what it offers instead. Only a daemon
  // that keeps the flag gets the chrome item; on an older one the chrome
  // stays.
  // A browser pane (M9 fix 659) has neither; its toolbar row hides with its
  // own item (fix 839), on a daemon that keeps the flag.
  if (kind === 'browser' && toolbarKept) {
    items.push({
      run: 'toggle-toolbar',
      label: toolbar ? 'Hide browser chrome' : 'Show browser chrome',
      action: null,
      title: toolbar ? "Hide the toolbar row (Back, Forward, Reload, the address and the rest); the pane's header stays" : 'The toolbar row back',
    });
  } else if (kind === 'file') items.push({ run: 'open-as-tab', label: 'Open as a tab', action: null, title: 'The same file on the tab strip; the pane stays' });
  // A context pane (M9 fix 1040) keeps its title bar, as a file pane does.
  else if (kind !== 'browser' && kind !== 'context' && stateKept) {
    items.push({
      run: 'toggle-chrome',
      label: chrome ? 'Hide the chrome' : 'Show the chrome',
      action: null,
      title: chrome ? (kind === 'activity' ? 'Fold the title bar and the controls away; the stats line and the strip stay' : 'Fold the title bar, the branch line and the controls away; the graph stays') : 'The title bar and the controls back',
    });
  }
  items.push(
    { run: 'split-right', label: 'Split right', action: 'split-vertical', title: splitTitle(splitKind, folder !== null, 'beside') },
    { run: 'split-down', label: 'Split down', action: 'split-horizontal', title: splitTitle(splitKind, folder !== null, 'below') },
    { run: 'zoom', label: zoomed ? 'Unfocus' : 'Focus', action: 'toggle-focus', disabled: onlyPane && !zoomed, title: onlyPane && !zoomed ? 'Already the only pane' : undefined },
    collapseRow(collapse),
  );
  // M9 fix 899: a file pane's text follows the pane's size, as a session
  // pane's does, so it has the same way back.
  if (kind === 'file') items.push({ run: 'text-reset', label: 'Reset text size', action: 'text-reset', disabled: atDefaultFontSize !== false, title: atDefaultFontSize !== false ? 'Already at 14 px' : undefined });
  // M9 fix 931: a page's own zoom (Ctrl+wheel, fix 899) has its way back
  // here, since Ctrl+0 in the page is the window's reset (fix 900).
  if (kind === 'browser') items.push({ run: 'page-zoom-reset', label: 'Reset page zoom', action: null, disabled: atDefaultPageZoom !== false, title: atDefaultPageZoom !== false ? 'Already at 100%' : undefined });
  // An activity view has no folder to set; the window moves with the
  // view's own header.
  if (folder !== null) items.push({ run: 'set-folder', label: 'Set folder…', action: null, title: 'Show another repository here', separator: true });
  items.push(
    { run: 'pick', label: 'Show a session here', action: 'pick-session', title: 'A terminal in place of this view', separator: folder === null },
    {
      run: 'hide',
      label: 'Close pane',
      action: 'close-pane',
      title: onlyPane ? 'Empty this pane' : kind === 'file' ? 'Close this pane; the file stays in the rail' : kind === 'browser' ? 'Close this pane and its page' : kind === 'context' ? 'Close this pane; the Context tab of the files rail still has it' : kind === 'activity' ? 'Close this pane; the Activity tab of the files rail still has the day' : 'Close this pane; the Activity tab of the files rail still has the graph',
      separator: true,
    },
  );
  return items;
}

// The items the palette's Pane group lists: the ones no key reaches,
// and only those that would do something.
export function paneOnlyItems(items: readonly PaneMenuItem[]): PaneMenuItem[] {
  return items.filter((i) => i.action === null && i.disabled !== true);
}

// What the × does to this session, for its tooltip. The last pane stays
// on screen, empty, so the words say so.
export function closeTitle(session: SessionInfo | undefined, onlyPane: boolean): string {
  const pane = onlyPane ? 'leave the pane empty' : 'close the pane';
  if (session === undefined) return onlyPane ? 'Nothing to close' : 'Close this pane';
  if (session.state === 'exited') return `Close: forget ${session.name} and ${pane}`;
  if (session.kind === 'shell') return `Close: kill ${session.name} and ${pane}`;
  return `Close: kill ${session.name} and ${pane}; it waits under exited for 10 seconds, where Resume brings it back, then leaves the list`;
}

// M9 fix 1046: the zoom button names its chord in both states, the user's ask of 2026-10-31.
export function zoomTitle(zoomed: boolean): string {
  return zoomed ? `Unfocus, back to the layout (${plainKeyFor('toggle-focus')})` : `Focus, this pane alone in the tab (${plainKeyFor('toggle-focus')})`;
}

// M9 fix 1233: the collapse button names its chord as the zoom's does; a
// refusal is the reason alone, since the chord is refused there too.
export function collapseTitle(collapsed: boolean, direction: SplitDirection, block: CollapseBlock | null): string {
  const key = plainKeyFor('toggle-collapse');
  if (collapsed) return `Expand, back to its size (${key})`;
  if (block === 'sibling-collapsed') return blockTitle(block);
  return direction === 'row' ? `Collapse to a bar beside its neighbour (${key})` : `Collapse to its title bar (${key})`;
}

// M9 fix 1233: the collapsed bar's tooltip, its pane's name and the chord.
export function expandBarTitle(name: string): string {
  return `Expand ${name} (${plainKeyFor('toggle-collapse')})`;
}

// M9 fix 1047: the pane menu's Copy row. The hint is isCopyKey's chord, a
// terminal key with no BINDINGS entry, so it is written out.
// On a Mac the hint is the Edit menu's Cmd+C (fix 1106); the key is unchanged.
export function copyRow(selection: string, platform: string = hostPlatform()): { label: string; hint: string; disabled: boolean; title: string } {
  return { label: 'Copy', hint: platform === 'darwin' ? 'Cmd+C' : 'Ctrl+Shift+C', disabled: selection === '', title: selection === '' ? 'Nothing selected' : 'Copy the selection' };
}

// M9 fix 126: a view pane has no session to keep running, so its hide
// says where the view comes back from instead.
export function hideTitle(onlyPane: boolean, view: boolean): string {
  const pane = onlyPane ? 'Empty this pane' : 'Close this pane';
  const rest = view ? "the view can be opened again from the rail's Activity tab" : 'the session keeps running and stays in the sidebar';
  return `${pane} (${plainKeyFor('close-pane')}); ${rest}`;
}
