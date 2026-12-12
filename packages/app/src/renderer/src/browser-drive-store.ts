import { useSyncExternalStore } from 'react';
import { BROWSER_ASK_PICKS_S, BROWSER_ASK_WAIT_S, currentTab } from '@emerald/shared';
import type { BrowserAsk, BrowserDriveState } from '../../preload/api.ts';
import { onOtherWindowWrite } from './other-window.ts';
import { getState } from './store.ts';

// M9 fix 672: emmer browser's mark on a browser pane. The main process
// pushes each pane's state while a command runs (and for a few seconds
// after) as emerald:browser-drive; this keeps it per pane for the title
// row. Nothing touches window at import, so node:test reaches driveMark;
// the subscription starts on the first useBrowserDrive.

let states: ReadonlyMap<string, BrowserDriveState> = new Map();
const listeners = new Set<() => void>();
let wired = false;

function wire(): void {
  if (wired) return;
  wired = true;
  window.emerald.browser.onDrive((paneId, state) => {
    const next = new Map(states);
    if (state === null) next.delete(paneId);
    else next.set(paneId, state);
    states = next;
    for (const l of listeners) l();
  });
  window.emerald.browser.onAsk(onAskPush);
  window.emerald.browser.askWait(readAskWait());
}

// M9 fix 1236: the ask's wait, one app-wide value set on the app menu, one
// of the picks (15 s by default), kept in localStorage as its digits and
// told to main at the window's start and on each pick. Read lazily, so
// nothing touches localStorage at import.
export const ASK_WAIT_KEY = 'emerald.browserAskWait';
export function askWaitFrom(raw: string | null): number {
  if (raw === null || !/^\d{1,2}$/.test(raw)) return BROWSER_ASK_WAIT_S;
  const n = Number(raw);
  return BROWSER_ASK_PICKS_S.includes(n) ? n : BROWSER_ASK_WAIT_S;
}
let askWait: number | null = null;
function readAskWait(): number {
  if (askWait === null) {
    try {
      askWait = askWaitFrom(localStorage.getItem(ASK_WAIT_KEY));
    } catch {
      askWait = BROWSER_ASK_WAIT_S;
    }
  }
  return askWait;
}
function notify(): void {
  for (const l of listeners) l();
}
export function setAskWait(seconds: number): void {
  askWait = seconds;
  try {
    localStorage.setItem(ASK_WAIT_KEY, String(seconds));
  } catch {
    // A window with no storage keeps the value for this run.
  }
  notify();
  window.emerald.browser.askWait(seconds);
}
// Another window's pick, taken into this window's value; the writer told main already.
onOtherWindowWrite(ASK_WAIT_KEY, (raw) => {
  askWait = askWaitFrom(raw);
  notify();
});
export function useAskWait(): number {
  return useSyncExternalStore(subscribe, readAskWait);
}

// M9 fix 1235: the ask on a paused page. Main pushes it with a token; this
// window draws it as a strip over the page only while the person is still
// at the pane (the pane focused in its tab, the frame on show, and under
// the harness the window's document focused), else answers left and draws
// nothing. A tick re-reads that while a strip is up, so the person moving
// to another pane or tab hands the page over within a tick. A timer, never
// an animation frame, which an off-screen or covered window may not run.
export const BROWSER_ASK_TICK_MS = 250;
export interface ShownAsk {
  token: number;
  by: string;
  until: number;
  readFocus: boolean;
  count: string;
}
let asks: ReadonlyMap<string, ShownAsk> = new Map();
let tick: ReturnType<typeof setInterval> | null = null;

// Whether the person is at the pane, for the strip to be drawn and kept.
export function askPresent(f: { paneId: string; focusedPaneId: string | null; frameShown: boolean; readFocus: boolean; hasFocus: boolean }): boolean {
  return f.focusedPaneId === f.paneId && f.frameShown && (!f.readFocus || f.hasFocus);
}

// The strip's count, whole seconds rounded up and never below 0.
export function askCountdown(until: number, now: number): string {
  return `${Math.max(0, Math.ceil((until - now) / 1000))} s`;
}

function present(paneId: string, readFocus: boolean): boolean {
  const layout = getState().layout;
  let focusedPaneId: string | null = null;
  if (layout !== null) {
    try {
      focusedPaneId = currentTab(layout).focusedPaneId;
    } catch {
      focusedPaneId = null;
    }
  }
  // place() hides a frame whose slot is not on show (another layout tab, a
  // file tab in front, the zoom's hidden half, a collapse) or under the picker.
  const frame = document.querySelector<HTMLElement>('.browser-frame[data-browser-pane=' + JSON.stringify(paneId) + ']');
  const frameShown = frame !== null && !frame.hidden && frame.checkVisibility();
  return askPresent({ paneId, focusedPaneId, frameShown, readFocus, hasFocus: document.hasFocus() });
}

