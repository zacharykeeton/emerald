// Claude Code's folder trust dialog, read off a starting session's screen
// (M9 fix 808). Claude Code 2.1.302 draws it with the shared confirm
// component: no digits on its options, `No, exit` listed first and holding
// the pointer when it opens, so an answer is arrow keys to the wanted row
// and Enter. No hook of the session fires before it is answered, so the
// screen is the only word the daemon has that it is up.

export interface TrustDialog {
  lines: string[];
  options: { label: string; pick: 'yes' | 'no'; pointer: boolean }[];
  // The dialog drew a folder path under its Accessing workspace heading, left out of lines; the cards draw the session's own folder in its place, after lines[0] (M9 fix 847).
  pathDropped: boolean;
  // M9 fix 1280: the question the reworded dialog opens with, null on the older shape.
  question: string | null;
  // The folder that dialog names, which is what a Yes would trust: the repository's root under a repository question, not the session's folder. Null on the older shape, or when it could not be read.
  path: string | null;
}

// M9 fix 1280: by 2.1.353 Claude Code had reworded the dialog, and it asks
// about the repository where the folder sits inside one. The older words stay
// on the lists, since a remote host runs a Claude Code of its own. A longer
// label comes before the shorter one it starts with, which a wrapped label's
// first rows would otherwise match. The first and last of YES and the last
// two of NO are in 2.1.358's bundle and were never seen drawn.
const YES = [
  'Yes, I trust this folder and its repository',
  'Yes, I trust this repository and my home folder',
  'Yes, I trust this repository',
  'Yes, I trust this folder',
  'Yes, trust every listed worktree',
];
const NO = [
  'No, exit',
  'No, continue without these permissions',
  'No, continue without its permissions',
  "No, continue without this folder's plugins and agent hooks",
  'No, continue without trusting the repository',
];
// The reworded dialog's first line, which says what a Yes covers.
const FOLDER_QUESTION = 'Trust this folder?';
const QUESTIONS = [FOLDER_QUESTION, 'Trust this repository?', 'Trust this repository and your home folder?'];
// The row under a repository's path in a worktree, and under the home
// folder's repository, naming the session's own folder.
const OPENED_FROM = 'Opened from ';

// A row without the frame's glyphs around it.
function unframed(row: string): string {
  return row.replace(/^[│╭╮╰╯─\s]+/, '').replace(/[│╭╮╰╯─\s]+$/, '');
}

// The option's words, the pointer taken off.
function optionText(row: string): string {
  return unframed(row).replace(/^❯\s*/, '');
}

const squash = (text: string): string => text.replace(/\s+/g, '');

// A line of the dialog as drawn: its first and last row, and its rows'
// texts joined by single spaces.
interface Run {
  start: number;
  end: number;
  text: string;
}

// M9 fix 1239: one line of a dialog read across the rows a narrow pane wrapped it onto.
// From row `at` (its text from `first`, which takes off the pointer or the
// digit; every row under it through `unframed`) rows below `stop` are added
// one at a time while their words, whitespace dropped, are still a start of
// `want` (once as long, start with it). Ink wraps with wrap-ansi's
// `trim: false`, so a space falling just past a full row is drawn on a row
// of its own, which reads blank: one blank row is stepped over inside a
// line (Claude Code 2.1.346 at 8 columns drew
// `Yes, I trust this folder` as `Yes,`, `I t`, `rust`, a blank, `this`,
// `fol`, `der`). `whole` returns the run the moment its words equal `want`'s;
// `start` returns it when it stops (a blank row, `stop` or the screen's end)
// with its words starting with `want`'s.
function wrappedRun(rows: readonly string[], at: number, want: string, mode: 'whole' | 'start', first: (row: string) => string = unframed, stop = rows.length): Run | null {
  const goal = squash(want);
  const parts: string[] = [];
  let got = '';
  let end = at;
  const last = Math.min(rows.length, stop);
  for (let i = at; i < last; i++) {
    const text = i === at ? first(rows[i]!) : unframed(rows[i]!);
    if (text === '') {
      // A blank row ends the run, unless it is one lone wrapped space
      // followed by a row that goes on with it: in a line still short of
      // `want`, or, past it, in a run `stop` bounds (a Yes drawn above its
      // No, whose model name can wrap too).
      const inside = got.length < goal.length || (mode === 'start' && stop < rows.length);
      if (i === at || !inside || i + 1 >= last || unframed(rows[i + 1]!) === '') break;
      continue;
    }
    parts.push(text);
    got += squash(text);
    end = i;
    if (got.length < goal.length ? !goal.startsWith(got) : !got.startsWith(goal)) return null;
    if (mode === 'whole' && got === goal) return { start: at, end, text: parts.join(' ') };
    if (mode === 'whole' && got.length > goal.length) return null;
  }
  if (mode === 'start' && parts.length > 0 && got.startsWith(goal)) return { start: at, end, text: parts.join(' ') };
  return null;
}

