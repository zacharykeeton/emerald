// The model and the effort a Claude session starts on (M9 fix 1283), picked
// on the empty pane and in More…'s dialog, and remembered per folder at the
// start. No JSX, so node --test can import it; StartPickButtons.tsx draws it.
import { EFFORT_LEVELS, EFFORT_LINES, MODEL_CHOICES, modelItems } from './chat-model.ts';
import { normalizeFolder } from './new-session-model.ts';

// The alias `--model` takes and the level `--effort` takes; '' is Default,
// which sends no flag.
export interface StartPicks {
  model: string;
  effort: string;
}
export const NO_PICKS: StartPicks = { model: '', effort: '' };

// A JSON list of [host, folder, model, effort], oldest first, '' the host for
// this PC, the folder as the recent folders are compared.
export const START_PICKS_KEY = 'emerald.startPicks';
export const START_PICKS_CAP = 50;
export type StartPickEntry = readonly [host: string, folder: string, model: string, effort: string];

const knownModel = (m: string): string => (m !== 'default' && MODEL_CHOICES.some((c) => c.alias === m) ? m : '');
const knownEffort = (e: string): string => ((EFFORT_LEVELS as readonly string[]).includes(e) ? e : '');

// The stored form back into the list, anything malformed dropped. A model or
// a level this build does not list reads as Default.
export function parseStartPicks(raw: string | null): readonly StartPickEntry[] {
  if (raw === null || raw === '') return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: StartPickEntry[] = [];
    for (const item of parsed) {
      if (!Array.isArray(item) || item.length !== 4 || !item.every((v) => typeof v === 'string') || item[1] === '') continue;
      const [host, folder, m, e] = item as [string, string, string, string];
      const model = knownModel(m);
      const effort = knownEffort(e);
      if (model !== '' || effort !== '') out.push([host, folder, model, effort]);
    }
    return out;
  } catch {
    return [];
  }
}

// The key of a folder on a host, for the entries and for the empty pane's
// picks not yet started.
export function startFolderKey(host: string, folder: string): string {
  return JSON.stringify([host, normalizeFolder(folder)]);
}

// The list with a folder's picks set at the newest end; both at Default
// removes the entry, and one over the cap drops the oldest.
export function withStartPicks(entries: readonly StartPickEntry[], host: string, folder: string, picks: StartPicks, cap = START_PICKS_CAP): readonly StartPickEntry[] {
  const key = startFolderKey(host, folder);
  const kept = entries.filter(([h, f]) => startFolderKey(h, f) !== key);
  if (picks.model === '' && picks.effort === '') return kept;
  const next = [...kept, [host, normalizeFolder(folder), picks.model, picks.effort] as const];
  return next.length > cap ? next.slice(next.length - cap) : next;
}

export function picksOf(entries: readonly StartPickEntry[], host: string, folder: string): StartPicks {
  const key = startFolderKey(host, folder);
  const hit = entries.find(([h, f]) => startFolderKey(h, f) === key);
  return hit === undefined ? NO_PICKS : { model: hit[2], effort: hit[3] };
}

function stored(): readonly StartPickEntry[] {
  try {
    return parseStartPicks(localStorage.getItem(START_PICKS_KEY));
  } catch {
    return [];
  }
}

export function loadStartPicks(host: string, folder: string): StartPicks {
  return picksOf(stored(), host, folder);
}

// Reads storage afresh, so another window's entries stay.
export function rememberStartPicks(host: string, folder: string, picks: StartPicks): void {
  try {
    localStorage.setItem(START_PICKS_KEY, JSON.stringify(withStartPicks(stored(), host, folder, picks)));
  } catch {
    // Storage unavailable; the folder just offers Default again.
  }
}

// Whether the args already carry the flag, as its own item or as
// `--flag=value`. Nothing after a bare `--` is a flag.
function carries(args: readonly string[], flag: string): boolean {
  const end = args.indexOf('--');
  return (end === -1 ? args : args.slice(0, end)).some((a) => a === flag || a.startsWith(`${flag}=`));
}

// The args a start sends: the picks' flags, then the rest. A flag typed in
// More…'s free args wins over the pick.
export function startArgs(picks: StartPicks, extra: readonly string[] = []): string[] {
  return [
    ...(picks.model === '' || carries(extra, '--model') ? [] : ['--model', picks.model]),
    ...(picks.effort === '' || carries(extra, '--effort') ? [] : ['--effort', picks.effort]),
    ...extra,
  ];
}

export interface StartPickRow {
  value: string;
  label: string;
  line: string;
  checked: boolean;
}

// The menus' rows: the title menu's models with its learned names, ticked by
// alias since nothing runs yet, and Default above the effort levels.
export function modelPickRows(picked: string, names: Readonly<Record<string, string>>): StartPickRow[] {
  return modelItems(null, MODEL_CHOICES, names).map((r) => {
    const value = r.alias === null || r.alias === 'default' ? '' : r.alias;
    return { value, label: r.name, line: r.line, checked: value === picked };
  });
}

export const EFFORT_DEFAULT_LINE = 'The level Claude Code starts this model on';

export function effortPickRows(picked: string): StartPickRow[] {
  return [{ value: '', label: 'Default', line: EFFORT_DEFAULT_LINE, checked: picked === '' }, ...EFFORT_LEVELS.map((l) => ({ value: l, label: l, line: EFFORT_LINES[l], checked: l === picked }))];
}
