import { currentTab, findPane } from '@emerald/shared';
import type { Layout, PaneContent } from '@emerald/shared';
import type { DragPayload } from '../../preload/api.ts';
import { dropOnLayoutTab, dropOnNewTab, dropSessionOn, dropViewOn } from './actions.ts';
import { pastEdge, tabDropTarget, zoneAt } from './drop-zone-model.ts';
import type { TabDropTarget } from './drop-zone-model.ts';
import { viewName } from './show-model.ts';
import { editLayout, getState } from './store.ts';
import { beginSessionDrag, beginTreeDrag, beginViewDrag, endSessionDrag, flashCornerNote, getUiState, revealInPane, setSessionDropTarget, setTabDropTarget } from './ui.ts';
import { dropOutsideWindows } from './window-drop.ts';
import { closeFileTabMovedOut, closeMovedFileTab } from './file-tab-move.ts';
import type { DropTarget } from './ui.ts';
import { railDropAt } from './explorer-drop.ts';
import { treeDropPaths } from './files-drop-model.ts';
import type { RailDrop } from './files-drop-model.ts';
import { refusalNote } from './files-set-model.ts';
import type { TreeRefusal } from './files-set-model.ts';

// Dragging a sidebar row, a pane by its title bar (M9 fix 73), or the
// rail's Commits tab as a view (M52), onto a pane. Hand-rolled on window mousemove and
// mouseup like the gutter drag in SplitView.tsx: nothing here uses HTML5
// drag and drop, the row's mousedown already calls preventDefault (which
// would stop a native dragstart anyway), and the CDP harness behind the
// verify scripts can drive mouse events but not native drags.
//
// The press installs the listeners and nothing shows until the mouse has
// moved a few pixels, so a plain click on the row is unchanged. From then
// on a ghost with the session's name follows the mouse on the DOM directly
// (no React), and only the pane and half under the mouse go through the ui
// store, where the pane draws its overlay from them. Release over a pane
// drops; so does a release over another layout tab, which puts a pane at
// its far right, or over the +, which makes a tab of its own at the end
// of the strip, the window staying where it was (M9 fix 651); anywhere
// else, Escape or the window losing focus cancels. A file tab's drag
// (fromFileTab, M9 fix 1218) also takes the tab on show, and a drop in
// this window that lands closes the tab; past the edge the tab stays.
//
// Past the window's own edge (M9 fix 927) nothing of this window stays
// lit and each move goes to main, which forwards it to the window under
// the pointer (window-drag.ts); that window draws its zones and makes the
// drop on the release (window-drop.ts). Past the edge with no window of
// ours under the pointer, a drag from the Files tab is handed to the OS
// as a file drag (M9 fix 1122), which main decides and starts; the drag
// ends here then, with no drop, since the OS loop takes the release.

// Pixels of movement before a press becomes a drag.
export const DRAG_THRESHOLD = 4;

// What a drag carries, in the preload's types since M9 fix 927 so main
// reads it too.
export type { DragPayload } from '../../preload/api.ts';

const GHOST_OFFSET = 12;

let active = false;

// onBegin is called once, when the press turns into a drag, so the row can
// swallow the click that follows a drag released inside it. fromPaneId is
// the pane a title drag picked up (M9 fix 73), which the drop closes so
// the pane moves; a row drag has none and the drop adds a pane (M50).
// Both hold over a layout tab or the + too (M9 fix 651).
export function startSessionDrag(sessionId: string, press: MouseEvent, onBegin: () => void, fromPaneId: string | null = null, onEnd: ((release: MouseEvent | null) => void) | null = null): void {
  startDrag({ kind: 'session', sessionId }, press, onBegin, fromPaneId, null, null, onEnd);
}

// M9 fix 981: a drag that began on a row of the Files tree: the paths a drop on the rail moves, and the ghost's words when no payload names it.
export interface TreeDrag {
  paths: readonly string[];
  label: string;
  // M9 fix 1006: why a drag with no payload reaches no pane, said when it
  // is released on one; null for a drag that has a payload.
  refusal: TreeRefusal | null;
}