// The other option facing `other`, its nearer edge at most three rows from
// `other`'s (the tolerance the one-row read had): first above, its run
// kept from running into `other` by `stop`, then below.
function besideRun(rows: readonly string[], other: Run, find: (at: number, stop: number) => Run | null): Run | null {
  for (let at = other.start - 1; at >= 0; at--) {
    const run = find(at, other.start);
    if (run !== null && other.start - run.end <= 3) return run;
  }
  for (let at = other.end + 1; at <= Math.min(rows.length - 1, other.end + 3); at++) {
    const run = find(at, rows.length);
    if (run !== null) return run;
  }
  return null;
}

const HEADING = 'Accessing workspace:';

// M9 fix 1280: a path as compared, so one drawn with forward slashes, in
// another case or wrapped over rows still equals the session's folder.
const samePath = (text: string): string => squash(text).replaceAll('/', '\\').toLowerCase();

// The last row of the run from `at` that spells `want` as a path, else null.
function pathRun(rows: readonly string[], at: number, stop: number, want: string): number | null {
  const goal = samePath(want);
  let got = '';
  for (let i = at; i < stop; i++) {
    got += samePath(unframed(rows[i]!));
    if (got === goal) return i;
    if (!goal.startsWith(got)) return null;
  }
  return null;
}

// The folder, then each of its parents, longest first: a repository question
// names the repository's root, which is one of them unless the folder is a
// worktree.
function withParents(folder: string): string[] {
  const out = [folder];
  for (let at = folder.length - 1; at > 0; at--) if (/[\\/]/.test(folder[at]!)) out.push(folder.slice(0, at));
  return out;
}

// M9 fix 1280: the folder the reworded dialog names, and the last row of it.
// It is matched against the session's folder first, which joins a wrapped
// path and gives it in the session's spelling. A path too long for its row
// is drawn with a gutter (` │ `) on every row, so a match whose next row
// still carries it is only the start of a longer path, a parent of the
// session's folder, and would name the wrong one. With no match, a path
// without the gutter is whole and is taken as drawn, and one with it stays
// in the text, where all of its rows can be read.
function readPath(rows: readonly string[], at: number, stop: number, question: string, folder: string | undefined): { path: string; end: number } | null {
  if (folder !== undefined) {
    for (const dir of question === FOLDER_QUESTION ? [folder] : withParents(folder)) {
      const end = pathRun(rows, at, stop, dir);
      if (end === null) continue;
      const under = end + 1 < stop ? rows[end + 1]! : '';
      if (under.trimStart().startsWith('│') && !unframed(under).startsWith(OPENED_FROM)) continue;
      return { path: dir, end };
    }
  }
  const row = rows[at]!;
  if (row.trimStart().startsWith('│')) return null;
  const text = unframed(row);
  // At a few columns the path's middle is cut out (`C:\…in` at 8); a folder
  // question is always about the session's own folder.
  return { path: question === FOLDER_QUESTION && folder !== undefined && text.includes('…') ? folder : text, end: at };
}

