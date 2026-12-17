import fs from 'node:fs';
import { searchText, searchTextFold } from '@emerald/shared';
import type { SearchText } from '@emerald/shared';
import type { SearchTextStore } from '@emerald/shared/history-search';
import { markKind, markOf, readWholeLines, statStamp } from './appended-read.ts';
import type { FileStamp, ReadMark } from './appended-read.ts';

// M9 fix 1252: the Sessions tab's search inside the conversations keeps
// each transcript's prompts and replies here, in main, so a repeat search
// reads only what a file appended since. Measured at planning on one PC:
// 860 MB of transcripts held 3.4 MB of such text, and a search over the
// kept text took 2 to 8 ms against 5 s for a read of every file. The
// first search after a launch still reads every file. Main's alone,
// since appended-read.ts is main's and the shared barrel cannot take
// node; the CLI passes no store and reads every file each time.

// The most kept text, in UTF-8 bytes; past it the entries of the oldest
// files go first. About thirty times what one busy PC held at planning.
export const SEARCH_TEXT_CAP_BYTES = 100 * 1024 * 1024;

interface Entry {
  mark: ReadMark;
  text: SearchText;
  bytes: number;
}

// A read the signal cut: caught in textOf, and the held entry kept as it
// was, so no part of a read is ever stored.
class Aborted extends Error {}

function sizeOf(t: SearchText): number {
  let n = 0;
  for (const s of [t.cwd, t.firstPrompt, t.aiTitle, t.customTitle]) if (s !== null) n += Buffer.byteLength(s, 'utf8');
  for (const m of t.messages) n += Buffer.byteLength(m.text, 'utf8');
  return n;
}

export function createSearchTextStore(cap = SEARCH_TEXT_CAP_BYTES): SearchTextStore {
  const entries = new Map<string, Entry>();
  let total = 0;
  const drop = (file: string) => {
    const e = entries.get(file);
    if (e === undefined) return;
    total -= e.bytes;
    entries.delete(file);
  };
  const store = (file: string, entry: Entry) => {
    drop(file);
    entries.set(file, entry);
    total += entry.bytes;
    // Over the cap, the entry with the oldest file goes first; an entry
    // over the cap alone is not kept either.
    while (total > cap && entries.size > 0) {
      let oldest: string | null = null;
      let at = Infinity;
      for (const [p, e] of entries) {
        if (e.mark.mtimeMs < at) {
          at = e.mark.mtimeMs;
          oldest = p;
        }
      }
      if (oldest === null) break;
      drop(oldest);
    }
  };
  return {
    async textOf(file, signal, log) {
      let stat: FileStamp;
      try {
        stat = await statStamp(file.path);
      } catch (err) {
        log(`could not read ${file.path}: ${String(err)}`);
        drop(file.path);
        return null;
      }
      const held = entries.get(file.path);
      const kind = markKind(held?.mark, stat);
      if (held !== undefined && kind === 'same') return { text: held.text, read: 0 };
      // A grown file folds a copy, so a cut read leaves the held text whole.
      const from = held !== undefined && kind === 'grown' ? held.mark.offset : 0;
      const text = held !== undefined && kind === 'grown' ? { ...held.text, messages: [...held.text.messages] } : searchText();
      let handle: fs.promises.FileHandle | null = null;
      try {
        handle = await fs.promises.open(file.path, 'r');
        const offset = await readWholeLines(handle, from, stat.size, (chunk) => {
          if (signal?.aborted) throw new Aborted();
          searchTextFold(text, chunk);
        });
        if (signal?.aborted) return null;
        store(file.path, { mark: markOf(stat, offset), text, bytes: sizeOf(text) });
        return { text, read: stat.size - from };
      } catch (err) {
        if (err instanceof Aborted) return null;
        log(`could not read ${file.path}: ${String(err)}`);
        return null;
      } finally {
        await handle?.close();
      }
    },
    keepOnly(paths) {
      for (const p of [...entries.keys()]) if (!paths.has(p)) drop(p);
    },
  };
}
