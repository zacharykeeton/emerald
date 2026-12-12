// M9 fix 672: emmer browser, a page in a browser pane driven from the CLI
// through the daemon to the window's main process. The verbs, the answer
// the window gives back and the bounds every hop checks. No node here.
import { BROWSER_PARTITION } from './browser-url.ts';
import type { BrowserPaneView, BrowserViewport } from './layout.ts';

// M9 fix 673 adds upload, events and resume; fix 874 adds drag; fix 1235 adds ask.
export type BrowserVerb = 'snapshot' | 'click' | 'hover' | 'drag' | 'fill' | 'key' | 'eval' | 'screenshot' | 'wait' | 'navigate' | 'upload' | 'events' | 'resume' | 'ask';

// In the order emmer browser's usage lists them; the daemon's refusal
// joins them, so a verb added here is named there too.
export const BROWSER_VERBS: readonly BrowserVerb[] = ['snapshot', 'click', 'hover', 'drag', 'fill', 'key', 'eval', 'screenshot', 'wait', 'navigate', 'upload', 'events', 'resume', 'ask'];

// What the window answers for one command. reason is present exactly
// when ok is false: timeout is the verb's own budget spent, paused is the
// person having clicked or typed in the driven page (M9 fix 673), failed
// is anything else the page or the driver refused.
export interface BrowserAnswer {
  ok: boolean;
  text: string;
  reason?: 'paused' | 'timeout' | 'failed';
  data?: unknown;
}

const REASONS = new Set(['paused', 'timeout', 'failed']);

// M9 fix 673: a browser pane may hold its page under a named profile,
// cookies and storage of its own, on a partition of its own beside the
// shared one.
export const BROWSER_PROFILE = /^[a-z0-9][a-z0-9-]{0,31}$/;

// M9 fix 969: a browser view's openedBy, a session id as the daemon makes them (a UUID), held to a safe shape.
export const BROWSER_OPENER = /^[A-Za-z0-9-]{1,64}$/;

export function browserPartition(profile?: string): string {
  return profile === undefined ? BROWSER_PARTITION : `${BROWSER_PARTITION}-${profile}`;
}

// The shared partition, or a profile's; the main process attaches a
// <webview> on these alone.
export function isBrowserPartition(p: string | undefined): boolean {
  if (p === undefined) return false;
  if (p === BROWSER_PARTITION) return true;
  const prefix = `${BROWSER_PARTITION}-`;
  return p.startsWith(prefix) && BROWSER_PROFILE.test(p.slice(prefix.length));
}

export function isBrowserAnswer(v: unknown): v is BrowserAnswer {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Record<string, unknown>;
  if (typeof o['ok'] !== 'boolean' || typeof o['text'] !== 'string') return false;
  if (o['ok']) return o['reason'] === undefined;
  return typeof o['reason'] === 'string' && REASONS.has(o['reason']);
}

// Characters in one argument, the most an eval or a fill carries.
export const BROWSER_ARG_CHARS = 65536;
// A verb's own budget by default, and the range --timeout may set, in ms.
export const BROWSER_TIMEOUT_MS = 10000;
export const BROWSER_TIMEOUT_MIN_MS = 1000;
export const BROWSER_TIMEOUT_MAX_MS = 120000;

// M9 fix 1235: how long the ask on a paused page waits for the person's
// answer before it hands the page back, in seconds: the default, the range
// --wait takes, and the app menu's picks (fix 1236), the setting's only values.
export const BROWSER_ASK_WAIT_S = 15;
export const BROWSER_ASK_WAIT_MIN_S = 1;
export const BROWSER_ASK_WAIT_MAX_S = 60;
export const BROWSER_ASK_PICKS_S: readonly number[] = [5, 10, 15, 30, 60];

// A wait as --wait writes it: whole seconds, 1 to 60, as digits alone.
export function askWaitOf(s: string): number | null {
  if (!/^\d{1,2}$/.test(s)) return null;
  const n = Number(s);
  return n >= BROWSER_ASK_WAIT_MIN_S && n <= BROWSER_ASK_WAIT_MAX_S ? n : null;
}

// M9 fix 1206: the bounds of a browser view's held size, CSS pixels, both
// ends allowed.
export const VIEWPORT_MIN = 200;
export const VIEWPORT_MAX = 3840;

function viewportSide(n: number): boolean {
  return Number.isInteger(n) && n >= VIEWPORT_MIN && n <= VIEWPORT_MAX;
}

// A held size within the bounds: a whole width and, when present, a whole height.
export function viewportFits(v: BrowserViewport): boolean {
  return viewportSide(v.width) && (v.height === undefined || viewportSide(v.height));
}

// The CLI's and the typed pair's form: `fit` in any case, `<w>x<h>` or
// `<w>`; null for anything else. The bounds are viewportFits's to check.
export function viewportOf(s: string): BrowserViewport | 'fit' | null {
  if (s.toLowerCase() === 'fit') return 'fit';
  const m = /^(\d{1,5})(?:[xX](\d{1,5}))?$/.exec(s);
  if (m === null) return null;
  const width = Number(m[1]);
  return m[2] === undefined ? { width } : { width, height: Number(m[2]) };
}

// The view with its held size set, or dropped for undefined (Fit); shared
// because the CLI's emmer browser viewport writes the record with it too.
export function withViewport(view: BrowserPaneView, viewport: BrowserViewport | undefined): BrowserPaneView {
  const { viewport: _viewport, ...rest } = view;
  return viewport === undefined ? rest : { ...rest, viewport };
}

// M9 fix 874: drag's target as dx,dy, CSS pixels from the source's centre, a sign and a decimal point allowed; null for anything else.
export function dragOffset(s: string): { dx: number; dy: number } | null {
  const m = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(s);
  return m === null ? null : { dx: Number(m[1]), dy: Number(m[2]) };
}

// M9 fix 915: a point on the page as x,y, CSS pixels from the viewport's top left, a decimal point allowed and no sign; null for anything else. Drag's start, and since fix 935 click's and hover's point.
export function pagePoint(s: string): { x: number; y: number } | null {
  const m = /^(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/.exec(s);
  return m === null ? null : { x: Number(m[1]), y: Number(m[2]) };
}

// M9 fix 875: what a snapshot prints: rows whose name or value holds name, any case, and rows inside within, a region's ref (@r1) or a control's (@e3); the refs stay the whole page's.
export interface BrowserFilter {
  name?: string;
  within?: string;
}
export const BROWSER_FILTER_CHARS = 200;
export const BROWSER_FILTER_REF = /^@?[er]\d{1,9}$/;
// M9 fix 970: a control's ref as the driver's parseRef takes it; upload's first argument is a CSS selector when it is not this shape.
export const BROWSER_ELEMENT_REF = /^@?e\d+$/;
