import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveSwitchDialog, switchDialog, switchDialogSpan, trustDialog, trustKeys, trustParagraphs } from './trust-dialog.ts';

// The trust dialog as Claude Code 2.1.302 drew it for a fresh folder under
// %TEMP%, read off the daemon's screen at 120 x 30 (M9 fix 808's capture),
// the folder's stamp shortened and the user's name replaced (the public
// export refuses a home path in the tree).
const RULE = '─'.repeat(120);
// M9 fix 881: CAPTURED's text as the cards draw it, a paragraph a line
// (hoisted for fix 1248's widths).
const PARAGRAPHS = [
  'Accessing workspace:',
  '',
  "Quick safety check: Is this a project you created or one you trust? (Like your own code, a well-known open source project, or work from your team). If not, take a moment to review what's in this folder first.",
  '',
  "Claude Code'll be able to read, edit, and execute files here.",
  '',
  'Security guide',
];
const CAPTURED = [
  '',
  RULE,
  ' Accessing workspace:',
  '',
  ' C:\\Users\\someone\\AppData\\Local\\Temp\\emerald-verify\\trust-1792',
  '',
  " Quick safety check: Is this a project you created or one you trust? (Like your own code, a well-known open source",
  " project, or work from your team). If not, take a moment to review what's in this folder first.",
  '',
  " Claude Code'll be able to read, edit, and execute files here.",
  '',
  ' Security guide',
  '',
  ' ❯ No, exit',
  '   Yes, I trust this folder',
  '',
  ' Enter to confirm · Esc to cancel',
];

test('trustDialog reads the captured dialog: two options in drawn order, the pointer on No, the text from Accessing workspace (M9 fix 808)', () => {
  const d = trustDialog(CAPTURED);
  assert.ok(d);
  assert.deepEqual(d.options, [
    { label: 'No, exit', pick: 'no', pointer: true },
    { label: 'Yes, I trust this folder', pick: 'yes', pointer: false },
  ]);
  assert.equal(d.lines[0], 'Accessing workspace:');
  assert.equal(d.lines[d.lines.length - 1], 'Security guide');
  assert.ok(!d.lines.includes(RULE));
  // Blank runs collapse to one, and none ends the text.
  assert.ok(d.lines.every((l, i) => l !== '' || d.lines[i - 1] !== ''));
  // M9 fix 847: the path is left out, the cards drawing the session's own.
  assert.equal(d.pathDropped, true);
  assert.ok(!d.lines.some((l) => l.includes('trust-1792')), 'the path rows are left out');
});

// M9 fix 881: CAPTURED with each text row rewrapped at 60 columns, as a
// narrower terminal draws it.
const CAPTURED_60 = [
  '',
  RULE,
  ' Accessing workspace:',
  '',
  ' C:\\Users\\someone\\AppData\\Local\\Temp\\emerald-verify\\trust-1792',
  '',
  ' Quick safety check: Is this a project you created or one',
  ' you trust? (Like your own code, a well-known open source',
  ' project, or work from your team). If not, take a moment to',
  " review what's in this folder first.",
  '',
  " Claude Code'll be able to read, edit, and execute files",
  ' here.',
  '',
  ' Security guide',
  '',
  ' ❯ No, exit',
  '   Yes, I trust this folder',
  '',
  ' Enter to confirm · Esc to cancel',
];

test('trustParagraphs joins each run of wrapped rows into one line, whatever width the TUI drew (M9 fix 881)', () => {
  const paragraphs = PARAGRAPHS;
  assert.deepEqual(trustParagraphs(trustDialog(CAPTURED)!.lines), paragraphs);
  assert.notDeepEqual(trustDialog(CAPTURED_60)!.lines, trustDialog(CAPTURED)!.lines);
  assert.deepEqual(trustParagraphs(trustDialog(CAPTURED_60)!.lines), paragraphs);
  // M9 fix 1248: a blank after a line as wide as the widest is a wrapped
  // space, so the line before the blank here is the shorter one.
  assert.deepEqual(trustParagraphs(['a longer row', 'b', '', 'c']), ['a longer row b', '', 'c']);
  assert.deepEqual(trustParagraphs(['Accessing workspace:']), ['Accessing workspace:']);
});

