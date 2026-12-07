import { useSyncExternalStore } from 'react';
import { isLocalPageUrl, localPageOf, viewportFits } from '@emerald/shared';
import type { BrowserPaneView, BrowserViewport, PaneView } from '@emerald/shared';

// The browser layer's model (M9 fix 669). Every browser pane's page lives
// in one window-level layer (BrowserLayer.tsx) rather than inside its
// pane, since a <webview> taken out of the document drops its guest and a
// re-inserted one loads a new page: a split, a close beside the pane or
// a move re-parents the pane in the tree, and the page used to load again
// each time. The pane keeps a slot where the page shows; the layer lays
// the page over it. This file holds the pure rules (which frame a pane
// gets, where a frame sits), the slots the panes register and the page
// state the toolbar and the title row read.

// The renderer's tsconfig has no electron types, so the element is typed
// by the methods used here alone.
export interface WebviewLike extends HTMLElement {
  loadURL(url: string): Promise<void>;
  goBack(): void;
  goForward(): void;
  canGoBack(): boolean;
  canGoForward(): boolean;
  reload(): void;
  reloadIgnoringCache(): void;
  getURL(): string;
  getTitle(): string;
  getWebContentsId(): number;
  openDevTools(): void;
  closeDevTools(): void;
  isDevToolsOpened(): boolean;
  getZoomLevel(): number;
  setZoomLevel(level: number): void;
}

// The pane's focus ring is `.pane::after`'s 3px border (style.css), at
// z-index 3 inside the pane; the layer sits above every pane, so a frame
// laid over the whole slot would cover the ring's left, right and bottom
// edges. The slot starts under the toolbar, or under the title bar with the toolbar hidden (M9 fix 839), so the top needs no inset.
export const RING_PX = 3;

// Whether the toolbar row is drawn (M9 fix 839): the record's flag, or
// the row's own reasons to come back unasked, an empty address bar, Design
// Mode (its toggle lives in the row) and an open notes tray (the Notes
// button there is the only way to close it with the mode off).
export function toolbarShown(toolbar: boolean, pageOn: boolean, designOn: boolean, trayOpen: boolean): boolean {
  return toolbar || !pageOn || designOn || trayOpen;
}

// M9 fix 898: a page's reload waits this long after the last push for its folders, so a save that touches the page and its stylesheet, pushed as two folders, reloads it once.
export const LIVE_RELOAD_MS = 150;

// A navigation or an address edit writes the url and keeps the record's
// other fields (profile, toolbar), which a bare { kind, url } dropped.
// M9 fix 896: root only beside a page from the disk, so a page that links
// out to the web, or an address typed over it, leaves a web record. Back
// from the web onto a page from the disk takes its folder from the record
// when the record was on the same root id, else from rootOf (the folders
// this window has seen, rememberLocalRoot); with neither the record stays.
export function withPageUrl(view: PaneView | null | undefined, url: string, rootOf: (rootId: string) => string | undefined = rememberedLocalRoot): BrowserPaneView {
  const { root: _root, ...rest } = view?.kind === 'browser' ? view : { kind: 'browser' as const, url: '' };
  const local = localPageOf(url);
  if (local === null) return { ...rest, url };
  const kept = view?.kind === 'browser' && view.root !== undefined && localPageOf(view.url)?.rootId === local.rootId ? view.root : rootOf(local.rootId);
  if (kept === undefined) return view?.kind === 'browser' ? view : { kind: 'browser', url: '' };
  return { ...rest, url, root: kept };
}

// The folder of every root id this window has shown (M9 fix 896), for
// withPageUrl's Back onto a page whose record dropped its root.
const localRootsSeen = new Map<string, string>();

export function rememberLocalRoot(view: BrowserPaneView): void {
  const local = localPageOf(view.url);
  if (local !== null && view.root !== undefined) localRootsSeen.set(local.rootId, view.root);
}

export function rememberedLocalRoot(rootId: string): string | undefined {
  return localRootsSeen.get(rootId);
}

// The toolbar flag is kept only when false.
export function withToolbar(view: BrowserPaneView, shown: boolean): BrowserPaneView {
  const { toolbar: _toolbar, ...rest } = view;
  return shown ? rest : { ...rest, toolbar: false };
}

// M9 fix 986: the page's own zoom is kept on the record when it differs
// from the window's level and is not 0, so a quit and relaunch brings it
// back; a page at 0 under a zoomed window comes back at the window's.
export function zoomToKeep(page: number, windowLevel: number): number | undefined {
  const level = Math.round(page);
  return level === Math.round(windowLevel) || level === 0 ? undefined : level;
}

export function withPageZoom(view: BrowserPaneView, zoom: number | undefined): BrowserPaneView {
  const { zoom: _zoom, ...rest } = view;
  return zoom === undefined ? rest : { ...rest, zoom };
}