// payload is null only for a drag that can reach no pane (a tree's folder
// row, a picked set): it drops on the rail's folders alone (M9 fix 981).
// files, M9 fix 1122: what the OS takes if the drag leaves every window;
// null for every drag but the rail's.
// M9 fix 1151: called once when a drag that began ends, with the mouseup that ended it, or null for Escape, the blur or the hand-over to the OS; a press that never became a drag calls nothing.
// M9 fix 1218: fromFileTab, the file tab a drag began on (its path): the tab on show is a target too, and a drop that lands closes the tab.
export function startDrag(
  payload: DragPayload | null,
  press: MouseEvent,
  onBegin: () => void,
  fromPaneId: string | null = null,
  tree: TreeDrag | null = null,
  files: readonly string[] | null = null,
  onEnd: ((release: MouseEvent | null) => void) | null = null,
  fromFileTab: string | null = null,
): void {
  if (active || press.button !== 0) return;
  active = true;
  const startX = press.clientX;
  const startY = press.clientY;
  let dragging = false;
  let ghost: HTMLDivElement | null = null;
  // The pointer is past the window's edge, the drag handed to main (M9 fix 927).
  let out = false;
  // Set once onEnd has been called, so a second teardown calls nothing (M9 fix 1151).
  let endSent = false;
  // M9 fix 1152: the last point of the drag, where a Ctrl or Shift pressed
  // with the pointer at rest re-aims, since no mousemove comes.
  let last: { x: number; y: number } | null = null;
  // The rail a tree drag has called over on and not yet left (M9 fix 981):
  // every such drag ends with exactly one drop or one leave on it.
  let onRail: RailDrop | null = null;
  // M9 fix 1122: main's word that the drag went to the OS.
  let offOut: (() => void) | null = null;

  const teardown = (release: MouseEvent | null = null) => {
    offOut?.();
    offOut = null;
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
    window.removeEventListener('keydown', onKey, { capture: true });
    window.removeEventListener('keyup', onModKey, { capture: true });
    window.removeEventListener('blur', cancel);
    document.body.classList.remove('dragging-session');
    delete document.body.dataset.dragRefused;
    ghost?.remove();
    ghost = null;
    endSessionDrag();
    onRail?.leave();
    onRail = null;
    // Escape or the blur ends the other window's zones too.
    if (out) window.emerald.windowDrag.back();
    out = false;
    active = false;
    if (dragging && !endSent) {
      endSent = true;
      onEnd?.(release);
    }
  };

  const begin = () => {
    dragging = true;
    onBegin();
    if (payload === null) beginTreeDrag();
    else if (payload.kind === 'session') beginSessionDrag(payload.sessionId);
    else beginViewDrag(payload.view);
    document.body.classList.add('dragging-session');
    ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.textContent = payload === null ? (tree?.label ?? '') : payload.kind === 'session' ? (getState().sessions.get(payload.sessionId)?.name ?? payload.sessionId) : viewName(payload.view);
    document.body.appendChild(ghost);
    window.addEventListener('keydown', onKey, { capture: true });
    window.addEventListener('keyup', onModKey, { capture: true });
    window.addEventListener('blur', cancel);
    if (files !== null) {
      // The OS loop takes the release, so the drag ends here with no drop;
      // the back clears main's mark on this window.
      offOut = window.emerald.windowDrag.onHandedOut(() => {
        out = false;
        teardown();
        window.emerald.windowDrag.back();
      });
    }
  };

  // The folder under the point and what a tree drag moves into it, or
  // null when the rail is not under the point (M9 fix 981).
  const railAim = (x: number, y: number): { rail: RailDrop; dir: string | null; paths: string[] } | null => {
    if (tree === null) return null;
    const rail = railDropAt(x, y);
    if (rail === null) return null;
    const dir = rail.dirAt(x, y);
    return { rail, dir, paths: dir === null ? [] : treeDropPaths(tree.paths, dir) };
  };

  // M9 fix 1006: the not-allowed cursor over a pane or tab a tree drag cannot land on.
  const markRefused = (kind: TreeRefusal | null) => {
    if (kind === null) delete document.body.dataset.dragRefused;
    else document.body.dataset.dragRefused = kind;
  };

  const onMove = (e: MouseEvent) => {
    if (!dragging) {
      if (Math.max(Math.abs(e.clientX - startX), Math.abs(e.clientY - startY)) < DRAG_THRESHOLD) return;
      begin();
    }
    last = { x: e.clientX, y: e.clientY };
    if (ghost !== null) ghost.style.transform = `translate(${e.clientX + GHOST_OFFSET}px, ${e.clientY + GHOST_OFFSET}px)`;
    const aim = railAim(e.clientX, e.clientY);
    if (aim !== null) {
      markRefused(null);
      setSessionDropTarget(null);
      if (aim.dir !== null && aim.paths.length > 0) {
        onRail = aim.rail;
        aim.rail.over(e.clientX, e.clientY, { ctrl: e.ctrlKey, shift: e.shiftKey }, aim.paths);
      } else {
        aim.rail.leave();
        onRail = null;
      }
      return;
    }
    if (onRail !== null) {
      onRail.leave();
      onRail = null;
    }
    if (payload === null) {
      // M9 fix 1122: a folder or a set past the edge goes to main, which
      // hands it to the OS once no window of ours is under the pointer.
      if (files !== null && pastEdge({ x: e.clientX, y: e.clientY }, window.innerWidth, window.innerHeight)) {
        markRefused(null);
        setSessionDropTarget(null);
        out = true;
        window.emerald.windowDrag.move({ kind: 'files', files }, e.clientX, e.clientY);
        return;
      }
      if (out) {
        window.emerald.windowDrag.back();
        out = false;
      }
      setSessionDropTarget(null);
      // Past the edge the cursor is the other window's, so no mark there.
      markRefused(tree?.refusal != null && (targetAt(e.clientX, e.clientY) !== null || tabTargetAt(e.clientX, e.clientY) !== null) ? tree.refusal : null);
      return;
    }
    if (pastEdge({ x: e.clientX, y: e.clientY }, window.innerWidth, window.innerHeight)) {
      if (!out) setSessionDropTarget(null);
      out = true;
      window.emerald.windowDrag.move({ kind: 'pane', payload, fromPaneId, ...(files === null ? {} : { files }) }, e.clientX, e.clientY);
      return;
    }
    if (out) {
      window.emerald.windowDrag.back();
      out = false;
    }
    const tab = tabTargetAt(e.clientX, e.clientY, fromFileTab !== null);
    if (tab !== null) setTabDropTarget(tab);
    else setSessionDropTarget(targetFor(payload, targetAt(e.clientX, e.clientY)));
  };

  const onUp = (e: MouseEvent) => {
    const target = getUiState().sessionDrag?.target ?? null;
    const tabTarget = getUiState().sessionDrag?.tabTarget ?? null;
    const dropped = dragging;
    const handed = out;
    // A release on the rail moves into its folder and never reaches
    // dropPayload (M9 fix 981); taken before the teardown, which would
    // leave the rail.
    const aim = dropped ? railAim(e.clientX, e.clientY) : null;
    if (aim !== null) {
      onRail = null;
      teardown(e);
      if (aim.dir !== null && aim.paths.length > 0) aim.rail.drop(aim.paths, e.clientX, e.clientY, { ctrl: e.ctrlKey, shift: e.shiftKey });
      else aim.rail.leave();
      return;
    }
    // Cleared first, so the teardown sends no back for a drag main is ending.
    out = false;
    teardown(e);
    if (payload === null) {
      // Main's flight for a set over another window would otherwise stay.
      if (handed) window.emerald.windowDrag.back();
      // A release on a pane, a tab, the + or past the edge says why nothing
      // landed; the rail's own release returned above and Escape shows none.
      if (dropped && tree?.refusal != null && (pastEdge({ x: e.clientX, y: e.clientY }, window.innerWidth, window.innerHeight) || targetAt(e.clientX, e.clientY) !== null || tabTargetAt(e.clientX, e.clientY) !== null)) flashCornerNote(refusalNote(tree.refusal));
      return;
    }
    if (dropped && handed) {
      // Another window made the drop, or none was under the pointer and
      // a window opens there (M9 fix 928).
      // A file tab carried out closes here once the drop has landed, when
      // its file has no unsaved edits (M9 fix 1225).
      const drag = { kind: 'pane', payload, fromPaneId } as const;
      const movedFile = fromFileTab;
      void window.emerald.windowDrag
        .end(e.clientX, e.clientY)
        .then((end) => (end.to === 'none' ? dropOutsideWindows(drag, end.x, end.y) : end.landed))
        .then((landed) => {
          if (movedFile !== null) closeFileTabMovedOut(movedFile, landed);
        })
        .catch((err: unknown) => console.warn('[emerald] drop failed', err));
      return;
    }
    if (!dropped) return;
    void dropPayload(payload, fromPaneId, target, tabTarget, editLayout, fromFileTab !== null)
      .then((landed) => {
        if (fromFileTab !== null) closeMovedFileTab(fromFileTab, landed);
      })
      .catch((err: unknown) => console.warn('[emerald] drop failed', err));
  };

  const cancel = () => teardown();

  // M9 fix 1152: Ctrl or Shift pressed or let go over the rail re-reads the
  // word on the lit folder at the last point. Never prevents the key.
  const onModKey = (e: KeyboardEvent) => {
    if (e.key !== 'Control' && e.key !== 'Shift') return;
    if (last === null || onRail === null) return;
    const aim = railAim(last.x, last.y);
    if (aim !== null && aim.dir !== null && aim.paths.length > 0) aim.rail.over(last.x, last.y, { ctrl: e.ctrlKey, shift: e.shiftKey }, aim.paths);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Control' || e.key === 'Shift') {
      onModKey(e);
      return;
    }
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    cancel();
  };

  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
}