// M9 fix 1280: the reworded dialog from under its question to its options.
// The path that was read is its own field and out of the lines, so the text
// under it is never joined to it. `Opened from <folder>` is put back whole
// with a blank after it, since a short pane draws none before the sentence
// that follows.
function underQuestion(rows: readonly string[], from: number, stop: number, question: string, folder: string | undefined): Omit<TrustDialog, 'options'> {
  const lines: string[] = [];
  let at = from;
  while (at < stop && unframed(rows[at]!) === '') at++;
  const read = at < stop ? readPath(rows, at, stop, question, folder) : null;
  if (read !== null) {
    at = read.end + 1;
    if (folder !== undefined && at < stop) {
      const end = pathRun(rows, at, stop, OPENED_FROM + folder);
      if (end !== null) {
        lines.push(OPENED_FROM + folder, '');
        at = end + 1;
      }
    }
  }
  for (let i = at; i < stop; i++) {
    const text = unframed(rows[i]!);
    if (text === '' && (lines.length === 0 || lines[lines.length - 1] === '')) continue;
    lines.push(text);
  }
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return { lines, pathDropped: read !== null, question, path: read?.path ?? null };
}

// `folder` is the session's own folder, which the path is matched against
// (M9 fix 1280); a caller that only asks whether the dialog is up passes none.
export function trustDialog(rows: readonly string[], folder?: string): TrustDialog | null {
  let yes: Run | null = null;
  let yesLabel = YES[0]!;
  for (let i = rows.length - 1; i >= 0 && yes === null; i--) {
    for (const label of YES) {
      yes = wrappedRun(rows, i, label, 'whole', optionText);
      if (yes !== null) {
        yesLabel = label;
        break;
      }
    }
  }
  if (yes === null) return null;
  const y = yes;
  let noLabel = NO[0]!;
  const no = besideRun(rows, y, (at, stop) => {
    for (const label of NO) {
      const run = wrappedRun(rows, at, label, 'whole', optionText, stop);
      if (run !== null) {
        noLabel = label;
        return run;
      }
    }
    return null;
  });
  if (no === null) return null;
  // The labels are the constants, never the joined rows, since a word the
  // TUI broke inside reads with a space in it; the pointer sits on an
  // option's first row.
  const order = no.start < y.start ? [no, y] : [y, no];
  const options = order.map((run) => ({ label: run === y ? yesLabel : noLabel, pick: (run === y ? 'yes' : 'no') as 'yes' | 'no', pointer: unframed(rows[run.start]!).startsWith('❯') }));
  const first = order[0]!.start;
  let start = -1;
  // The heading's last row: the path is read from under it.
  let heading = -1;
  for (let i = first - 1; i >= 0; i--) {
    if (rows[i]!.includes('Accessing workspace')) {
      start = i;
      heading = i;
      break;
    }
    const run = wrappedRun(rows, i, HEADING, 'whole');
    if (run !== null) {
      start = i;
      heading = run.end;
      break;
    }
    // The reworded dialog (M9 fix 1280), read apart from the older one.
    for (const q of QUESTIONS) {
      const asked = wrappedRun(rows, i, q, 'whole');
      if (asked !== null) return { ...underQuestion(rows, asked.end + 1, first, q, folder), options };
    }
  }
  if (start < 0) {
    // No heading: the rows above the options up to the frame's top or a
    // rule, whichever comes first.
    start = first;
    for (let i = first - 1; i >= 0; i--) {
      const row = rows[i]!;
      if (/^\s*[╭─]/.test(row) && unframed(row) === '') break;
      start = i;
    }
  }
  const lines: string[] = [];
  // Under the heading, the first run of rows after its blanks is the
  // folder's path, one row or several where the TUI wrapped a long one;
  // the cards draw the session's own folder there instead (M9 fix 847).
  let path: 'before' | 'in' | 'past' = heading < 0 ? 'past' : 'before';
  let pathDropped = false;
  for (let i = start; i < first; i++) {
    // A heading wrapped onto several rows is one line, so the cards read it
    // whole, a word broken inside included (M9 fix 1239).
    if (heading > start && i <= heading) {
      if (i === start) lines.push(HEADING);
      continue;
    }
    const text = unframed(rows[i]!);
    if (i > heading && path !== 'past') {
      if (text !== '') {
        path = 'in';
        pathDropped = true;
        continue;
      }
      if (path === 'in') path = 'past';
    }
    if (text === '' && (lines.length === 0 || lines[lines.length - 1] === '')) continue;
    lines.push(text);
  }
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return { lines, options, pathDropped, question: null, path: null };
}