test('trustDialog leaves out a path the TUI wrapped onto two rows (M9 fix 847)', () => {
  const wrapped = CAPTURED.flatMap((r) => (r.includes('trust-1792') ? [' C:\\Users\\someone\\AppData\\Local\\Temp\\emerald-verify\\', ' trust-1792'] : [r]));
  const d = trustDialog(wrapped);
  assert.ok(d);
  assert.deepEqual(d.lines, trustDialog(CAPTURED)!.lines);
  assert.equal(d.pathDropped, true);
});

test('trustDialog follows the pointer when it moves to Yes', () => {
  const moved = CAPTURED.map((r) => (r === ' ❯ No, exit' ? '   No, exit' : r === '   Yes, I trust this folder' ? ' ❯ Yes, I trust this folder' : r));
  const d = trustDialog(moved);
  assert.ok(d);
  assert.deepEqual(d.options.map((o) => o.pointer), [false, true]);
});

test('trustKeys moves from the pointer to the pick and confirms', () => {
  const d = trustDialog(CAPTURED)!;
  assert.equal(trustKeys(d, 'no'), '\r');
  assert.equal(trustKeys(d, 'yes'), '\x1b[B\r');
  const onYes = { ...d, options: d.options.map((o) => ({ ...o, pointer: o.pick === 'yes' })) };
  assert.equal(trustKeys(onYes, 'yes'), '\r');
  assert.equal(trustKeys(onYes, 'no'), '\x1b[A\r');
  const none = { ...d, options: d.options.map((o) => ({ ...o, pointer: false })) };
  assert.equal(trustKeys(none, 'yes'), null);
});

test('trustDialog reads the form for a folder whose settings pre-approve tools, framed', () => {
  const rows = [
    '╭──────────────────────────────────────────╮',
    '│ Accessing workspace:                     │',
    '│                                          │',
    '│ C:\\code\\project                          │',
    '│                                          │',
    '│ ❯ No, continue without these permissions │',
    '│   Yes, I trust this folder               │',
    '╰──────────────────────────────────────────╯',
  ];
  const d = trustDialog(rows);
  assert.ok(d);
  assert.deepEqual(d.options.map((o) => o.label), ['No, continue without these permissions', 'Yes, I trust this folder']);
  assert.deepEqual(d.lines, ['Accessing workspace:']);
  assert.equal(d.pathDropped, true);
});

// M9 fix 1239: the trust dialog as Claude Code 2.1.346 drew it at 8 x 42, a
// real Claude spawned on no pane under a private home and its screen read
// over the pipe (scratch driver emerald-wt/trust-narrow-capture1239.mjs; the
// same 41 rows on four reads over 7 s). Every line wraps; the heading and
// the folder's path had scrolled off. The blank rows inside a line (`rust`,
// blank, `this`) are Ink's wrap with trim off drawing the space after a full
// row on a row of its own.
const CAPTURED_8 = [
  ' moment', ' to', ' review', '', " what's", ' in', ' this', ' folder', '', ' first.',
  ' Claude', " Code'", ' ll be', ' able', ' to', ' read,', ' edit,', ' and ex', ' ecute', ' files', ' here.',
  ' Securi', ' ty', ' guide', '',
  ' ❯ No,', '   exit', '   Yes,', '   I t', '   rust', '', '   this', '   fol', '   der', '',
  ' enter', ' to con', ' firm ·', ' esc', ' to', ' cancel',
];

