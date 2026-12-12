import { useSyncExternalStore } from 'react';
import type { SearchSession } from '@emerald/shared';

// M9 fix 1243: the Sessions tab's search inside the conversations, kept at
// module level (not the panel's state, and not ui.ts, which other work
// carries) so a rail collapse that unmounts the panel keeps the hits as
// fix 367 keeps the text. Each search carries a seq; progress and the
// answer of an older seq are dropped, so the hits never sit under words
// they were not found for.

export type HitsState = { words: string; state: 'running' | 'done'; done: number; total: number; sessions: SearchSession[]; capped: boolean } | null;

let seq = 0;
let hits: HitsState = null;
const listeners = new Set<() => void>();

function set(next: HitsState): void {
  hits = next;
  for (const l of listeners) l();
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

// One listener for the window's life; a renderer under test (no preload)
// has no window.emerald and registers none.
if (typeof window !== 'undefined' && window.emerald !== undefined) {
  window.emerald.history.onSearchProgress((p) => {
    if (p.seq !== seq || hits === null || hits.state !== 'running') return;
    set({ ...hits, done: p.done, total: p.total, sessions: p.sessions });
  });
}

export function runHistorySearch(text: string): void {
  seq += 1;
  const mine = seq;
  set({ words: text, state: 'running', done: 0, total: 0, sessions: [], capped: false });
  void window.emerald.history
    .search(text, mine)
    .then((r) => {
      if (mine !== seq || r.cancelled) return;
      set({ words: text, state: 'done', done: r.done, total: r.total, sessions: r.sessions, capped: r.capped });
    })
    .catch((err: unknown) => {
      console.warn('[emerald] history search failed', err);
      if (mine === seq) set(null);
    });
}

// Drops the hits; a pass still running is told to stop, so main stops
// reading.
export function clearHistorySearch(): void {
  const running = hits !== null && hits.state === 'running';
  seq += 1;
  if (hits !== null) set(null);
  if (running) void window.emerald.history.search('', seq).catch(() => undefined);
}

export function useHistoryHits(): HitsState {
  return useSyncExternalStore(subscribe, () => hits);
}

// The jump a hit's click asks of the Turns tab: open that transcript at
// the turn the hit is in. The tab takes it by its seq once it has drawn.
let jump: { path: string; at: number | null; seq: number } | null = null;
let jumpSeq = 0;
const jumpListeners = new Set<() => void>();

function subscribeJump(l: () => void): () => void {
  jumpListeners.add(l);
  return () => jumpListeners.delete(l);
}

export function requestTurnJump(path: string, at: number | null): void {
  jumpSeq += 1;
  jump = { path, at, seq: jumpSeq };
  for (const l of jumpListeners) l();
}

export function useTurnJump(path: string): { at: number | null; seq: number } | null {
  const j = useSyncExternalStore(subscribeJump, () => jump);
  return j !== null && j.path === path ? j : null;
}

export function takeTurnJump(s: number): void {
  if (jump === null || jump.seq !== s) return;
  jump = null;
  for (const l of jumpListeners) l();
}