function setAsks(next: ReadonlyMap<string, ShownAsk>): void {
  asks = next;
  if (asks.size > 0 && tick === null) tick = setInterval(onTick, BROWSER_ASK_TICK_MS);
  if (asks.size === 0 && tick !== null) {
    clearInterval(tick);
    tick = null;
  }
  for (const l of listeners) l();
}

function onAskPush(paneId: string, ask: BrowserAsk | null): void {
  const had = asks.get(paneId);
  if (ask === null) {
    if (had === undefined) return;
    const next = new Map(asks);
    next.delete(paneId);
    setAsks(next);
    return;
  }
  const count = askCountdown(ask.until, Date.now());
  if (had !== undefined && had.token === ask.token) {
    // The restart: a new deadline for the strip already up.
    const next = new Map(asks);
    next.set(paneId, { ...had, until: ask.until, count });
    setAsks(next);
    return;
  }
  if (!present(paneId, ask.readFocus)) {
    window.emerald.browser.asked(ask.token, 'left');
    return;
  }
  const next = new Map(asks);
  next.set(paneId, { token: ask.token, by: ask.by, until: ask.until, readFocus: ask.readFocus, count });
  setAsks(next);
  window.emerald.browser.asked(ask.token, 'shown');
}

function onTick(): void {
  const now = Date.now();
  let changed = false;
  const next = new Map(asks);
  for (const [paneId, a] of asks) {
    if (!present(paneId, a.readFocus)) {
      window.emerald.browser.asked(a.token, 'left');
      next.delete(paneId);
      changed = true;
      continue;
    }
    const count = askCountdown(a.until, now);
    if (count !== a.count) {
      next.set(paneId, { ...a, count });
      changed = true;
    }
  }
  if (changed) setAsks(next);
}

export function useBrowserAsk(paneId: string): ShownAsk | null {
  return useSyncExternalStore(subscribe, () => asks.get(paneId) ?? null);
}

// The person's pick on the strip; the ask is dropped at once, so a second
// press sends nothing.
export function answerAsk(paneId: string, answer: 'yes' | 'no'): void {
  const a = asks.get(paneId);
  if (a === undefined) return;
  const next = new Map(asks);
  next.delete(paneId);
  setAsks(next);
  window.emerald.browser.asked(a.token, answer);
}

function subscribe(l: () => void): () => void {
  wire();
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useBrowserDrive(paneId: string): BrowserDriveState {
  return useSyncExternalStore(subscribe, () => states.get(paneId) ?? null);
}

// The mark's words: who drives, or (M9 fix 673) whose commands a click or
// a key of the person's paused. null is no mark.
export function driveMark(state: BrowserDriveState): { text: string; title: string } | null {
  if (state === null) return null;
  if (state.paused) return { text: `${state.by} paused`, title: `A click or a key of yours paused ${state.by}'s commands` };
  return { text: `${state.by} is driving`, title: `${state.by} is driving this page with emmer browser; a click or a key in the page pauses it` };
}

// The page element of a browser pane, wired for the driver. On its attach
// and on each dom-ready the guest is registered for the pane in the main
// process; a registration main already holds returns early, and dom-ready
// covers an attach whose id was not readable yet (M9 fix 693). A key
// or a fill reaches a guest only while its page holds the window's
// keyboard (a CDP key on a guest goes to the window's focused widget), so
// before one main asks this page to take the focus, and the element that
// held it when the command started gets it back the moment the command
// ends: the person's keyboard is away for the command alone. A click or
// a snapshot leaves the focus alone, and a person's own click into the
// page between commands keeps it there.
export function wireDrivenPage(page: HTMLElement & { getWebContentsId(): number }, paneId: () => string): () => void {
  const tell = (from: 'attach' | 'dom-ready') => {
    try {
      window.emerald.browser.guest(paneId(), page.getWebContentsId());
    } catch {
      console.warn(`[emerald] browser guest not registered at ${from}`);
    }
  };
  const onAttach = () => tell('attach');
  const onDomReady = () => tell('dom-ready');
  let held: Element | null = null;
  let running = false;
  const onState = () => {
    const now = states.get(paneId())?.running === true;
    if (now && !running) {
      const active = document.activeElement;
      held = active !== null && active !== page ? active : null;
    }
    if (!now && running && held !== null && held.isConnected && document.activeElement === page) {
      (held as HTMLElement).focus({ preventScroll: true });
    }
    if (!now) held = null;
    running = now;
  };
  // Main's ask before a key or a fill.
  const offTake = window.emerald.browser.onTakeFocus((asked, token) => {
    if (asked !== paneId()) return;
    page.focus();
    window.emerald.browser.tookFocus(token, document.activeElement === page);
  });
  wire();
  listeners.add(onState);
  page.addEventListener('did-attach', onAttach);
  page.addEventListener('dom-ready', onDomReady);
  return () => {
    offTake();
    listeners.delete(onState);
    page.removeEventListener('did-attach', onAttach);
    page.removeEventListener('dom-ready', onDomReady);
  };
}