test('trustDialog reads the dialog a narrow pane wrapped, its options joined across rows (M9 fix 1239)', () => {
  assert.ok(CAPTURED_8.every((r) => r.length <= 8));
  const d = trustDialog(CAPTURED_8);
  assert.ok(d);
  assert.deepEqual(d.options, [
    { label: 'No, exit', pick: 'no', pointer: true },
    { label: 'Yes, I trust this folder', pick: 'yes', pointer: false },
  ]);
  assert.equal(trustKeys(d, 'yes'), '\x1b[B\r');
  assert.equal(trustKeys(d, 'no'), '\r');
  // No heading on the screen: the text is every row above the options.
  assert.equal(d.pathDropped, false);
  assert.equal(d.lines[0], 'moment');
  assert.equal(d.lines[d.lines.length - 1], 'guide');
  assert.equal(switchDialog(CAPTURED_8), null);
});

// Ink's wrap as a narrow pane draws it (wrap-ansi, hard and trim off): words
// greedy, a word longer than the row broken hard, and the space after a row
// filled exactly put on a row of its own, which the screen reads blank.
function inkWrap(text: string, width: number): string[] {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(' ')) {
    if (row !== '' && row.length + 1 + word.length <= width) {
      row += ' ' + word;
      continue;
    }
    if (row !== '') {
      rows.push(row);
      if (row.length === width) rows.push('');
    }
    let rest = word;
    while (rest.length > width) {
      rows.push(rest.slice(0, width));
      rest = rest.slice(width);
    }
    row = rest;
  }
  if (row !== '') rows.push(row);
  return rows;
}
const text8 = (text: string) => inkWrap(text, 6).map((r) => (r === '' ? '' : ' ' + r));

test('trustParagraphs joins a wrapped space and keeps the paragraphs at every width from 20 to 61 (M9 fix 1248)', () => {
  // The real 8-column capture drew no blank row between its paragraphs, so
  // one paragraph is what the screen holds (three before, a sentence cut).
  assert.deepEqual(trustParagraphs(trustDialog(CAPTURED_8)!.lines), [
    "moment to review what's in this folder first. Claude Code' ll be able to read, edit, and ex ecute files here. Securi ty guide",
  ]);
  const path = 'C:\\Users\\someone\\AppData\\Local\\Temp\\emerald-verify\\trust-1792';
  for (let w = 20; w <= 61; w++) {
    const wrap = (t: string) => inkWrap(t, w - 1).map((r) => (r === '' ? '' : ' ' + r));
    const rows = [
      '',
      '─'.repeat(w),
      ...wrap('Accessing workspace:'),
      '',
      ...wrap(path),
      '',
      ...wrap(PARAGRAPHS[2]!),
      '',
      ...wrap(PARAGRAPHS[4]!),
      '',
      ...wrap('Security guide'),
      '',
      ' ❯ No, exit',
      '   Yes, I trust this folder',
      '',
      ...wrap('Enter to confirm · Esc to cancel'),
    ];
    const d = trustDialog(rows);
    assert.ok(d, `a dialog at ${w}`);
    assert.deepEqual(trustParagraphs(d.lines), PARAGRAPHS, `the paragraphs at ${w}`);
  }
});
// An option at 8 columns: `lead` on its first row, its words in what is
// left, continuation rows under the words or, with `flush`, at the margin.
const option8 = (text: string, lead: string, flush = false) =>
  inkWrap(text, 8 - lead.length).map((r, i) => (r === '' ? '' : (i === 0 ? lead : flush ? ' ' : ' '.repeat(lead.length)) + r));

// CAPTURED rewrapped by hand at 8 columns, the heading and path included.
const narrowTrust = (flush: boolean) => [
  '',
  '─'.repeat(8),
  ...text8('Accessing workspace:'),
  '',
  ...text8('C:\\Users\\someone\\AppData\\Local\\Temp\\emerald-verify\\trust-1792'),
  '',
  ...text8('Quick safety check: Is this a project you created or one you trust?'),
  '',
  ...text8('Security guide'),
  '',
  ...option8('No, exit', ' ❯ ', flush),
  ...option8('Yes, I trust this folder', '   ', flush),
  '',
  ...text8('Enter to confirm · Esc to cancel'),
];