// M9 fix 881: the dialog's text as paragraphs, each run of rows the TUI
// wrapped at its own width joined back into one line, so a card rewraps it
// at its own. A word the TUI broke inside, longer than the row, would read
// with a space in it. M9 fix 1248: Ink wraps with trim off, so on a narrow
// pane the space after a row filled exactly is drawn on a row of its own,
// which reads blank; a blank line after a line exactly as wide as the
// widest, with text on both sides, is that space and the paragraph goes
// on. The heading is put back whole, never a row, so it is left out of the
// widest and never joins. A paragraph whose last row is exactly full joins
// the next one, since no trailing space is drawn after its last word; that
// is the shape left. A line starting `Opened from ` is put back whole too,
// and is treated as the heading is (M9 fix 1280).
const putBackWhole = (line: string): boolean => line === HEADING || line.startsWith(OPENED_FROM);
export function trustParagraphs(lines: readonly string[]): string[] {
  const widest = Math.max(0, ...lines.filter((l) => !putBackWhole(l)).map((l) => l.length));
  const out: string[] = [];
  let run: string[] = [];
  const close = () => {
    if (run.length === 0) return;
    if (out.length > 0) out.push('');
    out.push(run.join(' '));
    run = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line !== '') {
      run.push(line);
      continue;
    }
    const before = i > 0 ? lines[i - 1]! : '';
    const after = i + 1 < lines.length ? lines[i + 1]! : '';
    const wrappedSpace = before !== '' && !putBackWhole(before) && before.length === widest && after !== '';
    if (!wrappedSpace) close();
  }
  close();
  return out;
}

// M9 fix 976: Claude Code's confirmation before a switch of effort level or model that would re-read a cached conversation, read off a resting session's screen; no hook fires while it is up.
export interface SwitchDialog {
  title: 'Change effort level?' | 'Switch model?';
  options: { label: string; pick: 'yes' | 'no'; key: string | null; pointer: boolean }[];
}

const SWITCH_TITLES = ['Change effort level?', 'Switch model?'] as const;
const SWITCH_NO = 'No, go back';
const SWITCH_YES = 'Yes, switch to ';

// A row as a switch option: its words, the digit it is answered by (null
// on the shape drawn without digits) and whether it holds the pointer
// (`❯`, or `>` as the verify stubs draw it).
function switchOption(row: string): { text: string; key: string | null; pointer: boolean } {
  let text = unframed(row);
  const pointer = /^[❯>]/.test(text);
  if (pointer) text = text.slice(1).trimStart();
  const digit = /^(\d)\.\s+/.exec(text);
  if (digit !== null) text = text.slice(digit[0].length);
  return { text, key: digit === null ? null : digit[1]!, pointer };
}

export function switchDialog(rows: readonly string[]): SwitchDialog | null {
  return switchDialogSpan(rows)?.dialog ?? null;
}

// M9 fix 1246: switchDialog's read with where it lies: `title` the row the
// title starts on, `end` the last row of the last option, so a reader of
// the mid-turn shape can check what lies over and under the dialog.
export function switchDialogSpan(rows: readonly string[]): { dialog: SwitchDialog; title: number; end: number } | null {
  // M9 fix 1239: each option, and the title, read across the rows a narrow
  // pane wrapped it onto (wrappedRun).
  const words = (row: string) => switchOption(row).text;
  let no: Run | null = null;
  for (let i = rows.length - 1; i >= 0 && no === null; i--) no = wrappedRun(rows, i, SWITCH_NO, 'whole', words);
  if (no === null) return null;
  const n = no;
  const yes = besideRun(rows, n, (at, stop) => wrappedRun(rows, at, SWITCH_YES, 'start', words, stop));
  if (yes === null) return null;
  const top = yes.start < n.start ? yes : n;
  const bottom = top === yes ? n : yes;
  // The title, upward from the options to the rule over the dialog, two
  // blank rows in a row or the screen's top. A count of blank rows cannot
  // bound it, since a narrow pane wraps the paragraph with a lone space on
  // a row of its own here and there, and no row window can, since the
  // paragraph runs to dozens of rows at a few columns.
  let title: SwitchDialog['title'] | null = null;
  let titleRow = -1;
  for (let i = top.start - 1; i >= 0 && title === null; i--) {
    const text = unframed(rows[i]!);
    if (text === '' && rows[i]!.includes('─')) break;
    if (text === '' && i + 1 < top.start && unframed(rows[i + 1]!) === '') break;
    title = SWITCH_TITLES.find((t) => wrappedRun(rows, i, t, 'whole') !== null) ?? null;
    if (title !== null) titleRow = i;
  }
  if (title === null) return null;
  // The dialog takes the prompt box's place, so a prompt box under the
  // options is a reply quoting them, not the dialog.
  for (let i = bottom.end + 1; i < rows.length; i++) {
    if (/^[❯>](\s|$)/.test(unframed(rows[i]!))) return null;
  }
  // No's label is the constant; Yes's names a model or a level, so it is
  // the joined rows (a word broken inside reads with a space in it).
  const options = [top, bottom].map((run) => {
    const o = switchOption(rows[run.start]!);
    return { label: run === n ? SWITCH_NO : run.text, pick: (run === yes ? 'yes' : 'no') as 'yes' | 'no', key: o.key, pointer: o.pointer };
  });
  return { dialog: { title, options }, title: titleRow, end: bottom.end };
}

