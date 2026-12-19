// Tests for scripts/sync-models-lib.mjs (M9 fixes 1149 and 1265), on a fixture
// string, never the real cache, so they pass on a box with no Claude Code:
//
//   node --test scripts/sync-models.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aliasNames, catalogLabel, compare, newestCatalogFile, readHostedCatalog, rewrite } from './sync-models-lib.mjs';

// The cached document's shape: version 2, fetchedAt, catalog.config with the
// models and the alias targets (opus's gateway target is never the one read).
const DOC = {
  version: 2,
  fetchedAt: Date.UTC(2026, 11, 17, 23, 10, 30),
  staleAt: Date.UTC(2026, 11, 18, 23, 10, 30),
  catalog: {
    surface: 'cc',
    config: {
      id: 'cc',
      models: [
        { id: 'claude-opus-5-5', name: 'Opus 5.5', section: 'main' },
        { id: 'claude-fable-5-2', name: 'Fable 5.2', section: 'main' },
        { id: 'claude-sonnet-5-5', name: 'Sonnet 5.5', section: 'main' },
        { id: 'claude-haiku-5-5', name: 'Haiku 5.5', section: 'main' },
        { id: 'claude-opus-4-7', name: 'Opus 4.7', section: 'overflow' },
        { id: 'claude-opus-3', name: 'Opus 3', section: 'deprecated' },
      ],
      provider_alias_targets: {
        fable: { default: 'claude-fable-5-2' },
        haiku: { default: 'claude-haiku-5-5' },
        opus: { default: 'claude-opus-5-5', per_provider: { gateway: 'claude-opus-4-7' } },
        sonnet: { default: 'claude-sonnet-5-5' },
      },
    },
    state: {},
  },
};
const TEXT = JSON.stringify(DOC);
const CAT = readHostedCatalog(TEXT).catalog;

const CHAT = [
  '// head',
  'export const MODEL_CHOICES: readonly { alias: string; name: string; line: string }[] = [',
  "  { alias: 'default', name: 'Default', line: 'Use the default model' },",
  "  { alias: 'opus', name: 'Opus 5.5', line: 'Best for everyday, complex tasks' },",
  "  { alias: 'sonnet', name: 'Sonnet 5.5', line: 'Efficient for routine tasks' },",
  "  { alias: 'haiku', name: 'Haiku 5.5', line: 'Fastest for quick answers' },",
  "  { alias: 'fable', name: 'Fable 5.1', line: 'Most capable' },",
  "  { alias: 'opusplan', name: 'Opus Plan', line: 'Opus in plan mode, else Sonnet' },",
  '];',
  '',
].join('\r\n');

const RATES = [
  'export const MODEL_RATES: readonly ModelRates[] = [',
  "  { family: 'Fable 5.1', fresh: 10, cacheWrite: 12.5, cacheWrite1h: 20, cacheRead: 0.25, output: 50 },",
  "  { family: 'Opus 5.5', fresh: 4, cacheWrite: 5, cacheWrite1h: 8, cacheRead: 0.3, output: 20 },",
  "  { family: 'Sonnet 5.5', fresh: 2, cacheWrite: 2.5, cacheWrite1h: 4, cacheRead: 0.1, output: 10 },",
  "  { family: 'Haiku 5.5', fresh: 0.1, cacheWrite: 0.125, cacheWrite1h: 0.2, cacheRead: 0.01, output: 0.5 },",
  '];',
  '',
].join('\n');

const LABEL = catalogLabel(DOC.fetchedAt);

test('the hosted catalog reads its config and fetch time, and its label is UTC', () => {
  const r = readHostedCatalog(TEXT);
  assert.ok(r.ok);
  assert.equal(r.catalog.models.length, 6);
  assert.equal(r.fetchedAt, DOC.fetchedAt);
  assert.equal(LABEL, "Claude Code's catalog fetched 2026-12-17 23:10 UTC");
});

test('junk, a wrong version and a missing part are not the shape this reads', () => {
  const junk = readHostedCatalog('not json');
  assert.equal(junk.ok, false);
  assert.equal(junk.reason, 'the catalog is not JSON (SyntaxError)');
  const shape = 'the catalog is not the shape this script reads';
  assert.deepEqual(readHostedCatalog(JSON.stringify({ ...DOC, version: 1 })), { ok: false, reason: shape });
  assert.deepEqual(readHostedCatalog(JSON.stringify({ ...DOC, fetchedAt: 'x' })), { ok: false, reason: shape });
  assert.deepEqual(readHostedCatalog('[]'), { ok: false, reason: shape });
  const noTargets = { ...DOC, catalog: { ...DOC.catalog, config: { models: [] } } };
  assert.deepEqual(readHostedCatalog(JSON.stringify(noTargets)), { ok: false, reason: shape });
});

test('the newest catalog file is the newest -cc.json, never the badges file', () => {
  assert.equal(
    newestCatalogFile([
      { name: 'a-1-cc.json', mtimeMs: 100 },
      { name: 'b-2-cc.json', mtimeMs: 300 },
      { name: 'b-2-cc.badges.json', mtimeMs: 900 },
      { name: 'c-3-cc.json', mtimeMs: 200 },
    ]),
    'b-2-cc.json',
  );
  assert.equal(newestCatalogFile([{ name: 'x-cc.badges.json', mtimeMs: 1 }]), null);
  assert.equal(newestCatalogFile([]), null);
});

test('an alias reads the name of its default model, in key order, never a provider target', () => {
  assert.deepEqual(aliasNames(CAT), [
    { alias: 'fable', name: 'Fable 5.2' },
    { alias: 'haiku', name: 'Haiku 5.5' },
    { alias: 'opus', name: 'Opus 5.5' },
    { alias: 'sonnet', name: 'Sonnet 5.5' },
  ]);
});

test('the check names a stale name and a main model with no row, and always the hand-kept note', () => {
  const { stale, notes } = compare(CAT, LABEL, CHAT, RATES);
  assert.deepEqual(stale, [
    `MODEL_CHOICES fable reads Fable 5.1, ${LABEL} resolves it to Fable 5.2`,
    'MODEL_RATES has no row for Fable 5.2',
  ]);
  assert.deepEqual(notes, ["MODEL_RATES values are kept by hand: Claude Code's hosted catalog carries no prices"]);
});

test('an overflow or deprecated model never asks for a row', () => {
  const { stale } = compare(CAT, LABEL, CHAT, RATES);
  assert.ok(!stale.some((s) => s.includes('Opus 4.7') || s.includes('Opus 3')));
});

test('the write renames the menu only, keeping its line endings', () => {
  const out = rewrite(CAT, CHAT);
  assert.equal(out.chat, CHAT.replace("name: 'Fable 5.1'", "name: 'Fable 5.2'"));
  assert.equal(out.renamed, 1);
  assert.deepEqual(compare(CAT, LABEL, out.chat, RATES).stale, ['MODEL_RATES has no row for Fable 5.2']);
  assert.equal(rewrite(CAT, 'nothing'), null);
});