// The drop a release makes on a layout tab, the + or a pane's zone, with
// the edit of this window (editLayout) or, for a drag from another window,
// the whole layout's (editAllLayout, M9 fix 927). Nothing under the
// pointer is nothing. It answers the pane the content landed on, or null
// (M9 fix 1218: a file tab's move closes the tab only when it landed);
// intoCurrent lets that move land on the tab on show.
export async function dropPayload(
  payload: DragPayload,
  fromPaneId: string | null,
  target: DropTarget | null,
  tabTarget: TabDropTarget | null,
  edit: (fn: (l: Layout) => Layout) => Promise<Layout> = editLayout,
  intoCurrent = false,
): Promise<string | null> {
  if (tabTarget !== null) {
    const content: PaneContent = payload.kind === 'session' ? { sessionId: payload.sessionId, view: null } : { sessionId: null, view: payload.view };
    const landed = await ('tabId' in tabTarget ? dropOnLayoutTab(content, tabTarget.tabId, fromPaneId, edit, intoCurrent) : dropOnNewTab(content, fromPaneId, edit));
    if (landed !== null && payload.kind === 'view' && payload.line !== undefined && payload.view.kind === 'file') revealInPane(landed, payload.view.path, payload.line, payload.column);
    return landed;
  }
  if (target === null) return null;
  if (payload.kind === 'session') {
    await dropSessionOn(payload.sessionId, target.paneId, target.zone, fromPaneId, edit);
    return null;
  }
  const { view, line, column } = payload;
  const landed = await dropViewOn(view, target.paneId, target.zone, fromPaneId, edit);
  if (landed !== null && line !== undefined && view.kind === 'file') revealInPane(landed, view.path, line, column);
  return landed;
}