test('trustDialog joins option rows drawn at the margin or under the words, and is null when the words stop matching (M9 fix 1239)', () => {
  for (const flush of [false, true]) {
    const rows = narrowTrust(flush);
    assert.ok(rows.every((r) => r.length <= 8), JSON.stringify(rows));
    const d = trustDialog(rows);
    assert.ok(d, `flush ${flush}`);
    assert.deepEqual(d.options, [
      { label: 'No, exit', pick: 'no', pointer: true },
      { label: 'Yes, I trust this folder', pick: 'yes', pointer: false },
    ]);
    assert.equal(trustKeys(d, 'yes'), '\x1b[B\r');
    // The heading broken inside its words is one line; the path under it is
    // left out (M9 fix 847).
    assert.equal(d.pathDropped, true);
    assert.equal(trustParagraphs(d.lines)[0], 'Accessing workspace:');
    assert.ok(!d.lines.some((l) => l.includes('1792') || l.includes('trust-')), JSON.stringify(d.lines));
    assert.equal(d.lines[d.lines.length - 1], 'guide');
  }
  const rows = narrowTrust(false);
  const word = rows.indexOf('   trust');
  assert.ok(word > 0, JSON.stringify(rows));
  assert.equal(trustDialog(rows.map((r, i) => (i === word ? '   trusted' : r))), null);
  // A wrapped Yes with no No within three rows of it.
  assert.equal(trustDialog([...option8('No, exit', ' ❯ '), '', '', '', '', ...option8('Yes, I trust this folder', '   ')]), null);
  assert.equal(trustDialog(option8('Yes, I trust this folder', '   ')), null);
});

test('trustDialog with no heading takes the rows under the rule', () => {
  const rows = ['old output', RULE, ' Is this folder yours?', '', ' ❯ No, exit', '   Yes, I trust this folder'];
  assert.deepEqual(trustDialog(rows)?.lines, ['Is this folder yours?']);
  assert.equal(trustDialog(rows)?.pathDropped, false);
});

test('trustDialog is null for a numbered permission dialog and for the old numbered trust list', () => {
  const permission = [
    '╭──────────────────────────────────────────────╮',
    '│ Edit file                                    │',
    '│ Do you want to make this edit to session.ts? │',
    '│ ❯ 1. Yes                                     │',
    '│   2. Yes, allow all edits during this session │',
    '│   3. No, and tell Claude what to do differently │',
    '╰──────────────────────────────────────────────╯',
  ];
  assert.equal(trustDialog(permission), null);
  assert.equal(trustDialog(['1. Old', '2. Older', '', 'Trust this folder?', '❯ 1. Yes, proceed', '  2. No, exit']), null);
  assert.equal(trustDialog([]), null);
  // Yes alone, or No too far from it, is no dialog.
  assert.equal(trustDialog(['   Yes, I trust this folder']), null);
  assert.equal(trustDialog([' ❯ No, exit', '', '', '', '', '   Yes, I trust this folder']), null);
});

// M9 fix 976: Claude Code 2.1.310's switch confirmation as its bundle draws
// it (component bfe over the shared confirm dr): the confirm row first,
// digits unless overDraft hides them. A capture on a real Claude showed no
// dialog (the typed /effort took the level at once), so the rows are the
// bundle's strings.
const EFFORT_ROWS = [
  'old output',
  RULE,
  ' Change effort level?',
  ' Your next response will be slower and use more tokens',
  '',
  ' This conversation is cached for the current effort level. Switching to high means the full history gets re-read on your next message.',
  '',
  ' ❯ 1. Yes, switch to high',
  '   2. No, go back',
  '',
  ' Enter to confirm · Esc to cancel',
];
const MODEL_ROWS = [
  RULE,
  ' Switch model?',
  ' Your next response will be slower and use more tokens',
  '',
  ' This conversation is cached for the current model. Switching to Opus 5.5 means the full history gets re-read on your next message.',
  '',
  '   Yes, switch to Opus 5.5',
  ' ❯ No, go back',
];

test('switchDialog reads the numbered effort dialog: title, both options in order, their digits, the pointer on Yes (M9 fix 976)', () => {
  assert.deepEqual(switchDialog(EFFORT_ROWS), {
    title: 'Change effort level?',
    options: [
      { label: 'Yes, switch to high', pick: 'yes', key: '1', pointer: true },
      { label: 'No, go back', pick: 'no', key: '2', pointer: false },
    ],
  });
});

