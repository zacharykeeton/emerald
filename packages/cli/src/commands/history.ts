import fs from 'node:fs';
import path from 'node:path';
import { dayBounds, searchWords } from '@emerald/shared';
import type { SearchResult } from '@emerald/shared';
import { claudeHome } from '@emerald/shared/claude-home';
import { searchTranscripts } from '@emerald/shared/history-search';
import { parse } from '../args.ts';
import { EXIT, usageError } from '../cli-error.ts';
import { println } from '../command.ts';
import type { Command } from '../command.ts';

const options = {
  since: { type: 'string' },
  folder: { type: 'string' },
} as const;

const SPANS: Record<string, number> = { h: 3_600_000, d: 86_400_000, w: 7 * 86_400_000 };

// --since's value as a time: a local day's start, or now less a count of
// hours, days or weeks; null for anything else.
export function sinceOf(text: string, now: number): number | null {
  const day = dayBounds(text);
  if (day !== null) return day.from;
  const m = /^([1-9]\d*)([hdw])$/.exec(text);
  if (m === null) return null;
  return now - Number(m[1]) * SPANS[m[2]!]!;
}

function stamp(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// The output, newest first: per conversation its title and id, its folder
// and time, up to three matching lines and how many more, then one line of
// totals; no marks in a terminal.
export function renderHits(result: SearchResult): string[] {
  const k = result.sessions.length;
  if (k === 0) return [`no prompt or reply in ${result.done} conversations holds these words`];
  const lines: string[] = [];
  for (const s of result.sessions) {
    lines.push(`${s.title ?? '(no title)'}  ${s.id}`);
    lines.push(`  ${s.cwd ?? '(no folder)'} · ${stamp(s.lastAt)}`);
    for (const h of s.hits) lines.push(`  ${h.who === 'you' ? 'You' : 'Agent'}: ${h.line}`);
    if (s.count > s.hits.length) lines.push(`  and ${s.count - s.hits.length} more in this conversation`);
    lines.push('');
  }
  lines.push(`${k} ${k === 1 ? 'conversation' : 'conversations'} of ${result.done} ${k === 1 ? 'holds' : 'hold'} these words (${(result.ms / 1000).toFixed(1)} s)`);
  if (result.capped) lines.push('stopped at the 50 newest with a hit; --since or --folder narrows the search');
  return lines;
}

// `emmer history search` (M9 fix 1244): the Sessions tab's search inside
// the conversations (fix 1243) from a terminal, over the same read. It
// reads this machine's Claude home only and needs no daemon and no window.
const command: Command = {
  name: 'history',
  summary: 'search the prompts and replies of every Claude Code conversation on this machine',
  usage:
    'emmer history search <words> [--since <when>] [--folder <path>]\n' +
    '<when> is YYYY-MM-DD or a count of hours, days or weeks (12h, 3d, 2w); --folder keeps the conversations started in that folder or under it; prompts and replies are searched, never tool calls or their output',
  async run(argv) {
    const parsed = parse(argv, options);
    const [action, ...rest] = parsed.positionals;
    if (action === undefined) throw usageError('missing action');
    if (action !== 'search') throw usageError(`unknown history action ${JSON.stringify(action)}`);
    const words = searchWords(rest.join(' '));
    if (words.length === 0) throw usageError('missing words');
    let since: number | undefined;
    if (parsed.values.since !== undefined) {
      const at = sinceOf(parsed.values.since, Date.now());
      if (at === null) throw usageError(`--since wants YYYY-MM-DD or a count of hours, days or weeks (12h, 3d, 2w), got ${parsed.values.since}`);
      since = at;
    }
    let folder: string | undefined;
    if (parsed.values.folder !== undefined) {
      const abs = path.resolve(parsed.values.folder);
      let isDir = false;
      try {
        isDir = fs.statSync(abs).isDirectory();
      } catch {
        isDir = false;
      }
      if (!isDir) throw usageError(`--folder ${JSON.stringify(abs)} is not a folder`);
      folder = abs;
    }
    const result = await searchTranscripts(claudeHome(), words, {
      ...(since !== undefined ? { since } : {}),
      ...(folder !== undefined ? { folder } : {}),
      log: (msg) => process.stderr.write(`emmer: ${msg}\n`),
    });
    for (const line of renderHits(result)) println(line);
    return EXIT.ok;
  },
};

export default command;
