import type { LayoutTab, PaneTree, SplitDirection } from '@emerald/shared';
import { closePane, findPane, firstPane, neighborPane, parentSplit, subtreeHas, type SplitNode } from '@emerald/shared';

// M9 fix 1220: a pane collapsed to a bar beside its sibling (a row split)
// or to its title bar (a column split), and expanded back at the size it
// had. The collapse lives per window in localStorage and never enters the
// daemon's layout: no ratio is rewritten, so the sibling alone takes the
// space and an expand restores the old sizes exactly.

// The vertical bar's width in px; style.css writes the same 28 px in the
// bar's rule and verify:menus reads the box against this value.
export const COLLAPSED_BAR_PX = 28;

// Pane id to the id of the split it was collapsed in. A pane whose parent
// split changes (its sibling closed, the pane split again) is no longer
// collapsed, which liveCollapsed reads off the stored id.
export type CollapsedPanes = ReadonlyMap<string, string>;

// The direction of the pane's nearest parent split: a row gives the
// vertical bar, a column gives the title bar alone. Null for the only pane.
export function collapseDirection(tab: PaneTree, paneId: string): SplitDirection | null {
  return parentSplit(tab, paneId)?.direction ?? null;
}

export type CollapseBlock = 'only-pane' | 'empty-pane' | 'zoomed' | 'sibling-collapsed';

// Why the pane cannot collapse, or null when it can. A sibling subtree is
// never wholly collapsed, since every split keeps one open side, so only a
// leaf sibling can block.
export function collapseBlock(tab: PaneTree, collapsed: CollapsedPanes, paneId: string, zoomedPaneId: string | null): CollapseBlock | null {
  const split = parentSplit(tab, paneId);
  if (split === null) return 'only-pane';
  const pane = findPane(tab, paneId);
  if (pane === null || (pane.sessionId === null && pane.view === null)) return 'empty-pane';
  if (zoomedPaneId === paneId) return 'zoomed';
  const sibling = split.first.id === paneId ? split.second : split.first;
  if (sibling.kind === 'pane' && collapsed.get(sibling.id) === split.id) return 'sibling-collapsed';
  return null;
}

export function blockTitle(block: CollapseBlock): string {
  switch (block) {
    case 'only-pane':
      return 'Already the only pane';
    case 'empty-pane':
      return 'Nothing to collapse';
    case 'zoomed':
      return 'Unfocus first';
    case 'sibling-collapsed':
      return 'The last open pane of this split';
  }
}

// M9 fix 1234: the collapse button's chevron, the collapsed bar's own
// glyph, pointing the way the pane's edge moves on the click. Open it
// points away from the neighbour, toward the side the pane folds to;
// collapsed it points toward the neighbour, the way it expands, as the
// row's bar does.
export type ChevronWay = 'left' | 'right' | 'up' | 'down';

// The paths in a 12 by 12 box, stroked 1.4 with round caps and joins.
export const CHEVRON_PATHS: Readonly<Record<ChevronWay, string>> = {
  left: 'M7.5 2.5L4 6l3.5 3.5',
  right: 'M4.5 2.5L8 6l-3.5 3.5',
  up: 'M2.5 7.5L6 4l3.5 3.5',
  down: 'M2.5 4.5L6 8l3.5-3.5',
};

export function chevronWay(direction: SplitDirection, side: 'first' | 'second', collapsed: boolean): ChevronWay {
  const toward: ChevronWay = direction === 'row' ? (side === 'first' ? 'right' : 'left') : side === 'first' ? 'down' : 'up';
  if (collapsed) return toward;
  return toward === 'right' ? 'left' : toward === 'left' ? 'right' : toward === 'down' ? 'up' : 'down';
}

// The side of this split that is a pane leaf collapsed in this split.
export function collapsedSide(split: SplitNode, collapsed: CollapsedPanes): 'first' | 'second' | null {
  if (split.first.kind === 'pane' && collapsed.get(split.first.id) === split.id) return 'first';
  if (split.second.kind === 'pane' && collapsed.get(split.second.id) === split.id) return 'second';
  return null;
}

// The tree as it is on screen: every collapsed pane of the tab closed out,
// but `keep`. closePane keeps every other id, and the focused pane is never
// collapsed, so the focus stays.
export function openTree<T extends PaneTree>(tab: T, collapsed: CollapsedPanes, keep: string | null = null): T {
  let tree = tab;
  for (const id of collapsed.keys()) {
    if (id === keep || findPane(tree, id) === null) continue;
    tree = closePane(tree, id);
  }
  return tree;
}

// Where the keyboard goes when the pane collapses: the open neighbour
// toward its sibling, or the first pane of the sibling subtree when the
// neighbour read gives none. Always an open pane in the sibling subtree.
export function focusSuccessor(tab: PaneTree, collapsed: CollapsedPanes, paneId: string): string {
  const split = parentSplit(tab, paneId);
  if (split === null) return paneId;
  const isFirst = split.first.id === paneId;
  const sibling = isFirst ? split.second : split.first;
  const open = openTree(tab, collapsed, paneId);
  const toward = split.direction === 'row' ? (isFirst ? 'right' : 'left') : isFirst ? 'down' : 'up';
  const near = neighborPane(open, paneId, toward);
  if (near !== null && subtreeHas(sibling, near.id)) return near.id;
  const openSibling = parentSplit(open, paneId);
  const side = openSibling === null ? sibling : openSibling.first.id === paneId ? openSibling.second : openSibling.first;
  return firstPane(side).id;
}

// The entries still true: the pane in some tab and its parent split still
// the stored one. The same map comes back when nothing goes, so a caller
// can skip a write.
export function liveCollapsed(collapsed: CollapsedPanes, tabs: readonly LayoutTab[]): CollapsedPanes {
  let changed = false;
  const kept = new Map<string, string>();
  for (const [paneId, splitId] of collapsed) {
    const tab = tabs.find((t) => findPane(t, paneId) !== null);
    if (tab !== undefined && parentSplit(tab, paneId)?.id === splitId) kept.set(paneId, splitId);
    else changed = true;
  }
  return changed ? kept : collapsed;
}

export function parseCollapsed(json: string | null): Map<string, string> {
  const map = new Map<string, string>();
  if (json === null) return map;
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return map;
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v !== 'string') return new Map();
      map.set(k, v);
    }
  } catch {
    return new Map();
  }
  return map;
}

export function serializeCollapsed(map: CollapsedPanes): string {
  return JSON.stringify(Object.fromEntries(map));
}
