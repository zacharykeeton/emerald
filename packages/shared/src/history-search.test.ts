import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mkTemp, removeTemps } from './test-temp.ts';
import { searchTranscripts } from './history-search.ts';
import type { SearchTextStore } from './history-search.ts';
import type { SearchText } from './transcript.ts';

// M9 fix 1243: the node half of the search inside the conversations, over
// a Claude home of the test's own.
after(removeTemps);

const log = () => {};
const line = (o: unknown) => `${JSON.stringify(o)}\n`;
// The lines are stamped now, so a `since` read keeps them; the files' own
// mtimes are what place them in time.
const stamp = new Date().toISOString();
const prompt = (text: string, cwd: string) => line({ type: 'user', cwd, timestamp: stamp, message: { role: 'user', content: text } });
const reply = (text: string, cwd: string) => line({ type: 'assistant', cwd, timestamp: stamp, message: { role: 'assistant', content: [{ type: 'text', text }] } });

function write(home: string, folder: string, id: string, text: string, mtime: number): string {
  const dir = path.join(home, 'projects', folder);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${id}.jsonl`);
  fs.writeFileSync(file, text);
  fs.utimesSync(file, mtime / 1000, mtime / 1000);
  return file;
}

const day = 24 * 3600 * 1000;
const now = Date.now();

test('searchTranscripts: newest first, a subagent file never read, since dropping an old file from the total, folder keeping one', async () => {
  const home = mkTemp('emerald-history-search-');
  write(home, 'C--w-a', 'old', prompt('the ledger please', 'C:\\w\\a'), now - 10 * day);
  write(home, 'C--w-b', 'mid', prompt('hello', 'C:\\w\\b') + reply('Done.\nThe ledger is here.', 'C:\\w\\b'), now - 2 * day);
  write(home, 'C--w-b', 'new', prompt('ledger again', 'C:\\w\\b'), now - day);
  // A subagent's file under <id>/subagents is not listed.
  fs.mkdirSync(path.join(home, 'projects', 'C--w-b', 'new', 'subagents'), { recursive: true });
  fs.writeFileSync(path.join(home, 'projects', 'C--w-b', 'new', 'subagents', 'agent-x.jsonl'), prompt('ledger in an agent', 'C:\\w\\b'));

  const all = await searchTranscripts(home, ['ledger'], { log });
  assert.deepEqual(all.sessions.map((s) => s.id), ['new', 'mid', 'old']);
  assert.equal(all.total, 3);
  assert.equal(all.done, 3);
  assert.equal(all.capped, false);
  assert.equal(all.cancelled, false);
  assert.equal(all.sessions[1]!.hits[0]!.line, 'The ledger is here.');
  assert.equal(all.sessions[1]!.cwd, 'C:\\w\\b');

  const recent = await searchTranscripts(home, ['ledger'], { since: now - 3 * day, log });
  assert.equal(recent.total, 2);
  assert.deepEqual(recent.sessions.map((s) => s.id), ['new', 'mid']);

  const inA = await searchTranscripts(home, ['ledger'], { folder: 'c:/w/a', log });
  assert.deepEqual(inA.sessions.map((s) => s.id), ['old']);
  assert.equal(inA.done, 3);
});

test('searchTranscripts: a hit past the first 1 MB chunk is found', async () => {
  const home = mkTemp('emerald-history-search-big-');
  const filler = reply('x'.repeat(1000), 'C:\\w\\a');
  const text = prompt('start', 'C:\\w\\a') + filler.repeat(3000) + reply('the quorum is here', 'C:\\w\\a');
  assert.ok(text.length > 3 * 1024 * 1024 - 100_000);
  write(home, 'C--w-a', 'big', text, now);
  const r = await searchTranscripts(home, ['quorum'], { log });
  assert.equal(r.sessions.length, 1);
  assert.equal(r.sessions[0]!.hits[0]!.line, 'the quorum is here');
  assert.ok(r.bytes >= text.length);
});

test('searchTranscripts: an aborted signal answers cancelled; a missing projects folder is empty', async () => {
  const home = mkTemp('emerald-history-search-abort-');
  write(home, 'C--w-a', 'one', prompt('ledger', 'C:\\w\\a'), now);
  const controller = new AbortController();
  controller.abort();
  const r = await searchTranscripts(home, ['ledger'], { signal: controller.signal, log });
  assert.equal(r.cancelled, true);
  assert.equal(r.sessions.length, 0);
  const none = await searchTranscripts(path.join(home, 'nothing-here'), ['ledger'], { log });
  assert.deepEqual({ ...none, ms: 0 }, { done: 0, total: 0, sessions: [], bytes: 0, ms: 0, capped: false, cancelled: false });
});

test('searchTranscripts: stops at the 50 newest conversations with a hit', async () => {
  const home = mkTemp('emerald-history-search-cap-');
  for (let i = 0; i < 51; i += 1) write(home, 'C--w-a', `s${String(i).padStart(2, '0')}`, prompt('ledger', 'C:\\w\\a'), now - i * 1000);
  const r = await searchTranscripts(home, ['ledger'], { log });
  assert.equal(r.sessions.length, 50);
  assert.equal(r.capped, true);
  assert.equal(r.sessions[0]!.id, 's00');
  assert.ok(!r.sessions.some((s) => s.id === 's50'));
});

// M9 fix 1252: with a store the pass asks it for each file's text in
// place of a read.
test('searchTranscripts with a store: keepOnly gets every listed path, textOf newest first and never a skipped file, folder, abort, bytes', async () => {
  const home = mkTemp('emerald-history-search-store-');
  const oldFile = write(home, 'C--w-a', 'old', prompt('ledger', 'C:\\w\\a'), now - 10 * day);
  const midFile = write(home, 'C--w-b', 'mid', prompt('ledger', 'C:\\w\\b'), now - 2 * day);
  const newFile = write(home, 'C--w-a', 'new', prompt('ledger', 'C:\\w\\a'), now - day);
  const textOfCwd = (cwd: string, said: string): SearchText => ({ cwd, firstPrompt: said, aiTitle: null, customTitle: null, messages: [{ who: 'you', text: said, at: now }] });
  const calls: string[] = [];
  let kept: string[] = [];
  let abortIn: string | null = null;
  let controller: AbortController | undefined;
  const store: SearchTextStore = {
    async textOf(f) {
      calls.push(f.id);
      if (f.id === abortIn) controller?.abort();
      return { text: textOfCwd(f.id === 'mid' ? 'C:\\w\\b' : 'C:\\w\\a', 'the ledger'), read: f.id === 'new' ? 7 : 5 };
    },
    keepOnly(paths) {
      kept = [...paths].sort();
    },
  };

  const recent = await searchTranscripts(home, ['ledger'], { since: now - 3 * day, store, log });
  assert.deepEqual(kept, [midFile, newFile, oldFile].sort());
  assert.deepEqual(calls, ['new', 'mid']);
  assert.deepEqual(recent.sessions.map((s) => s.id), ['new', 'mid']);
  assert.equal(recent.bytes, 12);

  calls.length = 0;
  const inA = await searchTranscripts(home, ['ledger'], { folder: 'c:/w/a', store, log });
  assert.deepEqual(calls, ['new', 'mid', 'old']);
  assert.deepEqual(inA.sessions.map((s) => s.id), ['new', 'old']);

  calls.length = 0;
  abortIn = 'mid';
  controller = new AbortController();
  const cut = await searchTranscripts(home, ['ledger'], { signal: controller.signal, store, log });
  assert.equal(cut.cancelled, true);
  assert.deepEqual(calls, ['new', 'mid']);
});
