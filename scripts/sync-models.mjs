// The model menu's names checked or rewritten against Claude Code's cached
// hosted model catalog, and the price table checked for a row per main
// model (M9 fixes 1149 and 1265).
//
//   node scripts/sync-models.mjs            the differences, exit 0
//   node scripts/sync-models.mjs --check    the differences, exit 1 when any
//   node scripts/sync-models.mjs --write    rewrite the menu's names in place
//   ... --catalog <file>                    read that catalog instead
//
// The catalog is the newest *-cc.json under <config>/cache/model-catalog,
// <config> being CLAUDE_CONFIG_DIR or ~/.claude. It carries no prices, so
// MODEL_RATES values are kept by hand and a missing row is added by hand.
// Exit 3 with one `note models not checked:` line when there is no catalog
// or it is not one this reads; docs-commit-check.py runs --check and treats
// exit 3 as a note, never a FAIL, so a box with no Claude Code passes the
// docs commit.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalogLabel, compare, newestCatalogFile, readHostedCatalog, rewrite } from './sync-models-lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHAT = path.join(root, 'packages', 'app', 'src', 'renderer', 'src', 'chat-model.ts');
const RATES = path.join(root, 'packages', 'shared', 'src', 'rates.ts');

const args = process.argv.slice(2);
const mode = args.includes('--write') ? 'write' : args.includes('--check') ? 'check' : 'show';
const ci = args.indexOf('--catalog');

function notChecked(line) {
  console.log(`note models not checked: ${line}`);
  process.exit(3);
}

const dir = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'cache', 'model-catalog');
let file;
let where;
if (ci >= 0 && args[ci + 1]) {
  file = path.resolve(args[ci + 1]);
  where = `at ${file}`;
} else {
  let entries = [];
  try {
    entries = fs.readdirSync(dir).map((name) => ({ name, mtimeMs: fs.statSync(path.join(dir, name)).mtimeMs }));
  } catch {
    entries = [];
  }
  const newest = newestCatalogFile(entries);
  if (newest === null) notChecked(`no Claude Code model catalog under ${dir}`);
  file = path.join(dir, newest);
  where = `under ${dir}`;
}

let text;
try {
  text = fs.readFileSync(file, 'utf8');
} catch (e) {
  notChecked(`no Claude Code model catalog ${where} (${e.code ?? e.name})`);
}
const read = readHostedCatalog(text);
if (!read.ok) notChecked(`the Claude Code model catalog ${where} cannot be read (${read.reason})`);
const label = catalogLabel(read.fetchedAt);

const chatText = fs.readFileSync(CHAT, 'utf8');
const ratesText = fs.readFileSync(RATES, 'utf8');

if (mode === 'write') {
  const out = rewrite(read.catalog, chatText);
  if (out === null) notChecked('MODEL_CHOICES not found in chat-model.ts');
  if (out.chat !== chatText) {
    fs.writeFileSync(CHAT, out.chat, 'utf8');
    console.log(`wrote ${path.relative(root, CHAT)} (${out.renamed} names)`);
  } else {
    console.log(`nothing to write, ${label}`);
  }
  process.exit(0);
}

const { stale, notes } = compare(read.catalog, label, chatText, ratesText);
if (stale.length === 0) console.log(`ok   models: MODEL_CHOICES matches ${label}, and MODEL_RATES has a row for each of its main models`);
for (const s of stale) console.log(`stale: ${s}`);
for (const n of notes) console.log(`note: ${n}`);
if (stale.length > 0) {
  if (stale.some((s) => s.startsWith('MODEL_CHOICES '))) console.log('run node scripts/sync-models.mjs --write');
  if (stale.some((s) => s.startsWith('MODEL_RATES has no row for '))) {
    console.log('add the missing row to MODEL_RATES in packages/shared/src/rates.ts by hand, from the platform pricing page');
  }
  if (mode === 'check') process.exit(1);
}
process.exit(0);
