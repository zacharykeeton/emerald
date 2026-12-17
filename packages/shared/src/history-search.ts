// M9 fix 1243: the search inside the conversations, its node half: list
// every transcript under <home>/projects, read each whole in whole-line
// chunks and fold them through searchFoldText (transcript.ts, the pure
// half). The app's main process runs it for the Sessions tab's Enter, the
// CLI for `emmer history search` (fix 1244). A subpath export
// (@emerald/shared/history-search) rather than part of the barrel, since
// the renderer imports the barrel and this needs node:fs. No index: a
// plain read each time, newest first, so a pass that stops at the cap or
// is cancelled has read the conversations a person most likely means;
// since fix 1252 a caller may pass a store that keeps each file's prompts
// and replies, and the pass then reads only what grew.
// Nothing here writes under the home.
import fs from 'node:fs';
import path from 'node:path';
import { underFolder } from './folders.ts';
import { SEARCH_SESSION_CAP, searchFoldText, searchState, searchTextState, searchTitle } from './transcript.ts';
import type { SearchProgress, SearchResult, SearchSession, SearchState, SearchText } from './transcript.ts';

// The most often a pass calls onProgress.
export const SEARCH_PROGRESS_MS = 200;

const CHUNK = 1024 * 1024;

// Every <sessionId>.jsonl one level under projects/. A subfolder named
// after a session holds that session's subagents and is not listed. The
// history scan and the Context tab's history read the same set (M9 fix
// 1039; moved here from the app's history.ts by fix 1243).
export async function listTranscripts(projects: string, log: (msg: string) => void): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  let dirs: fs.Dirent[];
  try {
    dirs = await fs.promises.readdir(projects, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') log(`could not list ${projects}: ${String(err)}`);
    return found;
  }
  for (const dir of dirs) {
    if (!dir.isDirectory()) continue;
    const full = path.join(projects, dir.name);
    let files: string[];
    try {
      files = await fs.promises.readdir(full);
    } catch (err) {
      log(`could not list ${full}: ${String(err)}`);
      continue;
    }
    for (const name of files) {
      if (!name.endsWith('.jsonl')) continue;
      found.set(name.slice(0, -'.jsonl'.length), path.join(full, name));
    }
  }
  return found;
}

// M9 fix 1252: where a pass gets each file's prompts and replies when the
// caller keeps them (the app's main process, search-text-store.ts), so a
// repeat search reads only what grew. textOf answers null for a file it
// could not read or a read the signal cut; `read` is the bytes it read
// from disk. keepOnly drops every entry whose path is not listed.
export interface SearchTextStore {
  textOf(file: { id: string; path: string; mtime: number }, signal: AbortSignal | undefined, log: (msg: string) => void): Promise<{ text: SearchText; read: number } | null>;
  keepOnly(paths: ReadonlySet<string>): void;
}

export interface SearchOptions {
  since?: number;
  folder?: string;
  signal?: AbortSignal;
  onProgress?: (p: SearchProgress) => void;
  log: (msg: string) => void;
  store?: SearchTextStore;
}

export async function searchTranscripts(home: string, words: readonly string[], opts: SearchOptions): Promise<SearchResult> {
  const started = Date.now();
  const since = opts.since ?? null;
  const sessions: SearchSession[] = [];
  let bytes = 0;
  let done = 0;
  const listed = await listTranscripts(path.join(home, 'projects'), opts.log);
  // Every listed path, an old one before `since` included, keeps its entry.
  opts.store?.keepOnly(new Set(listed.values()));
  const files: Array<{ id: string; path: string; mtime: number }> = [];
  for (const [id, file] of listed) {
    try {
      const mtime = (await fs.promises.stat(file)).mtimeMs;
      // A file last written before `since` cannot hold a line after it.
      if (since !== null && mtime < since) continue;
      files.push({ id, path: file, mtime });
    } catch (err) {
      opts.log(`could not read ${file}: ${String(err)}`);
    }
  }
  files.sort((a, b) => b.mtime - a.mtime);
  const total = files.length;
  let lastProgress = Date.now();
  const result = (capped: boolean, cancelled: boolean): SearchResult => ({ done, total, sessions, bytes, ms: Date.now() - started, capped, cancelled });
  for (const f of files) {
    if (opts.signal?.aborted) return result(false, true);
    let state: SearchState;
    let dropped: boolean;
    if (opts.store !== undefined) {
      // M9 fix 1252: the kept text in place of a read; the folder is
      // applied by the text's cwd once the whole is known.
      const got = await opts.store.textOf(f, opts.signal, opts.log);
      if (opts.signal?.aborted) return result(false, true);
      if (got === null) {
        state = searchState(words, since);
        dropped = true;
      } else {
        bytes += got.read;
        state = searchTextState(got.text, words, since);
        dropped = opts.folder !== undefined && (state.cwd === null || !underFolder(state.cwd, opts.folder));
      }
    } else {
      state = searchState(words, since);
      const read = await readFolded(f.path, state, opts);
      bytes += read.bytes;
      if (read.cancelled) return result(false, true);
      dropped = read.dropped;
    }
    done += 1;
    if (!dropped && state.count > 0) {
      sessions.push({ id: f.id, path: f.path, title: searchTitle(state), cwd: state.cwd, lastAt: f.mtime, hits: state.hits, count: state.count });
      if (sessions.length >= SEARCH_SESSION_CAP) return result(true, false);
    }
    if (opts.onProgress !== undefined && Date.now() - lastProgress >= SEARCH_PROGRESS_MS) {
      lastProgress = Date.now();
      opts.onProgress({ done, total, sessions: [...sessions] });
    }
  }
  return result(false, false);
}

// The read with no store (the CLI's, and the app's before fix 1252): the
// file whole in whole-line chunks through searchFoldText, dropped as soon
// as a cwd outside the folder is known.
async function readFolded(file: string, state: SearchState, opts: SearchOptions): Promise<{ bytes: number; dropped: boolean; cancelled: boolean }> {
  let bytes = 0;
  let dropped = false;
  let handle: fs.promises.FileHandle | null = null;
  try {
    handle = await fs.promises.open(file, 'r');
    const buf = Buffer.alloc(CHUNK);
    let carry: Buffer = Buffer.alloc(0);
    for (;;) {
      if (opts.signal?.aborted) return { bytes, dropped, cancelled: true };
      const { bytesRead } = await handle.read(buf, 0, CHUNK, null);
      if (bytesRead === 0) break;
      bytes += bytesRead;
      const chunk = carry.length === 0 ? buf.subarray(0, bytesRead) : Buffer.concat([carry, buf.subarray(0, bytesRead)]);
      const cut = chunk.lastIndexOf(0x0a);
      if (cut === -1) {
        carry = Buffer.from(chunk);
        continue;
      }
      // Copied, since buf is read into again on the next pass.
      carry = Buffer.from(chunk.subarray(cut + 1));
      searchFoldText(state, chunk.subarray(0, cut + 1).toString('utf8'));
      // A conversation started outside the folder is dropped as soon as
      // its cwd is known.
      if (opts.folder !== undefined && state.cwd !== null && !underFolder(state.cwd, opts.folder)) {
        dropped = true;
        break;
      }
    }
  } catch (err) {
    opts.log(`could not read ${file}: ${String(err)}`);
    dropped = true;
  } finally {
    await handle?.close();
  }
  // A file whose fold never found a cwd cannot be said to be in the folder.
  if (opts.folder !== undefined && state.cwd === null) dropped = true;
  return { bytes, dropped, cancelled: false };
}
