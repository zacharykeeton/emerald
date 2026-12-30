// What a Claude session last started in a folder loaded before its first
// prompt (M9 fix 1284), measured off the context breakdown the emerald mod
// posts and kept per folder for the new pane's line. No JSX, so node --test
// can import it; installStartSizes in actions.ts feeds it.
import { formatTokens } from '@emerald/shared';
import type { SessionInfo } from '@emerald/shared';
import { overheadTokens } from './context-model.ts';
import { normalizeFolder } from './new-session-model.ts';
import { startFolderKey } from './start-picks.ts';

type StartRecord = Pick<SessionInfo, 'id' | 'kind' | 'state' | 'args' | 'host' | 'spawnCwd' | 'claudeSessionId' | 'lastPromptAt' | 'context'>;

export interface MeasuredStart {
  host: string;
  folder: string;
  tokens: number;
  at: number;
}

const RESUME_FLAGS = ['--resume', '-r', '--continue', '-c', '--from-pr'];

// A session at its start: before a prompt, since after one the other parts
// grow too, and not one brought back to an older conversation.
function atStart(s: StartRecord): boolean {
  return s.kind === 'claude' && (s.lastPromptAt ?? null) === null && !s.args.some((a) => RESUME_FLAGS.some((f) => a === f || a.startsWith(`${f}=`)));
}

// The sessions that had no breakdown when last read and have one now, each
// measured once. waiting is what the next call is given; a session first
// seen with its breakdown (a reload, a new window) is never in it.
export function measuredStarts(waiting: ReadonlySet<string>, sessions: Iterable<StartRecord>): { waiting: Set<string>; measured: MeasuredStart[] } {
  const next = new Set<string>();
  const measured: MeasuredStart[] = [];
  for (const s of sessions) {
    if (s.kind !== 'claude') continue;
    if (s.context === undefined) {
      next.add(s.id);
      continue;
    }
    if (!waiting.has(s.id) || !atStart(s)) continue;
    const tokens = overheadTokens(s.context);
    if (tokens > 0) measured.push({ host: s.host ?? '', folder: s.spawnCwd, tokens, at: s.context.at });
  }
  return { waiting: next, measured };
}

// A start usually brings its breakdown by itself within a second; one that
// has not this long after it was seen bound is asked for it once.
export const START_ASK_MS = 5000;

// When each session still owed a breakdown was first seen bound. One that is
// measured, prompted or gone drops out.
export function boundStarts(bound: ReadonlyMap<string, number>, sessions: Iterable<StartRecord>, now: number): Map<string, number> {
  const next = new Map<string, number>();
  for (const s of sessions) {
    if (s.context !== undefined || s.claudeSessionId === null || s.state === 'exited' || !atStart(s)) continue;
    next.set(s.id, bound.get(s.id) ?? now);
  }
  return next;
}

export function dueAsks(bound: ReadonlyMap<string, number>, asked: ReadonlySet<string>, now: number): string[] {
  return [...bound].filter(([id, at]) => !asked.has(id) && now - at >= START_ASK_MS).map(([id]) => id);
}

// A JSON list of [host, folder, tokens, at], oldest first.
export const START_SIZES_KEY = 'emerald.startSizes';
export const START_SIZES_CAP = 50;
export type StartSizeEntry = readonly [host: string, folder: string, tokens: number, at: number];

const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

export function parseStartSizes(raw: string | null): readonly StartSizeEntry[] {
  if (raw === null || raw === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: StartSizeEntry[] = [];
    for (const item of parsed) {
      if (!Array.isArray(item) || item.length !== 4) continue;
      const [host, folder, tokens, at] = item as unknown[];
      if (typeof host === 'string' && typeof folder === 'string' && folder !== '' && positive(tokens) && positive(at)) out.push([host, folder, tokens, at]);
    }
    return out;
  } catch {
    return [];
  }
}

export function withStartSize(entries: readonly StartSizeEntry[], m: MeasuredStart, cap = START_SIZES_CAP): readonly StartSizeEntry[] {
  const key = startFolderKey(m.host, m.folder);
  const next = [...entries.filter(([h, f]) => startFolderKey(h, f) !== key), [m.host, normalizeFolder(m.folder), m.tokens, m.at] as const];
  return next.length > cap ? next.slice(next.length - cap) : next;
}

export function sizeOf(entries: readonly StartSizeEntry[], host: string, folder: string): { tokens: number; at: number } | null {
  const key = startFolderKey(host, folder);
  const hit = entries.find(([h, f]) => startFolderKey(h, f) === key);
  return hit === undefined ? null : { tokens: hit[2], at: hit[3] };
}

function stored(): readonly StartSizeEntry[] {
  try {
    return parseStartSizes(localStorage.getItem(START_SIZES_KEY));
  } catch {
    return [];
  }
}

export function loadStartSize(host: string, folder: string): { tokens: number; at: number } | null {
  return sizeOf(stored(), host, folder);
}

// Reads storage afresh, so another window's folders stay.
export function rememberStartSizes(measured: readonly MeasuredStart[]): void {
  if (measured.length === 0) return;
  try {
    localStorage.setItem(START_SIZES_KEY, JSON.stringify(measured.reduce((e, m) => withStartSize(e, m), stored())));
  } catch {
    // Storage unavailable; the folder just shows no line.
  }
}

export function startSizeText(tokens: number): string {
  return `Last start here loaded ${formatTokens(tokens)} tokens before the first prompt`;
}

export function startSizeTitle(at: number): string {
  const d = new Date(at);
  const two = (n: number): string => String(n).padStart(2, '0');
  const when = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  return `The system prompt, tools, MCP servers, agents, memory files and skills, as Claude Code estimated them on ${when}. The Context tab shows a running session's by part.`;
}

export const START_SIZE_PREVIEW_TITLE = 'A checklist of what this folder loads is still to come';