// The quiet after a zoom step or a load before the level is written to the record (fix 986); each hearing restarts it.
export const ZOOM_WRITE_MS = 500;

export interface FrameBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

// Where a frame sits, relative to the layer's host (`.panes-view`), for a
// slot at `slot` in window coordinates.
export function frameRect(slot: DOMRectReadOnly, host: DOMRectReadOnly): FrameBox {
  return {
    left: slot.left - host.left + RING_PX,
    top: slot.top - host.top,
    width: Math.max(0, slot.width - 2 * RING_PX),
    height: Math.max(0, slot.height - RING_PX),
  };
}

// M9 fix 1206: where the held page sits inside its frame's scroll box, room being the box's client size (its scrollbars taken off): centred across, at the top, never left of 0; a width alone takes the room's height. null is Fit, the page filling the frame as before.
export function pageBox(viewport: BrowserViewport | undefined, room: { width: number; height: number }): FrameBox | null {
  if (viewport === undefined) return null;
  return { left: Math.max(0, Math.round((room.width - viewport.width) / 2)), top: 0, width: viewport.width, height: viewport.height ?? room.height };
}

// M9 fix 1207: the toolbar's size chip. Its text and its title for a held
// size, or for the pane's own (Fit); a width alone has the pane's height.
export function viewportLabel(v: BrowserViewport | undefined): string {
  if (v === undefined) return 'Fit';
  return `${v.width} × ${v.height ?? 'fill'}`;
}

export function viewportTitle(v: BrowserViewport | undefined): string {
  if (v === undefined) return "The page's size: the pane's own";
  if (v.height === undefined) return `The page's size: ${v.width} CSS pixels wide, the pane's height`;
  return `The page's size: ${v.width} by ${v.height} CSS pixels, apart from the pane`;
}

// The chip's card offers these, in this order; Fit writes no size.
export const VIEWPORT_PRESETS: readonly { label: string; size: BrowserViewport | undefined }[] = [
  { label: 'Fit to the pane', size: undefined },
  { label: 'Phone 390 × 844', size: { width: 390, height: 844 } },
  { label: 'Tablet 820 × 1180', size: { width: 820, height: 1180 } },
  { label: 'Laptop 1280 × 800', size: { width: 1280, height: 800 } },
];

// Whether two held sizes are the same, Fit matching only Fit.
export function sameViewport(a: BrowserViewport | undefined, b: BrowserViewport | undefined): boolean {
  return a === undefined || b === undefined ? a === b : a.width === b.width && a.height === b.height;
}

// The card's typed pair: the size it holds, or which field is wrong. The
// width is whole digits, the height empty (the pane's) or whole digits,
// and each within VIEWPORT_MIN to VIEWPORT_MAX.
export function typedViewport(width: string, height: string): BrowserViewport | 'width' | 'height' {
  const w = width.trim();
  const h = height.trim();
  if (!/^\d{1,5}$/.test(w) || !viewportFits({ width: Number(w) })) return 'width';
  if (h === '') return { width: Number(w) };
  if (!/^\d{1,5}$/.test(h)) return 'height';
  const v = { width: Number(w), height: Number(h) };
  return viewportFits(v) ? v : 'height';
}

// Which frame each browser pane gets after a layout change: pane id to
// frame id. A pane already holding a frame keeps it (a split, a close
// beside it). A move makes a new pane id and drops the old one in the same
// edit (fix 651's drag across tabs, a drop on a pane), so a vanished pane
// and a new one on the same URL are one pane moved and the new id takes
// the old frame, the first match in `panes` order. Any other vanished
// pane loses its frame; any other new pane gets a new one.
export function adoptFrames(
  prev: ReadonlyMap<string, string>,
  panes: readonly { id: string; url: string }[],
  prevUrls: ReadonlyMap<string, string>,
  newFrameId: () => string,
): Map<string, string> {
  const live = new Set(panes.map((p) => p.id));
  const vanished = [...prev.keys()].filter((id) => !live.has(id));
  const next = new Map<string, string>();
  for (const pane of panes) {
    const kept = prev.get(pane.id);
    if (kept !== undefined) {
      next.set(pane.id, kept);
      continue;
    }
    const at = vanished.findIndex((id) => prevUrls.get(id) === pane.url);
    if (at !== -1) {
      next.set(pane.id, prev.get(vanished[at]!)!);
      vanished.splice(at, 1);
    } else {
      next.set(pane.id, newFrameId());
    }
  }
  return next;
}

// The slots: each browser pane's `.browser-body`, registered by its ref
// callback, which the layer reads to place the pane's frame.
const slots = new Map<string, HTMLElement>();
const slotListeners = new Set<() => void>();