// The row of Claude Code's prompt box: the last row starting with ❯ (after
// its indent) whose row above starts with a rule (─), else -1. The
// renderer's promptRowAt falls back to a bare ❯ row, which the read below
// refuses anyway, so this is the same answer for it.
function promptBoxRow(rows: readonly string[]): number {
  for (let i = rows.length - 1; i >= 1; i--) if (rows[i]!.trimStart().startsWith('❯') && rows[i - 1]!.trimStart().startsWith('─')) return i;
  return -1;
}

// M9 fix 1237: Claude Code's "Switch model?" or "Change effort level?"
// confirmation on the screen, at rest or mid-turn. At rest the dialog takes
// the prompt box's place and switchDialog reads it as it is. Mid-turn
// (2.1.340) it is drawn above an empty prompt box, which switchDialog's
// guard takes for a reply quoting the options, so the rows over the prompt
// box's top rule are read on their own, and two checks tell the dialog from
// a quote: a rule sits over its title, and the dialog ends at its last
// option, so everything between that and the prompt box's rule must be
// blank or the footer (M9 fix 1246, which reads the footer without its case
// or whitespace, so one a narrow pane wrapped over several rows reads too).
// Read by the renderer's picks and card, and by the daemon to mark a
// working Claude as asking (M9 fix 1247).
// Claude Code's footer under the switch options, case and whitespace
// dropped: 2.1.340 drew `Enter to confirm · Esc to cancel`, 2.1.346
// `enter to confirm · esc to cancel`.
export const SWITCH_FOOTER = 'entertoconfirm·esctocancel';
export function liveSwitchDialog(rows: readonly string[]): SwitchDialog | null {
  const rest = switchDialog(rows);
  if (rest !== null) return rest;
  const y = promptBoxRow(rows);
  if (y < 1) return null;
  const above = rows.slice(0, y - 1);
  const span = switchDialogSpan(above);
  if (span === null) return null;
  const under = above.slice(span.end + 1).map((r) => r.replace(/\s+/g, '').toLowerCase()).join('');
  if (under !== '' && under !== SWITCH_FOOTER) return null;
  for (let j = span.title - 1; j >= 0; j--) {
    if (above[j]!.trim() === '') continue;
    return above[j]!.trimStart().startsWith('─') ? span.dialog : null;
  }
  return null;
}

// The keys that move the pointer to the picked option and confirm it; null
// when no option holds the pointer, since then a key could land anywhere.
// The switch dialog (M9 fix 976) is answered the same way.
export function trustKeys(dialog: { options: readonly { pick: 'yes' | 'no'; pointer: boolean }[] }, pick: 'yes' | 'no'): string | null {
  const from = dialog.options.findIndex((o) => o.pointer);
  const to = dialog.options.findIndex((o) => o.pick === pick);
  if (from < 0 || to < 0) return null;
  const step = to > from ? '\x1b[B' : '\x1b[A';
  return step.repeat(Math.abs(to - from)) + '\r';
}
