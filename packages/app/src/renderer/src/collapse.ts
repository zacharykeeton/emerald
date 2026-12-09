import { currentTab, focusPane, parentSplit, tabHolding } from '@emerald/shared';
import type { SplitDirection } from '@emerald/shared';
import { blockTitle, collapseBlock, collapseDirection, focusSuccessor } from './collapse-model.ts';
import type { CollapseBlock } from './collapse-model.ts';
import { editTab, getState, useStore } from './store.ts';
import { collapsePane, expandPane, flashCornerNote, getUiState, toggleZoom, useUi } from './ui.ts';

// M9 fix 1220: the collapse's actions, shared by the title's button, the
// pane menus and the keys. The rules are collapse-model.ts's.

const warn = (what: string) => (err: unknown) => console.warn(`[emerald] ${what} failed`, err);

export interface PaneCollapse {
  // In the set, whether drawn so or not (a zoom draws it whole).
  collapsed: boolean;
  // Drawn collapsed: in the set and not the zoomed pane.
  here: boolean;
  direction: SplitDirection | null;
  // Which side of its split the pane is, for the chevron's way.
  side: 'first' | 'second' | null;
  block: CollapseBlock | null;
}

// One pane's collapse, for its root, its title's button and its menu.
export function usePaneCollapse(paneId: string): PaneCollapse {
  const { layout } = useStore('layout');
  const { collapsedPanes, zoomedPaneId } = useUi();
  const tab = layout === null ? null : tabHolding(layout, paneId);
  const collapsed = collapsedPanes.has(paneId);
  if (tab === null) return { collapsed, here: false, direction: null, side: null, block: 'only-pane' };
  const split = parentSplit(tab, paneId);
  return {
    collapsed,
    here: collapsed && zoomedPaneId !== paneId,
    direction: collapseDirection(tab, paneId),
    side: split === null ? null : split.first.id === paneId ? 'first' : 'second',
    block: collapseBlock(tab, collapsedPanes, paneId, zoomedPaneId),
  };
}

// The focus moves to the neighbour before the pane joins the set, so the
// expand rule (SplitView) never sees the pane focused and collapsed and
// never expands it straight back.
export async function collapseHere(paneId: string): Promise<void> {
  const layout = getState().layout;
  const tab = layout === null ? null : tabHolding(layout, paneId);
  if (tab === null) return;
  const ui = getUiState();
  if (collapseBlock(tab, ui.collapsedPanes, paneId, ui.zoomedPaneId) !== null) return;
  // Always through the edit queue, even when the snapshot shows another
  // pane focused: the press on this pane's button sent a focus edit that
  // may not have landed yet, and the queue runs this one after it.
  const saved = await editTab((t) => (t.focusedPaneId === paneId ? focusPane(t, focusSuccessor(t, getUiState().collapsedPanes, paneId)) : t), paneId);
  const split = parentSplit(saved, paneId);
  if (split !== null) collapsePane(paneId, split.id);
}

// M9 fix 1221: the pane the expand rule leaves alone while a zoom of it
// lands. A collapsed pane must be focused to be zoomed, and the rule
// would open it the moment the focus arrives.
let heldFromExpand: string | null = null;

export function expandHeld(paneId: string): boolean {
  return heldFromExpand === paneId;
}

// The zoom button's, the menus' Focus row's and Ctrl+Shift+Z's path for
// every pane. A pane not collapsed zooms as it always has, focused first
// (the zoom ends the moment the focused pane is another, App.tsx, and the
// focus is a layout edit still on its way). A collapsed pane is zoomed
// whole and stays in the set; on the way back the focus goes to its
// neighbour, App's rule ends the zoom, and the pane is its bar again.
export function zoomHere(paneId: string): void {
  const ui = getUiState();
  if (ui.collapsedPanes.has(paneId) && ui.zoomedPaneId === paneId) {
    void editTab((t) => {
      const next = focusSuccessor(t, ui.collapsedPanes, paneId);
      return next === t.focusedPaneId ? t : focusPane(t, next);
    }, paneId).catch(warn('unzoom'));
    return;
  }
  const hold = ui.collapsedPanes.has(paneId);
  if (hold) heldFromExpand = paneId;
  void editTab((t) => (t.focusedPaneId === paneId ? t : focusPane(t, paneId)), paneId)
    .then(() => toggleZoom(paneId))
    .catch(warn('zoom'))
    .finally(() => {
      if (hold && heldFromExpand === paneId) heldFromExpand = null;
    });
}

// An expand by hand takes the keyboard too.
export function expandHere(paneId: string): void {
  expandPane(paneId);
  void editTab((t) => (t.focusedPaneId === paneId ? t : focusPane(t, paneId)), paneId).catch(warn('focus after expand'));
}

// The palette's (and the chord's) toggle on the focused pane, which is
// never collapsed: its sibling comes back when that is a collapsed leaf,
// else the pane collapses, else the corner says why not. Pressed twice it
// puts the window back as it was.
export function toggleCollapseFocused(): void {
  const layout = getState().layout;
  if (layout === null) return;
  const tab = currentTab(layout);
  const focused = tab.focusedPaneId;
  const ui = getUiState();
  const split = parentSplit(tab, focused);
  if (split !== null) {
    const sibling = split.first.id === focused ? split.second : split.first;
    if (sibling.kind === 'pane' && ui.collapsedPanes.get(sibling.id) === split.id) {
      expandHere(sibling.id);
      return;
    }
  }
  const block = collapseBlock(tab, ui.collapsedPanes, focused, ui.zoomedPaneId);
  if (block === null) void collapseHere(focused).catch(warn('collapse'));
  else flashCornerNote(blockTitle(block));
}