export function registerBrowserSlot(paneId: string, el: HTMLElement | null): void {
  if (el === null) {
    if (!slots.has(paneId)) return;
    slots.delete(paneId);
  } else {
    if (slots.get(paneId) === el) return;
    slots.set(paneId, el);
  }
  for (const fn of slotListeners) fn();
}

export function browserSlot(paneId: string): HTMLElement | null {
  return slots.get(paneId) ?? null;
}

export function allBrowserSlots(): HTMLElement[] {
  return [...slots.values()];
}

export function subscribeSlots(fn: () => void): () => void {
  slotListeners.add(fn);
  return () => slotListeners.delete(fn);
}

// What the toolbar and the title row show of a pane's page. Kept by frame
// and read by pane id through the layer's map, so a moved pane's new id
// reads the state its page already had.
export interface PageState {
  back: boolean;
  forward: boolean;
  error: string | null;
  title: string;
  // The page's own address after its last navigation, '' before one.
  url: string;
  ready: boolean;
}

const EMPTY: PageState = { back: false, forward: false, error: null, title: '', url: '', ready: false };
const pages = new Map<string, PageState>();
const elements = new Map<string, WebviewLike>();
let paneFrames: ReadonlyMap<string, string> = new Map();
const pageListeners = new Set<() => void>();

function notifyPages(): void {
  for (const fn of pageListeners) fn();
}

function subscribePages(fn: () => void): () => void {
  pageListeners.add(fn);
  return () => pageListeners.delete(fn);
}

// The layer's pane-to-frame map, set on each layout change.
export function setPaneFrames(map: ReadonlyMap<string, string>): void {
  paneFrames = map;
  notifyPages();
}

export function paneOfFrame(frameId: string): string | null {
  for (const [paneId, f] of paneFrames) if (f === frameId) return paneId;
  return null;
}

export function setFrameElement(frameId: string, el: WebviewLike | null): void {
  if (el === null) elements.delete(frameId);
  else elements.set(frameId, el);
}

export function framePageState(frameId: string): PageState {
  return pages.get(frameId) ?? EMPTY;
}

export function patchPageState(frameId: string, patch: Partial<PageState>): void {
  pages.set(frameId, { ...framePageState(frameId), ...patch });
  notifyPages();
}

export function dropPageState(frameId: string): void {
  pages.delete(frameId);
  elements.delete(frameId);
  notifyPages();
}

function pageStateOf(paneId: string): PageState {
  const frameId = paneFrames.get(paneId);
  return frameId === undefined ? EMPTY : framePageState(frameId);
}

export function useBrowserPage(paneId: string): PageState {
  return useSyncExternalStore(subscribePages, () => pageStateOf(paneId));
}

export function useFramePage(frameId: string): PageState {
  return useSyncExternalStore(subscribePages, () => framePageState(frameId));
}

// The pane's page once it has reached dom-ready (its methods throw
// before), for the toolbar's buttons; null before then or with no page.
export function browserPage(paneId: string): WebviewLike | null {
  const frameId = paneFrames.get(paneId);
  if (frameId === undefined || !framePageState(frameId).ready) return null;
  return elements.get(frameId) ?? null;
}

// M9 fix 931: a page's own zoom against its default, the window's level,
// since a guest follows its embedder's zoom; a page before dom-ready reads
// as at the default, and its reset does nothing.
export function pageZoomAtDefault(paneId: string): boolean {
  const page = browserPage(paneId);
  return page === null || Math.round(page.getZoomLevel()) === Math.round(window.emerald.zoom.level());
}

export function resetPageZoom(paneId: string): void {
  browserPage(paneId)?.setZoomLevel(window.emerald.zoom.level());
}

export const refusedLink = (url: string): string => `This page tried to open ${url}; a browser pane opens only http and https pages`;
// M9 fix 896: a link into the disk from a page not of the same folder.
export const refusedLocal = (url: string): string => `This page tried to open ${url}; a web page cannot open a page from the disk`;
// M9 fix 987: the same refusal for a frame inside the page, which main's subframe guard sends.
export const refusedFrame = (url: string): string => `A frame in this page tried to open ${url}; a web page cannot open a page from the disk`;

// M9 fix 967: what the error line says when main's guard refuses a page's own navigation (emerald:guest-refused): a page from the disk is one a web page may not open, anything else is off the web.
export function refusalLine(url: string): string {
  return isLocalPageUrl(url) ? refusedLocal(url) : refusedLink(url);
}

// The pane whose page is the guest with this web contents id (fix 670's
// click into a page), or null.
export function paneOfWebContents(webContentsId: number): string | null {
  for (const [frameId, el] of elements) {
    if (!framePageState(frameId).ready) continue;
    try {
      if (el.getWebContentsId() === webContentsId) return paneOfFrame(frameId);
    } catch {
      // A page part way through its teardown.
    }
  }
  return null;
}