test('switchDialog reads the digitless model dialog with the pointer on No, and trustKeys answers it', () => {
  const d = switchDialog(MODEL_ROWS);
  assert.deepEqual(d, {
    title: 'Switch model?',
    options: [
      { label: 'Yes, switch to Opus 5.5', pick: 'yes', key: null, pointer: false },
      { label: 'No, go back', pick: 'no', key: null, pointer: true },
    ],
  });
  assert.equal(trustKeys(d!, 'yes'), '\x1b[A\r');
  assert.equal(trustKeys(d!, 'no'), '\r');
  // The stubs draw the pointer as >.
  assert.equal(switchDialog(['Switch model?', '  Yes, switch to Opus 5.5', '> No, go back'])?.options[1]?.pointer, true);
});

test('switchDialog is null under a prompt box, for the trust dialog, and without its title', () => {
  // A reply quoting the rows, with the prompt box under them.
  assert.equal(switchDialog([...EFFORT_ROWS, RULE, '❯ ', RULE]), null);
  assert.equal(switchDialog(CAPTURED), null);
  assert.equal(switchDialog(EFFORT_ROWS.filter((r) => r !== ' Change effort level?')), null);
  assert.equal(switchDialog([' Change effort level?', '   2. No, go back']), null);
  assert.equal(switchDialog([]), null);
});

test('switchDialog reads a dialog a narrow pane wrapped: its title and both options joined across rows (M9 fix 1239)', () => {
  // MODEL_ROWS at 8 columns (no capture of the switch dialog exists; fix
  // 976's rows are the bundle's strings): the paragraph runs past the old
  // twelve-row window and a lone wrapped space falls inside the title.
  const model = [
    '─'.repeat(8),
    ...text8('Switch model?'),
    ...text8('Your next response will be slower and use more tokens'),
    '',
    ...text8('This conversation is cached for the current model. Switching to Opus 5.5 means the full history gets re-read on your next message.'),
    '',
    ...option8('Yes, switch to Opus 5.5', '   '),
    ...option8('No, go back', ' ❯ '),
  ];
  assert.ok(model.every((r) => r.length <= 8), JSON.stringify(model));
  assert.ok(model.indexOf(' model?') - model.indexOf(' Switch') > 1, 'a lone wrapped space inside the title');
  const d = switchDialog(model);
  assert.ok(d);
  assert.equal(d.title, 'Switch model?');
  assert.deepEqual(d.options.map((o) => o.pick), ['yes', 'no']);
  assert.deepEqual(d.options.map((o) => o.pointer), [false, true]);
  assert.deepEqual(d.options.map((o) => o.key), [null, null]);
  assert.equal(d.options[1]!.label, 'No, go back');
  assert.ok(d.options[0]!.label.startsWith('Yes,'));
  assert.equal(d.options[0]!.label.replace(/\s+/g, ''), 'Yes,switchtoOpus5.5');
  assert.equal(trustKeys(d, 'yes'), '\x1b[A\r');
  // EFFORT_ROWS at 8 columns: the pointer and the digit take six, so the
  // words wrap at two, every longer word broken hard and a lone space after
  // nearly every row.
  const effort = [
    'old',
    '─'.repeat(8),
    ...text8('Change effort level?'),
    ...text8('Your next response will be slower and use more tokens'),
    '',
    ...text8('This conversation is cached for the current effort level. Switching to high means the full history gets re-read on your next message.'),
    '',
    ...option8('Yes, switch to high', ' ❯ 1. '),
    ...option8('No, go back', '   2. '),
    '',
    ...text8('Enter to confirm · Esc to cancel'),
  ];
  assert.ok(effort.every((r) => r.length <= 8), JSON.stringify(effort));
  const e = switchDialog(effort);
  assert.ok(e);
  assert.equal(e.title, 'Change effort level?');
  assert.deepEqual(e.options.map((o) => o.key), ['1', '2']);
  assert.deepEqual(e.options.map((o) => o.pointer), [true, false]);
  assert.equal(e.options[1]!.label, 'No, go back');
  assert.equal(e.options[0]!.label.replace(/\s+/g, ''), 'Yes,switchtohigh');
  // Under a prompt box it is a reply quoting the dialog, and without its
  // title no dialog.
  assert.equal(switchDialog([...effort, '─'.repeat(8), '❯ ', '─'.repeat(8)]), null);
  assert.equal(switchDialog(model.filter((r) => r !== ' Switch' && r !== ' model?')), null);
});

