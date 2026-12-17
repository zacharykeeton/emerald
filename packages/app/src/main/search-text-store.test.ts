import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { mkTemp, removeTemps } from '@emerald/shared/test-temp';
import { searchTranscripts } from '@emerald/shared/history-search';
import { appendedBytesRead } from './appended-read.ts';
import { createSearchTextStore } from './search-text-store.ts';

// M9 fix 1252: the store that keeps each transcript's prompts and replies
// in main, driven through the real searchTranscripts over a Claude home of
// the test's own.
test.after(removeTemps);

const log = () => {};
const line = (o: unknown) => `${JSON.stringify(o)}\n`;
const stamp = new Date().toISOString();
const prompt = (text: string) => line({ type: 'user', cwd: 'C:\\w\\a', timestamp: stamp, message: { role: 'user', content: text } });
const reply = (text: string) => line({ type: 'assistant', cwd: 'C:\\w\\a', timestamp: stamp, message: { role: 'assistant', content: [{ type: 'text', text }] } });
const now = Date.now();

function write(home: string, id: string, text: string, mtime: number): string {
  const dir = path.join(home, 'projects', 'C--w-a');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${id}.jsonl`);
  fs.writeFileSync(file, text);
  fs.utimesSync(file, mtime / 1000, mtime / 1000);
  return file;
}

test('a second search over unchanged files reads nothing and finds the same', async () => {
  const home = mkTemp('emerald-search-store-same-');
  write(home, 'a', prompt('the ledger please') + reply('Here is the ledger.'), now - 2000);
  write(home, 'b', prompt('nothing here') + reply('Fine.'), now - 1000);
  const store = createSearchTextStore();
  const first = await searchTranscripts(home, ['ledger'], { store, log });
  assert.ok(first.bytes > 0);
  const before = appendedBytesRead();
  const second = await searchTranscripts(home, ['ledger'], { store, log });
  assert.equal(appendedBytesRead(), before);
  assert.equal(second.bytes, 0);
  assert.deepEqual(second.sessions, first.sessions);
});

test('an appended prompt reads exactly its line and is found; a rewrite is read fresh and its old hit is gone', async () => {
  const home = mkTemp('emerald-search-store-grow-');
  const file = write(home, 'a', prompt('the ledger please') + reply('Here is the ledger.'), now - 2000);
  const store = createSearchTextStore();
  await searchTranscripts(home, ['ledger'], { store, log });
  const added = prompt('and the quorum too');
  fs.appendFileSync(file, added);
  const before = appendedBytesRead();
  const grown = await searchTranscripts(home, ['quorum'], { store, log });
  assert.equal(grown.bytes, Buffer.byteLength(added));
  assert.equal(appendedBytesRead() - before, Buffer.byteLength(added));
  assert.equal(grown.sessions.length, 1);
  assert.equal(grown.sessions[0]!.hits[0]!.line, 'and the quorum too');
  // Still found by the old word, the held text kept whole.
  const old = await searchTranscripts(home, ['ledger'], { store, log });
  assert.equal(old.bytes, 0);
  assert.equal(old.sessions[0]!.count, 2);

  const shorter = prompt('other words');
  fs.writeFileSync(file, shorter);
  const rewritten = await searchTranscripts(home, ['ledger'], { store, log });
  assert.equal(rewritten.bytes, Buffer.byteLength(shorter));
  assert.equal(rewritten.sessions.length, 0);
  const found = await searchTranscripts(home, ['other'], { store, log });
  assert.equal(found.bytes, 0);
  assert.equal(found.sessions.length, 1);
});

test('past the cap the oldest file goes, and the next search reads that file alone', async () => {
  const home = mkTemp('emerald-search-store-cap-');
  const big = (word: string) => prompt(`${word} ${'x'.repeat(2000)}`);
  const oldText = big('ledger');
  write(home, 'old', oldText, now - 5000);
  write(home, 'new', big('ledger'), now - 1000);
  // Each entry is about 4 KB (the prompt counted as the first prompt and
  // as a message), so one fits and two do not.
  const store = createSearchTextStore(6000);
  const first = await searchTranscripts(home, ['ledger'], { store, log });
  assert.equal(first.sessions.length, 2);
  const second = await searchTranscripts(home, ['ledger'], { store, log });
  assert.equal(second.bytes, Buffer.byteLength(oldText));
  assert.deepEqual(second.sessions.map((s) => s.id), ['new', 'old']);
});

test('a file deleted between searches leaves no entry', async () => {
  const home = mkTemp('emerald-search-store-gone-');
  const text = prompt('the ledger please');
  const mtime = now - 3000;
  const file = write(home, 'a', text, mtime);
  write(home, 'b', prompt('else'), now - 1000);
  const store = createSearchTextStore();
  await searchTranscripts(home, ['ledger'], { store, log });
  fs.rmSync(file);
  const without = await searchTranscripts(home, ['ledger'], { store, log });
  assert.equal(without.sessions.length, 0);
  // The same text and mtime back under the name: a kept entry would read
  // same and answer from memory; with none it is read whole.
  write(home, 'a', text, mtime);
  const back = await searchTranscripts(home, ['ledger'], { store, log });
  assert.equal(back.bytes, Buffer.byteLength(text));
  assert.equal(back.sessions.length, 1);
});

test('an abort during a grown read keeps the held entry, so the next search reads the same tail', async () => {
  const home = mkTemp('emerald-search-store-abort-');
  const file = write(home, 'a', prompt('the ledger please'), now - 2000);
  const store = createSearchTextStore();
  await searchTranscripts(home, ['ledger'], { store, log });
  const added = prompt('the quorum now');
  fs.appendFileSync(file, added);
  const controller = new AbortController();
  controller.abort();
  const stat = fs.statSync(file);
  const cut = await store.textOf({ id: 'a', path: file, mtime: stat.mtimeMs }, controller.signal, log);
  assert.equal(cut, null);
  const next = await searchTranscripts(home, ['quorum'], { store, log });
  assert.equal(next.bytes, Buffer.byteLength(added));
  assert.equal(next.sessions.length, 1);
});
