// The pure half of scripts/sync-models.mjs (M9 fixes 1149 and 1265): reading
// Claude Code's cached hosted model catalog, and checking or rewriting the
// model menu's names (MODEL_CHOICES in the app's chat-model.ts) against it,
// and checking that the price table (MODEL_RATES in shared's rates.ts) has a
// row for each of its main models. No fs here, so the tests drive every part
// on strings, as export-public-lib.mjs is to export-public.mjs.
//
// By Claude Code 2.1.349 the bundle held no catalog as text; the catalog is
// a hosted document Claude Code caches as JSON under
// <config>/cache/model-catalog/<account>-<hex>-cc.json, and it carries no
// prices, so MODEL_RATES values are kept by hand from the platform pricing
// page.

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// The cached document's `catalog.config`, or the reason it cannot be read.
export function readHostedCatalog(text) {
  let doc;
  try {
    doc = JSON.parse(text);
  } catch (e) {
    return { ok: false, reason: `the catalog is not JSON (${e && e.name ? e.name : 'an error'})` };
  }
  if (
    !isObj(doc) ||
    doc.version !== 2 ||
    !Number.isFinite(doc.fetchedAt) ||
    !isObj(doc.catalog) ||
    !isObj(doc.catalog.config) ||
    !Array.isArray(doc.catalog.config.models) ||
    !isObj(doc.catalog.config.provider_alias_targets)
  ) {
    return { ok: false, reason: 'the catalog is not the shape this script reads' };
  }
  return { ok: true, catalog: doc.catalog.config, fetchedAt: doc.fetchedAt };
}

// UTC, so a test reads the same in every time zone.
export function catalogLabel(fetchedAt) {
  const iso = new Date(fetchedAt).toISOString();
  return `Claude Code's catalog fetched ${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

// The newest account catalog of a folder's entries, [{ name, mtimeMs }]; the
// `-cc.badges.json` beside it ends in `.badges.json` and is left out.
export function newestCatalogFile(entries) {
  let best = null;
  for (const e of entries) {
    if (!e.name.endsWith('-cc.json')) continue;
    if (best === null || e.mtimeMs > best.mtimeMs) best = e;
  }
  return best === null ? null : best.name;
}

// alias -> the name of the model its default resolves to, in the catalog's
// own key order; an alias whose id names no model is left out.
export function aliasNames(cat) {
  const out = [];
  for (const [alias, entry] of Object.entries(cat.provider_alias_targets)) {
    const id = isObj(entry) ? entry.default : entry;
    const row = cat.models.find((m) => m && m.id === id);
    if (row && typeof row.name === 'string') out.push({ alias, name: row.name });
  }
  return out;
}

const EOL = (text) => (text.includes('\r\n') ? '\r\n' : '\n');

// The line range of an array literal opened by `head` and closed by a line
// reading `];`, or null.
function arrayBlock(lines, head) {
  const open = lines.findIndex((l) => l.startsWith(head));
  if (open < 0) return null;
  for (let i = open + 1; i < lines.length; i++) {
    if (lines[i].trim() === '];') return { open, close: i };
  }
  return null;
}

const CHOICE_RE = /^(\s*)\{ alias: '([^']*)', name: '([^']*)', line: '([^']*)' \},$/;
const RATE_RE = /^(\s*)\{ family: '([^']*)', fresh: ([^,]+), cacheWrite: ([^,]+), cacheWrite1h: ([^,]+), cacheRead: ([^,]+), output: ([^ ]+) \},$/;

export function parseChoices(text) {
  const lines = text.split(/\r?\n/);
  const b = arrayBlock(lines, 'export const MODEL_CHOICES');
  if (b === null) return null;
  const rows = [];
  for (let i = b.open + 1; i < b.close; i++) {
    const m = CHOICE_RE.exec(lines[i]);
    if (m) rows.push({ index: i, indent: m[1], alias: m[2], name: m[3], line: m[4] });
  }
  return { lines, block: b, rows };
}

export function parseRates(text) {
  const lines = text.split(/\r?\n/);
  const b = arrayBlock(lines, 'export const MODEL_RATES');
  if (b === null) return null;
  const rows = [];
  for (let i = b.open + 1; i < b.close; i++) {
    const m = RATE_RE.exec(lines[i]);
    if (m) {
      rows.push({
        index: i,
        indent: m[1],
        family: m[2],
        fresh: Number(m[3]),
        cacheWrite: Number(m[4]),
        cacheWrite1h: Number(m[5]),
        cacheRead: Number(m[6]),
        output: Number(m[7]),
      });
    }
  }
  return { lines, block: b, rows };
}

// What differs between the two files and the catalog: `stale` lines (each
// without its "stale: " lead) and `notes`, in the order the check prints.
export function compare(cat, label, chatText, ratesText) {
  const choices = parseChoices(chatText);
  const rates = parseRates(ratesText);
  const stale = [];
  const notes = [];
  if (choices === null) stale.push('MODEL_CHOICES not found in chat-model.ts');
  if (rates === null) stale.push('MODEL_RATES not found in rates.ts');
  if (stale.length > 0) return { stale, notes };
  for (const { alias, name } of aliasNames(cat)) {
    const row = choices.rows.find((r) => r.alias === alias);
    if (!row) {
      notes.push(`the catalog has alias ${alias}, which MODEL_CHOICES does not list`);
      continue;
    }
    if (row.name !== name) stale.push(`MODEL_CHOICES ${alias} reads ${row.name}, ${label} resolves it to ${name}`);
  }
  for (const m of cat.models) {
    if (!m || m.section !== 'main' || typeof m.name !== 'string') continue;
    if (!rates.rows.some((r) => r.family === m.name)) stale.push(`MODEL_RATES has no row for ${m.name}`);
  }
  notes.push("MODEL_RATES values are kept by hand: Claude Code's hosted catalog carries no prices");
  return { stale, notes };
}

// The menu's names rewritten to the catalog: the listed aliases' names only.
export function rewrite(cat, chatText) {
  const choices = parseChoices(chatText);
  if (choices === null) return null;
  const chatLines = choices.lines.slice();
  let renamed = 0;
  for (const { alias, name } of aliasNames(cat)) {
    const row = choices.rows.find((r) => r.alias === alias);
    if (!row || row.name === name) continue;
    chatLines[row.index] = `${row.indent}{ alias: '${row.alias}', name: '${name}', line: '${row.line}' },`;
    renamed++;
  }
  return { chat: chatLines.join(EOL(chatText)), renamed };
}