test('switchDialogSpan: the row the title starts on and the last option row, with the dialog switchDialog reads (M9 fix 1246)', () => {
  const effort = switchDialogSpan(EFFORT_ROWS);
  assert.ok(effort);
  assert.equal(effort.title, 2);
  assert.equal(effort.end, 8);
  assert.deepEqual(effort.dialog, switchDialog(EFFORT_ROWS));
  const model = switchDialogSpan(MODEL_ROWS);
  assert.ok(model);
  assert.equal(model.title, 1);
  assert.equal(model.end, 7);
  assert.deepEqual(model.dialog, switchDialog(MODEL_ROWS));
});

// M9 fix 1237: the switch dialog Claude Code 2.1.340 draws mid-turn, above
// an empty prompt box (rows 8 to 28 of line 12 of probe 1222's
// run1-model-first screens.jsonl); switchDialog alone reads it null. Moved
// here from the renderer's chat-model.test.ts with the read (M9 fix 1247).
const RULE_1237 = '─'.repeat(73);
const MID_TURN_1237 = [
  '● Bash(powershell -NoProfile -Command Start-Sleep 25)',
  '  ⎿  Waiting…',
  '',
  '✶ Embellishing… (running PreToolUse hooks… 1/2 · 5s · ↓ 91 tokens)',
  '',
  RULE_1237,
  '  Switch model?',
  '  Your next response will be slower and use more tokens',
  '',
  '  This conversation is cached for the current model. Switching to Haiku',
  '  5.5 means the full history gets re-read.',
  '',
  '  ❯ 1. Yes, switch to Haiku 5.5',
  '    2. No, go back',
  '',
  '  Enter to confirm · Esc to cancel',
  '',
  RULE_1237,
  '❯',
  RULE_1237,
  '  ⏵⏵ auto mode on                                    ◐ medium · /effort',
];

test('liveSwitchDialog: the mid-turn dialog above a prompt box and the one at rest, never a quote of it (M9 fix 1237)', () => {
  const RULE = RULE_1237;
  assert.deepEqual(liveSwitchDialog(MID_TURN_1237), {
    title: 'Switch model?',
    options: [
      { label: 'Yes, switch to Haiku 5.5', pick: 'yes', key: '1', pointer: true },
      { label: 'No, go back', pick: 'no', key: '2', pointer: false },
    ],
  });
  const rest = liveSwitchDialog([RULE, ' Switch model?', ' Your next response will be slower and use more tokens', '', '   Yes, switch to Opus 5.5', ' ❯ No, go back']);
  assert.equal(rest?.title, 'Switch model?');
  assert.equal(liveSwitchDialog(['● Here is the dialog:', '  Switch model?', '  Yes, switch to Opus 5.5', '  No, go back', '', '✻ Cooked for 3s', RULE, '❯ ', RULE]), null, 'a quote with a line under it');
  assert.equal(
    liveSwitchDialog(['● It reads', '', '  Switch model?', '  ❯ 1. Yes, switch to Opus 5.5', '    2. No, go back', '', '  Enter to confirm · Esc to cancel', '', RULE, '❯ ', RULE]),
    null,
    'a quote with no rule over its title',
  );
  assert.equal(liveSwitchDialog(['● done', RULE, '❯', RULE]), null);
});