// A view dropped on the centre of a pane holding a session or a view
// would take that off screen for a thing the rail already shows, so a
// view offers only the edges there; an empty pane takes it whole. A
// session's targets are as they were.
export function targetFor(payload: DragPayload, target: DropTarget | null): DropTarget | null {
  if (payload.kind !== 'view' || target === null || target.zone !== 'center') return target;
  const layout = getState().layout;
  const pane = layout === null ? null : findPane(currentTab(layout), target.paneId);
  return pane !== null && pane.sessionId === null && pane.view === null ? target : null;
}

// The pane under the point and the half of it the mouse is in. The overlay
// and the ghost have pointer-events none, so they never hide the pane, and
// a pane hidden by zoom is never under the point.
export function targetAt(x: number, y: number): DropTarget | null {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-pane-id]') ?? null;
  const paneId = el?.dataset['paneId'];
  if (el === null || paneId === undefined) return null;
  const zone = zoneAt(el.getBoundingClientRect(), { x, y });
  return zone === null ? null : { paneId, zone };
}

// The layout tab or the + under the point (M9 fix 651). The strip's tab
// is named by .tab-panes, since data-tab-id is also on the layout tab's
// body and its split view.
export function tabTargetAt(x: number, y: number, fromFileTab = false): TabDropTarget | null {
  const el = document.elementFromPoint(x, y);
  const tabId = el?.closest<HTMLElement>('.tab-panes[data-tab-id]')?.dataset['tabId'] ?? null;
  const onAdd = el?.closest('.tab-add') != null;
  return tabDropTarget(tabId, onAdd, getState().layout?.currentTabId ?? null, fromFileTab);
}