// M9 fix 1246: Claude Code 2.1.346's real mid-turn screen (rows 13 to 32 of
// emerald-wt/ct-1229-realswitch-before.json), its footer lower case; the
// 2.1.351 one beside it (emerald-wt/ct-1245-realswitch), the same footer;
// and the dialog as Ink wraps it at 20 columns.
const REAL_2_1_346 = [
  '',
  '✶ Ionizing… (1s · ↓ 18 tokens · thinking)',
  '  ⎿  Tip: Use /voice for push-to-talk dictation',
  '',
  RULE_1237,
  '  Switch model?',
  '  Your next response will be slower and use more tokens',
  '',
  '  This conversation is cached for the current model. Switching to Opus',
  '  5.5 means the full history gets re-read.',
  '',
  '  ❯ 1. Yes, switch to Opus 5.5',
  '    2. No, go back',
  '',
  '  enter to confirm · esc to cancel',
  '',
  RULE_1237,
  '❯',
  RULE_1237,
  '  ⏸ manual mode on                                   ◐ medium · /effort',
];
const REAL_2_1_351 = [
  '',
  '✢ Razzmatazzing… (1s · ↓ 25 tokens · thinking)',
  '  ⎿  Tip: Use /voice for push-to-talk dictation',
  '',
  RULE_1237,
  '  Switch model?',
  '  Your next response will be slower and use more tokens',
  '',
  '  This conversation is cached for the current model. Switching to',
  '  Sonnet 5.5 means the full history gets re-read.',
  '',
  '  ❯ 1. Yes, switch to Sonnet 5.5',
  '    2. No, go back',
  '',
  '  enter to confirm · esc to cancel',
  '',
  RULE_1237,
  '❯',
  RULE_1237,
  '  ⏸ manual mode on',
];
const NARROW_20 = [
  '✶ Ionizing… (1s ·', '↓ 18 tokens ·', 'thinking)', '',
  '─'.repeat(20),
  '  Switch model?', '  Your next response', '', '  will be slower and', '', '  use more tokens', '',
  '  This conversation', '  is cached for the', '  current model.', '  Switching to Opus', '  5.5 means the full', '', '  history gets', '  re-read.', '',
  '  ❯ 1. Yes, switch', '       to Opus 5.5', '    2. No, go back', '',
  '  enter to confirm ·', '', '  esc to cancel', '',
  '─'.repeat(20), '❯', '─'.repeat(20),
  '  ⏸ manual mode on ◐', '', '  medium · /effort',
];
const OPUS_DIALOG = {
  title: 'Switch model?',
  options: [
    { label: 'Yes, switch to Opus 5.5', pick: 'yes', key: '1', pointer: true },
    { label: 'No, go back', pick: 'no', key: '2', pointer: false },
  ],
};

test('liveSwitchDialog: the lower-case footer of 2.1.346 and 2.1.351, and the dialog a 20-column pane wrapped, never a quote with a reply under it (M9 fix 1246)', () => {
  const RULE = RULE_1237;
  assert.deepEqual(liveSwitchDialog(REAL_2_1_346), OPUS_DIALOG);
  assert.deepEqual(liveSwitchDialog(REAL_2_1_351), {
    title: 'Switch model?',
    options: [
      { label: 'Yes, switch to Sonnet 5.5', pick: 'yes', key: '1', pointer: true },
      { label: 'No, go back', pick: 'no', key: '2', pointer: false },
    ],
  });
  assert.deepEqual(liveSwitchDialog(NARROW_20), OPUS_DIALOG);
  const footer = NARROW_20.indexOf('  enter to confirm ·');
  const capital = [...NARROW_20];
  capital[footer] = '  Enter to confirm ·';
  capital[footer + 2] = '  Esc to cancel';
  assert.deepEqual(liveSwitchDialog(capital), OPUS_DIALOG);
  assert.equal(
    liveSwitchDialog([RULE, '  Switch model?', '  ❯ 1. Yes, switch to Opus 5.5', '    2. No, go back', '', '  that was the dialog', '', RULE, '❯', RULE]),
    null,
    'a quote with a rule over it and a reply line under',
  );
});
