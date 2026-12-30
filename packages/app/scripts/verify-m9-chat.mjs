// M9 fixes 689 and 690 acceptance: a Claude session's chat face. Block
// `stub` (fix 689) plays Claude with a shell and a fixture transcript: the
// empty pane's `opens on` pair, the title's face button, the timeline
// drawn from the transcript and re-read as it grows, the box typing into
// the session, Stop while it works, the chord, a reload, the shade over
// the chat face, and a pane shown another session falling back to the
// terminal. Block `ask` (fix 690, needs stub) answers a permission from
// the chat view's card and opens and closes the fallback bar. Block
// `footer` (fix 713, needs stub) reads the footer's chips: the mode off
// the screen, the model and its effort, the agents, the diff. Block
// `views` (fix 714, needs stub) cycles Normal, Thinking and Verbose by
// Ctrl+O and the view chip's menu and opens a fold. Block `story`
// (fixes 797, 798 and 919 to 921, needs stub) reads a turn of progress
// lines and calls as update, fold, update, fold, reply under Claude
// Code's own sentences, the shell rows' descriptions over their commands,
// the command notes, a turn's length kept at its last work past the next
// prompt's bookkeeping, a compaction drawn as a note with its summary a
// closed fold (fix 920), and a bash run as one block in a turn of its own
// (fix 921), its head carrying its turn's time and length (fix 958). Block `beside` (fixes 863 and 864, needs paths)
// Ctrl+clicks a reply's web link and two pictures outside the folder, one
// in a code span and one bare in the text, each into a pane beside the
// chat's, and reads a plain click and a middle-click on the link still
// going to the browser.
// Block `real`
// (fix 690) starts a real Claude Code from the empty pane on the chat
// face and sends it one short turn, so this script costs one short real
// Claude turn and runs one at a time like verify:claude-resume; it needs
// hooks installed and trusts the repo the user trusts (no bypass flag).
// Block `fresh` (fix 722) starts a second real Claude on the chat face in
// a folder Claude Code has never used, made under the checkout for this
// run, and reads that its first turn is drawn although the transcript's
// folder did not exist when the view first read it; it removes that
// folder and the project folder Claude Code made for it afterwards.
// Block `more` (fix 723) starts a real Claude from the empty pane's More...
// dialog with Chat picked and checks the face and the args.
// Block `turns` (fixes 752 and 753) plays Claude with a shell over a
// long fixture: opening or closing a turn's fold keeps the reply under
// the calls in place with a short tint, and the fold dots wear their
// calls' tones. Block `queued` (fix 754, needs turns) reads a message
// queued while the stub works, shown and then absorbed into its turn;
// the real block takes two queued messages back with Edit. Block
// `mod-feed` (fix 769) posts a spinner word and four rows to the sink as
// the mod does and reads them drawn before the fixture has them, then
// once each from the fixture's own lines. Block `tail` (fix 770) opens a
// stub over a transcript past the 8 MB read cap on its last 2 MB.
// Block `send` (fixes 781 to 784 and 921) plays Claude with a shell of
// its own: two quick sends, the pending bubble (a `!` send's marked
// Running), a pasted message's tags and an unknown wrapper's warning
// (fix 980), the chips' ×, and the CLI input carried into the box and back. Block `review-base` (fix 790) plays
// Claude with a shell in a fixture repository whose edit is committed:
// the diff chip counts only the edit under the folder and opens the
// review on the session's start commit. Block `ask-once` (fix 801, needs
// stub) answers a Bash permission whose dialog the stub clears and reads
// the card keeping what it answered, with no box and no second press;
// the `question` block reads fixes 801 to 803 on a second tab. Block
// `ask-tabs` (fix 922, needs stub) clicks an earlier tab of a
// three-question ask and then a later one, and reads the arrows at the
// stub and the card keeping the tab it moved to as current, then Shift+Tab
// and Right walking the tabs from the card with the focus kept (fix 959). Block
// `btw` (fix 1005, needs stub) picks /btw from the / menu, sends a side
// question to a stub that draws Claude Code's /btw panel, reads the side
// strip go from Answering… to the answer, and closes it and the panel by
// Escape. Block
// `mod-ask` (fixes 774 and 775) starts a real Claude in default mode,
// Escapes a real permission dialog and answers a second one, a short
// real turn of its own.
// Block `notes` (fix 805) plays Claude with a shell over a fixture holding
// a task notification, an agent's report and another session's message,
// and reads each drawn as one line in its turn. Block `copy` (fix 806,
// needs notes) turns Copy on select on and reads a selection in the chat
// view copied with its corner note, and nothing copied with it off.
// Block `remote` (fixes 889 and 890) plays Claude with a shell whose
// transcript gains remote control's connect line and whose screen draws
// the footer pill's words: the line drawn as a divider with its link, the
// rc chip through its states, and /remote-control picked from the menu
// bringing the bar while the chip reads active; before any connect line,
// the chip's click showing the terminal and /remote-control with no pill
// bringing the bar (fix 923).
// Block `exited` (fix 804) kills a stub on the chat face, restarts the
// daemon and reads the conversation kept, dimmed, under the notice, then
// Resume carrying on.
// Block `plan-doc` (fix 1169) plays a plan's approval with a shell whose
// transcript ends on a pending ExitPlanMode and whose screen draws the
// plan dialog: the card's title and Open the plan, the tab reading the
// plan's file, a comment and Send comments typing it into No, keep
// planning; then a real Claude in plan mode, a short real turn of its
// own, whose plan is commented on and the comment read back as the
// dialog's feedback in its transcript.
// Block `findings` (fix 1170) plays Claude with a shell over a fixture
// holding four /code-review replies, the formatter's list, the fork's own
// lines, `No findings.` and a background review's JSON in its task
// notification: all but the third draw as cards, a place opens the
// review at its line, Fix this one and Apply fixes type their prompts.
// Block `findings-real` (fix 1170) runs a real `/code-review medium` on a
// seeded diff and reads its reply drawn as a card naming the file; it
// removes its folder and the project folder Claude Code made for it.
// Run: npm run verify:chat -w @emerald/app [-- --only stub,ask]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env['EMERALD_HOME'] ??= path.join(os.tmpdir(), 'emerald-verify', 'm9-chat-home');
process.env['EMERALD_PIPE'] ??= '\\\\.\\pipe\\emmerd-verify-m9-chat';
const { CTRL, SHIFT, blockRunner, clickNewShell, emeraldHome, expect, freshPort, getLayout, getTabs, hoverForCard, killTree, launch, leaves, railAtOldWidth, repoRoot, sleep, step, stopDaemon, zreq } = await import('./cdp.mjs');

const { block, blocksRun, partial } = blockRunner([
  { name: 'stub', fixes: ['689', '830', '1283', '1284'], needs: [] },
  { name: 'ask', fixes: ['690'], needs: ['stub'] },
  { name: 'ask-allow', fixes: ['1199'], needs: ['stub'] },
  { name: 'footer', fixes: ['713', '715', '743', '744', '745', '799'], needs: ['stub'] },
  { name: 'views', fixes: ['714'], needs: ['footer'] },
  { name: 'story', fixes: ['797', '798', '919', '920', '921', '956', '958', '993'], needs: ['stub'] },
  { name: 'reply', fixes: ['716', '978', '979'], needs: ['stub'] },
  { name: 'paths', fixes: ['717'], needs: ['reply'] },
  { name: 'beside', fixes: ['863', '864', '892', '1099', '1135'], needs: ['paths'] },
  { name: 'bubbles', fixes: ['891', '918'], needs: ['stub'] },
  { name: 'thumbs', fixes: ['717', '718', '891'], needs: ['stub'] },
  { name: 'edit-ask', fixes: ['717'], needs: ['stub'] },
  { name: 'real', fixes: ['690', '778', '799', '809', '1238'], needs: [] },
  { name: 'fresh', fixes: ['722'], needs: [] },
  { name: 'menus', fixes: ['719', '720', '746', '749', '750', '751', '755'], needs: [] },
  { name: 'image', fixes: ['721', '747', '748', '784', '807', '1136'], needs: [] },
  { name: 'more', fixes: ['723'], needs: [] },
  { name: 'turns', fixes: ['752', '753'], needs: [] },
  { name: 'queued', fixes: ['754'], needs: ['turns'] },
  { name: 'mod-feed', fixes: ['769'], needs: [] },
  { name: 'tail', fixes: ['770'], needs: [] },
  { name: 'question', fixes: ['777', '801', '802', '803', '845', '879', '1057'], needs: ['stub'] },
  { name: 'ask-once', fixes: ['801', '880'], needs: ['stub'] },
  { name: 'ask-tabs', fixes: ['922', '959'], needs: ['stub'] },
  { name: 'switch', fixes: ['976', '1004', '1247'], needs: ['stub'] },
  { name: 'btw', fixes: ['1005', '1058', '1134'], needs: ['stub'] },
  { name: 'box', fixes: ['779', '780', '809', '810', '811', '846', '957', '1193'], needs: [] },
  { name: 'send', fixes: ['781', '782', '783', '784', '921', '980', '1002', '1003', '1059', '1060'], needs: [] },
  { name: 'chips', fixes: ['785', '786'], needs: [] },
  { name: 'model-names', fixes: ['1150'], needs: [] },
  { name: 'pane-model', fixes: ['1222', '1223', '1237', '1246', '1247'], needs: [] },
  { name: 'review-base', fixes: ['790'], needs: [] },
  { name: 'mod-ask', fixes: ['774', '775'], needs: [] },
  { name: 'notes', fixes: ['805'], needs: [] },
  { name: 'copy', fixes: ['806', '849', '882', '1047'], needs: ['notes'] },
  { name: 'trust', fixes: ['808', '847', '881', '1280'], needs: [] },
  { name: 'remote', fixes: ['889', '890', '923'], needs: [] },
  { name: 'notices', fixes: ['1211'], needs: [] },
  { name: 'narrow', fixes: ['1147'], needs: [] },
  // Restarts the daemon; the blocks after it start their own sessions on the new one.
  { name: 'exited', fixes: ['804', '846'], needs: [] },
  { name: 'plan-doc', fixes: ['1169', '1194'], needs: [] },
  // M9 fix 1170: after fix 1169's plan-doc, each binding its own session into the first pane.
  { name: 'findings', fixes: ['1170'], needs: [] },
  { name: 'findings-real', fixes: ['1170'], needs: [] },
]);

let app = null;
// M9 fix 1170: 900 s, since findings-real waits up to 240 s on a real review.
setTimeout(() => {
  console.error('[verify] WATCHDOG: run exceeded 900 s');
  if (app !== null) killTree(app.child);
  stopDaemon();
  setTimeout(() => process.exit(3), 500);
}, 900000);

const home = os.homedir();
// Fix 721's attach button: the file chooser answers this path.
const attachPng = path.join(emeraldHome, 'chat-721', 'attach.png');
const s = await launch(freshPort(), { freshState: true, env: { EMERALD_PICK_FILE: attachPng } });
app = s;
// M9 fix 885 widened the rail's default to 330 px, which takes 70 px of
// columns off every stub's terminal (fix 803's typed answer wrapped across
// two rows); the blocks are about the panes and the chat face, not the rail.
await railAtOldWidth(s);

const q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
const paneSel = (id) => `.pane[data-pane-id=${JSON.stringify(id)}]`;
const screen = (sessionId) => zreq(s, 'pty.screen', { sessionId });
const cursorRow = async (sessionId) => {
  const sc = await screen(sessionId);
  return sc.rows[sc.cursor.y] ?? '';
};
const waitCursorRow = async (sessionId, test, what) => {
  const until = Date.now() + 10000;
  while (Date.now() < until && !test(await cursorRow(sessionId))) await sleep(200);
  expect(test(await cursorRow(sessionId)), `${what}, got ${JSON.stringify(await cursorRow(sessionId))}`);
};
const typeRaw = (sessionId, text) => s.evalJs(`window.emerald.send({ type: 'pty.input', sessionId: ${JSON.stringify(sessionId)}, data: ${JSON.stringify(text)} })`);
// M9 fix 1148: one Ctrl+C on the pty, 2.2 s after whatever came before: a raw Ctrl+C is invisible to sendCtrlC's gap, and a second inside Claude Code's two-second press-again window ends the session (docs/GOTCHAS.md, fixes 1115 to 1138, item (6)).
const ctrlC = async (sessionId) => {
  await sleep(2200);
  await typeRaw(sessionId, '\x03');
};
// A file dropped at the centre of the element a selector names, as the OS
// drops one: a hidden file input holds it, then dragenter, dragover and
// drop at elementFromPoint (fix 721's recipe, a helper since fix 746).
const dropOn = async (file, selector) => {
  await s.evalJs(
    `(() => { let i = document.getElementById('verify-drop'); if (i === null) { i = document.createElement('input'); i.type = 'file'; i.id = 'verify-drop'; i.style.display = 'none'; document.body.appendChild(i); } })()`,
  );
  const input = await s.send('Runtime.evaluate', { expression: `document.getElementById('verify-drop')` });
  await s.send('DOM.setFileInputFiles', { files: [file], objectId: input.result.objectId });
  const at = await s.evalJs(`(() => { const r = ${q(selector)}.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`);
  for (const type of ['dragenter', 'dragover', 'drop']) {
    await s.evalJs(
      `(() => { const dt = new DataTransfer(); dt.items.add(document.getElementById('verify-drop').files[0]); const el = document.elementFromPoint(${at.x}, ${at.y}) ?? document.body; el.dispatchEvent(new DragEvent(${JSON.stringify(type)}, { dataTransfer: dt, clientX: ${at.x}, clientY: ${at.y}, bubbles: true, cancelable: true, relatedTarget: null })); })()`,
    );
  }
};
const record = async (id) => (await zreq(s, 'session.list', {})).sessions.find((x) => x.id === id);
const waitRecord = async (id, pred, what, ms) => {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    const r = await record(id);
    if (r !== undefined && pred(r)) return r;
    await sleep(200);
  }
  throw new Error(`timed out waiting for ${what} (record ${JSON.stringify(await record(id))?.slice(0, 300)})`);
};
// M9 fix 813: an /exit drops the Claude's pane to a shell; a block that
// ends on one waits for it, so the next block's layout.set is not refilled
// by the late shell.
const waitShellOn = async (paneId, claudeId, what) => {
  const until = Date.now() + 10000;
  let on = null;
  while (Date.now() < until) {
    on = leaves(await getLayout(s)).find((p) => p.id === paneId)?.sessionId ?? null;
    if (on !== null && on !== claudeId && (await record(on))?.kind === 'shell') return on;
    await sleep(200);
  }
  throw new Error(`timed out waiting for ${what} (pane holds ${on})`);
};
// A reload that has happened: the old document carries a mark the new
// one does not, so a read after this never lands on the page going away.
const reload = async () => {
  await s.evalJs('window.__beforeReload = true');
  await s.send('Page.reload');
  await s.waitFor(`!window.__beforeReload && !!document.querySelector('.app-body')`, 'the app after the reload', 15000);
};
const timeline = (paneId) =>
  s.evalJs(`(() => {
    const p = ${q(paneSel(paneId))};
    if (!p) return null;
    return {
      prompts: [...p.querySelectorAll('.chat-prompt')].map((e) => e.textContent),
      thinking: [...p.querySelectorAll('.chat-step[data-kind="thinking"] .chat-thinking-head')].map((e) => e.textContent),
      tools: [...p.querySelectorAll('.chat-step[data-kind="tool"]')].map((e) => ({ tool: e.dataset.tool, tone: e.dataset.tone ?? null, arg: e.querySelector('.chat-tool-arg')?.textContent ?? '', result: e.querySelector('.chat-tool-result')?.textContent ?? '' })),
      replies: [...p.querySelectorAll('.chat-reply')].map((e) => e.textContent),
    };
  })()`);
// The chat opens on Normal from fix 714 on, which folds tool rows and hides thinking; a block that reads those picks Verbose first, Ctrl+O from the box until the view root's data-chat-view (fix 785) says so.
const toVerbose = async (paneId) => {
  for (let i = 0; i < 3 && (await viewWord(paneId)) !== 'Verbose'; i++) {
    await s.evalJs(`${q(paneSel(paneId) + ' .chat-box')}.focus()`);
    await s.key('o', 'KeyO', 79, CTRL);
    await sleep(150);
  }
  await waitView(paneId, 'Verbose');
};
// The stub on its chat face, whatever the block before left it on.
const toChat = async (paneId) => {
  if ((await s.evalJs(`${q(paneSel(paneId))}.dataset.face ?? null`)) !== 'chat') await s.evalJs(`${q(paneSel(paneId) + ' .pane-face-toggle')}.click()`);
  await s.waitFor(`${q(paneSel(paneId))}.dataset.face === 'chat'`, 'the stub on the chat face');
};

// M9 fixes 823 and 888: a shell playing Claude, bound to a pane, posting hooks as Claude would and started with one turn; every stub block uses these. The four root-only rebinds (stub's (j), real, fresh and more) keep their own layout.set, since they put a session into or out of the root pane itself.
// The layout is read fresh at each call, since a stale one is the trap a later block meets.
const bindPane = async (paneId, sessionId, { focus = true } = {}) => {
  const lay = await getLayout(s);
  const rec = (n) => (n.kind === 'pane' ? (n.id === paneId ? { ...n, sessionId } : n) : { ...n, first: rec(n.first), second: rec(n.second) });
  await zreq(s, 'layout.set', { layout: { ...lay, root: rec(lay.root), ...(focus ? { focusedPaneId: paneId } : {}) } });
};
const hookPoster = (sessionId, { simId, cwd, transcript }) => {
  return async (payload) => {
    // Read at each post: the exited block restarts the daemon, and the sink comes back on a new port and token.
    const daemon = JSON.parse(fs.readFileSync(path.join(emeraldHome, 'daemon.json'), 'utf8'));
    const res = await fetch(`http://127.0.0.1:${daemon.hookPort}/hook`, {
      method: 'POST',
      headers: { 'X-Emerald-Token': daemon.hookToken, 'X-Emerald-Session': sessionId },
      body: JSON.stringify({ session_id: simId, cwd, transcript_path: transcript, ...payload }),
    });
    expect(res.status === 204, `sink answered 204 for ${payload.hook_event_name}`);
  };
};
const startStub = async (post, id, prompt) => {
  await post({ hook_event_name: 'SessionStart', source: 'startup' });
  await post({ hook_event_name: 'UserPromptSubmit', prompt });
  await post({ hook_event_name: 'Stop', stop_hook_active: false });
  return waitRecord(id, (r) => r.transcriptPath !== null && ['idle', 'done'].includes(r.state), `the stub bound with its transcript after ${JSON.stringify(prompt)}`, 10000);
};
// M9 fix 1266: a stub that prints `got <line>` for each of `count` lines
// typed into it, for the blocks that read a pick's text. A block reaches here
// within seconds of the spawn, with the shell still starting. A pick typed
// then, before the shell has taken the foreach line, is lost to the loop and
// only its Enter reaches a read, which prints a bare `got`; the prompt being
// up is not enough. So the line first prints `reading<mark>` and this waits
// for it. The wait matches a whole row, and the line puts the word together
// from two parts, so the echo of the typed line never reads as it.
const readLoop = async (id, count, mark) => {
  await typeRaw(id, `Write-Host ('read' + 'ing${mark}'); foreach ($i in 1..${count}) { $l = Read-Host; Write-Host ('got ' + $l) }\r`);
  const until = Date.now() + 30000;
  const reading = async () => (await screen(id)).rows.some((r) => r.trimEnd() === `reading${mark}`);
  while (Date.now() < until && !(await reading())) await sleep(100);
  expect(await reading(), `fix 1266: the stub reading lines (reading${mark}), got ${JSON.stringify((await screen(id)).rows.filter((r) => r.trim() !== '').slice(-6))}`);
};

// M9 fix 714: a chat opens on Normal, its tool calls folded, so a read
// of tool rows or thinking picks Verbose first. M9 fix 785: the view chip
// shows only once the turns hold a tool call or a thinking step, so the
// mode is read off the view root's data-chat-view, there from the first
// paint; the chip is clicked only to test its menu.
const VIEW_WORDS = { normal: 'Normal', thinking: 'Thinking', verbose: 'Verbose' };
const viewChip = (paneId) => paneSel(paneId) + ' .chat-chip[data-chip="view"]';
const viewRoot = (paneId) => paneSel(paneId) + ' .chat-view';
const viewWord = (paneId) => s.evalJs(`(() => { const v = ${q(viewRoot(paneId))}?.dataset.chatView; return v === undefined ? null : (${JSON.stringify(VIEW_WORDS)}[v] ?? v); })()`);
const waitView = async (paneId, word) => {
  try {
    await s.waitFor(`${q(viewRoot(paneId))}?.dataset.chatView === ${JSON.stringify(word.toLowerCase())}`, `the view reading ${word}`, 3000);
  } catch (err) {
    throw new Error(`${err.message}: got ${JSON.stringify(await viewWord(paneId))}`);
  }
};
const pickView = async (paneId, word) => {
  await s.waitFor(`!!${q(viewChip(paneId))}`, 'the view chip (fix 785: it shows once the turns hold a tool call or a thinking step)', 5000);
  await s.evalJs(`${q(viewChip(paneId))}.click()`);
  await s.waitFor(`!!document.querySelector('.menu.chat-view-menu')`, 'the view menu', 3000);
  await s.evalJs(`[...document.querySelectorAll('.menu.chat-view-menu .menu-item')].find((b) => b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') === ${JSON.stringify(word)}).click()`);
  await s.waitFor(`!document.querySelector('.menu.chat-view-menu')`, 'the view menu closed', 3000);
  await waitView(paneId, word);
};

// A transcript in the shapes Claude Code 2.1.300 writes (fix 688's parse).
const T = Date.parse('2026-10-15T14:02:00.000Z');
const at = (sec) => new Date(T + sec * 1000).toISOString();
const line = (o) => JSON.stringify({ isSidechain: false, ...o });
const userLine = (content, sec, extra = {}) => line({ type: 'user', message: { role: 'user', content }, timestamp: at(sec), ...extra });
const asstLine = (content, sec, extra = {}) => line({ type: 'assistant', message: { role: 'assistant', content }, timestamp: at(sec), ...extra });
const useOf = (id, name, input) => ({ type: 'tool_use', id, name, input });
const resultOf = (id, content, sec, extra = {}, isError = false) => userLine([{ type: 'tool_result', tool_use_id: id, content, ...(isError ? { is_error: true } : {}) }], sec, extra);
const fixtureLines = [
  userLine('run the browser check and fix what fails', 0),
  asstLine([{ type: 'thinking', thinking: '', signature: 'x' }], 6, { thinkingDurationMs: 6000 }),
  asstLine([useOf('b1', 'Bash', { command: 'npm run verify:browser' })], 7),
  resultOf('b1', 'PASS', 45, { toolUseResult: { stdout: 'PASS', stderr: '', interrupted: false } }),
  asstLine([useOf('b2', 'Bash', { command: 'npm run verify:design' })], 46),
  resultOf('b2', 'Exit code 3\nFAIL', 47, { toolUseResult: 'Error: Exit code 3\nFAIL' }, true),
  asstLine([useOf('e1', 'Edit', { file_path: 'C:/sim/session.ts', old_string: 'a', new_string: 'b' })], 48),
  resultOf('e1', 'ok', 49, { toolUseResult: { filePath: 'C:/sim/session.ts', structuredPatch: [{ lines: [' x', '-a', '+b', '+c', '+d'] }, { lines: ['-e', '+f', '+g', '+h'] }] } }),
  asstLine([{ type: 'text', text: 'Done.' }], 50),
];
const fixtureDir = path.join(emeraldHome, 'chat-689');
const fixture = path.join(fixtureDir, 'fixture.jsonl');
// The home may be named by its 8.3 short form (%TEMP% under a long user
// name) while a session's cwd is the long one, so the paths the view
// draws are read against the long form (once stub has made the folder).
const longFixtureDir = () => fs.realpathSync.native(fixtureDir);

let stubId = null;
let stubPane = null;
let post = null;
let realId = null;
let freshId = null;
let freshDir = null;
let freshProject = null;
let menusId = null;
// M9 fixes 779 and 780: the box block's own stub.
let boxId = null;
let imageId = null;
// M9 fixes 752 to 754: the turns stub, which `queued` reuses.
let turnsId = null;
let turnsPane = null;
let postTurns = null;
// M9 fix 769: the feed stub, and fix 770's tail stub.
let feedId = null;
let tailId = null;
// M9 fixes 781 to 784: the send stub.
let sendId = null;
let sendPane = null;
// M9 fixes 785 and 786: the footer chips stub.
let chipsId = null;
let namesId = null;
// M9 fix 1223: the pane title's model menu stub.
let paneModelId = null;
// M9 fix 790: the review-base stub.
let reviewId790 = null;
// M9 fixes 774 and 775: the real Claude the mod-ask block asks with.
let askId = null;
// M9 fix 805: the notes stub, which fix 806's copy block reuses.
let notesId = null;
let notesPane = null;
// M9 fix 804: the exited block's stub.
let exitedId = null;
// M9 fix 808: the real Claude at its folder's trust dialog, and the folder.
let trustId = null;
let trustDir = null;
// M9 fixes 889 and 890: the remote block's stub.
let remoteId = null;
let noticesId = null;
// M9 fix 1147: the narrow block's stub.
let narrowId = null;
// M9 fix 1169: the plan-doc block's stub and its real Claude.
let planId = null;
let planRealId = null;
// M9 fix 1170: the findings stub, and the real Claude reviewing a seeded repository with its folder and project folder.
let findingsId = null;
let findingsPane = null;
let reviewRealId = null;
let reviewRealDir = null;
let reviewRealProject = null;
try {
  await s.waitFor(`!!document.querySelector('.empty-pane .empty-start')`, 'empty pane');

  await block('stub', async () => {
    // (a) M9 fix 689: the pair shows for Claude session alone, Terminal
    // pressed by default, and a click is remembered at once.
    await s.evalJs(`${q('.empty-pane .empty-kind[data-kind="claude"]')}.click()`);
    await s.waitFor(`!!${q('.empty-opens')}`, 'the opens-on pair under Claude session');
    const pressed = () => s.evalJs(`[...document.querySelectorAll('.empty-opens button')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent)`);
    expect(JSON.stringify(await pressed()) === '["Terminal"]', `Terminal pressed by default, got ${JSON.stringify(await pressed())}`);
    expect((await s.evalJs(`${q('.empty-opens')}.closest('.empty-pair')`)) === null, 'the pair is not an .empty-pair');
    await s.evalJs(`${q('.empty-opens-chat')}.click()`);
    await s.waitFor(`localStorage.getItem('emerald.claudeOpensOn') === 'chat' && ${q('.empty-opens-chat')}.getAttribute('aria-pressed') === 'true'`, 'Chat picked and remembered');
    await s.evalJs(`${q('.empty-opens-terminal')}.click()`);
    await s.waitFor(`localStorage.getItem('emerald.claudeOpensOn') === 'terminal'`, 'Terminal picked and remembered');
    await s.evalJs(`${q('.empty-pane .empty-kind[data-kind="shell"]')}.click()`);
    await s.waitFor(`!${q('.empty-opens')}`, 'no pair under Shell');
    step('fix 689 (a): the opens-on pair shows under Claude session alone, Terminal by default, each click remembered');

    // M9 fix 1283: the model and the effort picked beside it. The starts here
    // are a real claude at the trust dialog of a folder nobody has trusted,
    // so no turn runs and nothing is spent.
    {
      const dirs = ['picks-1283', 'picks-1283-b'].map((d) => path.join(emeraldHome, d));
      for (const d of dirs) fs.mkdirSync(d, { recursive: true });
      await s.evalJs(`localStorage.setItem('emerald.recentFolders', ${JSON.stringify(JSON.stringify(dirs))})`);
      await reload();
      const pickBtn = (which, root = '.empty-pane') => `${root} .empty-model-pick[data-pick="${which}"]`;
      const pickWords = (root) => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(`${root ?? '.empty-pane'} .empty-model-pick`)})].map((b) => b.dataset.value + '|' + b.textContent)`);
      const claudeTile = async () => {
        await s.waitFor(`!!${q('.empty-pane .empty-kind[data-kind="claude"]')} && document.querySelectorAll('.empty-pane .empty-folder').length >= 2`, 'fix 1283: the empty pane with its folders', 15000);
        await s.evalJs(`${q('.empty-pane .empty-kind[data-kind="claude"]')}.click()`);
        await s.waitFor(`document.querySelectorAll('.empty-pane .empty-model-pick').length === 2`, 'fix 1283: the model and effort buttons under Claude session');
      };
      const selectDir = async (dir) => {
        await s.evalJs(`[...document.querySelectorAll('.empty-pane .empty-folder')].find((b) => b.dataset.folder === ${JSON.stringify(dir)}).click()`);
        await s.waitFor(`${q('.empty-pane .empty-folder[data-selected="true"]')}?.dataset.folder === ${JSON.stringify(dir)}`, `fix 1283: ${path.basename(dir)} selected`);
      };
      // By the row's line, since the models' names move with Claude Code.
      const pickRow = async (which, line, value) => {
        await s.evalJs(`${q(pickBtn(which))}.click()`);
        await s.waitFor(`!!${q(`.menu.empty-model-menu[data-menu="start-${which}"]`)}`, `fix 1283: the ${which} menu`);
        await s.evalJs(`[...document.querySelectorAll('.menu.empty-model-menu .menu-item')].find((b) => b.querySelector('.menu-line')?.textContent === ${JSON.stringify(line)}).click()`);
        await s.waitFor(`!document.querySelector('.menu.empty-model-menu') && ${q(pickBtn(which))}.dataset.value === ${JSON.stringify(value)}`, `fix 1283: ${which} picked as ${JSON.stringify(value)}`);
      };
      const storedPicks = () => s.evalJs(`JSON.parse(localStorage.getItem('emerald.startPicks') ?? 'null')`);
      const startPicked = async () => {
        await s.waitFor(`${q('.empty-pane .empty-start')}?.disabled === false`, 'fix 1283: Start ready');
        await s.evalJs(`${q('.empty-pane .empty-start')}.click()`);
        await s.waitFor(`!document.querySelector('.empty-pane')`, 'fix 1283: the session in the pane', 15000);
        const all = (await zreq(s, 'session.list', {})).sessions;
        expect(all.length === 1, `fix 1283: one session, got ${all.length}`);
        return all[0];
      };
      const removePicked = async (id) => {
        const lay = await getLayout(s);
        await zreq(s, 'layout.set', { layout: { ...lay, root: { ...lay.root, sessionId: null } } });
        await zreq(s, 'session.kill', { sessionId: id, remove: true });
        for (const end = Date.now() + 10000; Date.now() < end && (await zreq(s, 'session.list', {})).sessions.length > 0; ) await sleep(100);
        expect((await zreq(s, 'session.list', {})).sessions.length === 0, 'fix 1283: the session is off the list');
      };
      const norm = (p) => p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
      const DEFAULTS = '["|Default ▾","|Default ▾"]';

      await claudeTile();
      await selectDir(dirs[0]);
      expect(JSON.stringify(await pickWords()) === DEFAULTS, `fix 1283: both buttons at Default, got ${JSON.stringify(await pickWords())}`);
      await pickRow('model', 'Efficient for routine tasks', 'sonnet');
      await pickRow('effort', 'Comprehensive implementation with extensive testing', 'high');
      await selectDir(dirs[1]);
      expect(JSON.stringify(await pickWords()) === DEFAULTS, `fix 1283: the second folder at Default, got ${JSON.stringify(await pickWords())}`);
      await selectDir(dirs[0]);
      const back = await pickWords();
      expect(back[0].startsWith('sonnet|Sonnet ') && back[1] === 'high|high ▾', `fix 1283: the first folder's picks are back, got ${JSON.stringify(back)}`);
      expect((await storedPicks()) === null, `fix 1283: nothing is kept before a start, got ${JSON.stringify(await storedPicks())}`);
      await s.screenshot('m9-chat-picks-1283.png');

      await s.evalJs(`${q('.empty-pane .empty-more')}.click()`);
      const dialog = '.dialog.new-session';
      await s.waitFor(`document.querySelectorAll('${dialog} .empty-model-pick').length === 2`, 'fix 1283: the dialog with the two buttons');
      const inDialog = await pickWords(dialog);
      expect(JSON.stringify(inDialog.map((w) => w.split('|')[0])) === '["sonnet","high"]', `fix 1283: the picks ride to More…, got ${JSON.stringify(inDialog)}`);
      await s.evalJs(`${q(pickBtn('model', dialog))}.click()`);
      await s.waitFor(`!!${q('.menu.empty-model-menu[data-menu="start-model"]')}`, 'fix 1283: the dialog\'s model menu');
      // Over the backdrop, or a click on a row would close the dialog.
      const top = await s.evalJs(`(() => { const r = document.querySelector('.menu.empty-model-menu .menu-item').getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.menu.empty-model-menu') !== null; })()`);
      expect(top === true, 'fix 1283: the menu is drawn over the dialog');
      await s.screenshot('m9-chat-picks-dialog-1283.png');
      await s.key('Escape', 'Escape', 27);
      await s.waitFor(`!document.querySelector('.menu.empty-model-menu')`, 'fix 1283: Escape closed the menu');
      await sleep(200);
      expect(await s.evalJs(`!!${q(dialog)}`), 'fix 1283: and left the dialog up');
      await s.evalJs(`[...document.querySelectorAll('.dialog .dialog-actions button')].find((b) => b.textContent.trim() === 'Cancel').click()`);
      await s.waitFor(`!${q(dialog)}`, 'fix 1283: the dialog closed');

      const picked = await startPicked();
      expect(JSON.stringify(picked.args) === '["--model","sonnet","--effort","high"]', `fix 1283: the start's flags, got ${JSON.stringify(picked.args)}`);
      const kept = await storedPicks();
      expect(JSON.stringify(kept) === JSON.stringify([['', norm(dirs[0]), 'sonnet', 'high']]), `fix 1283: the folder's entry, got ${JSON.stringify(kept)}`);
      // M9 fix 1284: that Claude sits at an unanswered trust dialog, so its
      // own mod posts nothing; its start and its breakdown are posted here.
      const postPicked = hookPoster(picked.id, { simId: 'sim-chat-1284', cwd: dirs[0], transcript: path.join(emeraldHome, 'no-1284.jsonl') });
      await postPicked({ hook_event_name: 'SessionStart', source: 'startup' });
      await waitRecord(picked.id, (r) => r.claudeSessionId === 'sim-chat-1284', 'fix 1284: the start bound', 10000);
      const usedRow = (name, tokens) => ({ name, tokens, color: 'x', isDeferred: false, kind: 'used' });
      await postPicked({
        hook_event_name: 'Context',
        detail: 'summary',
        breakdown: { categories: [usedRow('System prompt', 3100), usedRow('Memory files', 40000), usedRow('Messages', 900)], totalTokens: 44000, maxTokens: 1000000, rawMaxTokens: 1000000, autocompactSource: 'default', percentage: 4, model: 'claude-opus-5', memoryFiles: [], mcpTools: [], agents: [], isAutoCompactEnabled: true, apiUsage: null },
      });
      await waitRecord(picked.id, (r) => r.context?.totalTokens === 44000, 'fix 1284: the breakdown on the record', 10000);
      await s.waitFor(`JSON.parse(localStorage.getItem('emerald.startSizes') ?? '[]').some((e) => e[1] === ${JSON.stringify(norm(dirs[0]))} && e[2] === 43100)`, 'fix 1284: the folder\'s size kept without its messages', 5000);
      await removePicked(picked.id);

      await claudeTile();
      await selectDir(dirs[0]);
      const sizeLine = await s.evalJs(`(() => { const e = ${q('.empty-pane .empty-start-size')}; return e === null ? null : { tokens: e.dataset.tokens, text: e.textContent, chip: e.querySelector('.pane-preview')?.title ?? null }; })()`);
      expect(sizeLine?.tokens === '43100' && sizeLine.text.startsWith('Last start here loaded 43.1k tokens') && sizeLine.chip === 'A checklist of what this folder loads is still to come', `fix 1284: the line under the start row, got ${JSON.stringify(sizeLine)}`);
      await s.screenshot('m9-chat-start-size-1284.png');
      await selectDir(dirs[1]);
      expect(await s.evalJs(`${q('.empty-pane .empty-start-size')} === null`), 'fix 1284: no line on a folder never measured');
      await selectDir(dirs[0]);
      await s.evalJs(`${q('.empty-pane .empty-kind[data-kind="shell"]')}.click()`);
      await s.waitFor(`!${q('.empty-pane .empty-start-size')}`, 'fix 1284: no line under Shell');
      await claudeTile();
      step('fix 1284: a start\'s first breakdown keeps the folder\'s size, and the new pane says 43.1k with its Preview chip under Claude session alone');

      const offered = await pickWords();
      expect(JSON.stringify(offered.map((w) => w.split('|')[0])) === '["sonnet","high"]', `fix 1283: a new pane offers the folder's picks, got ${JSON.stringify(offered)}`);
      await pickRow('model', 'Use the default model', '');
      await pickRow('effort', 'The level Claude Code starts this model on', '');
      const plain = await startPicked();
      expect(JSON.stringify(plain.args) === '[]', `fix 1283: Default sends no flag, got ${JSON.stringify(plain.args)}`);
      expect(JSON.stringify(await storedPicks()) === '[]', `fix 1283: and forgets the folder, got ${JSON.stringify(await storedPicks())}`);
      await removePicked(plain.id);

      // (b) below starts from one empty pane with Shell picked.
      await s.evalJs(`for (const k of ['emerald.recentFolders', 'emerald.startPicks', 'emerald.startSizes', 'emerald.emptyPaneKind']) localStorage.removeItem(k)`);
      await reload();
      await s.waitFor(`!!document.querySelector('.empty-pane .empty-start')`, 'fix 1283: the empty pane again', 15000);
      await s.evalJs(`${q('.empty-pane .empty-kind[data-kind="shell"]')}.click()`);
      await s.waitFor(`!${q('.empty-model')}`, 'fix 1283: no picks under Shell');
      step('fix 1283: the model and effort picks start a session with their flags, are kept for the folder at the start, ride to More…, and Default sends none');
    }

    // (b) A shell playing Claude, its transcript the fixture.
    fs.mkdirSync(fixtureDir, { recursive: true });
    fs.writeFileSync(fixture, fixtureLines.join('\n') + '\n');
    await clickNewShell(s, home);
    await s.waitFor(`document.querySelectorAll('.term-host').length === 1`, 'a shell in the first pane');
    const layout = await getLayout(s);
    stubPane = leaves(layout)[0].id;
    stubId = leaves(layout)[0].sessionId;
    post = hookPoster(stubId, { simId: 'sim-chat-689', cwd: 'C:/sim', transcript: fixture });
    await startStub(post, stubId, 'run the browser check and fix what fails');

    // (c) The title's face button flips the pane to the chat; the terminal
    // stays mounted under it, hidden.
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .pane-face-toggle')}`, 'the face button on a Claude pane');
    const title = await s.evalJs(`${q(paneSel(stubPane) + ' .pane-face-toggle')}.title`);
    expect(title.startsWith('Show the chat'), `the button offers the chat, got ${title}`);
    await s.evalJs(`${q(paneSel(stubPane) + ' .pane-face-toggle')}.click()`);
    await s.waitFor(`${q(paneSel(stubPane))}.dataset.face === 'chat'`, 'the pane on the chat face');
    expect(await s.evalJs(`!!${q(paneSel(stubPane) + ' .term-host')}?.emeraldTerm`), 'the terminal is still mounted with its xterm');
    expect((await s.evalJs(`getComputedStyle(${q(paneSel(stubPane) + ' .term-host')}).visibility`)) === 'hidden', 'and hidden');
    expect((await s.evalJs(`!!${q(paneSel(stubPane) + ' .pane-preview')}`)) === false, 'fix 771: no Preview chip on the chat face');
    const stored = await s.evalJs(`localStorage.getItem('emerald.chatPanes')`);
    expect(stored === JSON.stringify([[stubPane, stubId]]), `the face is stored against the session, got ${stored}`);
    step('fix 689 (c): the title button turns the pane to its chat face, the terminal kept hidden under it');

    // (d) The timeline drawn from the transcript, every step of it in
    // Verbose (fix 714; a chat opens on Normal).
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(paneSel(stubPane) + ' .chat-reply')}).length === 1`, 'the timeline drawn', 5000);
    await pickView(stubPane, 'Verbose');
    const tl = await timeline(stubPane);
    expect(tl.prompts.length === 1 && tl.prompts[0] === 'run the browser check and fix what fails', `one prompt, got ${JSON.stringify(tl.prompts)}`);
    expect(JSON.stringify(tl.thinking) === '["Thought for 6s"]', `the thinking step, got ${JSON.stringify(tl.thinking)}`);
    expect(JSON.stringify(tl.tools.map((t) => t.tone)) === '["done","error","done"]', `the tones, got ${JSON.stringify(tl.tools)}`);
    expect(JSON.stringify(tl.tools.map((t) => t.result)) === JSON.stringify(['exit 0 · 38s', 'exit 3 · 1s', '+6 \u22122']), `the results, got ${JSON.stringify(tl.tools.map((t) => t.result))}`);
    expect(tl.tools[0].arg === 'npm run verify:browser', `the Bash row's argument, got ${tl.tools[0].arg}`);
    expect(tl.replies.at(-1) === 'Done.', `the reply, got ${JSON.stringify(tl.replies)}`);
    await s.screenshot('m9-chat-stub.png');
    step(`fix 689 (d): the timeline reads ${tl.tools.map((t) => `${t.tool} ${t.result}`).join(', ')} and the reply`);

    // (e) The transcript grows and the view follows it.
    fs.appendFileSync(fixture, [userLine('now the design check', 60), asstLine([{ type: 'text', text: 'Also done.' }], 70)].join('\n') + '\n');
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(paneSel(stubPane) + ' .chat-prompt')}).length === 2`, 'the second turn drawn within 5 s', 5000);
    step('fix 689 (e): a second turn appended to the transcript is drawn');

    // (f) The box sends into the session, with Claude's pause before Enter.
    await s.waitFor(`document.activeElement === ${q(paneSel(stubPane) + ' .chat-box')}`, 'the box holds the keyboard');
    await s.type('echo chat689');
    await s.key('Enter', 'Enter', 13);
    expect((await s.evalJs(`${q(paneSel(stubPane) + ' .chat-box')}.value`)) === '', 'the box cleared at once');
    const until = Date.now() + 10000;
    while (Date.now() < until && !(await screen(stubId)).rows.some((r) => r.trim() === 'chat689')) await sleep(200);
    expect((await screen(stubId)).rows.some((r) => r.trim() === 'chat689'), 'the shell ran what the box sent');
    step('fix 689 (f): Enter in the box typed the line into the session');

    // (g) Stop while it works, and the hint.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'keep going' });
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .chat-stop')}`, 'Stop while working');
    const hint = await s.evalJs(`${q(paneSel(stubPane) + ' .chat-hint')}.textContent`);
    expect(hint === 'Sent when the turn ends', `the hint while working, got ${hint}`);
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`!${q(paneSel(stubPane) + ' .chat-stop')}`, 'Stop gone after the turn');
    step('fix 689 (g): Stop and the hint while the session works, gone when it stops');

    // (g2) M9 fix 830: a prompt sent inside the second between a turn's
    // Stop and its TurnComplete is a new turn the late TurnComplete leaves
    // alone, read against the id the turn's TurnStart opened.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'first turn of 830' });
    await post({ hook_event_name: 'TurnStart', turn_id: 'sim-830-a' });
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(stubId, (r) => ['done', 'idle'].includes(r.state), 'fix 830: the first turn done', 5000);
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'second turn of 830' });
    await post({ hook_event_name: 'TurnComplete', turn_id: 'sim-830-a', is_aborted: false, reason: 'completed', duration_ms: 37324 });
    await sleep(1000);
    const late830 = { state: (await record(stubId)).state, stop: await s.evalJs(`!!${q(paneSel(stubPane) + ' .chat-stop')}`) };
    expect(late830.state === 'working' && late830.stop === true, `fix 830: a late TurnComplete of the turn before leaves the new turn working with Stop drawn, got ${JSON.stringify(late830)}`);
    await post({ hook_event_name: 'TurnStart', turn_id: 'sim-830-b' });
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`!${q(paneSel(stubPane) + ' .chat-stop')}`, 'fix 830: Stop gone after the second turn');
    step('fix 830: a late TurnComplete of the turn before, landing after the next prompt, leaves the new turn working with Stop drawn');

    // (h) The chord flips the face both ways, the keyboard following.
    await s.key('M', 'KeyM', 77, CTRL | SHIFT);
    await s.waitFor(`${q(paneSel(stubPane))}.dataset.face === undefined`, 'the chord back to the terminal');
    expect((await s.evalJs(`!!${q(paneSel(stubPane) + ' .pane-preview')}`)) === false, 'fix 771: no Preview chip on the terminal face');
    step('fix 771: the pane title carries no Preview chip on either face');
    await s.waitFor(`document.activeElement?.classList.contains('xterm-helper-textarea') && ${q(paneSel(stubPane))}.contains(document.activeElement)`, 'the keyboard in the terminal');
    await s.key('M', 'KeyM', 77, CTRL | SHIFT);
    await s.waitFor(`${q(paneSel(stubPane))}.dataset.face === 'chat'`, 'the chord to the chat');
    await s.waitFor(`document.activeElement === ${q(paneSel(stubPane) + ' .chat-box')}`, 'the keyboard in the box');
    step('fix 689 (h): Ctrl+Shift+M flips the face and the keyboard with it');

    // (i) A reload keeps the face, and the view mode with it (fix 714).
    // The chord's flip left the face, which leaves the mode: it opens on
    // Normal again, so Verbose is picked once more before the reload.
    await waitView(stubPane, 'Normal');
    await pickView(stubPane, 'Verbose');
    await reload();
    await s.waitFor(`!!document.querySelector('.app-body') && ${q(paneSel(stubPane))}?.dataset.face === 'chat'`, 'the chat face after the reload', 15000);
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(paneSel(stubPane) + ' .chat-prompt')}).length === 2`, 'the timeline after the reload', 5000);
    await waitView(stubPane, 'Verbose');
    const storedMode = await s.evalJs(`localStorage.getItem('emerald.chatPanes')`);
    expect(storedMode === JSON.stringify([[stubPane, stubId, 'verbose']]), `the mode is stored with the face, got ${storedMode}`);
    step('fix 689 (i): the face survives a reload, and fix 714: the view mode with it (a flip to the terminal and back opened on Normal)');

    // (k) The shade covers the chat face.
    await s.evalJs(`${q(paneSel(stubPane) + ' .pane-shade-toggle')}.click()`);
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .pane-shade')}`, 'the shade down');
    const over = await s.evalJs(`(() => { const r = ${q(paneSel(stubPane) + ' .term-wrap')}.getBoundingClientRect(); const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { shade: !!el?.closest('.pane-shade'), chat: !!el?.closest('.chat-view') }; })()`);
    expect(over.shade && !over.chat, `the shade is over the chat view at the pane's centre, got ${JSON.stringify(over)}`);
    await s.evalJs(`${q(paneSel(stubPane) + ' .pane-shade')}.click()`);
    await s.waitFor(`!${q(paneSel(stubPane) + ' .pane-shade')}`, 'the shade lifted');
    await s.waitFor(`document.activeElement === ${q(paneSel(stubPane) + ' .chat-box')}`, 'the keyboard back in the box');
    step('fix 689 (k): the shade covers the chat face and lifts back to the box');

    // (j) A pane shown another session is on the terminal and leaves the
    // set; the stub put back opens on the terminal too.
    const other = await zreq(s, 'session.spawn', { kind: 'shell', cwd: home, cols: 120, rows: 30 });
    let lay = await getLayout(s);
    await zreq(s, 'layout.set', { layout: { ...lay, root: { ...lay.root, sessionId: other.session.id } } });
    await s.waitFor(`${q(paneSel(stubPane))}?.dataset.face === undefined && !(localStorage.getItem('emerald.chatPanes') ?? '').includes(${JSON.stringify(stubPane)})`, 'another session on the terminal, the entry gone');
    lay = await getLayout(s);
    await zreq(s, 'layout.set', { layout: { ...lay, root: { ...lay.root, sessionId: stubId } } });
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .pane-face-toggle')}`, 'the stub back in the pane');
    await sleep(300);
    expect((await s.evalJs(`${q(paneSel(stubPane))}.dataset.face ?? null`)) === null, 'the stub put back opens on the terminal');
    await zreq(s, 'session.kill', { sessionId: other.session.id }).catch(() => {});
    step('fix 689 (j): another session in the pane drops the chat face; the stub comes back on the terminal');
  });

  await block('ask', async () => {
    // M9 fix 690: the stub, on its terminal face and focused, turned to
    // the chat; a permission asked for an edit, the dialog on its screen
    // with the cursor on the last option (verify:answer's shape).
    await s.evalJs(`${q(paneSel(stubPane) + ' .pane-face-toggle')}.click()`);
    await s.waitFor(`${q(paneSel(stubPane))}.dataset.face === 'chat'`, 'the stub on the chat face');
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'edit the session file' });
    await post({ hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: 'C:/sim/session.ts' } });
    await waitRecord(stubId, (r) => r.state === 'working', 'the stub working', 5000);
    await typeRaw(stubId, `cls; Write-Host ''; Write-Host 'Do you want to make this edit to session.ts?'; Write-Host '> 1. Yes'; Write-Host '  2. Yes, allow all edits during this session'; Write-Host -NoNewline '  3. No, and tell Claude what to do differently'; Read-Host | Out-Null\r`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('differently'), 'the cursor sits at the end of the last option');
    await post({ hook_event_name: 'PermissionRequest', tool_name: 'Edit', tool_input: { file_path: 'C:/sim/session.ts' } });
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .chat-ask-option[data-key="3"]')}`, 'the ask card with its options');
    const card = await s.evalJs(`(() => { const c = ${q(paneSel(stubPane) + ' .chat-step[data-kind="ask"]')}; const box = ${q(paneSel(stubPane) + ' .chat-box')}; return { heading: c.querySelector('.chat-ask-heading')?.textContent ?? null, dot: !!c.querySelector('.chat-dot'), lines: (c.querySelector('.chat-ask-screen')?.textContent ?? '').split('\\n'), keys: [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key), disabled: box.disabled, placeholder: box.placeholder, hint: ${q(paneSel(stubPane) + ' .chat-hint')}.textContent }; })()`);
    expect(card.heading === 'Claude is asking permission', `the heading, got ${card.heading}`);
    expect(card.dot === false, `fix 891: the card has no dot, got ${JSON.stringify(card)}`);
    expect(card.lines[0] === 'Do you want to make this edit to session.ts?', `the excerpt's first line, got ${JSON.stringify(card.lines)}`);
    expect(JSON.stringify(card.keys) === JSON.stringify(['1', '2', '3', 'esc']), `three options and Esc, got ${JSON.stringify(card.keys)}`);
    expect(card.disabled && card.placeholder === 'Answer the ask above, or press Esc to cancel', `the box is disabled under the card, got ${JSON.stringify(card)}`);
    expect(card.hint === 'The ask takes the keys', `the hint, got ${card.hint}`);
    await s.screenshot('m9-chat-ask.png');
    await s.waitFor(`document.activeElement === ${q(paneSel(stubPane) + ' .chat-step[data-kind="ask"]')}`, 'the card holds the keyboard');
    await s.key('2', 'Digit2', 50);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('differently2'), 'the 2 key reached the session');
    step('fix 690: the ask is a card on the rail, the box disabled under it, and the 2 key answers it');
    await typeRaw(stubId, '\r');
    // The stub's own artifact: the Read-Host's command ends at the shell's
    // prompt with hooks landed during it, which the daemon reads as Claude
    // leaving the shell (state-machine.ts's leave), so the pane is a plain
    // shell for a moment. The Stop is posted after that, binding it again,
    // or it races the prompt and the face flips under the next step.
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'the Read-Host ended at the prompt', 10000);
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    try {
      await s.waitFor(`!${q(paneSel(stubPane) + ' .chat-step[data-kind="ask"]')} && ${q(paneSel(stubPane) + ' .chat-box')}?.disabled === false`, 'the card gone and the box back');
    } catch (err) {
      throw new Error(`${err.message}: face ${await s.evalJs(`${q(paneSel(stubPane))}?.dataset.face ?? null`)}, record ${JSON.stringify(await record(stubId))}`);
    }
    await s.waitFor(`document.activeElement === ${q(paneSel(stubPane) + ' .chat-box')} && ${q(paneSel(stubPane))}.dataset.face === 'chat'`, 'the keyboard back in the box');
    step('fix 690: the turn ends, the card goes and the box takes the keyboard again');

    // The fallback bar: Escape closes it; so does the transcript growing;
    // so does Show the terminal, which flips the face.
    const sendModel = async () => {
      await s.waitFor(`document.activeElement === ${q(paneSel(stubPane) + ' .chat-box')}`, 'the box holds the keyboard');
      await s.type('/model');
      await s.key('Enter', 'Enter', 13);
      try {
        await s.waitFor(`!!${q(paneSel(stubPane) + ' .chat-fallback')}`, 'the fallback bar', 5000);
      } catch (err) {
        throw new Error(`${err.message}: box ${JSON.stringify(await s.evalJs(`${q(paneSel(stubPane) + ' .chat-box')}?.value ?? null`))}, hint ${JSON.stringify(await s.evalJs(`${q(paneSel(stubPane) + ' .chat-hint')}?.textContent ?? null`))}, face ${await s.evalJs(`${q(paneSel(stubPane))}?.dataset.face ?? null`)}, record ${JSON.stringify(await record(stubId))?.slice(0, 200)}, stub ${stubPane}`);
      }
    };
    await sendModel();
    const words = await s.evalJs(`${q(paneSel(stubPane) + ' .chat-fallback-text')}.textContent`);
    expect(words === 'The terminal is showing a menu this view cannot draw', `the bar's words, got ${words}`);
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!${q(paneSel(stubPane) + ' .chat-fallback')}`, 'Escape closed the bar', 2000);
    await sendModel();
    fs.appendFileSync(fixture, line({ type: 'system', subtype: 'local_command', content: '<local-command-stdout>Kept model as `Opus 5.6`</local-command-stdout>', timestamp: at(80) }) + '\n');
    await s.waitFor(`!${q(paneSel(stubPane) + ' .chat-fallback')}`, 'the transcript growing closed the bar', 5000);
    await sendModel();
    await s.evalJs(`${q(paneSel(stubPane) + ' .chat-fallback-show')}.click()`);
    await s.waitFor(`${q(paneSel(stubPane))}.dataset.face === undefined && !${q(paneSel(stubPane) + ' .chat-fallback')}`, 'Show the terminal flipped the face');
    step('fix 690: /model shows the fallback bar; Escape, the transcript growing and Show the terminal each close it');
  });

  await block('ask-allow', async () => {
    // M9 fix 1199: a permission ask the mod named (a ToolAsk before the
    // dialog) heads its card with the tool, the description, the exact
    // command and the rule, and a toast's Allow once and Deny type 1 and
    // Escape into the session. A harness shows no real toast, so the press
    // is the window event main's notify-action re-dispatches as, the path
    // a real toast takes from the preload on. The fake dialog reads one
    // key and prints its code, so the screen says what arrived.
    const sel1199 = (rest) => paneSel(stubPane) + rest;
    // The stub's own artifact (the ask block's note): a command typed into
    // it that ended with hooks landed reads as Claude leaving the shell, so
    // the pane is a plain shell until a hook lands at the prompt (a Stop,
    // as the ask block posts), and then it is put back on the chat face,
    // as the footer block's backOnChat does. The stub does bind: its simId
    // passes isSessionId (packages/shared/src/session.ts), its SessionStart
    // lands, and its claudeSessionId reads sim-chat-689. What drops the id
    // is leave (packages/shared/src/state-machine.ts), fired when a typed
    // command returns to the prompt after a hook landed; a shell with no
    // claude process meets that whatever the id's shape, so a uuid simId
    // would change nothing.
    const onChat1199 = async () => {
      if ((await s.evalJs(`${q(paneSel(stubPane))}.dataset.face ?? null`)) === 'chat') return;
      await post({ hook_event_name: 'Stop', stop_hook_active: false });
      await s.waitFor(`!!${q(sel1199(' .pane-face-toggle'))}`, 'fix 1199: the face button');
      if ((await s.evalJs(`${q(paneSel(stubPane))}.dataset.face ?? null`)) !== 'chat') await s.evalJs(`${q(sel1199(' .pane-face-toggle'))}.click()`);
      await s.waitFor(`${q(paneSel(stubPane))}.dataset.face === 'chat'`, 'fix 1199: the stub on the chat face');
    };
    const dialog1199 = `cls; Write-Host ''; Write-Host ' Bash command'; Write-Host '  echo ask-1199'; Write-Host ' Do you want to proceed?'; Write-Host ' > 1. Yes'; Write-Host '   2. No'; Write-Host -NoNewline ' Esc to cancel'; $k = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('key ' + [int]$k.KeyChar); Read-Host | Out-Null\r`;
    const input1199 = { command: 'echo ask-1199', description: 'Print a marker' };
    const askTurn = async (toolUseId) => {
      await post({ hook_event_name: 'UserPromptSubmit', prompt: 'run the echo' });
      await post({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: input1199 });
      await waitRecord(stubId, (r) => r.state === 'working', 'fix 1199: the stub working', 5000);
      await typeRaw(stubId, dialog1199);
      await waitCursorRow(stubId, (row) => row.trim().endsWith('cancel'), 'fix 1199: the fake dialog waits for a key');
      await post({ hook_event_name: 'ToolAsk', tool_name: 'Bash', tool_input: input1199, tool_use_id: toolUseId, rule: 'Bash(echo:*)' });
      await post({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: input1199 });
      await s.waitFor(`!!${q(sel1199(' .chat-ask-option[data-key="2"]'))}`, 'fix 1199: the ask card with its options', 5000);
    };
    const press1199 = (toolUseId, index) =>
      s.evalJs(`window.dispatchEvent(new CustomEvent('emerald:notify-action', { detail: { sessionId: ${JSON.stringify(stubId)}, toolUseId: ${JSON.stringify(toolUseId)}, index: ${index} } }))`);
    // The key's command ends at the shell's prompt, then the call and the turn.
    const endTurn = async (toolUseId) => {
      await typeRaw(stubId, '\r');
      await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 1199: the Read-Host ended at the prompt', 10000);
      await post({ hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_use_id: toolUseId });
      await post({ hook_event_name: 'Stop', stop_hook_active: false });
      await onChat1199();
    };

    await onChat1199();
    // (a) The card's head off the mod's record.
    await askTurn('toolu_1199a');
    const card1199 = await s.evalJs(`(() => { const c = ${q(sel1199(' .chat-step[data-kind="ask"]'))}; return { heading: c.querySelector('.chat-ask-heading')?.textContent ?? null, tool: c.querySelector('.chat-ask-tool')?.textContent ?? null, desc: c.querySelector('.chat-ask-desc-line')?.textContent ?? null, command: c.querySelector('.chat-ask-command')?.textContent ?? null, why: c.querySelector('.chat-ask-why')?.textContent ?? null, screen: !!c.querySelector('.chat-ask-screen'), keys: [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key) }; })()`);
    expect(
      card1199.heading === 'Claude is asking permission' && card1199.tool === 'Bash' && card1199.desc === 'Print a marker' && card1199.command === 'echo ask-1199' && card1199.why === 'Rule: Bash(echo:*)' && !card1199.screen && JSON.stringify(card1199.keys) === JSON.stringify(['1', '2', 'esc']),
      `fix 1199: the card's head off the mod's record, got ${JSON.stringify(card1199)}`,
    );
    await s.screenshot('m9-chat-ask-1199.png');
    step('fix 1199: the ask card heads with the tool, its description, the exact command and the rule, off the mod\'s record');

    // (b) A press for another ask sends nothing and leaves the window be.
    const c0 = s.consoleLog.length;
    await press1199('toolu_other', 0);
    await sleep(800);
    expect((await cursorRow(stubId)).trim().endsWith('cancel'), `fix 1199: a stale press typed nothing, got ${JSON.stringify(await cursorRow(stubId))}`);
    expect(s.consoleLog.slice(c0).some((l) => l.includes('toast answer dropped: another ask is up')), `fix 1199: the stale press logged its drop, got ${JSON.stringify(s.consoleLog.slice(c0))}`);
    expect(s.logs.join('').includes('notification answer dropped, the window left where it is under a private EMERALD_HOME'), 'fix 1199: main left the harness window where it is');

    // (c) Allow once types 1, the quiet line says so, a second press drops.
    await press1199('toolu_1199a', 0);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('key 49'), 'fix 1199: Allow once typed 1');
    const line1199 = sel1199(' .chat-notify-answer[data-tool-use-id="toolu_1199a"]');
    await s.waitFor(`(${q(line1199)}?.textContent ?? '').includes('Allowed once from the notification:') && ${q(line1199 + ' .chat-notify-answer-command')}?.textContent === 'echo ask-1199'`, 'fix 1199: the allowed line under the reply', 5000);
    const c1 = s.consoleLog.length;
    await press1199('toolu_1199a', 0);
    await sleep(800);
    expect(s.consoleLog.slice(c1).some((l) => l.includes('toast answer dropped: already answered')), `fix 1199: a second press logged its drop, got ${JSON.stringify(s.consoleLog.slice(c1))}`);
    expect((await cursorRow(stubId)).trim().endsWith('key 49'), `fix 1199: a second press typed nothing, got ${JSON.stringify(await cursorRow(stubId))}`);
    await endTurn('toolu_1199a');

    // (d) Deny types Escape; the new prompt put the allowed line away.
    await askTurn('toolu_1199b');
    await s.waitFor(`!${q(line1199)}`, 'fix 1199: the new prompt put the allowed line away', 5000);
    await press1199('toolu_1199b', 1);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('key 27'), 'fix 1199: Deny typed Escape');
    const denied1199 = sel1199(' .chat-notify-answer[data-tool-use-id="toolu_1199b"]');
    await s.waitFor(`(${q(denied1199)}?.textContent ?? '').includes('Denied from the notification:')`, 'fix 1199: the denied line under the reply', 5000);
    await endTurn('toolu_1199b');
    try {
      await s.waitFor(`!${q(sel1199(' .chat-step[data-kind="ask"]'))} && ${q(sel1199(' .chat-box'))}?.disabled === false`, 'fix 1199: the card gone and the box back');
    } catch (err) {
      throw new Error(`${err.message}: face ${await s.evalJs(`${q(paneSel(stubPane))}?.dataset.face ?? null`)}, record ${JSON.stringify(await record(stubId))?.slice(0, 300)}`);
    }
    step('fix 1199: a toast\'s Allow once types 1 and Deny types Escape into the session, a press for another ask or a second press sends nothing, and the chat draws the quiet line');
    // The footer block flips the stub to the chat itself, so it is handed
    // back on its terminal face, as the ask block leaves it.
    await s.evalJs(`${q(sel1199(' .pane-face-toggle'))}.click()`);
    await s.waitFor(`${q(paneSel(stubPane))}.dataset.face === undefined`, 'fix 1199: the stub back on its terminal face');
  });

  await block('footer', async () => {
    // M9 fix 713: the footer's chips. The ask block left the stub on its
    // terminal face, idle or done, its screen holding the Read-Host's rows.
    const foot = (chip) => paneSel(stubPane) + ` .chat-chip[data-chip="${chip}"]`;
    const chipWord = (chip) => s.evalJs(`${q(foot(chip) + ' .chat-chip-word')}?.textContent ?? null`);
    const waitChip = async (chip, want, ms = 3000) => {
      try {
        await s.waitFor(`${q(foot(chip) + ' .chat-chip-word')}?.textContent === ${JSON.stringify(want)}`, `the ${chip} chip reading ${want}`, ms);
      } catch (err) {
        throw new Error(`${err.message}: got ${JSON.stringify(await chipWord(chip))}`);
      }
    };
    const boxHasKeys = () => s.waitFor(`document.activeElement === ${q(paneSel(stubPane) + ' .chat-box')}`, 'the box holds the keyboard');
    // Bound again as Claude if the stub's own artifact (the ask block's
    // note) took the face while a command ran.
    const backOnChat = async () => {
      await waitRecord(stubId, (r) => r.command?.state !== 'running', 'the command ended at the prompt', 10000);
      await sleep(300);
      // A command typed into the stub that ended with the conversation's
      // hooks landed is the leaving (M9 fix 360), which drops the bound id;
      // since M9 fix 871 a later status line of that conversation is the
      // departed Claude's and ignored-foreign, so the stub comes back as a
      // real Claude does, through a resume's SessionStart.
      if ((await record(stubId))?.claudeSessionId === null) {
        await post({ hook_event_name: 'SessionStart', source: 'resume' });
        await waitRecord(stubId, (r) => r.claudeSessionId !== null, 'the stub bound again after the command', 5000);
      }
      if ((await s.evalJs(`${q(paneSel(stubPane))}.dataset.face ?? null`)) !== 'chat') {
        await post({ hook_event_name: 'Stop', stop_hook_active: false });
        await s.waitFor(`!!${q(paneSel(stubPane) + ' .pane-face-toggle')}`, 'the face button again');
        if ((await s.evalJs(`${q(paneSel(stubPane))}.dataset.face ?? null`)) !== 'chat') await s.evalJs(`${q(paneSel(stubPane) + ' .pane-face-toggle')}.click()`);
        await s.waitFor(`${q(paneSel(stubPane))}.dataset.face === 'chat'`, 'the stub back on the chat face');
      }
    };

    // (a) Only the diff reads: no mode row on the screen, no status line,
    // no team; the fixture's one edit is +6 −2. M9 fix 790: the chip counts
    // only edits under the session's folder. Alone, the stub's hooks keep
    // its folder at C:/sim, where the fixture's edit is; after the ask
    // block the daemon reads Claude as gone and the shell's own prompt
    // names the folder, so the shell goes to C:\ (the edit is under it)
    // when its folder is not an ancestor of the edit.
    const under790 = (cwd) => {
      const dir = (cwd ?? '').replace(/\//g, '\\').toLowerCase();
      return 'c:\\sim\\session.ts'.startsWith(dir.endsWith('\\') ? dir : `${dir}\\`);
    };
    if (!under790((await record(stubId)).cwd)) {
      await typeRaw(stubId, "Set-Location -LiteralPath 'C:\\'\r");
      await waitRecord(stubId, (r) => under790(r.cwd), 'the shell at C:\\ for the diff read', 5000);
    }
    await s.evalJs(`${q(paneSel(stubPane) + ' .pane-face-toggle')}.click()`);
    await s.waitFor(`${q(paneSel(stubPane))}.dataset.face === 'chat'`, 'the stub on the chat face');
    await boxHasKeys();
    await sleep(1500);
    const present = await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(paneSel(stubPane) + ' .chat-chip')})].map((c) => c.dataset.chip)`);
    expect(JSON.stringify(present) === '["view","diff"]', `the view chip (fix 714) and the diff chip alone, got ${JSON.stringify(present)}`);
    const diffText = await s.evalJs(`${q(foot('diff'))}.textContent`);
    expect(diffText === '+6 −2', `the diff chip reads the fixture's edit, got ${JSON.stringify(diffText)}`);
    step('fix 713 (a): with nothing to read the mode, model and agent chips are absent; the diff chip reads +6 −2');

    // (b) M9 fix 743: the mode row off the screen, and the chip's menu of
    // the four modes. The stub prints the manual row and steps through
    // accept edits and plan on each Tab, as Claude Code's footer cycles.
    // The glyphs are built from their code points so the typed line is
    // ASCII. ConPTY hands \x1b[Z over as a Shift press (key 16) and then
    // Tab, so the loops count Tabs alone.
    const waitRow = async (test, what, ms) => {
      const until = Date.now() + ms;
      while (Date.now() < until && !(await screen(stubId)).rows.some(test)) await sleep(200);
      expect((await screen(stubId)).rows.some(test), `${what}, got ${JSON.stringify((await screen(stubId)).rows.filter((r) => r.trim() !== '').slice(-6))}`);
    };
    const modeMenu = '.menu.chat-mode-menu';
    const menuRows = (sel) => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(sel + ' .menu-item')})].map((b) => ({ label: b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') ?? '', checked: b.dataset.checked ?? null, line: b.querySelector('.menu-line')?.textContent ?? null }))`);
    const openMenu = async (chip, sel) => {
      await s.evalJs(`${q(foot(chip))}.click()`);
      try {
        await s.waitFor(`!!document.querySelector(${JSON.stringify(sel)})`, `the ${chip} menu`, 3000);
      } catch (err) {
        const seen = await s.evalJs(`(() => { const c = ${q(foot(chip))}; return { chip: !!c, open: c?.dataset.open ?? null, busy: c?.dataset.busy ?? null, face: ${q(paneSel(stubPane))}?.dataset.face ?? null, menus: [...document.querySelectorAll('.menu')].map((m) => m.className) }; })()`);
        throw new Error(`${err.message}: ${JSON.stringify(seen)}`);
      }
    };
    const pickRow = async (sel, label) => {
      await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(sel + ' .menu-item')})].find((b) => b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') === ${JSON.stringify(label)}).click()`);
      await s.waitFor(`!document.querySelector(${JSON.stringify(sel)})`, `the menu gone after ${label}`, 3000);
    };
    const escapeMenu = async (sel) => {
      await s.key('Escape', 'Escape', 27);
      await s.waitFor(`!document.querySelector(${JSON.stringify(sel)})`, 'Escape closed the menu', 2000);
    };
    const hintNow = () => s.evalJs(`${q(paneSel(stubPane) + ' .chat-hint')}?.textContent ?? null`);
    await typeRaw(stubId, `$m = @(('  ' + [char]0x23F8 + ' manual mode on'), ('  ' + [char]0x23F5 + [char]0x23F5 + ' accept edits on (shift+tab to cycle)'), ('  ' + [char]0x23F8 + ' plan mode on (shift+tab to cycle)')); $i = 0; Write-Host $m[0]; while ($i -lt 2) { $k = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown'); if ($k.VirtualKeyCode -eq 9) { $i += 1; Write-Host $m[$i] } }; Write-Host ('tabs ' + $i)\r`);
    await waitRow((r) => r.trim() === '⏸ manual mode on', 'the manual row on the screen', 10000);
    await waitChip('mode', 'Manual');
    await openMenu('mode', modeMenu);
    {
      const rows = await menuRows(modeMenu);
      const labels = await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(modeMenu + ' .menu-label')})].map((e) => e.textContent.replace(/^✓/, ''))`);
      expect(JSON.stringify(labels) === JSON.stringify(['Permission mode', 'Manual', 'Accept edits', 'Plan', 'Auto']), `the heading and the four modes, got ${JSON.stringify(labels)}`);
      const checked = rows.filter((r) => r.checked === 'true').map((r) => r.label);
      expect(JSON.stringify(checked) === '["Manual"]', `Manual ticked alone, got ${JSON.stringify(checked)}`);
      const lines = rows.filter((r) => r.line !== null).map((r) => r.line);
      const want = ['ask each time', 'auto-approve file edits and common file commands', 'research and propose changes without making them', 'no routine prompts; a reviewer model screens actions'];
      expect(JSON.stringify(lines) === JSON.stringify(want), `Claude Code's four lines in order, got ${JSON.stringify(lines)}`);
      const box = await s.evalJs(`(() => { const m = document.querySelector(${JSON.stringify(modeMenu)}).getBoundingClientRect(); const c = ${q(foot('mode'))}.getBoundingClientRect(); return { menuBottom: m.bottom, chipTop: c.top, open: ${q(foot('mode'))}.dataset.open ?? null }; })()`);
      expect(box.menuBottom <= box.chipTop + 0.5, `the menu opens above the chip, got ${JSON.stringify(box)}`);
      expect(box.open !== null, 'the chip reads data-open while its menu shows');
    }
    const t819 = Date.now();
    await pickRow(modeMenu, 'Plan');
    await waitRow((r) => r.startsWith('tabs 2'), 'two presses reached plan and the loop ended', 8000);
    await waitChip('mode', 'Plan', 3000);
    // The pick's own read follows its press by a quarter second, so the poll
    // can show Plan first; the chip ignores a click until the pick settles.
    await s.waitFor(`${q(foot('mode'))}?.dataset.busy === undefined`, 'the mode pick settled', 3000);
    expect(Date.now() - t819 < 1500, `fix 819: Plan from Manual settles in under 1.5 s, got ${Date.now() - t819} ms`);
    expect((await hintNow()) !== 'Could not reach Plan', 'no miss when Plan was reached');
    await openMenu('mode', modeMenu);
    {
      const checked = (await menuRows(modeMenu)).filter((r) => r.checked === 'true').map((r) => r.label);
      expect(JSON.stringify(checked) === '["Plan"]', `Plan ticked alone after the pick, got ${JSON.stringify(checked)}`);
    }
    await escapeMenu(modeMenu);
    await backOnChat();
    // The cap: a mode the cycle never reaches reads a miss after five
    // presses. This loop prints no mode row, so the plan row stays lowest.
    // M9 fix 827: the loop prints a ready row before its first ReadKey and the pick waits for it, in place of a fixed half second; the words are joined so the echoed command cannot pass the wait.
    await typeRaw(stubId, `Write-Host ('cap' + ' ready'); $n = 0; while ($n -lt 5) { $k = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown'); if ($k.VirtualKeyCode -eq 9) { $n += 1 } }; Write-Host ('tabs ' + $n)\r`);
    await waitRow((r) => r.trim() === 'cap ready', 'the cap loop reading keys', 10000);
    await openMenu('mode', modeMenu);
    await pickRow(modeMenu, 'Auto');
    const t819Auto = Date.now();
    {
      const r = await s.evalJs(`(() => { const c = ${q(foot('mode'))}; const k = c?.querySelector('.chat-chip-caret'); return { busy: c?.dataset.busy ?? null, word: c?.querySelector('.chat-chip-word')?.textContent ?? null, title: c?.title ?? null, ring: k === null || k === undefined ? null : getComputedStyle(k, '::after').animationName }; })()`);
      expect(r.busy === 'true' && r.word === 'Auto' && r.title === 'Switching to Auto' && r.ring === 'usage-spin', `fix 819: while the pick presses the chip reads Auto, dimmed, titled Switching to Auto, with fix 783's ring on its caret, got ${JSON.stringify(r)}`);
      // The paint read (fix 86's shape): two frames of the chip 300 ms apart
      // while it presses, logged as the same or different.
      const clip = { ...(await s.evalJs(`(() => { const { left, top, width, height } = ${q(foot('mode'))}.getBoundingClientRect(); return { x: left - 4, y: top - 4, width: width + 8, height: height + 8 }; })()`)), scale: 1 };
      const f1 = (await s.send('Page.captureScreenshot', { format: 'png', clip })).data;
      await sleep(300);
      const f2 = (await s.send('Page.captureScreenshot', { format: 'png', clip })).data;
      console.log(`[verify] fix 819 paint read: the chip's frames 300 ms apart are ${f1 === f2 ? 'the same (no ring painted)' : 'different (the ring turned)'}`);
      fs.writeFileSync(path.join(os.tmpdir(), 'emerald-verify', 'm9-chat-mode-ring-1.png'), Buffer.from(f1, 'base64'));
      fs.writeFileSync(path.join(os.tmpdir(), 'emerald-verify', 'm9-chat-mode-ring-2.png'), Buffer.from(f2, 'base64'));
    }
    try {
      await s.waitFor(`${q(paneSel(stubPane) + ' .chat-hint')}?.textContent === 'Could not reach Auto'`, 'the miss in the hint', 12000);
    } catch (err) {
      throw new Error(`${err.message}: got ${JSON.stringify(await hintNow())}`);
    }
    console.log(`[verify] note: fix 819 Auto pick to its miss in ${Date.now() - t819Auto} ms`);
    await waitRow((r) => r.startsWith('tabs 5'), 'five presses and no more', 3000);
    expect((await chipWord('mode')) === 'Plan', `the chip still reads Plan, got ${JSON.stringify(await chipWord('mode'))}`);
    await backOnChat();
    // A pick of the current mode sends nothing and clears the miss.
    await openMenu('mode', modeMenu);
    await pickRow(modeMenu, 'Plan');
    try {
      await s.waitFor(`${q(paneSel(stubPane) + ' .chat-hint')}?.textContent !== 'Could not reach Auto'`, 'the miss cleared', 1500);
    } catch (err) {
      throw new Error(`${err.message}: got ${JSON.stringify(await hintNow())}`);
    }
    step('fix 743: the mode chip opens the four modes with Claude Code\'s lines, a pick of Plan from Manual sends two Shift+Tabs and the tick moves, and Auto never reached reads Could not reach Auto after five, the chip showing the mode it is going to while it presses (fix 819)');

    // (c) M9 fix 744: the model off the status line, its effort off the
    // transcript, and the chip's menu of the models and the effort row. A
    // pick types /model <alias> or /effort <level> into the stub, which
    // echoes what it reads, with no fallback bar.
    const modelMenu = '.menu.chat-model-menu';
    await post({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' } });
    await waitChip('model', 'Opus 5.6');
    // M9 fix 799: the effort off the status line, before any assistant
    // line: the chip and the Effort row read it, a /model's line moves both
    // at once, and a line with no effort shows the model alone, which
    // leaves the chip as the fix 744 steps below were written for.
    {
      const lit = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(modelMenu + ' [data-segments="Effort"] .menu-segment')})].filter((b) => b.dataset.active !== undefined).map((b) => b.textContent)`);
      await post({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' }, effort: { level: 'high' } });
      await waitChip('model', 'Opus 5.6 · high');
      await openMenu('model', modelMenu);
      expect(JSON.stringify(await lit()) === '["high"]', `fix 799: high active alone off the status line, got ${JSON.stringify(await lit())}`);
      await escapeMenu(modelMenu);
      await post({ hook_event_name: 'StatusLine', model: { id: 'claude-sonnet-5-6', display_name: 'Sonnet 5.6' }, effort: { level: 'medium' } });
      await waitChip('model', 'Sonnet 5.6 · medium');
      await openMenu('model', modelMenu);
      expect(JSON.stringify(await lit()) === '["medium"]', `fix 799: medium active alone after the /model's line, got ${JSON.stringify(await lit())}`);
      await escapeMenu(modelMenu);
      await post({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' } });
      await waitChip('model', 'Opus 5.6');
    }
    step('fix 799: before any assistant line the chip reads Opus 5.6 · high and the Effort row lights high, off the status line; a status line for Sonnet 5.6 at medium moves both at once; a status line with no effort shows the model alone');
    fs.appendFileSync(fixture, asstLine([{ type: 'text', text: 'Effort noted.' }], 90, { effort: 'high' }) + '\n');
    await waitChip('model', 'Opus 5.6 · high', 5000);
    {
      const title = await s.evalJs(`${q(foot('model'))}.title`);
      expect(title === 'Opus 5.6 · high: model and effort. A model pick is saved as your default for new sessions, as /model does.', `the model chip's title, got ${JSON.stringify(title)}`);
    }
    await typeRaw(stubId, `foreach ($i in 1..2) { $l = Read-Host; Write-Host ('got ' + $l) }\r`);
    await sleep(500);
    const segments = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(modelMenu + ' [data-segments="Effort"] .menu-segment')})].map((b) => ({ word: b.textContent, active: b.dataset.active !== undefined }))`);
    const ticked = async () => (await menuRows(modelMenu)).filter((r) => r.checked === 'true').map((r) => r.label);
    await openMenu('model', modelMenu);
    {
      const labels = await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(modelMenu + ' .menu-item .menu-label')})].map((e) => e.textContent.replace(/^✓/, ''))`);
      const want = ['Model', 'Default', 'Opus 5.6', 'Sonnet 5.6', 'Haiku 5.5', 'Fable 5.2', 'Opus Plan'];
      expect(JSON.stringify(labels) === JSON.stringify(want), `the heading and the six models, got ${JSON.stringify(labels)}`);
      expect(JSON.stringify(await ticked()) === '["Opus 5.6"]', `Opus 5.6 ticked alone, got ${JSON.stringify(await ticked())}`);
      const segs = await segments();
      expect(JSON.stringify(segs.map((x) => x.word)) === JSON.stringify(['low', 'medium', 'high', 'xhigh', 'max']), `the five effort levels, got ${JSON.stringify(segs)}`);
      expect(JSON.stringify(segs.filter((x) => x.active).map((x) => x.word)) === '["high"]', `high active alone, got ${JSON.stringify(segs)}`);
      const box = await s.evalJs(`(() => { const m = document.querySelector(${JSON.stringify(modelMenu)}).getBoundingClientRect(); const c = ${q(foot('model'))}.getBoundingClientRect(); return { menuBottom: m.bottom, chipTop: c.top }; })()`);
      expect(box.menuBottom <= box.chipTop + 0.5, `the menu opens above the chip, got ${JSON.stringify(box)}`);
    }
    await pickRow(modelMenu, 'Sonnet 5.6');
    await waitRow((r) => r.startsWith('got /model sonnet'), 'the pick typed /model sonnet', 5000);
    await sleep(1500);
    expect((await s.evalJs(`!!${q(paneSel(stubPane) + ' .chat-fallback')}`)) === false, 'no fallback bar after a model pick');
    await openMenu('model', modelMenu);
    await s.evalJs(`${q(modelMenu + ' [data-segments="Effort"] .menu-segment[data-value="low"]')}.click()`);
    await s.waitFor(`!document.querySelector(${JSON.stringify(modelMenu)})`, 'the menu gone after the low segment', 3000);
    await waitRow((r) => r.startsWith('got /effort low'), 'the pick typed /effort low', 5000);
    await waitChip('model', 'Opus 5.6 · low', 2000);
    await post({ hook_event_name: 'StatusLine', model: { id: 'claude-sonnet-5-6', display_name: 'Sonnet 5.6' } });
    await waitChip('model', 'Sonnet 5.6 · low');
    fs.appendFileSync(fixture, asstLine([{ type: 'text', text: 'Effort changed.' }], 92, { effort: 'medium' }) + '\n');
    await waitChip('model', 'Sonnet 5.6 · medium', 5000);
    await openMenu('model', modelMenu);
    {
      expect(JSON.stringify(await ticked()) === '["Sonnet 5.6"]', `Sonnet 5.6 ticked alone, got ${JSON.stringify(await ticked())}`);
      const segs = await segments();
      expect(JSON.stringify(segs.filter((x) => x.active).map((x) => x.word)) === '["medium"]', `medium active alone, got ${JSON.stringify(segs)}`);
    }
    await escapeMenu(modelMenu);
    await backOnChat();
    step('fix 744: the model chip opens the models and the effort row; a pick of Sonnet types /model sonnet with no fallback bar, an effort pick types /effort low and the chip shows it until the transcript says otherwise');

    // M9 fix 745: the three chips' carets are drawn chevrons, centred on
    // their words. The read is on the SVG: the two spans are centred by
    // the flex row whatever the caret draws inside its own.
    {
      const offsets = [];
      for (const chip of ['mode', 'model', 'view']) {
        const r = await s.evalJs(`(() => { const c = ${q(foot(chip))}; const svg = c?.querySelector('.chat-chip-caret svg.chat-footer-chevron'); const word = c?.querySelector('.chat-chip-word'); if (!svg || !word) return null; const a = svg.getBoundingClientRect(); const b = word.getBoundingClientRect(); return { w: a.width, h: a.height, mid: a.top + a.height / 2, wordMid: b.top + b.height / 2, text: c.querySelector('.chat-chip-caret').textContent }; })()`);
        expect(r !== null, `the ${chip} chip's caret holds a chevron SVG`);
        expect(r.w === 8 && r.h === 5, `the ${chip} chevron is 8 by 5, got ${r.w} by ${r.h}`);
        expect(r.text === '', `the ${chip} caret carries no text glyph, got ${JSON.stringify(r.text)}`);
        const off = r.mid - r.wordMid;
        offsets.push(`${chip} ${off.toFixed(2)}`);
        expect(Math.abs(off) <= 1, `the ${chip} chevron centred on its word within 1 px, off by ${off}`);
      }
      console.log(`[verify] note: fix 745 chevron offsets from the words' centres: ${offsets.join(', ')}`);
    }
    step('fix 745: the three chips\' carets are 8 by 5 chevrons centred on their words within 1 px');

    // (d) The agents out, the roster card, and the agent returned.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'send a helper' });
    await post({ hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'Explore' });
    await post({ hook_event_name: 'PostToolUse', tool_name: 'Agent', tool_input: { description: 'look around', subagent_type: 'Explore' }, tool_response: { agentId: 'a1', description: 'look around', status: 'async_launched' } });
    await waitChip('agents', '1 agent');
    expect((await s.evalJs(`${q(foot('agents') + ' .chat-chip-dot')}.dataset.state`)) === 'out', 'the dot reads out');
    await s.evalJs(`${q(foot('agents'))}.click()`);
    await s.waitFor(`!!document.querySelector('.roster-popover')`, 'the roster card', 3000);
    // The press outside lands in the timeline's top left corner, clear of
    // the card (placed above the chip, over the box) and of the fold row.
    const outside = await s.evalJs(`(() => { const r = ${q(paneSel(stubPane) + ' .chat-timeline')}.getBoundingClientRect(); return { x: r.x + 4, y: r.y + 4 }; })()`);
    await s.click(outside.x, outside.y);
    await s.waitFor(`!document.querySelector('.roster-popover')`, 'a press outside closed the card', 3000);
    await post({ hook_event_name: 'SubagentStop', agent_id: 'a1', agent_type: 'Explore' });
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`${q(foot('agents') + ' .chat-chip-dot')}?.dataset.state === 'returned'`, 'the agent returned', 5000);
    await waitChip('agents', '1 agent');
    step('fix 713 (d): the agent chip reads 1 agent out, opens the roster card, and still reads 1 agent returned after the Stop');

    // (e) The diff chip opens Review changes; Ctrl+W closes it.
    await s.evalJs(`${q(foot('diff'))}.click()`);
    await s.waitFor(`!!document.querySelector('.review-tab')`, 'the review tab', 5000);
    await s.key('w', 'KeyW', 87, CTRL);
    await s.waitFor(`!document.querySelector('.review-tab')`, 'the review tab closed', 5000);
    await boxHasKeys();
    await s.screenshot('m9-chat-footer.png');
    step('fix 713 (e): the diff chip opens Review changes');

    // M9 fix 715 (a): the live line's glyph wears the title mark's colour,
    // in Classic and in Emerald.
    const skinNow = () => s.evalJs(`document.documentElement.dataset.skin ?? 'classic'`);
    const skinTo = async (skin) => {
      if ((await skinNow()) === skin) return;
      const c = await s.evalJs(`(() => { const r = document.querySelector('.title-bar-mark').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      await s.click(c.x, c.y);
      await s.waitFor(`!!document.querySelector('.app-menu')`, 'the app menu');
      await s.evalJs(`[...document.querySelectorAll('.app-menu .menu-item')].find((b) => b.querySelector('.menu-label').textContent.startsWith('Skin: ')).click()`);
      await s.waitFor(`(document.documentElement.dataset.skin ?? 'classic') === ${JSON.stringify(skin)}`, `the window on ${skin}`, 5000);
    };
    const marks = () => s.evalJs(`(() => { const p = ${q(paneSel(stubPane))}; const live = p.querySelector('.chat-live .session-mark'); const title = p.querySelector('.pane-mark'); return { live: live ? getComputedStyle(live).color : null, title: title ? getComputedStyle(title).color : null }; })()`);
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'work on it' });
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .chat-live .session-mark')}`, 'the live line', 5000);
    const classicMarks = await marks();
    expect(classicMarks.live !== null && classicMarks.live === classicMarks.title, `the live glyph wears the title mark's colour in Classic, got ${JSON.stringify(classicMarks)}`);
    await skinTo('emerald');
    const emeraldMarks = await marks();
    expect(emeraldMarks.live !== null && emeraldMarks.live === emeraldMarks.title, `and in Emerald, got ${JSON.stringify(emeraldMarks)}`);
    await skinTo('classic');
    step(`fix 715 (a): the live glyph wears the title mark's colour, ${classicMarks.live} in Classic and ${emeraldMarks.live} in Emerald`);

    // (b) The wait overlay on the chat face sits at the timeline's top
    // right, as on the terminal, clear of the ask card, the dock and the
    // last reply. Nothing is pressed before the reads: a key or a press in
    // the focused pane is a look, which takes the overlay.
    const rects = (sel) => s.evalJs(`(() => { const p = ${q(paneSel(stubPane))}; const pick = (x) => { const e = x === 'last-reply' ? [...p.querySelectorAll('.chat-reply')].at(-1) : p.querySelector(x); if (!e) return null; const { top, right, bottom, left } = e.getBoundingClientRect(); return { top, right, bottom, left }; }; return { overlay: pick('.wait-overlay'), view: pick('.chat-view'), other: pick(${JSON.stringify(sel)}), dock: pick('.chat-dock') }; })()`);
    const meets = (a, b) => a !== null && b !== null && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const placed = (r, what) => {
      expect(r.overlay !== null && r.view !== null, `the overlay and the view, got ${JSON.stringify(r)}`);
      const top = r.overlay.top - r.view.top;
      const right = r.view.right - r.overlay.right;
      console.log(`[verify] note: fix 715 ${what}: overlay ${JSON.stringify(r.overlay)}, view ${JSON.stringify(r.view)}, ${what === 'waiting' ? 'card' : 'last reply'} ${JSON.stringify(r.other)}, dock ${JSON.stringify(r.dock)}`);
      expect(top >= 0 && top < 20 && right >= 0 && right < 40, `the ${what} overlay at the chat view's top right, ${top} px down and ${right} px in`);
      expect(!meets(r.overlay, r.other) && !meets(r.overlay, r.dock), `the ${what} overlay clear of the ${what === 'waiting' ? 'ask card' : 'last reply'} and the dock`);
    };
    // A question into the pane typed in within RECENT_INPUT_MS (10 s) is
    // being answered and raises no overlay (fix 701); the steps above
    // pressed and keyed in the pane, so the read waits that out.
    await sleep(10500);
    await post({ hook_event_name: 'Notification', notification_type: 'permission_prompt', message: 'Claude needs your permission to use Bash' });
    await s.waitFor(`${q(paneSel(stubPane) + ' .wait-overlay')}?.dataset.word === 'waiting'`, 'the waiting overlay', 3000);
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .chat-step[data-kind="ask"]')}`, 'the ask card', 3000);
    placed(await rects('.chat-step[data-kind="ask"]'), 'waiting');
    await s.screenshot('m9-chat-overlay-waiting.png');
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`${q(paneSel(stubPane) + ' .wait-overlay')}?.dataset.word === 'done'`, 'the done overlay', 3000);
    placed(await rects('last-reply'), 'done');
    await s.screenshot('m9-chat-overlay-done.png');
    const corner = await s.evalJs(`(() => { const r = ${q(paneSel(stubPane) + ' .chat-timeline')}.getBoundingClientRect(); return { x: r.x + 4, y: r.y + r.height - 4 }; })()`);
    await s.click(corner.x, corner.y);
    await s.waitFor(`!${q(paneSel(stubPane) + ' .wait-overlay')}`, 'a press in the pane took the overlay', 3000);
    await s.evalJs(`${q(paneSel(stubPane) + ' .chat-box')}.focus()`);
    await s.waitFor(`document.activeElement === ${q(paneSel(stubPane) + ' .chat-box')}`, 'the box holds the keyboard');
    step('fix 715 (b): the wait overlay sits at the chat view\'s top right, clear of the ask card, the dock and the last reply, and a press takes it');
  });

  await block('views', async () => {
    // M9 fix 714: the view modes, from the footer block's state: the stub
    // on the chat face in Normal, the box holding the keyboard.
    const P = paneSel(stubPane);
    const ctrlO = async (word) => {
      await s.waitFor(`document.activeElement === ${q(P + ' .chat-box')}`, 'the box holds the keyboard');
      await s.key('o', 'KeyO', 79, CTRL);
      await waitView(stubPane, word);
    };
    const read = () =>
      s.evalJs(`(() => {
        const p = ${q(P)};
        const fold = p.querySelector('.chat-fold');
        const thinking = p.querySelector('.chat-step[data-kind="thinking"]');
        return {
          folds: p.querySelectorAll('.chat-fold').length,
          foldText: fold?.textContent ?? null,
          caret: fold?.querySelector('.chat-fold-caret')?.textContent ?? null,
          thinking: [...p.querySelectorAll('.chat-step[data-kind="thinking"] .chat-thinking-head')].map((e) => e.textContent),
          thinkingFirst: !!(thinking && fold && (thinking.compareDocumentPosition(fold) & Node.DOCUMENT_POSITION_FOLLOWING)),
          tools: p.querySelectorAll('.chat-step[data-kind="tool"]').length,
          replies: [...p.querySelectorAll('.chat-reply')].map((e) => e.textContent),
          stored: localStorage.getItem('emerald.chatPanes'),
        };
      })()`);
    await waitView(stubPane, 'Normal');
    let r = await read();
    expect(r.folds === 1 && r.foldText === 'Edited 1 file, ran 2 shell commands +6 −2 ›', `one fold row reading Edited 1 file, ran 2 shell commands +6 −2 › (fix 797), got ${JSON.stringify(r)}`);
    expect(r.thinking.length === 0 && r.tools === 0, `no thinking and no tool rows in Normal, got ${JSON.stringify(r)}`);
    expect(['Done.', 'Also done.', 'Effort noted.'].every((x) => r.replies.includes(x)), `the replies still drawn, got ${JSON.stringify(r.replies)}`);
    step('fix 714: Normal folds the turn\'s three calls into one row under Claude Code\'s sentence (fix 797) and keeps the replies');

    await ctrlO('Thinking');
    r = await read();
    expect(JSON.stringify(r.thinking) === '["Thought for 6s"]' && r.thinkingFirst && r.tools === 0, `Thinking shows the thinking above the fold, got ${JSON.stringify(r)}`);
    expect(r.stored === JSON.stringify([[stubPane, stubId, 'thinking']]), `the mode stored, got ${r.stored}`);
    await ctrlO('Verbose');
    r = await read();
    expect(r.folds === 0 && r.tools === 3, `Verbose draws every step, got ${JSON.stringify(r)}`);
    await ctrlO('Normal');
    r = await read();
    expect(r.stored === JSON.stringify([[stubPane, stubId]]), `Normal stores the pair, got ${r.stored}`);
    step('fix 714: Ctrl+O cycles Thinking, Verbose and Normal, each stored with the face');

    await s.evalJs(`${q(viewChip(stubPane))}.click()`);
    await s.waitFor(`!!document.querySelector('.menu.chat-view-menu')`, 'the view menu', 3000);
    const menu = await s.evalJs(`(() => {
      const m = document.querySelector('.menu.chat-view-menu');
      const chip = ${q(viewChip(stubPane))}.getBoundingClientRect();
      const rect = m.getBoundingClientRect();
      return {
        labels: [...m.querySelectorAll('.menu-item')].map((b) => b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') ?? ''),
        checked: [...m.querySelectorAll('.menu-item[data-checked="true"]')].map((b) => b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') ?? ''),
        bottom: rect.bottom, chipTop: chip.top, open: ${q(viewChip(stubPane))}.dataset.open ?? null,
      };
    })()`);
    expect(JSON.stringify(menu.labels) === JSON.stringify(['What the timeline shows', 'Normal', 'Thinking', 'Verbose', 'Ctrl+O cycles them']), `the menu's rows, got ${JSON.stringify(menu.labels)}`);
    expect(JSON.stringify(menu.checked) === '["Normal"]', `Normal checked alone, got ${JSON.stringify(menu.checked)}`);
    expect(menu.bottom <= menu.chipTop + 0.5, `the menu opened upward, bottom ${menu.bottom} against the chip's top ${menu.chipTop}`);
    expect(menu.open !== null, 'the chip is marked open while its menu is');
    await s.screenshot('m9-chat-views-menu.png');
    await s.evalJs(`[...document.querySelectorAll('.menu.chat-view-menu .menu-item')].find((b) => b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') === 'Thinking').click()`);
    await s.waitFor(`!document.querySelector('.menu.chat-view-menu')`, 'the menu closed', 3000);
    await waitView(stubPane, 'Thinking');
    await ctrlO('Verbose');
    await ctrlO('Normal');
    step('fix 714: the view menu opens upward with Normal checked, and a pick sets the mode');

    // Fix 753: the stub's last folded call is the passing Edit.
    const stubTone = await s.evalJs(`${q(P + ' .chat-fold')}?.dataset.tone ?? null`);
    expect(stubTone === 'done', `the stub's fold reads done, got ${stubTone}`);
    await s.evalJs(`${q(P + ' .chat-fold')}.click()`);
    await s.waitFor(`${q(P)}.querySelectorAll('.chat-step[data-kind="tool"]').length === 3 && ${q(P + ' .chat-fold-caret')}?.textContent === '⌄'`, 'the fold opened', 3000);
    await s.screenshot('m9-chat-views-open.png');
    await s.evalJs(`${q(P + ' .chat-fold')}.click()`);
    await s.waitFor(`${q(P)}.querySelectorAll('.chat-step[data-kind="tool"]').length === 0 && ${q(P + ' .chat-fold-caret')}?.textContent === '›'`, 'the fold closed', 3000);
    await s.waitFor(`document.activeElement === ${q(P + ' .chat-box')}`, 'the box holds the keyboard');
    step('fix 714: a click on the fold row opens the turn\'s calls and another folds them');
  });

  await block('story', async () => {
    // M9 fix 797: the progress lines Claude Code writes as thinking parts
    // on a thinkingDisplay "updates" line, read as replies; each stretch
    // of calls between them folded under Claude Code's sentence; and a
    // shell row's description over its command. Fix 798 adds the command
    // notes at the end. It leaves the stub in Normal, its folds closed.
    await toChat(stubPane);
    if ((await viewWord(stubPane)) !== 'Normal') await pickView(stubPane, 'Normal');
    const P = paneSel(stubPane);
    fs.appendFileSync(
      fixture,
      [
        userLine('tell the story', 150),
        asstLine([{ type: 'thinking', thinking: 'Found the stub. Now listing its folder.\n\n', signature: 'x' }], 151, { thinkingDisplay: 'updates', thinkingDurationMs: 12 }),
        asstLine([useOf('s1', 'Bash', { command: 'ls C:/sim', description: 'List the stub folder' })], 152),
        resultOf('s1', 'fixture.jsonl', 153, { toolUseResult: { stdout: 'fixture.jsonl', stderr: '', interrupted: false } }),
        asstLine([{ type: 'thinking', thinking: '', signature: 'x' }], 154, { thinkingDisplay: 'updates', thinkingDurationMs: 3000 }),
        asstLine([{ type: 'thinking', thinking: 'Found the folder listed. Now running the check.\n\n', signature: 'x' }], 155, { thinkingDisplay: 'updates', thinkingDurationMs: 9 }),
        asstLine([useOf('s2', 'Bash', { command: 'npm run verify:story', description: 'Run the story check' })], 156),
        resultOf('s2', 'PASS', 160, { toolUseResult: { stdout: 'PASS', stderr: '', interrupted: false } }),
        asstLine([{ type: 'text', text: 'Story told.' }], 162),
      ].join('\n') + '\n',
    );
    await s.waitFor(`[...${q(P)}.querySelectorAll('.chat-reply')].some((r) => r.textContent.trim() === 'Story told.')`, 'the story turn drawn', 5000);
    const storyTurn = `[...${q(P)}.querySelectorAll('.chat-turn')].find((t) => t.querySelector('.chat-prompt')?.textContent === 'tell the story')`;
    const got = await s.evalJs(`[...${storyTurn}.querySelectorAll(':scope > .chat-rail > *')].map((e) => \`\${e.dataset.kind}:\${e.dataset.kind === 'fold' ? e.querySelector('.chat-fold-text').textContent : e.textContent.trim()}\`)`);
    expect(
      JSON.stringify(got) === JSON.stringify(['update:Found the stub. Now listing its folder.', 'fold:Listed 1 directory', 'update:Found the folder listed. Now running the check.', 'fold:Ran 1 shell command', 'text:Story told.']),
      `fix 797: in Normal the turn reads update, fold, update, fold, reply under Claude Code's sentences, got ${JSON.stringify(got)}`,
    );
    await s.evalJs(`${storyTurn}.querySelector('.chat-fold').click()`);
    await s.waitFor(`${storyTurn}.querySelectorAll('.chat-step[data-kind="tool"]').length === 2`, 'the story turn unfolded', 3000);
    const rows = await s.evalJs(`[...${storyTurn}.querySelectorAll('.chat-step[data-kind="tool"]')].map((t) => [t.querySelector('.chat-tool-arg')?.textContent ?? null, t.querySelector('.chat-tool-command')?.textContent ?? null])`);
    expect(
      JSON.stringify(rows) === JSON.stringify([['List the stub folder', 'ls C:/sim'], ['Run the story check', 'npm run verify:story']]),
      `fix 797: each shell row reads its description over its command, got ${JSON.stringify(rows)}`,
    );
    await s.evalJs(`${storyTurn}.querySelector('.chat-fold').click()`);
    await s.waitFor(`${storyTurn}.querySelectorAll('.chat-step[data-kind="tool"]').length === 0`, 'the story turn folded again', 3000);
    step('fix 797: the progress lines read as replies, each stretch of calls folds under Claude Code\'s sentence, and a shell row reads its description over its command');

    // M9 fix 798: what a command printed, in the turn it lands in: the
    // rename's line after the story turn, a dialog's leftover and an
    // empty output dropped, and /effort's confirmation in its own turn.
    fs.appendFileSync(
      fixture,
      [
        line({ type: 'system', subtype: 'local_command', content: '<command-name>/rename</command-name>\n            <command-message>rename</command-message>\n            <command-args>story time</command-args>', timestamp: at(170), commandRun: { command: 'rename', args: 'story time' } }),
        line({ type: 'system', subtype: 'local_command', content: '<local-command-stdout>Session renamed to: story time</local-command-stdout>', timestamp: at(171) }),
        line({ type: 'system', subtype: 'local_command', content: '<local-command-stdout>Kept model as `Opus 5.6`</local-command-stdout>', timestamp: at(172) }),
        line({ type: 'system', subtype: 'local_command', content: '<local-command-stdout></local-command-stdout>', timestamp: at(173) }),
        userLine('<command-name>/effort</command-name>\n            <command-message>effort</command-message>\n            <command-args>medium</command-args>', 174),
        userLine('<local-command-stdout>Set effort level to medium (saved as your default for new sessions): Balanced approach with standard implementation and testing</local-command-stdout>', 175),
      ].join('\n') + '\n',
    );
    await s.waitFor(`[...${q(P)}.querySelectorAll('.chat-prompt')].some((e) => e.textContent === '/effort medium')`, 'the /effort turn drawn', 5000);
    await s.waitFor(`${q(P)}.querySelectorAll('.chat-command-note').length >= 2`, 'the command notes drawn', 3000).catch(() => {});
    const notes = await s.evalJs(`[...${q(P)}.querySelectorAll('.chat-command-note')].map((n) => [n.closest('.chat-turn')?.querySelector('.chat-prompt')?.textContent ?? null, n.querySelector('.chat-command-note-text')?.textContent ?? null])`);
    expect(
      JSON.stringify(notes) === JSON.stringify([['tell the story', 'Session renamed to: story time'], ['/effort medium', 'Set effort level to medium (saved as your default for new sessions): Balanced approach with standard implementation and testing']]),
      `fix 798: the rename's and the effort's confirmations drawn in their turns, a dialog's leftover and an empty one not, got ${JSON.stringify(notes)}`,
    );
    const box = await s.evalJs(`(() => {
      const rail = ${storyTurn}.querySelector(':scope > .chat-rail');
      const last = rail?.lastElementChild ?? null;
      const n = last?.getBoundingClientRect();
      const t = last?.querySelector('.chat-command-note-text')?.getBoundingClientRect();
      return { last: last?.className ?? null, note: n ? { left: n.left, right: n.right } : null, text: t ? { left: t.left, right: t.right } : null };
    })()`);
    expect(
      box.last === 'chat-step chat-command-note' && box.note !== null && box.text !== null && Math.abs((box.text.left + box.text.right) / 2 - (box.note.left + box.note.right) / 2) <= 2,
      `fix 798: the note centred on the rail, got ${JSON.stringify(box)}`,
    );
    step('fix 798: a command\'s printed line is a centred note in the turn it lands in; a dialog closed with no pick and an empty output print nothing');

    // M9 fix 919: a turn's length ends at its last work. The turn ends at
    // its reply three seconds in; the next prompt's bookkeeping (an away
    // summary, the queue lines, a hook attachment) lands twelve seconds
    // later, and a rename note after them is the sync point the view draws.
    const lengthTurn = `[...${q(P)}.querySelectorAll('.chat-turn')].find((t) => t.querySelector('.chat-prompt')?.textContent === 'check the length 919')`;
    const lengthTime = `(${lengthTurn})?.querySelector('.chat-prompt-time')?.textContent ?? ''`;
    fs.appendFileSync(
      fixture,
      [
        userLine('check the length 919', 176),
        asstLine([{ type: 'text', text: 'Checked.' }], 179),
        line({ type: 'system', subtype: 'stop_hook_summary', timestamp: at(179) }),
        line({ type: 'system', subtype: 'turn_duration', durationMs: 3000, timestamp: at(179) }),
      ].join('\n') + '\n',
    );
    await s.waitFor(`(${lengthTime}).endsWith(' · 3s')`, 'the length 919 turn drawn three seconds long', 5000);
    fs.appendFileSync(
      fixture,
      [
        line({ type: 'system', subtype: 'away_summary', content: 'We are checking the length.', timestamp: at(190) }),
        line({ type: 'queue-operation', operation: 'enqueue', content: 'next', timestamp: at(191) }),
        line({ type: 'queue-operation', operation: 'dequeue', timestamp: at(191) }),
        line({ type: 'attachment', attachment: { type: 'hook_success' }, timestamp: at(191) }),
        line({ type: 'system', subtype: 'local_command', content: '<local-command-stdout>Session renamed to: length 919</local-command-stdout>', timestamp: at(191) }),
      ].join('\n') + '\n',
    );
    await s.waitFor(`[...((${lengthTurn})?.querySelectorAll('.chat-command-note-text') ?? [])].some((n) => n.textContent === 'Session renamed to: length 919')`, 'the length 919 rename note drawn', 5000);
    const length919 = await s.evalJs(lengthTime);
    expect(length919.endsWith(' · 3s'), `fix 919: the turn's length stays at its reply, got ${JSON.stringify(length919)}`);
    step('fix 919: a turn\'s length ends at its last work; an away summary, the queue lines and an attachment after it leave the length alone');

    // M9 fix 920: a compaction lands in the length 919 turn as Claude Code
    // writes it: the boundary, an attachment, the summary marked
    // isCompactSummary and the idle line. It is a centred note with its
    // size and the summary a closed fold, never a prompt bubble.
    const prompts920 = await s.evalJs(`${q(P)}.querySelectorAll('.chat-prompt').length`);
    fs.appendFileSync(
      fixture,
      [
        line({ type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted', level: 'info', compactMetadata: { trigger: 'auto', preTokens: 410523, durationMs: 46695 }, timestamp: at(192), uuid: 'verify-920-b' }),
        line({ type: 'attachment', attachment: { type: 'date' }, timestamp: at(192) }),
        userLine('This session is being continued from a previous conversation that ran out of context. The summary below covers the earlier portion of the conversation.\n\nSummary:\nThe length was checked.', 192, { isCompactSummary: true, isVisibleInTranscriptOnly: true, promptId: 'verify-920' }),
        line({ type: 'system', subtype: 'informational', content: 'Compacted while idle, before the prompt cache expired', timestamp: at(193) }),
      ].join('\n') + '\n',
    );
    const compact920 = `(${lengthTurn})?.querySelector('.chat-compact')`;
    await s.waitFor(`!!(${compact920})?.querySelector('.chat-compact-fold')`, 'the compaction drawn with its summary fold', 5000);
    const read920 = () =>
      s.evalJs(`(() => {
        const c = ${compact920};
        const fold = c.querySelector('.chat-compact-fold');
        return {
          compacts: (${lengthTurn}).querySelectorAll('.chat-compact').length,
          text: c.querySelector('.chat-compact-note-text')?.textContent ?? null,
          prompts: ${q(P)}.querySelectorAll('.chat-prompt').length,
          summaryPrompt: [...${q(P)}.querySelectorAll('.chat-prompt')].some((e) => e.textContent.includes('This session is being continued')),
          open: fold.hasAttribute('data-open'),
          summary: c.querySelector('.chat-compact-summary')?.textContent ?? null,
          time: (${lengthTurn}).querySelector('.chat-prompt-time')?.textContent ?? '',
        };
      })()`);
    const closed920 = await read920();
    expect(
      closed920.compacts === 1 && closed920.text === 'Conversation compacted automatically · 411k tokens' && closed920.prompts === prompts920 && !closed920.summaryPrompt && !closed920.open && closed920.summary === null,
      `fix 920: one centred note with its size, no prompt bubble for the summary, the fold closed, got ${JSON.stringify(closed920)} against ${prompts920} prompts before`,
    );
    await s.evalJs(`(${compact920}).querySelector('.chat-compact-fold').click()`);
    await s.waitFor(`!!(${compact920})?.querySelector('.chat-compact-summary')`, 'the compaction summary opened', 3000);
    const open920 = await read920();
    expect(open920.open && (open920.summary ?? '').startsWith('This session is being continued'), `fix 920: the fold opens on the summary, got ${JSON.stringify(open920)}`);
    await s.evalJs(`(${compact920}).querySelector('.chat-compact-fold').click()`);
    await s.waitFor(`!(${compact920})?.querySelector('.chat-compact-summary')`, 'the compaction summary closed', 3000);
    expect(open920.time.endsWith(' · 3s'), `fix 920: the compaction leaves the turn's length alone, got ${JSON.stringify(open920.time)}`);
    step('fix 920: a compaction is a centred note with its size, the summary a closed fold under it, never a prompt bubble, and the turn\'s length untouched');

    // M9 fix 956: a /compact typed in the box or the terminal as Claude Code
    // writes it: the plain prompt, the boundary, the summary, the caveat, the
    // <command-name> line (the prompt again) and the stdout with its ctrl+o
    // line, all but the boundary on one promptId. One prompt bubble with the
    // compaction note under it, not two bubbles and a stray note.
    const prompts956 = await s.evalJs(`${q(P)}.querySelectorAll('.chat-prompt').length`);
    fs.appendFileSync(
      fixture,
      [
        userLine('/compact', 193.2, { promptId: 'verify-956' }),
        line({ type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted', level: 'info', compactMetadata: { trigger: 'manual', preTokens: 64000 }, timestamp: at(193.7), uuid: 'verify-956-b' }),
        userLine('This session is being continued from a previous conversation that ran out of context.\n\nSummary:\nThe typed compaction.', 193.6, { isCompactSummary: true, isVisibleInTranscriptOnly: true, promptId: 'verify-956' }),
        userLine('<local-command-caveat>Caveat: the messages below were generated by the user while running local commands.</local-command-caveat>', 193.25, { isMeta: true, promptId: 'verify-956' }),
        userLine('<command-name>/compact</command-name>\n            <command-message>compact</command-message>\n            <command-args></command-args>', 193.25, { promptId: 'verify-956' }),
        userLine('<local-command-stdout>\u001b[2mCompacted (ctrl+o to see full summary)\u001b[22m</local-command-stdout>', 193.8, { promptId: 'verify-956' }),
      ].join('\n') + '\n',
    );
    const compactTurn956 = `[...${q(P)}.querySelectorAll('.chat-turn')].find((t) => t.querySelector('.chat-prompt')?.textContent.includes('/compact') && !!t.querySelector('.chat-compact'))`;
    await s.waitFor(`!!(${compactTurn956})`, 'the typed /compact drawn as a prompt with its compaction note', 5000);
    const read956 = await s.evalJs(`(() => {
      const t = ${compactTurn956};
      return {
        prompts: ${q(P)}.querySelectorAll('.chat-prompt').length,
        bubbles: [...${q(P)}.querySelectorAll('.chat-prompt')].filter((e) => e.textContent.trim().replace(/\\s+/g, ' ').includes('/compact')).length,
        note: t.querySelector('.chat-compact-note-text')?.textContent ?? null,
        stray: [...t.querySelectorAll('.chat-command-note-text')].some((e) => e.textContent.trim().startsWith('Compacted')),
      };
    })()`);
    expect(
      read956.prompts === prompts956 + 1 && read956.bubbles === 1 && read956.note === 'Conversation compacted · 64k tokens' && !read956.stray,
      `fix 956: one /compact bubble with its note under it and no ctrl+o line, got ${JSON.stringify(read956)} against ${prompts956} prompts before`,
    );
    step('fix 956: a typed /compact is one prompt bubble with its compaction note under it, its ctrl+o line dropped');

    // M9 fix 993: the same six lines as Claude Code 2.1.306 once wrote them,
    // the plain prompt on one promptId and the summary, the caveat, the
    // command line and the stdout on another. The boundary between them
    // marks the command line as the prompt again, so still one bubble.
    const prompts993 = await s.evalJs(`${q(P)}.querySelectorAll('.chat-prompt').length`);
    fs.appendFileSync(
      fixture,
      [
        userLine('/compact', 193.82, { promptId: 'verify-993-a' }),
        line({ type: 'system', subtype: 'compact_boundary', content: 'Conversation compacted', level: 'info', compactMetadata: { trigger: 'manual', preTokens: 49513 }, timestamp: at(193.9), uuid: 'verify-993-boundary' }),
        userLine('This session is being continued from a previous conversation that ran out of context.\n\nSummary:\nThe compaction on two promptIds.', 193.88, { isCompactSummary: true, isVisibleInTranscriptOnly: true, promptId: 'verify-993-b' }),
        userLine('<local-command-caveat>Caveat: the messages below were generated by the user while running local commands.</local-command-caveat>', 193.83, { isMeta: true, promptId: 'verify-993-b' }),
        userLine('<command-name>/compact</command-name>\n            <command-message>compact</command-message>\n            <command-args></command-args>', 193.83, { promptId: 'verify-993-b' }),
        userLine('<local-command-stdout>\u001b[2mCompacted (ctrl+o to see full summary)\u001b[22m</local-command-stdout>', 193.92, { promptId: 'verify-993-b' }),
      ].join('\n') + '\n',
    );
    const compactTurns993 = `[...${q(P)}.querySelectorAll('.chat-turn')].filter((t) => t.querySelector('.chat-prompt')?.textContent.includes('/compact') && !!t.querySelector('.chat-compact'))`;
    await s.waitFor(`(${compactTurns993}).length >= 2`, 'the second typed /compact drawn with its compaction note', 5000);
    const read993 = await s.evalJs(`(() => {
      const turns = [...${q(P)}.querySelectorAll('.chat-turn')].filter((t) => t.querySelector('.chat-prompt')?.textContent.includes('/compact'));
      const t = turns[turns.length - 1];
      return {
        prompts: ${q(P)}.querySelectorAll('.chat-prompt').length,
        turns: turns.length,
        note: t?.querySelector('.chat-compact-note-text')?.textContent ?? null,
        stray: t ? [...t.querySelectorAll('.chat-command-note-text')].some((e) => e.textContent.trim().startsWith('Compacted')) : null,
      };
    })()`);
    expect(
      read993.prompts === prompts993 + 1 && read993.turns === 2 && read993.note === 'Conversation compacted · 50k tokens' && read993.stray === false,
      `fix 993: one more /compact bubble with its note under it, got ${JSON.stringify(read993)} against ${prompts993} prompts before`,
    );
    step('fix 993: a typed /compact written on two promptIds is one prompt bubble with its compaction note under it');

    // M9 fix 921: a bash run as Claude Code writes it, the input stamped
    // with the run's start, the output with Windows line ends and escaped
    // text, then Claude's answer. It opens a turn of its own with no prompt
    // bubble; the story block ends on it, its reply last.
    fs.appendFileSync(
      fixture,
      [
        userLine('<bash-input> echo b921</bash-input>', 194, { promptId: 'verify-921', uuid: 'verify-921-in' }),
        userLine('<bash-stdout>one\r\ntwo\r\nthree\r\nfour\r\nfive a &lt;b&gt;</bash-stdout><bash-stderr>warn921</bash-stderr>', 196, { promptId: 'verify-921', turnOrigin: 'human', uuid: 'verify-921-out' }),
        asstLine([{ type: 'text', text: 'Ran it.' }], 198),
      ].join('\n') + '\n',
    );
    const bashTurn = `[...${q(P)}.querySelectorAll('.chat-turn')].find((t) => !t.querySelector('.chat-prompt') && !!t.querySelector('.chat-bash'))`;
    await s.waitFor(`!!(${bashTurn})?.querySelector('.chat-bash-out') && [...(${bashTurn}).querySelectorAll('.chat-reply')].some((r) => r.textContent.trim() === 'Ran it.')`, 'the bash run drawn in a turn of its own with its answer', 5000);
    const read921 = () =>
      s.evalJs(`(() => {
        const t = ${bashTurn};
        const b = t.querySelector('.chat-bash');
        const probe = (name) => { const sp = document.createElement('span'); sp.style.color = 'var(' + name + ')'; ${q(P)}.querySelector('.chat-view').appendChild(sp); const c = getComputedStyle(sp).color; sp.remove(); return c; };
        const mark = b.querySelector('.chat-bash-mark');
        const err = b.querySelector('.chat-bash-err');
        return {
          command: b.querySelector('.chat-bash-command')?.textContent ?? null,
          time: b.querySelector('.chat-bash-time')?.textContent ?? null,
          mark: mark?.textContent ?? null, markColor: mark ? getComputedStyle(mark).color : null, pink: probe('--bash-mode'),
          out: b.querySelector('.chat-bash-out')?.textContent ?? null,
          more: [...b.querySelectorAll('.chat-bash-more')].map((m) => [m.dataset.part, m.textContent]),
          err: err?.textContent ?? null, errColor: err ? getComputedStyle(err).color : null, red: probe('--error'),
          reply: [...t.querySelectorAll('.chat-reply')].at(-1)?.textContent.trim() ?? null,
          length: (${lengthTurn})?.querySelector('.chat-prompt-time')?.textContent ?? '',
        };
      })()`);
    const cut921 = await read921();
    expect(
      cut921.command === 'echo b921' && cut921.mark === '!' && cut921.markColor === cut921.pink && cut921.out === 'one\ntwo\nthree' && JSON.stringify(cut921.more) === JSON.stringify([['stdout', '… +2 lines']]),
      `fix 921: the command after a pink !, three lines of output and +2 lines, got ${JSON.stringify(cut921)}`,
    );
    expect(cut921.err === 'warn921' && cut921.errColor === cut921.red && cut921.reply === 'Ran it.' && cut921.length.endsWith(' · 3s'), `fix 921: the stderr in red, Claude's answer under it, the length 919 turn untouched, got ${JSON.stringify(cut921)}`);
    expect(/^\d\d:\d\d · 4s$/.test(cut921.time ?? ''), `fix 958: the bash turn's head shows its time and length, got ${JSON.stringify(cut921.time)}`);
    await s.evalJs(`(${bashTurn}).querySelector('.chat-bash-more').click()`);
    await s.waitFor(`!(${bashTurn})?.querySelector('.chat-bash-more')`, 'the bash output opened whole', 3000);
    const whole921 = await read921();
    expect(whole921.out === 'one\ntwo\nthree\nfour\nfive a <b>' && whole921.more.length === 0, `fix 921: +2 lines opens the five lines in place, got ${JSON.stringify(whole921)}`);
    step('fix 921: a bash run is one block in a turn of its own, the command after a pink !, three lines of output with the rest behind +N lines, the stderr in red, and Claude\'s answer under it');
    step('fix 958: a bash run\'s head shows its turn\'s time and length at the right, as a prompt row does');

    // M9 fix 977: a /rename typed while Claude works writes a custom-title
    // line (and agent-name) alone, no stdout; the title draws the note, and
    // the same title written again later in the turn draws nothing more.
    fs.appendFileSync(
      fixture,
      [
        userLine('rename while working 977', 198.4),
        asstLine([useOf('r977', 'Bash', { command: 'echo r977', description: 'Run the rename check' })], 198.5),
        line({ type: 'custom-title', customTitle: 'mid turn 977', sessionId: 'sim-chat-977' }),
        line({ type: 'agent-name', agentName: 'mid turn 977', sessionId: 'sim-chat-977' }),
        resultOf('r977', 'r977', 198.7, { toolUseResult: { stdout: 'r977', stderr: '', interrupted: false } }),
        line({ type: 'custom-title', customTitle: 'mid turn 977', sessionId: 'sim-chat-977' }),
        asstLine([{ type: 'text', text: 'Renamed while working.' }], 198.9),
      ].join('\n') + '\n',
    );
    const turn977 = `[...${q(P)}.querySelectorAll('.chat-turn')].find((t) => t.querySelector('.chat-prompt')?.textContent === 'rename while working 977')`;
    await s.waitFor(`(${turn977})?.textContent.includes('Renamed while working.') === true`, 'fix 977: the turn\'s reply drawn', 5000);
    const notes977 = await s.evalJs(`[...(${turn977}).querySelectorAll('.chat-command-note-text')].map((n) => n.textContent)`);
    expect(JSON.stringify(notes977) === JSON.stringify(['Session renamed to: mid turn 977']), `fix 977: the turn's rename notes, got ${JSON.stringify(notes977)}`);
    step('fix 977: a /rename typed while Claude works draws its rename note in that turn, once, off the custom-title line');
  });

  await block('reply', async () => {
    // M9 fix 716: a reply rendered as Markdown, its inline path and its
    // relative link live. The session's folder is the fixture's, so the
    // note written there is a file inside it.
    await toChat(stubPane);
    await toVerbose(stubPane);
    const folder = longFixtureDir();
    const notes = path.join(folder, 'notes-716.md');
    fs.writeFileSync(notes, '# notes\n');
    // After the ask block the daemon has read Claude as leaving the shell
    // (its Read-Host), and a shell is where its prompt says, so the stub's
    // shell moves to the fixture folder before the hooks bind it again.
    const norm = (p) => (p ?? '').replace(/\//g, '\\').toLowerCase();
    await typeRaw(stubId, `Set-Location -LiteralPath '${folder}'\r`);
    await waitRecord(stubId, (r) => norm(r.cwd) === norm(folder), 'the shell in the fixture folder', 5000);
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'explain the fix', cwd: folder });
    await post({ hook_event_name: 'Stop', stop_hook_active: false, cwd: folder });
    await waitRecord(stubId, (r) => norm(r.cwd) === norm(folder), 'the stub in the fixture folder', 5000);
    fs.appendFileSync(fixture, [userLine('explain the fix', 200), asstLine([{ type: 'text', text: 'Fixed it:\n\n- **Why:** the key went to the page\n- the notes are in `notes-716.md` and [the plan](notes-716.md)\n\n```\nnpm run verify:browser\n```' }], 201)].join('\n') + '\n');
    const last = `[...${q(paneSel(stubPane))}.querySelectorAll('.chat-reply')].at(-1)`;
    await s.waitFor(`!!${last}?.querySelector('code.chat-path[data-path]')`, 'the reply drawn with its path live', 5000);
    const r = await s.evalJs(`(() => { const e = ${last}; const a = e.querySelector('a[data-path]'); return { strong: e.querySelector('strong')?.textContent ?? null, li: e.querySelectorAll('li').length, pre: e.querySelector('pre code')?.textContent.trim() ?? null, text: e.textContent, code: e.querySelector('code.chat-path')?.dataset.path ?? null, link: a?.dataset.path ?? null, href: a?.hasAttribute('href') ?? null, first: e.firstElementChild?.className ?? null }; })()`);
    expect(r.strong === 'Why:', `the bold, got ${JSON.stringify(r)}`);
    expect(r.li === 2, `two list items, got ${r.li}`);
    expect(r.pre === 'npm run verify:browser', `the fenced block, got ${r.pre}`);
    expect(!r.text.includes('**') && !r.text.includes('`'), `no Markdown marks in the text, got ${JSON.stringify(r.text)}`);
    expect(r.code === notes && r.link === notes && r.href === false, `the code span and the link carry the note's path, got ${JSON.stringify(r)}`);
    expect(r.first === 'chat-md', `the Markdown first, no tick cell (fix 891), got ${r.first}`);
    step('fix 716: the reply is rendered Markdown, bold, a list, a fenced block, and its inline path and relative link are live');
    // M9 fix 978: the fenced block's copy button, empty and outside the pre;
    // a click copies the block whole, keeps the box's focus and shows the note.
    const c978 = await s.evalJs(`(() => { const e = ${last}; const b = e.querySelector('.chat-code > button.chat-code-copy'); const clone = e.cloneNode(true); clone.querySelectorAll('.chat-code-copy').forEach((x) => x.remove()); return { button: !!b, empty: b !== null && b.textContent === '' && b.childElementCount === 0, label: b?.getAttribute('aria-label') ?? null, pre: !!e.querySelector('.chat-code > pre > code'), same: clone.textContent === e.textContent }; })()`);
    expect(c978.button && c978.empty && c978.label === 'Copy' && c978.pre && c978.same, `fix 978: an empty copy button beside the block's pre, the reply's text unchanged, got ${JSON.stringify(c978)}`);
    await s.evalJs(`window.emerald.clipboard.write('before-978')`);
    const box978 = paneSel(stubPane) + ' .chat-box';
    await s.evalJs(`${q(box978)}.focus()`);
    const at978 = await s.evalJs(`(() => { const b = ${last}.querySelector('.chat-code-copy'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    await s.click(at978.x, at978.y);
    await s.waitFor(`window.emerald.clipboard.read().then((c) => c.text === 'npm run verify:browser' && document.querySelector('.corner-note')?.textContent === 'Copied 22 characters')`, 'fix 978: the block copied whole with its note', 3000);
    expect(await s.evalJs(`document.activeElement === ${q(box978)}`), 'fix 978: the box keeps the focus through the click');
    console.log(`[verify] fix 978: ${await s.screenshot('chat-978-copy.png')}`);
    await s.waitFor(`!document.querySelector('.corner-note')`, 'the corner note gone', 4000);
    step('fix 978: a fenced block in a reply carries an empty copy button that copies the block whole, its trailing newline trimmed, with the corner note and the box keeping the focus');
    // M9 fix 979: the reply's time from its stamp, hidden until the pointer is on it.
    const want979 = await s.evalJs(`(() => { const d = new Date(Date.parse(${JSON.stringify(at(201))})); return { time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }), full: d.toLocaleString([], { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) }; })()`);
    const read979 = () => s.evalJs(`(() => { const e = ${last}; const a = getComputedStyle(e, '::after'); return { time: e.dataset.time ?? null, title: e.getAttribute('title'), opacity: a.opacity, top: parseFloat(a.top), right: a.right, height: e.offsetHeight }; })()`);
    // fix 978's click left the pointer on the block, so it moves off first.
    await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 300 });
    await s.waitFor(`getComputedStyle(${last}, '::after').opacity === '0'`, 'fix 979: the time hidden with the pointer away', 8000);
    const off979 = await read979();
    expect(off979.time === want979.time && off979.title === want979.full, `fix 979: the reply's time and its tooltip, got ${JSON.stringify(off979)} against ${JSON.stringify(want979)}`);
    expect(off979.opacity === '0' && off979.top >= off979.height - 0.5 && off979.right === '0px', `fix 979: the time hidden, under the bubble at its right edge, got ${JSON.stringify(off979)}`);
    await s.evalJs(`${last}.setAttribute('data-v979', '')`);
    await s.send('DOM.enable');
    await s.send('CSS.enable');
    const doc979 = await s.send('DOM.getDocument', { depth: 0 });
    const node979 = await s.send('DOM.querySelector', { nodeId: doc979.root.nodeId, selector: '[data-v979]' });
    await s.send('CSS.forcePseudoState', { nodeId: node979.nodeId, forcedPseudoClasses: ['hover'] });
    await s.waitFor(`getComputedStyle(${last}, '::after').opacity === '1'`, 'fix 979: the time shown under the pointer', 2000);
    console.log(`[verify] fix 979: ${await s.screenshot('chat-979-hover.png')}`);
    await s.send('CSS.forcePseudoState', { nodeId: node979.nodeId, forcedPseudoClasses: [] });
    await s.evalJs(`${last}.removeAttribute('data-v979')`);
    step('fix 979: a reply carries its time under its right edge, hidden until the pointer is on it, with the date and time in its tooltip');
  });

  await block('paths', async () => {
    // M9 fix 717: the reply block's inline path, clicked and right-clicked.
    await toChat(stubPane);
    await toVerbose(stubPane);
    const notes = path.join(longFixtureDir(), 'notes-716.md');
    const code = `[...${q(paneSel(stubPane))}.querySelectorAll('.chat-reply')].at(-1)?.querySelector('code.chat-path')`;
    await s.waitFor(`!!${code}`, 'the reply with its path link', 5000);
    await s.evalJs(`${code}.click()`);
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === ${JSON.stringify(notes)}`, 'the path opened in a tab', 5000);
    await s.evalJs(`${q('.tab[data-tab="panes"]')}.click()`);
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === 'panes'`, 'back on the panes tab', 5000);
    const centre = async () => {
      const { x, y, width, height } = await s.evalJs(`(() => { const { x, y, width, height } = ${code}.getBoundingClientRect(); return { x, y, width, height }; })()`);
      return { x: x + width / 2, y: y + height / 2 };
    };
    let c = await centre();
    await s.rightClick(c.x, c.y);
    await s.waitFor(`!!${q('.chat-path-menu')}`, 'the path menu', 3000);
    const menu = await s.evalJs(`(() => { const m = ${q('.chat-path-menu')}; return { labels: [...m.querySelectorAll('.menu-item .menu-label')].map((e) => e.textContent).join(','), path: m.dataset.path ?? null, paneMenu: !!${q('.pane-menu')} }; })()`);
    expect(menu.labels === 'Open in a tab,Open in a pane,Open with Windows,Reveal in Explorer,Mention in the message,Copy path', `the menu's items, got ${menu.labels}`);
    expect(menu.path === notes && !menu.paneMenu, `the menu on the path and no pane menu, got ${JSON.stringify(menu)}`);
    await s.evalJs(`window.__mention = null; window.addEventListener('emerald:chat-mention', (e) => { window.__mention = e.detail; }, { once: true })`);
    const pick = (label) => s.evalJs(`[...document.querySelectorAll('.chat-path-menu .menu-item')].find((b) => b.querySelector('.menu-label').textContent === ${JSON.stringify(label)}).click()`);
    await pick('Mention in the message');
    await s.waitFor(`window.__mention !== null`, 'the mention dispatched', 3000);
    const mention = await s.evalJs('window.__mention');
    expect(JSON.stringify(mention) === JSON.stringify({ paneId: stubPane, path: notes }), `the mention's detail, got ${JSON.stringify(mention)}`);
    // On the merged tree the box takes the mention; later blocks start on
    // an empty box.
    await s.evalJs(`(() => { const b = ${q(paneSel(stubPane) + ' .chat-box')}; b.focus(); b.select(); })()`);
    await s.key('Delete', 'Delete', 46);
    c = await centre();
    await s.rightClick(c.x, c.y);
    await s.waitFor(`!!${q('.chat-path-menu')}`, 'the path menu again', 3000);
    await pick('Copy path');
    await s.waitFor(`window.emerald.clipboard.read().then((r) => r.text === ${JSON.stringify(notes)})`, 'Copy path puts the path on the clipboard', 3000);
    step('fix 717: a path in a reply opens in a tab, and its menu offers the rail\'s items, mentions it and copies it');
  });

  await block('beside', async () => {
    // M9 fixes 863 and 864: a reply's web link and two pictures outside the
    // session's folder, one in a code span and one bare in the text, each
    // Ctrl+clicked into a pane beside the chat's pane; the link's plain
    // click and middle-click still go to the browser, which under this
    // private home is a held line in main.log, and the bare picture's plain
    // click is a tab. The discard port refuses at once, so the guest reaches
    // no network. The block ends as it started, one pane on the chat face.
    await toChat(stubPane);
    const url863 = 'http://127.0.0.1:9/863';
    const mainLog = path.join(emeraldHome, 'logs', 'main.log');
    const heldCount = () => {
      try {
        return fs.readFileSync(mainLog, 'utf8').split('\n').filter((l) => l.includes(`link held under a private EMERALD_HOME: ${url863}`)).length;
      } catch {
        return 0;
      }
    };
    // A sibling of the stub's folder (chat-689), so outside it.
    const outside = path.join(fs.realpathSync.native(emeraldHome), 'chat-864');
    fs.mkdirSync(outside, { recursive: true });
    const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
    const frame = path.join(outside, 'frame-864.png');
    const coded = path.join(outside, 'code-864.png');
    fs.writeFileSync(frame, pixel);
    fs.writeFileSync(coded, pixel);
    fs.appendFileSync(fixture, [userLine('open the page and the frames', 250), asstLine([{ type: 'text', text: `The page is [here](${url863}); the frame is ${frame}, and the other is \`${coded}\`.` }], 251)].join('\n') + '\n');
    const lastReply = `[...${q(paneSel(stubPane))}.querySelectorAll('.chat-reply')].at(-1)`;
    const link = `${lastReply}?.querySelector(${JSON.stringify(`a[href="${url863}"]`)})`;
    const bare = `[...(${lastReply}?.querySelectorAll('span.chat-path') ?? [])].find((e) => e.dataset.path === ${JSON.stringify(frame)})`;
    const code = `[...(${lastReply}?.querySelectorAll('code.chat-path') ?? [])].find((e) => e.dataset.path === ${JSON.stringify(coded)})`;
    await s.waitFor(`!!${link} && !!${bare} && !!${code}`, 'the reply with its web link and both pictures live', 5000);
    const clickOn = (el, extra) => s.evalJs(`${el}.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0${extra} }))`);
    const splitHolding = (node, id) => (node.kind !== 'split' ? null : node.first.id === id || node.second.id === id ? node : (splitHolding(node.first, id) ?? splitHolding(node.second, id)));
    const leafWith = async (view) => leaves(await getLayout(s)).find((p) => JSON.stringify(p.view) === JSON.stringify(view)) ?? null;
    const waitLeaf = async (view, what) => {
      const until = Date.now() + 5000;
      while ((await leafWith(view)) === null && Date.now() < until) await sleep(150);
      const leaf = await leafWith(view);
      expect(leaf !== null, `${what}, got ${JSON.stringify(leaves(await getLayout(s)).map((p) => p.view))}`);
      return leaf;
    };
    const besideStub = async (leaf, what) => {
      const split = splitHolding((await getLayout(s)).root, leaf.id);
      expect(split !== null && split.direction === 'row' && split.first.id === stubPane && split.second.id === leaf.id, `${what} beside the chat's pane, got ${JSON.stringify(split && { direction: split.direction, first: split.first.id, second: split.second.id })}`);
    };
    const closePane = async (id) => {
      await s.evalJs(`${q(`[data-pane-id=${JSON.stringify(id)}] .pane-hide`)}.click()`);
      await s.waitFor(`!${q(`[data-pane-id=${JSON.stringify(id)}]`)}`, 'the pane beside closed', 5000);
    };
    const fileTabs = () => s.evalJs(`document.querySelectorAll('.tab-file').length`);
    const tabsBefore = await fileTabs();
    // (a) The picture in a code span, Ctrl+clicked.
    await clickOn(code, ', ctrlKey: true');
    const picture = await waitLeaf({ kind: 'file', path: coded }, 'the Ctrl+click opened a file pane on the picture');
    await besideStub(picture, 'the picture pane');
    expect((await fileTabs()) === tabsBefore, 'the Ctrl+click opened no tab');
    expect(await s.evalJs(`document.querySelector('.tab-strip')?.dataset.activeTab === 'panes'`), 'the panes still in front');
    expect((await getLayout(s)).focusedPaneId === picture.id, 'the picture pane focused');
    // (b) The web link, Ctrl+clicked with the picture pane focused: beside
    // the pane clicked in, never the focused one.
    await clickOn(link, ', ctrlKey: true');
    const page = await waitLeaf({ kind: 'browser', url: url863 }, 'the Ctrl+click opened a browser pane on the link');
    await besideStub(page, 'the browser pane');
    expect(heldCount() === 0, `the Ctrl+click sent nothing to the browser, got ${heldCount()} held lines`);
    await s.screenshot('m9-chat-fix864-beside.png');
    // (c) Both closed.
    await closePane(page.id);
    await closePane(picture.id);
    await s.waitFor(`document.querySelectorAll('.pane').length === 1`, 'one pane again', 5000);
    // (d) The link's plain click and middle-click go to the browser.
    await clickOn(link, '');
    await s.evalJs(`${link}.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 1 }))`);
    {
      const until = Date.now() + 3000;
      while (heldCount() < 2 && Date.now() < until) await sleep(100);
    }
    expect(heldCount() === 2, `a plain click and a middle-click each went to the browser, got ${heldCount()} held lines`);
    step('fix 863: a reply\'s web link Ctrl+clicked opens a browser pane beside the chat\'s pane, and a plain click and a middle-click still go to the browser');
    // (e) The bare picture's plain click is a tab.
    await clickOn(bare, '');
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === ${JSON.stringify(frame)}`, 'the plain click opened the picture in a tab', 5000);
    await s.evalJs(`${q(`.tab-file[data-tab=${JSON.stringify(frame)}] .tab-close`)}.click()`);
    await s.evalJs(`${q('.tab[data-tab="panes"]')}.click()`);
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === 'panes'`, 'back on the panes tab', 5000);
    step('fix 864: a picture outside the folder is a link in a code span and bare in the text; a Ctrl+click opens it in a file pane beside the chat\'s pane, a plain click in a tab, and a web link Ctrl+clicked goes beside the pane clicked in, not the focused one');
    // (f) M9 fix 892: a markdown path at a line opens on Rendered, scrolled to
    // the block holding the line and lit, in a pane beside and in a tab.
    const notes892 = path.join(longFixtureDir(), 'notes-892.md');
    const filler = (from) => Array.from({ length: 40 }, (_, k) => [`Filler paragraph ${from + k}.`, '']).flat();
    fs.writeFileSync(notes892, ['# Notes 892', '', ...filler(1), '## Later', '', 'The block for line 86 starts here,', 'and line 86 is inside it,', 'and it ends here.', '', ...filler(41)].join('\n'));
    fs.appendFileSync(fixture, [userLine('show me the notes', 255), asstLine([{ type: 'text', text: 'The block is at `notes-892.md:86`.' }], 256)].join('\n') + '\n');
    const notesCode = `${lastReply}?.querySelector('code.chat-path[data-line="86"]')`;
    await s.waitFor(`!!${notesCode}`, 'the reply with the notes path at a line', 5000);
    await clickOn(notesCode, ', ctrlKey: true');
    const notesPane = await waitLeaf({ kind: 'file', path: notes892 }, 'fix 892: the Ctrl+click opened a file pane on the notes with no view field, so Rendered');
    await besideStub(notesPane, 'the notes pane');
    const NP = `[data-pane-id=${JSON.stringify(notesPane.id)}]`;
    await s.waitFor(`${q(NP + ' .file-view')}?.dataset.view === 'rendered' && ${q(NP + ' .markdown-view')}?.dataset.revealed === '85'`, 'the notes pane rendered with the block at line 85 revealed', 5000);
    const inView = await s.evalJs(`(() => { const h = ${q(NP + ' .markdown-view')}.getBoundingClientRect(); const b = ${q(NP + ' [data-source-line="85"]')}.getBoundingClientRect(); return b.top >= h.top && b.bottom <= h.bottom; })()`);
    expect(inView === true, 'fix 892: the block at line 85 lies inside the markdown view');
    await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(NP + ' .md-fold > h2')})].find((h) => h.textContent.includes('Later')).click()`);
    await s.waitFor(`!!${q(NP + ' .md-fold[data-folded]')}`, 'the Later section folded', 3000);
    await closePane(notesPane.id);
    await clickOn(notesCode, '');
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === ${JSON.stringify(notes892)}`, 'the plain click opened the notes in a tab', 5000);
    await s.waitFor(`document.querySelector('.file-view')?.dataset.view === 'rendered' && document.querySelector('.markdown-view')?.dataset.revealed === '85'`, 'the notes tab rendered with the block at line 85 revealed', 5000);
    const unfolded = await s.evalJs(`document.querySelectorAll('.markdown-view .md-fold[data-folded]').length`);
    expect(unfolded === 0, `fix 892: the reveal opened the folded section holding the block, ${unfolded} still folded`);
    await s.evalJs(`${q(`.tab-file[data-tab=${JSON.stringify(notes892)}] .tab-close`)}.click()`);
    await s.evalJs(`${q('.tab[data-tab="panes"]')}.click()`);
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === 'panes'`, 'back on the panes tab', 5000);
    step('fix 892: a markdown path at a line Ctrl+clicked opens a pane beside on Rendered with the block holding the line in view, and its plain click opens the tab on Rendered there, opening the folded section that holds it');
    // (g) M9 fix 1099: an absolute path to a file outside the folder links
    // wherever it appears: a code span, a fenced block and the prompt
    // bubble. Three files in the block's outside folder, one per place.
    const fenced1099 = path.join(outside, 'handoff-1099-test-shield.md');
    const spanned1099 = path.join(outside, 'notes-1099.md');
    const prompted1099 = path.join(outside, 'prompt-1099.md');
    for (const f of [fenced1099, spanned1099, prompted1099]) fs.writeFileSync(f, '# 1099\n');
    const prompt1099 = `Read ${prompted1099} and do what it says.`;
    fs.appendFileSync(fixture, [userLine(prompt1099, 257), asstLine([{ type: 'text', text: `The notes are \`${spanned1099}\`, and the hand-off:\n\n\`\`\`\nRead ${fenced1099} and do what it says.\n\`\`\`` }], 258)].join('\n') + '\n');
    // The turn by its prompt's text, which the spans keep whole.
    const turn1099 = `[...${q(paneSel(stubPane))}.querySelectorAll('.chat-turn')].find((t) => t.querySelector('.chat-prompt')?.textContent === ${JSON.stringify(prompt1099)})`;
    const inTurn1099 = (sel, abs) => `[...(${turn1099}?.querySelectorAll(${JSON.stringify(sel)}) ?? [])].find((e) => e.dataset.path === ${JSON.stringify(abs)})`;
    const promptSpan1099 = inTurn1099('.chat-prompt span.chat-path', prompted1099);
    const fenceSpan1099 = inTurn1099('.chat-code pre code span.chat-path', fenced1099);
    const codeSpan1099 = inTurn1099('code.chat-path', spanned1099);
    await s.waitFor(`!!${promptSpan1099} && !!${fenceSpan1099} && !!${codeSpan1099}`, 'fix 1099: the prompt, the fence and the code span each hold their path as a link', 5000);
    const fenceText1099 = await s.evalJs(`${turn1099}?.querySelector('.chat-code pre code')?.textContent ?? null`);
    expect(fenceText1099 === `Read ${fenced1099} and do what it says.\n`, `fix 1099: the fence reads as it was written, got ${JSON.stringify(fenceText1099)}`);
    await clickOn(fenceSpan1099, ', ctrlKey: true');
    const fencePane1099 = await waitLeaf({ kind: 'file', path: fenced1099 }, 'fix 1099: the Ctrl+click on the fence path opened a file pane on it');
    await besideStub(fencePane1099, 'fix 1099: the fence path pane');
    await closePane(fencePane1099.id);
    await clickOn(promptSpan1099, ', ctrlKey: true');
    const promptPane1099 = await waitLeaf({ kind: 'file', path: prompted1099 }, 'fix 1099: the Ctrl+click on the prompt path opened a file pane on it');
    await besideStub(promptPane1099, 'fix 1099: the prompt path pane');
    await closePane(promptPane1099.id);
    await s.waitFor(`document.querySelectorAll('.pane').length === 1`, 'fix 1099: one pane again', 5000);
    await clickOn(codeSpan1099, '');
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === ${JSON.stringify(spanned1099)}`, 'fix 1099: the plain click on the code span opened the notes in a tab', 5000);
    await s.evalJs(`${q(`.tab-file[data-tab=${JSON.stringify(spanned1099)}] .tab-close`)}.click()`);
    await s.evalJs(`${q('.tab[data-tab="panes"]')}.click()`);
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === 'panes'`, 'fix 1099: back on the panes tab', 5000);
    step('fix 1099: an absolute path to a file outside the folder is a link in a code span, in a fenced block and in the prompt bubble; a Ctrl+click opens it beside the chat\'s pane and a plain click in a tab');
    // (h) M9 fix 1135: a relative path, an @ mention and a bare name to
    // files in the session's folder link in the prompt bubble; a path
    // outside the folder and a missing file stay plain.
    fs.mkdirSync(path.join(longFixtureDir(), 'docs-1135'), { recursive: true });
    for (const f of ['plan-1135.md', 'mention-1135.md']) fs.writeFileSync(path.join(longFixtureDir(), 'docs-1135', f), '# 1135\n');
    const cwd1135 = (await record(stubId)).cwd;
    const prompt1135 = 'Compare docs-1135/plan-1135.md, @docs-1135/mention-1135.md and notes-892.md, not ../chat-864/frame-864.png or docs-1135/absent-1135.md.';
    fs.appendFileSync(fixture, [userLine(prompt1135, 259), asstLine([{ type: 'text', text: 'Compared.' }], 259)].join('\n') + '\n');
    const turn1135 = `[...${q(paneSel(stubPane))}.querySelectorAll('.chat-turn')].find((t) => t.querySelector('.chat-prompt')?.textContent === ${JSON.stringify(prompt1135)})`;
    const spans1135 = `[...(${turn1135}?.querySelectorAll('.chat-prompt span.chat-path') ?? [])]`;
    await s.waitFor(`${spans1135}.length === 3`, 'fix 1135: three paths link in the prompt bubble', 5000);
    const read1135 = await s.evalJs(`${spans1135}.map((e) => [e.textContent, e.dataset.path])`);
    const want1135 = [
      ['docs-1135/plan-1135.md', path.win32.join(cwd1135, 'docs-1135', 'plan-1135.md')],
      ['@docs-1135/mention-1135.md', path.win32.join(cwd1135, 'docs-1135', 'mention-1135.md')],
      ['notes-892.md', path.win32.join(cwd1135, 'notes-892.md')],
    ];
    expect(JSON.stringify(read1135) === JSON.stringify(want1135), `fix 1135 (h): the linked paths, got ${JSON.stringify(read1135)}`);
    expect((await s.evalJs(`${turn1135}?.querySelector('.chat-prompt')?.textContent`)) === prompt1135, 'fix 1135 (h): the prompt reads as it was written');
    await clickOn(`${spans1135}[1]`, ', ctrlKey: true');
    const pane1135 = await waitLeaf({ kind: 'file', path: want1135[1][1] }, 'fix 1135: the Ctrl+click on the @ mention opened a file pane on it');
    await besideStub(pane1135, 'fix 1135: the mention pane');
    await closePane(pane1135.id);
    await s.waitFor(`document.querySelectorAll('.pane').length === 1`, 'fix 1135: one pane again', 5000);
    step('fix 1135 (h): a relative path, an @ mention and a bare name to files in the session\'s folder link in the prompt bubble, a path outside it and a missing file stay plain, and a Ctrl+click on the mention opens it beside the chat\'s pane');
  });

  await block('bubbles', async () => {
    // M9 fix 891: the chat view is a phone chat. The prompt is a right bubble
    // at 80 percent of the column's content, the reply a left bubble, the
    // rail and its dots gone, and the fold carries its tone in its text.
    // A token's colour is resolved by a probe span inside the chat view,
    // since the custom property's own value is a hex or rgba string.
    await toChat(stubPane);
    if ((await viewWord(stubPane)) !== null) await pickView(stubPane, 'Normal');
    const P891 = paneSel(stubPane);
    fs.appendFileSync(
      fixture,
      [
        userLine('bubbles 891: ' + 'a long prompt that wraps inside the cap of the bubble '.repeat(8), 260),
        asstLine([{ type: 'text', text: 'First half.' }], 261),
        asstLine([useOf('b891', 'Bash', { command: 'echo b891' })], 262),
      ].join('\n') + '\n',
    );
    const lastTurn = `[...document.querySelectorAll(${JSON.stringify(P891 + ' .chat-turn')})].at(-1)`;
    await s.waitFor(`(() => { const t = ${lastTurn}; return !!t && t.querySelector('.chat-reply')?.textContent.trim() === 'First half.' && t.querySelector('.chat-fold')?.dataset.tone === 'pending'; })()`, 'the bubbles turn drawn with its call pending', 5000);
    const readBubbles = await s.evalJs(`(() => {
      const p = document.querySelector(${JSON.stringify(P891)});
      const t = ${lastTurn};
      const rect = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width }; };
      const col = p.querySelector('.chat-column');
      const cs = getComputedStyle(col);
      const probe = (name) => { const sp = document.createElement('span'); sp.style.color = 'var(' + name + ')'; p.querySelector('.chat-view').appendChild(sp); const c = getComputedStyle(sp).color; sp.remove(); return c; };
      const prompt = t.querySelector('.chat-prompt');
      const reply = t.querySelector('.chat-reply');
      const fold = t.querySelector('.chat-fold');
      const rail = t.querySelector('.chat-rail');
      const rs = getComputedStyle(rail);
      return {
        col: rect(col), padL: parseFloat(cs.paddingLeft), padR: parseFloat(cs.paddingRight),
        prompt: rect(prompt), time: rect(t.querySelector('.chat-prompt-time')), reply: rect(reply), rail: rect(rail),
        railMargin: rs.marginLeft, railPad: rs.paddingLeft, railBorder: rs.borderLeftStyle,
        dots: p.querySelectorAll('.chat-dot').length, ticks: p.querySelectorAll('.chat-tick-cell').length,
        foldStyle: getComputedStyle(fold).fontStyle, foldColor: getComputedStyle(fold).color,
        working: probe('--working'), muted: probe('--muted'), rowSelected: probe('--row-selected'), bubbleSent: probe('--bubble-sent'),
        promptBg: getComputedStyle(prompt).backgroundColor, replyBg: getComputedStyle(reply).backgroundColor,
        replyRadius: getComputedStyle(reply).borderTopLeftRadius, replyContinued: reply.hasAttribute('data-continued'),
      };
    })()`);
    const b = readBubbles;
    console.log(`[verify] fix 891 rects: col ${JSON.stringify(b.col)} prompt ${JSON.stringify(b.prompt)} reply ${JSON.stringify(b.reply)} time ${JSON.stringify(b.time)}`);
    const contentW = b.col.width - b.padL - b.padR;
    expect(Math.abs(b.prompt.right - (b.col.right - b.padR)) <= 1, `fix 891: the prompt's right edge is the column's content edge, got ${JSON.stringify(b)}`);
    expect(Math.abs(b.prompt.width - 0.8 * contentW) <= 1, `fix 891: the long prompt reaches the 80 percent cap (${0.8 * contentW}), got ${b.prompt.width}`);
    expect(Math.abs(b.reply.left - (b.col.left + b.padL)) <= 1 && b.reply.width < contentW - 40, `fix 891: the reply is a left bubble hugging its text, got ${JSON.stringify(b)}`);
    expect(b.railMargin === '0px' && b.railPad === '0px' && b.railBorder === 'none', `fix 891: the rail has no margin, padding or border, got ${b.railMargin} ${b.railPad} ${b.railBorder}`);
    expect(b.dots === 0 && b.ticks === 0, `fix 891: no dots and no tick cells, got ${b.dots} and ${b.ticks}`);
    expect(b.foldStyle === 'italic' && b.foldColor === b.working, `fix 891: the pending fold is italic in working, got ${b.foldStyle} ${b.foldColor} against ${b.working}`);
    expect(b.time.top >= b.prompt.bottom - 0.5, `fix 891: the time mark sits under the bubble, got ${JSON.stringify(b)}`);
    expect(b.replyBg === b.rowSelected && b.promptBg === b.bubbleSent, `fix 891: the bubbles' grounds, got ${b.replyBg} ${b.promptBg} against ${b.rowSelected} ${b.bubbleSent}`);
    expect(b.replyRadius === '12px' && !b.replyContinued, `fix 891: the first reply has the full radius and is not continued, got ${b.replyRadius} ${b.replyContinued}`);
    fs.appendFileSync(
      fixture,
      [
        resultOf('b891', 'b891', 263, { toolUseResult: { stdout: 'b891', stderr: '', interrupted: false } }),
        asstLine([{ type: 'text', text: 'Second half.' }], 264),
      ].join('\n') + '\n',
    );
    await s.waitFor(`(() => { const t = ${lastTurn}; return !!t && t.querySelector('.chat-fold')?.dataset.tone === 'done' && [...t.querySelectorAll('.chat-reply')].some((r) => r.textContent.trim() === 'Second half.'); })()`, 'the fold done and the second reply drawn', 5000);
    const after = await s.evalJs(`(() => {
      const p = document.querySelector(${JSON.stringify(P891)});
      const t = ${lastTurn};
      const probe = (name) => { const sp = document.createElement('span'); sp.style.color = 'var(' + name + ')'; p.querySelector('.chat-view').appendChild(sp); const c = getComputedStyle(sp).color; sp.remove(); return c; };
      const replies = [...t.querySelectorAll('.chat-reply')];
      const fold = t.querySelector('.chat-fold');
      return {
        foldStyle: getComputedStyle(fold).fontStyle, foldColor: getComputedStyle(fold).color, muted: probe('--muted'),
        second: { continued: replies[1].hasAttribute('data-continued'), radius: getComputedStyle(replies[1]).borderTopLeftRadius },
        first: { continued: replies[0].hasAttribute('data-continued') },
      };
    })()`);
    expect(after.foldStyle === 'normal' && after.foldColor === after.muted, `fix 891: the done fold is plain muted, got ${JSON.stringify(after)}`);
    expect(after.second.radius === '12px' && !after.second.continued && !after.first.continued, `fix 918: a reply split by a fold keeps the full radius, got ${JSON.stringify(after)}`);
    step('fix 891: the prompt is a right bubble at the 80 percent cap in bubble-sent, the reply a left bubble in row-selected, no rail and no dots, the fold italic in working while its call runs and muted once done, and a reply split by a fold keeps the four 12px corners (fix 918)');
  });

  await block('thumbs', async () => {
    // M9 fixes 717 and 718: an image result and two pastes, one typed and
    // one riding on a slash command's meta line. The PNGs are made in the
    // window, a canvas filled in a colour per image with a white box inside
    // (fix 758), so a frame tells the three apart, and read back.
    await toChat(stubPane);
    const pngOf = (w, h, fill) => s.evalJs(`(() => { const c = document.createElement('canvas'); c.width = ${w}; c.height = ${h}; const g = c.getContext('2d'); g.fillStyle = ${JSON.stringify(fill)}; g.fillRect(0, 0, ${w}, ${h}); g.fillStyle = 'rgb(255, 255, 255)'; g.fillRect(${Math.round(w / 4)}, ${Math.round(h / 4)}, ${Math.round(w / 2)}, ${Math.round(h / 2)}); return c.toDataURL('image/png').slice(22); })()`);
    const png = (data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/png', data } });
    fs.appendFileSync(
      fixture,
      [
        userLine([{ type: 'text', text: '[Image #1] the page after the key' }, png(await pngOf(64, 40, 'rgb(220, 0, 0)'))], 300, { promptId: 'p718a', imagePasteIds: [1] }),
        asstLine([useOf('r718', 'Read', { file_path: path.join(longFixtureDir(), 'after-key.png') })], 301),
        resultOf('r718', [png(await pngOf(48, 30, 'rgb(0, 120, 220)'))], 302, { toolUseResult: { type: 'image', file: { type: 'image/png', originalSize: 1234, dimensions: {} } } }),
        asstLine([{ type: 'text', text: 'Here it is.' }], 303),
        userLine('<command-message>backlog</command-message>\n<command-name>/backlog</command-name>\n<command-args>[Image #2] file this</command-args>', 310, { promptId: 'p718b' }),
        userLine([png(await pngOf(40, 64, 'rgb(230, 170, 0)')), { type: 'text', text: 'Base directory for this skill: C:/sim' }], 310, { isMeta: true, promptId: 'p718b' }),
        asstLine([{ type: 'text', text: 'Filed.' }], 311),
      ].join('\n') + '\n',
    );
    await s.waitFor(`[...${q(paneSel(stubPane))}.querySelectorAll('.chat-prompt')].at(-1)?.textContent === '/backlog [Image #2] file this'`, 'the slash command drawn', 5000);
    const read = async (when) => {
      const imgs = `[...${q(paneSel(stubPane))}.querySelectorAll('.chat-prompt img.chat-prompt-thumb, .chat-thumb')]`;
      await s.waitFor(`${imgs}.length >= 3 && ${imgs}.every((i) => i.complete && i.naturalWidth > 0)`, `the thumbnails loaded (${when})`, 3000);
      return s.evalJs(`(() => {
        const p = ${q(paneSel(stubPane))};
        const box = (i) => { const r = i.getBoundingClientRect(); return [i.naturalWidth, i.naturalHeight, Math.round(r.width), Math.round(r.height)].join(' '); };
        const typed = [...p.querySelectorAll('.chat-prompt')].find((e) => e.textContent === '[Image #1] the page after the key');
        const slash = [...p.querySelectorAll('.chat-prompt')].at(-1);
        return {
          typed: [...(typed?.querySelectorAll('img.chat-prompt-thumb') ?? [])].map(box),
          slash: [...slash.querySelectorAll('img.chat-prompt-thumb')].map(box),
          result: [...p.querySelectorAll('.chat-thumb')].map(box),
        };
      })()`);
    };
    // Read in Normal first, where the result's thumbnail comes from the
    // closed fold's images item (the footer's contract), then in Verbose.
    for (const when of ['in Normal', 'in Verbose']) {
      if (when === 'in Normal' && (await viewWord(stubPane)) !== null) await pickView(stubPane, 'Normal');
      if (when === 'in Verbose') await toVerbose(stubPane);
      const t = await read(when);
      expect(JSON.stringify(t.typed) === '["64 40 176 110"]', `the typed paste ${when}, got ${JSON.stringify(t)}`);
      expect(JSON.stringify(t.slash.map((x) => x.split(' ').slice(0, 2).join(' '))) === '["40 64"]', `the slash command's paste ${when}, got ${JSON.stringify(t)}`);
      expect(JSON.stringify(t.result) === '["48 30 176 110"]', `the result's thumbnail ${when}, got ${JSON.stringify(t)}`);
    }
    await s.screenshot('m9-chat-thumbs.png');
    step('fix 718: a pasted image is a 176 by 110 thumbnail on its bubble (fix 891), natural 64 by 40, and a slash command\'s paste rides on its meta line');
    const thumb = `[...${q(paneSel(stubPane))}.querySelectorAll('.chat-thumb')].at(-1)`;
    await s.evalJs(`${thumb}.click()`);
    await s.waitFor(`document.querySelector('.chat-image-full img')?.src === ${thumb}.src && document.activeElement === document.querySelector('.chat-image-full')`, 'the full size over the window', 3000);
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!document.querySelector('.chat-image-full')`, 'Escape closed the full size', 2000);
    expect((await s.evalJs(`${q(paneSel(stubPane))}.dataset.face ?? null`)) === 'chat', 'the pane still on the chat face');
    step('fix 717: an image result is a 176 by 110 thumbnail, natural 48 by 30, and a click opens it full size');
    // M9 fix 891: a paste with nothing typed is the pictures alone, no bubble
    // behind them, at the rail's size with the bubble's radius and no hairline.
    fs.appendFileSync(
      fixture,
      [
        userLine([{ type: 'text', text: '[Image #3]' }, png(await pngOf(64, 40, 'rgb(0, 160, 80)'))], 320, { promptId: 'p891', imagePasteIds: [3] }),
        asstLine([{ type: 'text', text: 'Seen 891.' }], 321),
      ].join('\n') + '\n',
    );
    await s.waitFor(`(() => { const e = ${q(paneSel(stubPane))}.querySelector('.chat-prompt[data-bare]'); const i = e?.querySelectorAll('img.chat-prompt-thumb'); return !!i && i.length === 1 && i[0].complete && i[0].naturalWidth > 0; })()`, 'the bare prompt drawn with its picture', 5000);
    const bare = await s.evalJs(`(() => {
      const p = ${q(paneSel(stubPane))};
      const e = p.querySelector('.chat-prompt[data-bare]');
      const row = e.closest('.chat-prompt-row');
      const img = e.querySelector('img.chat-prompt-thumb');
      const ir = img.getBoundingClientRect();
      const imgs = e.querySelector('.chat-prompt-images').getBoundingClientRect();
      const ic = getComputedStyle(img);
      const cs = getComputedStyle(e);
      const thumb = [...p.querySelectorAll('.chat-thumb')].at(-1);
      const tr = thumb ? thumb.getBoundingClientRect() : null;
      const tc = thumb ? getComputedStyle(thumb) : null;
      return {
        img: [Math.round(ir.width), Math.round(ir.height)], radius: ic.borderTopLeftRadius, borderStyle: ic.borderTopStyle,
        bubbleW: e.getBoundingClientRect().width, imagesW: imgs.width,
        padL: cs.paddingLeft, bg: cs.backgroundColor, text: e.textContent,
        timeTop: row.querySelector('.chat-prompt-time')?.getBoundingClientRect().top ?? null, imgBottom: ir.bottom,
        thumb: tr ? { w: Math.round(tr.width), h: Math.round(tr.height), radius: tc.borderTopLeftRadius, bw: tc.borderTopWidth } : null,
      };
    })()`);
    expect(JSON.stringify(bare.img) === '[176,110]' && bare.radius === '12px' && bare.borderStyle === 'none', `fix 891: the pasted picture is 176 by 110 at the bubble's radius with no hairline, got ${JSON.stringify(bare)}`);
    expect(bare.bubbleW >= bare.imagesW + 23 || (bare.padL === '0px' && bare.bubbleW >= bare.imagesW - 0.5), `fix 891: the bubble holds the pictures, got ${JSON.stringify(bare)}`);
    expect(bare.padL === '0px' && bare.bg === 'rgba(0, 0, 0, 0)' && bare.text === '', `fix 891: the bare prompt has no padding, no ground and no text, got ${JSON.stringify(bare)}`);
    expect(bare.timeTop === null || bare.timeTop >= bare.imgBottom - 0.5, `fix 891: the time mark sits under the picture, got ${JSON.stringify(bare)}`);
    expect(bare.thumb !== null && bare.thumb.w === 176 && bare.thumb.h === 110 && bare.thumb.radius === '3px' && bare.thumb.bw === '1px', `fix 891: the result's thumbnail keeps its hairline and 3px corners, got ${JSON.stringify(bare)}`);
    step('fix 891: a pasted picture is 176 by 110 with the bubble\'s radius and no hairline, a prompt of pictures alone is the pictures with the mark under them, and the result\'s thumbnail keeps its hairline');
  });

  await block('edit-ask', async () => {
    // M9 fix 717: a permission for an Edit the transcript wrote last is
    // the edit card, its hunk numbered off the file. The sequence is the
    // ask block's, the session's cwd the fixture folder.
    await toChat(stubPane);
    await toVerbose(stubPane);
    const folder = longFixtureDir();
    const file = path.join(folder, 'claims-717.txt');
    fs.writeFileSync(file, 'zero\none\nalpha\nthree\n');
    fs.appendFileSync(fixture, [userLine('make it say beta', 400), asstLine([useOf('e717', 'Edit', { file_path: file, old_string: 'one\nalpha\nthree', new_string: 'one\nbeta\ngamma\nthree' })], 401)].join('\n') + '\n');
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'make it say beta', cwd: folder });
    await post({ hook_event_name: 'PreToolUse', tool_name: 'Edit', tool_input: { file_path: file }, cwd: folder });
    await waitRecord(stubId, (r) => r.state === 'working', 'the stub working', 5000);
    await typeRaw(stubId, `cls; Write-Host ''; Write-Host 'Do you want to make this edit to claims-717.txt?'; Write-Host '> 1. Yes'; Write-Host '  2. Yes, allow all edits during this session'; Write-Host -NoNewline '  3. No, and tell Claude what to do differently'; Read-Host | Out-Null\r`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('differently'), 'the cursor sits at the end of the last option');
    await post({ hook_event_name: 'PermissionRequest', tool_name: 'Edit', tool_input: { file_path: file }, cwd: folder });
    const card = q(paneSel(stubPane) + ' .chat-step[data-kind="ask"]');
    await s.waitFor(`!!${card}?.querySelector('.chat-ask-hunk')`, 'the edit card with its hunk', 5000);
    // The hunk draws from the transcript at once; the options wait for the first screen read after the ask (SCREEN_READ_MS), so wait for them before the single read below (fix 822).
    await s.waitFor(`!!${card}?.querySelector('.chat-ask-option[data-key="3"]')`, 'the edit card with its options', 5000);
    const lined = `[...${card}.querySelectorAll('.chat-hunk-num')].map((e) => e.textContent).join(',') === '2,3,3,4,5'`;
    try {
      await s.waitFor(lined, 'the hunk numbered off the file', 3000);
    } catch {}
    const r = await s.evalJs(`(() => { const c = ${card}; return { heading: c.querySelector('.chat-ask-heading')?.textContent ?? null, file: c.querySelector('.chat-ask-file')?.dataset.path ?? null, counts: c.querySelector('.chat-ask-counts')?.textContent ?? null, diff: c.querySelector('.chat-ask-diff')?.textContent ?? null, screen: !!c.querySelector('.chat-ask-screen'), kinds: [...c.querySelectorAll('.chat-hunk-row')].map((e) => e.dataset.kind).join(','), nums: [...c.querySelectorAll('.chat-hunk-num')].map((e) => e.textContent).join(','), keys: [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key).join(',') }; })()`);
    expect(r.heading === 'Claude wants to edit', `the heading, got ${JSON.stringify(r)}`);
    expect(r.file === file, `the file, got ${r.file}`);
    expect(r.counts === '+2 \u22121', `the counts, got ${r.counts}`);
    expect(r.diff === 'Open as a diff' && !r.screen, `the diff button and no screen excerpt, got ${JSON.stringify(r)}`);
    expect(r.kinds === 'context,removed,added,added,context', `the rows, got ${r.kinds}`);
    expect(r.nums === '2,3,3,4,5', `the numbers, got ${r.nums}`);
    expect(r.keys === '1,2,3,esc', `the options, got ${r.keys}`);
    await s.screenshot('m9-chat-edit.png');
    step('fix 717: an edit\'s ask draws the hunk from the pending Edit, +2 \u22121 at lines 2 to 5');
    await typeRaw(stubId, '\r');
    // As in the ask block: the Read-Host ends at the prompt with hooks
    // landed during it, read as Claude leaving the shell, so the Stop is
    // posted after that, binding it again.
    await waitRecord(stubId, (rec) => rec.command?.state !== 'running', 'the Read-Host ended at the prompt', 10000);
    await post({ hook_event_name: 'Stop', stop_hook_active: false, cwd: folder });
    await s.waitFor(`!${card} && ${q(paneSel(stubPane) + ' .chat-box')}?.disabled === false`, 'the card gone and the box back');
  });

  await block('real', async () => {
    // M9 fix 690: a real Claude Code started from the empty pane on the
    // chat face, in the repo the user trusts, one short turn.
    let lay = await getLayout(s);
    await zreq(s, 'layout.set', { layout: { ...lay, root: { ...lay.root, sessionId: null } } });
    await s.evalJs(`localStorage.setItem('emerald.recentFolders', ${JSON.stringify(JSON.stringify([repoRoot]))})`);
    await reload();
    await s.waitFor(`!!document.querySelector('.app-body') && !!document.querySelector('.empty-folder')`, 'the empty pane with its folders', 15000);
    const norm = (p) => p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
    const picked = await s.evalJs(`(() => { const b = [...document.querySelectorAll('.empty-folder')].find((e) => e.dataset.folder.replace(/\\//g, '\\\\').replace(/\\\\+$/, '').toLowerCase() === ${JSON.stringify(norm(repoRoot))}); if (!b) return null; b.click(); return b.dataset.folder; })()`);
    expect(picked !== null, `the repo's row among the folders, got ${JSON.stringify(await s.evalJs(`[...document.querySelectorAll('.empty-folder')].map((e) => e.dataset.folder)`))}`);
    await s.evalJs(`${q('.empty-pane .empty-kind[data-kind="claude"]')}.click()`);
    await s.waitFor(`!!${q('.empty-opens-chat')}`, 'the pair');
    await s.evalJs(`${q('.empty-opens-chat')}.click()`);
    await s.waitFor(`${q('.empty-pane .empty-start')}?.disabled === false`, 'Start ready');
    await s.evalJs(`${q('.empty-pane .empty-start')}.click()`);
    await s.waitFor(`!!document.querySelector('.pane[data-face="chat"]')`, 'the new session on the chat face', 15000);
    lay = await getLayout(s);
    const pane = leaves(lay)[0];
    // M9 fix 714: Ctrl+O twice, Normal to Verbose, so the Bash row is drawn.
    await s.waitFor(`document.activeElement === ${q(paneSel(pane.id) + ' .chat-box')}`, 'the box holds the keyboard');
    await s.key('o', 'KeyO', 79, CTRL);
    await waitView(pane.id, 'Thinking');
    await s.key('o', 'KeyO', 79, CTRL);
    await waitView(pane.id, 'Verbose');
    realId = pane.sessionId;
    expect(realId !== null, 'the pane holds the new session');
    await waitRecord(realId, (r) => r.state === 'idle' && r.claudeSessionId !== null, 'the real Claude idle', 30000);
    await sleep(2000);
    step(`fix 690: a real Claude started from the empty pane opens on the chat face (${realId.slice(0, 8)})`);

    // M9 fix 809: what a fresh 2.1.30x session draws on its prompt row
    // before the first prompt, logged and never judged.
    const freshScreen = await screen(realId);
    console.log(`[verify] note: fix 809: before the first prompt, the real screen's ghost ${JSON.stringify(freshScreen.ghost === undefined ? 'absent' : freshScreen.ghost)} on prompt row ${JSON.stringify(freshScreen.rows.filter((r) => r.trimStart().startsWith('❯')).at(-1) ?? null)}, box placeholder ${JSON.stringify(await s.evalJs(`${q(paneSel(pane.id) + ' .chat-box')}.placeholder`))}`);

    // M9 fix 799: before any prompt, the real status line's effort on the
    // record and on the model chip, which the transcript cannot say yet.
    const realEffort = (await waitRecord(realId, (r) => ['low', 'medium', 'high', 'xhigh', 'max'].includes(r.effort), 'the real status line\'s effort on the record', 10000)).effort;
    {
      const chipNow = `${q(paneSel(pane.id) + ' .chat-chip[data-chip="model"] .chat-chip-word')}?.textContent ?? null`;
      try {
        await s.waitFor(`(${chipNow} ?? '').endsWith(${JSON.stringify(` · ${realEffort}`)})`, `the real model chip ending · ${realEffort}`, 5000);
      } catch (err) {
        throw new Error(`${err.message}: got ${JSON.stringify(await s.evalJs(chipNow))}`);
      }
      step(`fix 799: the real session's chip reads ${await s.evalJs(chipNow)} before its first answer, the status line's ${realEffort}`);
    }

    const hooksLog = path.join(emeraldHome, 'logs', 'hooks.jsonl');
    const eventsFor = (id) =>
      (fs.existsSync(hooksLog) ? fs.readFileSync(hooksLog, 'utf8') : '')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
        .filter((l) => l.sessionId === id);
    const marker = 'emerald' + (Date.now() % 100000);
    const prompt = `Use the Bash tool to run this exact command: echo chat-${marker}. Then reply with exactly the word ${marker} and nothing else.`;
    await s.waitFor(`document.activeElement === ${q(paneSel(pane.id) + ' .chat-box')}`, 'the box holds the keyboard');
    await s.type(prompt);
    await s.key('Enter', 'Enter', 13);
    const workBy = Date.now() + 15000;
    let nudged = false;
    while (Date.now() < workBy) {
      const r = await record(realId);
      if (r.state !== 'idle') break;
      if (!nudged && Date.now() > workBy - 10000 && !eventsFor(realId).some((e) => e.event === 'UserPromptSubmit')) {
        console.log('[verify] note: no UserPromptSubmit 5 s after the send; Enter once more in the box');
        nudged = true;
        await s.evalJs(`${q(paneSel(pane.id) + ' .chat-box')}.focus()`);
        await s.key('Enter', 'Enter', 13);
        await typeRaw(realId, '\r');
      }
      await sleep(200);
    }
    const stopBy = Date.now() + 90000;
    let answered = false;
    while (Date.now() < stopBy && !eventsFor(realId).some((e) => e.event === 'Stop')) {
      if (!answered && (await record(realId)).state === 'needs-input') {
        await s.waitFor(`!!${q(paneSel(pane.id) + ' .chat-ask-option[data-key="1"]')}`, 'the card offers 1', 10000);
        await s.evalJs(`${q(paneSel(pane.id) + ' .chat-ask-option[data-key="1"]')}.click()`);
        answered = true;
        console.log('[verify] note: the echo was asked for; answered 1 on the card');
      }
      await sleep(250);
    }
    expect(eventsFor(realId).some((e) => e.event === 'Stop'), 'Stop logged for the real turn');
    {
      // M9 fix 781: the box's first prompt goes to an idle Claude whose mod
      // is loaded, so it goes in through session.submit, which logs it.
      const daemonLog = path.join(emeraldHome, 'logs', 'emmerd.log');
      const log = fs.existsSync(daemonLog) ? fs.readFileSync(daemonLog, 'utf8') : '';
      expect(log.includes(`mod submit for ${realId.slice(0, 8)}`), `the box's first prompt went in through the mod (fix 781); emmerd.log has mod channel up: ${log.includes(`mod channel up for ${realId.slice(0, 8)}`)}`);
      step('fix 781: a prompt from the box to the idle real Claude went in through the mod');
    }
    const drawn =`(() => { const p = ${q(paneSel(pane.id))}; const tools = [...p.querySelectorAll('.chat-step[data-kind="tool"][data-tool="Bash"]')]; const bash = tools.find((t) => ((t.querySelector('.chat-tool-command') ?? t.querySelector('.chat-tool-arg'))?.textContent ?? '').includes(${JSON.stringify(`echo chat-${marker}`)})); const replies = [...p.querySelectorAll('.chat-reply')]; return { prompt: [...p.querySelectorAll('.chat-prompt')].some((e) => e.textContent === ${JSON.stringify(prompt)}), tone: bash?.dataset.tone ?? null, result: bash?.querySelector('.chat-tool-result')?.textContent ?? null, reply: replies.at(-1)?.textContent.trim() ?? null }; })()`;
    const okDrawn = `(() => { const d = ${drawn}; return d.prompt && d.tone === 'done' && (d.result ?? '').startsWith('exit 0') && d.reply === ${JSON.stringify(marker)}; })()`;
    try {
      await s.waitFor(okDrawn, 'the real turn drawn', 5000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await s.evalJs(drawn))}`);
    }
    await s.screenshot('m9-chat-real.png');
    step(`fix 690: the real turn is drawn: the prompt, Bash echo chat-${marker} with ${(await s.evalJs(drawn)).result}, the reply ${marker}`);

    // M9 fix 713: the real session's footer. One Bash and a reply, no
    // edit, so no diff chip; the model and the mode are logged, since the
    // harness profile's default mode is not this script's to pin.
    const realFoot = (chip) => `${q(paneSel(pane.id) + ` .chat-chip[data-chip="${chip}"] .chat-chip-word`)}?.textContent ?? null`;
    await s.waitFor(`(${realFoot('model')}) !== null && (${realFoot('mode')}) !== null`, 'the model and mode chips on the real session', 10000);
    expect((await s.evalJs(`!!${q(paneSel(pane.id) + ' .chat-chip[data-chip="diff"]')}`)) === false, 'no diff chip after a turn with no edit');
    const realModel = await s.evalJs(realFoot('model'));
    const realMode = await s.evalJs(realFoot('mode'));
    expect(realModel.trim() !== '', 'the model chip has a word');
    expect(['Manual', 'Accept edits', 'Plan', 'Auto'].includes(realMode), `the mode chip reads one of the four words, got ${JSON.stringify(realMode)}`);
    step(`fix 713: the real session's footer reads ${realModel} and ${realMode}, with no diff chip`);

    // M9 fix 743: the real session's mode menu, opened and read, never
    // picked: its permission mode is the harness profile's.
    const realMenuLabels = (sel) => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(sel + ' .menu-label')})].map((e) => e.textContent.replace(/^✓/, ''))`);
    const realMenuChecked = (sel) => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(sel + ' .menu-item[data-checked="true"] .menu-label')})].map((e) => e.textContent.replace(/^✓/, ''))`);
    await s.evalJs(`${q(paneSel(pane.id) + ' .chat-chip[data-chip="mode"]')}.click()`);
    await s.waitFor(`!!document.querySelector('.menu.chat-mode-menu')`, 'the real mode menu', 3000);
    {
      const labels = await realMenuLabels('.menu.chat-mode-menu');
      expect(JSON.stringify(labels) === JSON.stringify(['Permission mode', 'Manual', 'Accept edits', 'Plan', 'Auto']), `the real mode menu's rows, got ${JSON.stringify(labels)}`);
      const checked = await realMenuChecked('.menu.chat-mode-menu');
      expect(JSON.stringify(checked) === JSON.stringify([realMode]), `the real mode menu ticks ${realMode} alone, got ${JSON.stringify(checked)}`);
    }
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!document.querySelector('.menu.chat-mode-menu')`, 'Escape closed the real mode menu', 2000);
    step(`fix 743: the real session's mode menu lists the four modes with ${realMode} ticked, read and closed without a pick`);

    // M9 fix 744: the real session's model menu, opened and read, never
    // picked: a real /model pick saves the user's own default model.
    await s.evalJs(`${q(paneSel(pane.id) + ' .chat-chip[data-chip="model"]')}.click()`);
    await s.waitFor(`!!document.querySelector('.menu.chat-model-menu')`, 'the real model menu', 3000);
    {
      // M9 fix 786: an account whose display name the list does not name
      // gets a Current model row first; it is dropped before the compare.
      const rows = await s.evalJs(`[...document.querySelectorAll('.menu.chat-model-menu .menu-item')].map((b) => ({ label: b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') ?? '', line: b.querySelector('.menu-line')?.textContent ?? null }))`);
      const labels = rows.filter((r) => r.line !== 'Current model').map((r) => r.label);
      const want = ['Model', 'Default', 'Opus 5.6', 'Sonnet 5.6', 'Haiku 5.5', 'Fable 5.2', 'Opus Plan'];
      expect(JSON.stringify(labels) === JSON.stringify(want), `the real model menu's rows, got ${JSON.stringify(labels)}`);
      const segs = await s.evalJs(`[...document.querySelectorAll('.menu.chat-model-menu [data-segments="Effort"] .menu-segment')].map((b) => ({ word: b.textContent, active: b.dataset.active !== undefined }))`);
      expect(JSON.stringify(segs.map((x) => x.word)) === JSON.stringify(['low', 'medium', 'high', 'xhigh', 'max']), `the real effort row, got ${JSON.stringify(segs)}`);
      // M9 fix 799: the lit segment is the status line's level.
      expect(JSON.stringify(segs.filter((x) => x.active).map((x) => x.word)) === JSON.stringify([realEffort]), `fix 799: the real effort row lights ${realEffort} alone, got ${JSON.stringify(segs)}`);
      const checked = await realMenuChecked('.menu.chat-model-menu');
      console.log(`[verify] note: fix 744's real model menu ticks ${JSON.stringify(checked)} with ${JSON.stringify(segs.filter((x) => x.active).map((x) => x.word))} active, a Current model row ${JSON.stringify(rows.find((r) => r.line === 'Current model')?.label ?? null)} (the account's display name may name no row; logged, not judged)`);
    }
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!document.querySelector('.menu.chat-model-menu')`, 'Escape closed the real model menu', 2000);
    step('fix 744: the real session\'s model menu lists the six models and the five effort levels, read and closed without a pick');

    // The same reply in the terminal underneath, and back.
    await s.evalJs(`${q(paneSel(pane.id) + ' .pane-face-toggle')}.click()`);
    await s.waitFor(`${q(paneSel(pane.id))}.dataset.face === undefined`, 'the terminal face');
    const term = await s.evalJs(`(() => { const t = ${q(paneSel(pane.id) + ' .term-host')}?.emeraldTerm; if (!t) return ''; const b = t.buffer.active; const lines = []; for (let i = 0; i < b.length; i++) lines.push(b.getLine(i)?.translateToString(true) ?? ''); return lines.join('\\n'); })()`);
    expect(term.includes(marker), 'the reply is in the terminal under the chat face');
    await s.evalJs(`${q(paneSel(pane.id) + ' .pane-face-toggle')}.click()`);
    await s.waitFor(`${q(paneSel(pane.id))}.dataset.face === 'chat'`, 'the chat face again');
    step('fix 690: the terminal under the chat face holds the same reply');

    // /model opens the TUI's picker and the bar; Escape closes both.
    await s.waitFor(`document.activeElement === ${q(paneSel(pane.id) + ' .chat-box')}`, 'the box holds the keyboard');
    await s.type('/model');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`!!${q(paneSel(pane.id) + ' .chat-fallback')}`, 'the fallback bar after /model', 5000);
    await sleep(1000);
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!${q(paneSel(pane.id) + ' .chat-fallback')}`, 'Escape closed the bar', 2000);
    step('fix 690: /model on the real session shows the fallback bar, and Escape closes it');

    // M9 fix 754: two messages queued behind a real turn's sleep; Edit on
    // the older takes it back into the box (two Ups and Enter in the TUI),
    // Remove on the other takes it back and drops it, and the turn ends on
    // the prompt alone.
    {
      await sleep(1500);
      const P = paneSel(pane.id);
      const boxSel = P + ' .chat-box';
      const stopsBefore = eventsFor(realId).filter((e) => e.event === 'Stop').length;
      console.log(`[verify] fix 754: the view before the step reads ${await viewWord(pane.id)}`);
      if ((await viewWord(pane.id)) !== 'Verbose') await pickView(pane.id, 'Verbose');
      const qPrompt = `Use the Bash tool to run this exact command in the foreground, not in the background: ping -n 21 127.0.0.1. Then reply with exactly the word ${marker}q and nothing else.`;
      await s.evalJs(`${q(boxSel)}.focus()`);
      await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'the box holds the keyboard');
      await s.type(qPrompt);
      await s.key('Enter', 'Enter', 13);
      // Any Bash row pending: the row's words may be the call's
      // description rather than its command.
      const sleeping = `[...document.querySelectorAll(${JSON.stringify(P + ' .chat-step[data-kind="tool"][data-tool="Bash"]')})].some((t) => t.dataset.tone === 'pending')`;
      const toolRows = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(P + ' .chat-step[data-kind="tool"]')})].map((t) => [t.dataset.tool, t.querySelector('.chat-tool-arg')?.textContent ?? '', t.dataset.tone ?? null])`);
      const sleepBy = Date.now() + 60000;
      let asked = false;
      while (Date.now() < sleepBy && !(await s.evalJs(sleeping))) {
        if (!asked && (await record(realId)).state === 'needs-input') {
          await s.waitFor(`!!${q(P + ' .chat-ask-option[data-key="1"]')}`, 'the card offers 1', 10000);
          await s.evalJs(`${q(P + ' .chat-ask-option[data-key="1"]')}.click()`);
          asked = true;
          console.log('[verify] note: the sleep was asked for; answered 1 on the card');
        }
        await sleep(200);
      }
      if (!(await s.evalJs(sleeping))) {
        const r = await record(realId);
        throw new Error(`the sleep never drawn pending: state ${r.state}, rows ${JSON.stringify(await toolRows())}, input ${JSON.stringify((await screen(realId)).rows.filter((x) => x.trim() !== '').slice(-6))}`);
      }
      // The second send waits for the first's Enter (M9 fix 781's chain in sendPrompt); the wait for each bubble keeps the step's reads in order.
      const bubbleTexts = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(P + ' .chat-queued .chat-queued-text')})].map((e) => e.textContent)`);
      for (const [k, name] of ['a', 'b'].entries()) {
        await s.evalJs(`${q(boxSel)}.focus()`);
        await s.type(`queued-${name}-${marker}`);
        await s.key('Enter', 'Enter', 13);
        await s.waitFor(`document.querySelectorAll(${JSON.stringify(P + ' .chat-queued')}).length === ${k + 1}`, `bubble ${k + 1} queued`, 5000).catch(() => {});
      }
      try {
        await s.waitFor(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(P + ' .chat-queued .chat-queued-text')})].map((e) => e.textContent)) === ${JSON.stringify(JSON.stringify([`queued-a-${marker}`, `queued-b-${marker}`]))}`, 'two queued bubbles in order', 5000);
      } catch (err) {
        throw new Error(`${err.message}: ${JSON.stringify(await bubbleTexts())}`);
      }
      const transcriptPath = (await record(realId)).transcriptPath;
      const queueOps = () => (fs.existsSync(transcriptPath) ? fs.readFileSync(transcriptPath, 'utf8') : '').split('\n').filter((l) => l.includes('"queue-operation"')).map((l) => JSON.parse(l));
      const promptText = async () => {
        const rows = (await screen(realId)).rows;
        for (let i = rows.length - 1; i >= 0; i--) if (rows[i].trimStart().startsWith('❯')) return rows[i].trimStart().slice(1).trim();
        return null;
      };
      // Claude Code 2.1.301 pulls the whole queue back on one Up (popAll per
      // message, read here on 2026-10-15), so Edit brings every queued
      // message into the box in queue order and no bubble offers Remove.
      expect((await s.evalJs(`document.querySelectorAll(${JSON.stringify(P + ' .chat-queued-remove')}).length`)) === 0, 'no Remove on the pull-all path');
      const all = `queued-a-${marker}\nqueued-b-${marker}`;
      await s.evalJs(`${q(P + ' .chat-queued[data-queued-index="0"] .chat-queued-edit')}.click()`);
      const editBy = Date.now() + 8000;
      let editRead = null;
      while (Date.now() < editBy) {
        editRead = { box: await s.evalJs(`${q(boxSel)}.value`), bubbles: await bubbleTexts(), input: await promptText(), ops: queueOps().map((o) => `${o.operation}:${o.content ?? ''}`) };
        if (editRead.box === all && editRead.bubbles.length === 0) break;
        await sleep(250);
      }
      console.log(`[verify] fix 754 edit: ${JSON.stringify(editRead)}`);
      const path754 = editRead.ops.some((o) => o.startsWith('popAll:')) ? 'all' : editRead.ops.some((o) => o.startsWith('popOne:')) ? 'one' : 'none';
      console.log(`[verify] fix 754: Claude Code took the queued messages back by ${path754 === 'one' ? 'popOne (Up selects, Enter pulls that one)' : path754 === 'all' ? 'popAll (the whole queue at once)' : 'no queue line yet'}`);
      expect(path754 === 'all', `Claude Code pulled the whole queue (popAll), as QUEUE_PICK in chat-model.ts says; got ${path754}`);
      expect(editRead.box === all, `the box holds both messages in queue order, got ${JSON.stringify(editRead)}`);
      expect(editRead.bubbles.length === 0, `no bubble left, got ${JSON.stringify(editRead.bubbles)}`);
      expect(!(editRead.input ?? '').startsWith('queued-'), `the TUI's input cleared, got ${JSON.stringify(editRead.input)}`);
      expect(editRead.ops.includes(`popAll:queued-a-${marker}`) && editRead.ops.includes(`popAll:queued-b-${marker}`), `the transcript's popAll for both, got ${JSON.stringify(editRead.ops)}`);
      // M9 fix 781: a prompt the mod submits to an idle session writes its
      // own enqueue and dequeue pair (read on 2.1.301), so only the queued
      // messages' enqueues are counted.
      expect(editRead.ops.filter((o) => o.startsWith('enqueue:queued-')).length === 2, `nothing sent back into the queue, got ${JSON.stringify(editRead.ops)}`);
      step('fix 754: Edit on a real queued message takes the queue back from Claude Code into the box, as one Up does in the terminal');

      await s.evalJs(`(() => { const b = ${q(boxSel)}; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(b, ''); b.dispatchEvent(new Event('input', { bubbles: true })); })()`);
      const replyBy = Date.now() + 90000;
      while (Date.now() < replyBy && eventsFor(realId).filter((e) => e.event === 'Stop').length <= stopsBefore) await sleep(250);
      expect(eventsFor(realId).filter((e) => e.event === 'Stop').length > stopsBefore, 'Stop logged for the queued turn');
      await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(P + ' .chat-reply')})].at(-1)?.textContent.trim() === ${JSON.stringify(marker + 'q')}`, 'the reply to the prompt alone', 10000);
      step(`fix 754: the turn ended on the prompt alone, the reply ${marker}q`);
    }

    // M9 fix 778: Stop on a working turn moves the interrupted prompt into
    // the box, the input empty, so the next message goes alone. Since fix
    // 781 this send goes in through the mod, so the prompt was never in
    // Claude Code's input and nothing comes back to it: the box takes the
    // turn's prompt once the carry's wait (CARRY_MS) finds the input empty.
    // A typed send's prompt comes back to the input and is carried out.
    {
      await sleep(1500);
      const P = paneSel(pane.id);
      const boxSel = P + ' .chat-box';
      // No tools, so no permission card can stand where Stop is clicked.
      const stopPrompt = `Count from 1 to 300, one number per line, slowly, without using any tools. Marker ${marker}s.`;
      await s.evalJs(`${q(boxSel)}.focus()`);
      await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'the box holds the keyboard');
      await s.type(stopPrompt);
      await s.key('Enter', 'Enter', 13);
      await waitRecord(realId, (r) => r.state === 'working', 'the counting turn working', 15000);
      await s.waitFor(`!!${q(P + ' .chat-stop')}`, 'Stop while counting', 5000);
      // Claude Code 2.1.301 gives the prompt back only to a turn stopped
      // before any of its reply came (read here: a Stop four seconds in,
      // 194 numbers drawn, left the input empty), so Stop goes the moment
      // the view has the turn's prompt, which is what the carry expects.
      const promptShownAt = Date.now();
      await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(P + ' .chat-prompt')})].at(-1)?.textContent === ${JSON.stringify(stopPrompt)}`, 'the counting prompt in the view', 10000);
      console.log(`[verify] fix 778: the prompt drawn ${Date.now() - promptShownAt} ms after Stop showed`);
      const stoppedAt = Date.now();
      await s.evalJs(`${q(P + ' .chat-stop')}.click()`);
      // The input as carryRead reads it: the last ❯ row's text, cut where
      // the reply's ghost starts on that row (M9 fix 1238, a suggestion
      // drawn dim), a stock placeholder or nothing reading as empty.
      const inputText = async () => {
        const sc = await screen(realId);
        const rows = sc.rows;
        for (let i = rows.length - 1; i >= 0; i--) {
          let row = rows[i];
          if (!row.trimStart().startsWith('❯')) continue;
          if (sc.ghost !== null && typeof sc.ghost === 'object' && sc.ghost.y === i) row = row.slice(0, sc.ghost.x);
          const r = row.trimStart();
          const t = r.slice(1).trim();
          return /^(Try ".*"|Press up to .*|Press Enter to edit .*|Message @.*)$/.test(t) ? '' : t;
        }
        return null;
      };
      // CARRY_MS (2 s) of waiting for the input first, then the box.
      let read = null;
      while (Date.now() - stoppedAt < 5000) {
        read = { box: await s.evalJs(`${q(boxSel)}.value`), input: await inputText() };
        if (read.box === stopPrompt && read.input === '') break;
        await sleep(200);
      }
      console.log(`[verify] fix 778: ${Date.now() - stoppedAt} ms after Stop, ${JSON.stringify(read)}`);
      if (read.box !== stopPrompt || read.input !== '') {
        const sc = await screen(realId);
        const rows = sc.rows.filter((r) => r.trim() !== '').slice(-6);
        console.log(`[verify] fix 778: the screen's last rows ${JSON.stringify(rows)} and its ghost ${JSON.stringify(sc.ghost === undefined ? 'absent' : sc.ghost)}`);
      }
      expect(read.box === stopPrompt, `the interrupted prompt in the box, got ${JSON.stringify(read)}`);
      expect(read.input === '', `the terminal's input emptied, got ${JSON.stringify(read)}`);
      step('fix 778: Stop on a working turn moves the interrupted prompt into the box and empties the terminal\'s input');
      const leftBy = Date.now() + 15000;
      while (Date.now() < leftBy && (await record(realId)).state === 'working') await sleep(250);
      console.log(`[verify] fix 778: the record after the Stop reads ${(await record(realId)).state}`);
      await s.evalJs(`(() => { const b = ${q(boxSel)}; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(b, ''); b.dispatchEvent(new Event('input', { bubbles: true })); })()`);
      const stopsBefore = eventsFor(realId).filter((e) => e.event === 'Stop').length;
      const next = `Reply with exactly the word ${marker}t and nothing else.`;
      await s.evalJs(`${q(boxSel)}.focus()`);
      await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'the box holds the keyboard');
      await s.type(next);
      await s.key('Enter', 'Enter', 13);
      const replyBy = Date.now() + 90000;
      while (Date.now() < replyBy && eventsFor(realId).filter((e) => e.event === 'Stop').length <= stopsBefore) await sleep(250);
      expect(eventsFor(realId).filter((e) => e.event === 'Stop').length > stopsBefore, 'Stop logged for the next turn');
      const last = (await record(realId)).lastPrompt;
      expect(last === next, `the next message went alone, lastPrompt ${JSON.stringify(last)}`);
      step(`fix 778: the next message after the Stop went alone, the record's last prompt is it`);
    }

    await sleep(1500);
    // M9 fix 779: the real screen's ghost, logged and never judged; a
    // suggestion here is a real fixture for the parser's test.
    const realScreen = await screen(realId);
    console.log(`[verify] note: fix 779: the real screen's ghost ${JSON.stringify(realScreen.ghost === undefined ? 'absent' : realScreen.ghost)} on prompt row ${JSON.stringify(realScreen.rows.filter((r) => r.trimStart().startsWith('❯')).at(-1) ?? null)}`);
    await s.waitFor(`document.activeElement === ${q(paneSel(pane.id) + ' .chat-box')}`, 'the box holds the keyboard');
    await s.type('/exit');
    await s.key('Enter', 'Enter', 13);
    await waitRecord(realId, (r) => r.state === 'exited' && r.exitCode === 0, 'the real Claude exited (0)', 30000);
    await waitShellOn(pane.id, realId, 'fix 813: /exit from the box dropped the pane to a shell');
    step('fix 690: /exit from the box ends the session with exit code 0, and fix 813: the pane drops to a shell');
  });

  await block('fresh', async () => {
    // M9 fix 722: a real Claude on the chat face in a folder Claude Code
    // has never used. Claude Code makes projects\<folder> and the
    // transcript at its first write, after the SessionStart that gave the
    // path, so the view's first read fails and its folder's first watch
    // fails too; the retry in folder-watchers.ts must bring the turn in.
    // The folder sits under the checkout so it takes the trust the
    // checkout already has (one under %TEMP% stops at the trust dialog).
    const stamp = Date.now().toString(36);
    freshDir = path.join(repoRoot, '.chat-fresh-' + stamp);
    fs.mkdirSync(freshDir);
    // The real Claude writes under the harness's private Claude config,
    // which launch puts in this process's CLAUDE_CONFIG_DIR too (M9 fix 997).
    const claudeProjects = path.join(process.env['CLAUDE_CONFIG_DIR']?.trim() || path.join(os.homedir(), '.claude'), 'projects');
    const stamped = () => (fs.existsSync(claudeProjects) ? fs.readdirSync(claudeProjects).filter((n) => n.toLowerCase().includes(stamp)) : []);
    expect(stamped().length === 0, `no project folder for the fresh folder yet, got ${JSON.stringify(stamped())}`);
    let lay = await getLayout(s);
    await zreq(s, 'layout.set', { layout: { ...lay, root: { ...lay.root, sessionId: null } } });
    await s.evalJs(`localStorage.setItem('emerald.recentFolders', ${JSON.stringify(JSON.stringify([freshDir]))})`);
    await reload();
    await s.waitFor(`!!document.querySelector('.app-body') && !!document.querySelector('.empty-folder')`, 'the empty pane with its folders', 15000);
    const norm = (p) => p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
    const picked = await s.evalJs(`(() => { const b = [...document.querySelectorAll('.empty-folder')].find((e) => e.dataset.folder.replace(/\\//g, '\\\\').replace(/\\\\+$/, '').toLowerCase() === ${JSON.stringify(norm(freshDir))}); if (!b) return null; b.click(); return b.dataset.folder; })()`);
    expect(picked !== null, `the fresh folder's row among the folders, got ${JSON.stringify(await s.evalJs(`[...document.querySelectorAll('.empty-folder')].map((e) => e.dataset.folder)`))}`);
    await s.evalJs(`${q('.empty-pane .empty-kind[data-kind="claude"]')}.click()`);
    await s.waitFor(`!!${q('.empty-opens-chat')}`, 'the pair');
    await s.evalJs(`${q('.empty-opens-chat')}.click()`);
    await s.waitFor(`${q('.empty-pane .empty-start')}?.disabled === false`, 'Start ready');
    await s.evalJs(`${q('.empty-pane .empty-start')}.click()`);
    await s.waitFor(`!!document.querySelector('.pane[data-face="chat"]')`, 'the new session on the chat face', 15000);
    lay = await getLayout(s);
    const pane = leaves(lay)[0];
    freshId = pane.sessionId;
    expect(freshId !== null, 'the pane holds the new session');
    // The record, answering the trust dialog once if it shows after all,
    // by the card's Yes (M9 fix 808: the dialog has no digits since
    // Claude Code 2.1.302, and the chat view draws it as a card).
    const idleBy = Date.now() + 30000;
    let trusted = false;
    let rec = null;
    const trustYes = `${paneSel(pane.id)} .chat-ask-step[data-kind="trust"] [data-pick="yes"]`;
    while (Date.now() < idleBy) {
      rec = await record(freshId);
      if (rec !== undefined && rec.state === 'idle' && rec.claudeSessionId !== null && rec.transcriptPath) break;
      if (!trusted && (await s.evalJs(`${q(trustYes)}?.disabled === false`))) {
        trusted = true;
        // The dialog refuses keys for a moment after it opens.
        await sleep(1000);
        await s.evalJs(`${q(trustYes)}.click()`);
        await s.waitFor(`!${q(paneSel(pane.id) + ' .chat-ask-step[data-kind="trust"]')}`, 'the trust card gone after its Yes', 10000);
        console.log("[verify] note: the trust dialog showed in the fresh folder; answered by the card's Yes");
      }
      await sleep(200);
    }
    expect(rec !== undefined && rec.state === 'idle' && rec.claudeSessionId !== null && !!rec.transcriptPath, `the fresh Claude idle with its transcript path, got ${JSON.stringify(rec)?.slice(0, 300)}`);
    freshProject = path.dirname(rec.transcriptPath);
    expect(!fs.existsSync(freshProject), `the transcript folder is not there before the first prompt (else this step proves nothing): ${freshProject}`);
    await sleep(2000);

    const hooksLog = path.join(emeraldHome, 'logs', 'hooks.jsonl');
    const eventsFor = (id) =>
      (fs.existsSync(hooksLog) ? fs.readFileSync(hooksLog, 'utf8') : '')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
        .filter((l) => l.sessionId === id);
    const marker = 'emerald' + (Date.now() % 100000);
    const prompt = `Reply with exactly the word ${marker} and nothing else.`;
    await s.waitFor(`document.activeElement === ${q(paneSel(pane.id) + ' .chat-box')}`, 'the box holds the keyboard');
    await s.type(prompt);
    await s.key('Enter', 'Enter', 13);
    const workBy = Date.now() + 15000;
    let nudged = false;
    while (Date.now() < workBy) {
      const r = await record(freshId);
      if (r.state !== 'idle') break;
      if (!nudged && Date.now() > workBy - 10000 && !eventsFor(freshId).some((e) => e.event === 'UserPromptSubmit')) {
        console.log('[verify] note: no UserPromptSubmit 5 s after the send; Enter once more in the box');
        nudged = true;
        await s.evalJs(`${q(paneSel(pane.id) + ' .chat-box')}.focus()`);
        await s.key('Enter', 'Enter', 13);
        await typeRaw(freshId, '\r');
      }
      await sleep(200);
    }
    const stopBy = Date.now() + 90000;
    while (Date.now() < stopBy && !eventsFor(freshId).some((e) => e.event === 'Stop')) {
      expect((await record(freshId)).state !== 'needs-input', 'the fresh turn asked for input');
      await sleep(250);
    }
    expect(eventsFor(freshId).some((e) => e.event === 'Stop'), 'Stop logged for the fresh turn');
    const drawn = `(() => { const p = ${q(paneSel(pane.id))}; const replies = [...p.querySelectorAll('.chat-reply')]; return { prompt: [...p.querySelectorAll('.chat-prompt')].some((e) => e.textContent === ${JSON.stringify(prompt)}), reply: replies.at(-1)?.textContent.trim() ?? null }; })()`;
    const okDrawn = `(() => { const d = ${drawn}; return d.prompt && d.reply === ${JSON.stringify(marker)}; })()`;
    try {
      await s.waitFor(okDrawn, 'the fresh turn drawn', 5000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await s.evalJs(drawn))}`);
    }
    await s.screenshot('m9-chat-fresh.png');
    step(`fix 722: a real Claude started on the chat face in a folder Claude Code had never used draws its first turn: the prompt and the reply ${marker}`);
    await zreq(s, 'session.kill', { sessionId: freshId }).catch(() => {});
  });

  await block('menus', async () => {
    // M9 fixes 719 and 720: the box's `/` and `@` menus on a shell playing
    // Claude in a seeded folder, put in the first leaf of whatever the
    // blocks before left.
    const menusDir = path.join(emeraldHome, 'chat-719');
    fs.mkdirSync(path.join(menusDir, 'src'), { recursive: true });
    fs.writeFileSync(path.join(menusDir, 'src', 'alpha.ts'), 'export const a = 1;\n');
    fs.writeFileSync(path.join(menusDir, 'src', 'beta.ts'), 'export const b = 2;\n');
    fs.writeFileSync(path.join(menusDir, 'notes.md'), '# notes\n');
    fs.mkdirSync(path.join(menusDir, '.claude', 'skills', 'verify-skill-719'), { recursive: true });
    fs.writeFileSync(path.join(menusDir, '.claude', 'skills', 'verify-skill-719', 'SKILL.md'), '---\nname: verify-skill-719\ndescription: Seeded by verify:chat for fix 719.\n---\nA skill the menu lists.\n');
    const menusFixture = path.join(menusDir, 'fixture.jsonl');
    fs.writeFileSync(menusFixture, [userLine('list the menus', 0), asstLine([{ type: 'text', text: 'Listed.' }], 2)].join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: menusDir, cols: 120, rows: 30 });
    menusId = spawned.session.id;
    let lay = await getLayout(s);
    const menusPane = leaves(lay)[0].id;
    await bindPane(menusPane, menusId, { focus: false });
    await s.waitFor(`!!${q(paneSel(menusPane) + ' .term-host')}`, 'the menus stub in the first pane', 10000);
    const postMenus = hookPoster(menusId, { simId: 'sim-chat-719', cwd: menusDir, transcript: menusFixture });
    await startStub(postMenus, menusId, 'list the menus');
    const boxSel = paneSel(menusPane) + ' .chat-box';
    // On the chat face with the box holding the keyboard; the box set the
    // way React hears it (cdp.mjs's setInput is an input's setter).
    const toChat = async () => {
      await s.waitFor(`!!${q(paneSel(menusPane) + ' .pane-face-toggle')}`, 'the face button on the menus stub', 10000);
      if ((await s.evalJs(`${q(paneSel(menusPane))}.dataset.face ?? null`)) !== 'chat') await s.evalJs(`${q(paneSel(menusPane) + ' .pane-face-toggle')}.click()`);
      await s.waitFor(`${q(paneSel(menusPane))}.dataset.face === 'chat' && !!${q(boxSel)}`, 'the menus stub on the chat face');
      await s.evalJs(`${q(boxSel)}.focus()`);
      await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'the box holds the keyboard');
    };
    const setBoxText = (text) =>
      s.evalJs(`(() => { const b = ${q(boxSel)}; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(b, ${JSON.stringify(text)}); b.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    const boxValue = () => s.evalJs(`${q(boxSel)}.value`);
    const menuRows = () => s.evalJs(`[...document.querySelectorAll('.chat-menu .chat-menu-row')].map((r) => ({ section: r.dataset.section ?? null, name: r.dataset.name ?? null, skill: r.hasAttribute('data-skill'), kind: r.dataset.kind ?? null, path: r.dataset.path ?? null, desc: r.querySelector('.chat-menu-desc')?.textContent ?? null, icon: !!r.querySelector('.chat-menu-terminal') }))`);
    await toChat();

    // (a) A `/` in the empty box: the two sections, the five built-ins
    // first, then the rest of the table's (M9 fix 780), the seeded skill
    // once the reply lands, and the terminal's commands.
    await s.type('/');
    await s.waitFor(`!!document.querySelector('.chat-menu')`, 'the / menu');
    const headings = await s.evalJs(`[...document.querySelectorAll('.chat-menu .menu-heading')].map((e) => e.textContent)`);
    expect(JSON.stringify(headings) === '["Sent to the session","Open in the terminal"]', `the headings, got ${JSON.stringify(headings)}`);
    await s.waitFor(`!!document.querySelector('.chat-menu .chat-menu-row[data-name="/verify-skill-719"][data-skill]')`, 'the seeded skill in the menu', 5000);
    const rowsA = await menuRows();
    const sentA = rowsA.filter((r) => r.section === 'sent');
    expect(JSON.stringify(sentA.slice(0, 5).map((r) => r.name)) === JSON.stringify(['/compact', '/clear', '/init', '/recap', '/reload-skills']), `the five built-ins first, got ${JSON.stringify(sentA.slice(0, 6).map((r) => r.name))}`);
    const seeded = sentA.find((r) => r.name === '/verify-skill-719');
    expect(seeded?.desc === 'Seeded by verify:chat for fix 719.', `the seeded skill's description, got ${JSON.stringify(seeded)}`);
    const terminalA = rowsA.filter((r) => r.section === 'terminal');
    // M9 fix 780: fix 749's thirteen, then the rest of Claude Code 2.1.301's
    // terminal forms in name order; /btw is a sent row since fix 1005.
    const TERMINAL = [
      '/model', '/permissions', '/mcp', '/config', '/usage', '/hooks', '/memory', '/resume', '/theme', '/login', '/status', '/doctor',
      '/autocompact', '/background', '/branch', '/bug', '/context', '/copy', '/daemon', '/effort', '/exit', '/export', '/feedback', '/focus', '/goal', '/help', '/ide',
      '/install-github-app', '/logout', '/mobile', '/plan', '/plugin', '/powerup', '/release-notes', '/rewind', '/skill-doctor', '/skills', '/tasks', '/terminal-setup', '/tui',
    ];
    expect(JSON.stringify(terminalA.map((r) => r.name)) === JSON.stringify(TERMINAL) && terminalA.every((r) => r.icon), `the terminal rows with their icons, got ${JSON.stringify(terminalA)}`);
    expect((await s.evalJs(`document.querySelector('.chat-menu .chat-menu-row[data-active="true"]')?.dataset.name ?? null`)) === '/compact', 'the first row highlighted');
    await s.screenshot('m9-chat-slash.png');
    step(`fix 719 (a): / opens the menu, ${sentA.length} rows sent to the session (the seeded skill among them) and ${terminalA.length} for the terminal`);

    // (b) Typing filters it.
    await s.type('verify-skill');
    await s.waitFor(`document.querySelectorAll('.chat-menu .chat-menu-row').length === 1`, 'one row for verify-skill', 3000);
    const rowsB = await menuRows();
    expect(rowsB[0].name === '/verify-skill-719', `the one row, got ${JSON.stringify(rowsB)}`);
    step('fix 719 (b): typing filters the menu to the seeded skill');

    // (c) Enter sends the row: the shell says it does not know the name.
    await s.key('Enter', 'Enter', 13);
    expect((await boxValue()) === '', 'the box emptied on Enter');
    const untilC = Date.now() + 10000;
    while (Date.now() < untilC && !(await screen(menusId)).rows.some((r) => r.includes('/verify-skill-719'))) await sleep(200);
    expect((await screen(menusId)).rows.some((r) => r.includes('/verify-skill-719')), 'the stub got /verify-skill-719');
    step('fix 719 (c): Enter sent /verify-skill-719 into the session');
    // The command ending at the shell's prompt reads as Claude leaving
    // (the ask block's note); a Stop binds the stub again.
    await waitRecord(menusId, (r) => r.command?.state !== 'running', 'the stub back at its prompt', 10000);
    await postMenus({ hook_event_name: 'Stop', stop_hook_active: false });
    await sleep(300);
    await toChat();

    // (d) Tab completes with a space and closes the menu.
    await s.type('/compa');
    await s.waitFor(`document.querySelector('.chat-menu .chat-menu-row[data-active="true"]')?.dataset.name === '/compact'`, 'the menu on /compact', 3000);
    await s.key('Tab', 'Tab', 9);
    await s.waitFor(`${q(boxSel)}.value === '/compact ' && !document.querySelector('.chat-menu')`, 'Tab completed /compact and closed the menu', 3000);
    step('fix 719 (d): Tab completes /compact with a space and the menu closes');

    // (e) Escape closes it and keeps the text.
    await setBoxText('');
    await s.type('/');
    await s.waitFor(`!!document.querySelector('.chat-menu')`, 'the / menu again');
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!document.querySelector('.chat-menu')`, 'Escape closed the menu', 2000);
    expect((await boxValue()) === '/', `the box kept its /, got ${JSON.stringify(await boxValue())}`);
    step('fix 719 (e): Escape closes the menu and keeps the box\'s text');

    // (f) M9 fix 720: `@sr` lists the folder src, with the keys' line.
    await setBoxText('');
    await s.type('@sr');
    await s.waitFor(`document.querySelectorAll('.chat-menu .chat-menu-row').length === 1`, 'the @ menu with one row', 5000);
    const rowsF = await menuRows();
    expect(rowsF[0].kind === 'dir' && rowsF[0].path === 'src/', `the one row is src/, got ${JSON.stringify(rowsF)}`);
    const foot = await s.evalJs(`document.querySelector('.chat-menu .chat-menu-foot')?.textContent ?? null`);
    expect(foot === 'Tab or Enter adds the path · Esc closes', `the foot, got ${JSON.stringify(foot)}`);
    await s.screenshot('m9-chat-mention.png');
    step('fix 720 (f): @sr lists the folder src/ and the keys under it');

    // (g) Tab on a folder descends into it.
    await s.key('Tab', 'Tab', 9);
    await s.waitFor(`${q(boxSel)}.value === '@src/' && document.querySelectorAll('.chat-menu .chat-menu-row').length === 2`, 'the box @src/ and src listed', 5000);
    const rowsG = await menuRows();
    expect(JSON.stringify(rowsG.map((r) => r.path)) === '["src/alpha.ts","src/beta.ts"]', `src's files, got ${JSON.stringify(rowsG.map((r) => r.path))}`);
    step('fix 720 (g): Tab on src/ puts @src/ in the box and lists its files');

    // (h) Tab on a file finishes the mention with a space.
    await s.type('al');
    await s.waitFor(`document.querySelectorAll('.chat-menu .chat-menu-row').length === 1`, 'one row for al', 3000);
    await s.key('Tab', 'Tab', 9);
    await s.waitFor(`${q(boxSel)}.value === '@src/alpha.ts ' && !document.querySelector('.chat-menu')`, 'the mention finished and the menu closed', 3000);
    step('fix 720 (h): Tab on alpha.ts gives @src/alpha.ts and closes the menu');

    // (i) The reply branch's `Mention in the message` lands at the caret;
    // (j) one naming another pane is ignored.
    await setBoxText('');
    await s.type('abc ');
    const mentionEvent = (paneId, p) => s.evalJs(`window.dispatchEvent(new CustomEvent('emerald:chat-mention', { detail: { paneId: ${JSON.stringify(paneId)}, path: ${JSON.stringify(p)} } }))`);
    const menusCwd = (await record(menusId)).cwd;
    console.log(`[verify] note: fix 751: the stub's folder is ${menusDir.toLowerCase() === menusCwd.toLowerCase() ? 'spelled long, so the short spelling is not exercised' : 'spelled short against the record\'s long cwd'}`);
    await mentionEvent(menusPane, path.join(menusDir, 'notes.md'));
    try {
      await s.waitFor(`${q(boxSel)}.value === 'abc @notes.md '`, 'the mention at the caret', 3000);
    } catch (err) {
      throw new Error(`${err.message}: box ${JSON.stringify(await boxValue())}, cwd ${menusCwd}`);
    }
    await mentionEvent('not-a-pane', path.join(menusDir, 'src', 'beta.ts'));
    await sleep(300);
    expect((await boxValue()) === 'abc @notes.md ', `another pane's mention left the box alone, got ${JSON.stringify(await boxValue())}`);
    step('fix 720 (i, j): a mention event for this pane lands at the caret; one for another pane does nothing');

    // (k) M9 fix 749: /cost, /usage's alias, is no row of the menu, so
    // Enter sends the box, and the send brings the fallback bar.
    await setBoxText('');
    await s.type('/cost');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`!!${q(paneSel(menusPane) + ' .chat-fallback')}`, 'the fallback bar after /cost', 5000);
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!${q(paneSel(menusPane) + ' .chat-fallback')}`, 'the fallback bar gone on Escape', 2000);
    step('fix 749 (k): a typed /cost, /usage\'s alias, brings the fallback bar');
    // The shell ran /cost as a command; a Stop binds the stub again.
    await waitRecord(menusId, (r) => r.command?.state !== 'running', 'the stub back at its prompt after /cost', 10000);
    await postMenus({ hook_event_name: 'Stop', stop_hook_active: false });
    await sleep(300);
    await toChat();

    // (l) M9 fix 750: the pointer moves the / menu's highlight, one row is
    // lit whatever the pointer is over, and Tab takes the lit one. Two
    // moves, so the second carries movement.
    await setBoxText('');
    await s.type('/');
    await s.waitFor(`!!document.querySelector('.chat-menu')`, 'the / menu for the pointer');
    const centreOf = (expr) => s.evalJs(`(() => { const r = ${expr}.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`);
    const boxAt = await centreOf(q(boxSel));
    const initAt = await centreOf(`document.querySelectorAll('.chat-menu .chat-menu-row')[2]`);
    await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: boxAt.x, y: boxAt.y });
    await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: initAt.x, y: initAt.y });
    const activeName = () => s.evalJs(`document.querySelector('.chat-menu .chat-menu-row[data-active="true"]')?.dataset.name ?? null`);
    try {
      await s.waitFor(`document.querySelector('.chat-menu .chat-menu-row[data-name="/init"]')?.dataset.active === 'true'`, 'the pointer lit /init', 3000);
    } catch (err) {
      throw new Error(`${err.message}: the lit row ${JSON.stringify(await activeName())}`);
    }
    await s.key('ArrowDown', 'ArrowDown', 40);
    await s.waitFor(`document.querySelector('.chat-menu .chat-menu-row[data-name="/recap"]')?.dataset.active === 'true'`, 'ArrowDown lit /recap', 3000);
    const lit = await s.evalJs(`[...document.querySelectorAll('.chat-menu .chat-menu-row')].filter((r) => getComputedStyle(r).backgroundColor !== 'rgba(0, 0, 0, 0)').map((r) => r.dataset.name)`);
    expect(JSON.stringify(lit) === '["/recap"]', `one row lit, /recap, with the pointer over /init, got ${JSON.stringify(lit)}`);
    await s.key('Tab', 'Tab', 9);
    await s.waitFor(`${q(boxSel)}.value === '/recap ' && !document.querySelector('.chat-menu')`, 'Tab took /recap and closed the menu', 3000);
    await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 300 });
    step('fix 750 (l): the pointer moves the / menu\'s highlight and one row is lit; Tab takes it');

    // (m) M9 fix 746: the paperclip attaches any file. Its pick cannot be
    // driven here (EMERALD_PICK_FILE is the image block's PNG for the whole
    // run), so the drop, which runs the same takeFile, is the read: a .ts
    // under the folder goes in as a relative mention, one outside it as
    // its absolute path, and nothing is typed into the session.
    expect((await s.evalJs(`${q(paneSel(menusPane) + ' .chat-attach')}.title`)) === 'Attach a file', 'the paperclip reads Attach a file');
    await setBoxText('');
    await dropOn(path.join(menusDir, 'src', 'alpha.ts'), boxSel);
    try {
      await s.waitFor(`${q(boxSel)}.value === '@src/alpha.ts '`, 'the dropped .ts as a mention', 5000);
    } catch (err) {
      throw new Error(`${err.message}: box ${JSON.stringify(await boxValue())}`);
    }
    expect((await s.evalJs(`!!document.querySelector(${JSON.stringify(paneSel(menusPane) + ' .chat-image-chip')})`)) === false, 'no image chip for a .ts');
    expect(!(await screen(menusId)).rows.some((r) => r.includes('alpha.ts')), 'nothing typed into the session for the drop');
    const outside = path.join(emeraldHome, 'outside-746.txt');
    fs.writeFileSync(outside, 'outside the folder\n');
    const outsideReal = fs.realpathSync.native(outside).replace(/\\/g, '/');
    const outsideMention = outsideReal.includes(' ') ? `@"${outsideReal}"` : `@${outsideReal}`;
    await dropOn(outside, boxSel);
    try {
      await s.waitFor(`${q(boxSel)}.value === ${JSON.stringify(`@src/alpha.ts ${outsideMention} `)}`, 'the outside file as its absolute path', 5000);
    } catch (err) {
      throw new Error(`${err.message}: box ${JSON.stringify(await boxValue())}`);
    }
    step('fix 746 (m): the paperclip reads Attach a file; a .ts dropped on the box goes in as @src/alpha.ts, one outside the folder as its absolute path, nothing typed into the session');

    // (n) M9 fix 755: a session in a subfolder of the seeded folder lists the folder's skill, read by the walk up.
    const srcDir = path.join(menusDir, 'src');
    const oldId = menusId;
    const spawnedK = await zreq(s, 'session.spawn', { kind: 'shell', cwd: srcDir, cols: 120, rows: 30 });
    menusId = spawnedK.session.id;
    await bindPane(menusPane, menusId, { focus: false });
    await zreq(s, 'session.kill', { sessionId: oldId }).catch(() => {});
    const postSub = hookPoster(menusId, { simId: 'sim-chat-719', cwd: srcDir, transcript: menusFixture });
    await startStub(postSub, menusId, 'list the menus');
    await toChat();
    await s.waitFor(`document.querySelector(${JSON.stringify(paneSel(menusPane) + ' .chat-view')})?.dataset.sessionId === ${JSON.stringify(menusId)}`, 'the chat view on the subfolder session', 10000);
    await setBoxText('');
    await s.type('/');
    await s.waitFor(`!!document.querySelector('.chat-menu .chat-menu-row[data-name="/verify-skill-719"][data-skill]')`, 'the folder skill listed from the subfolder', 5000);
    await setBoxText('');
    step('fix 755 (n): a session in <menusDir>/src lists /verify-skill-719 from <menusDir>/.claude/skills');

    await zreq(s, 'session.kill', { sessionId: menusId }).catch(() => {});
    menusId = null;
  });

  await block('image', async () => {
    // M9 fix 721: images into a real Claude's prompt from the chat box, by
    // the paste, the attach button and a drop. One real turn. The probe
    // (chat-claims-713.md) found a path pasted the way a terminal pastes
    // becomes `[Image #N]`, and neither Ctrl+L nor Escape clears it while
    // one Ctrl+C does; since fix 748 the chips row's × sends that Ctrl+C,
    // so this block clears Claude's prompt and the chips with the ×.
    const spawned = await zreq(s, 'session.spawn', { kind: 'claude', cwd: repoRoot, args: ['--permission-mode', 'default'], cols: 120, rows: 30 });
    imageId = spawned.session.id;
    let lay = await getLayout(s);
    const imagePane = leaves(lay)[0].id;
    await bindPane(imagePane, imageId, { focus: false });
    await waitRecord(imageId, (r) => r.state === 'idle' && r.claudeSessionId !== null, 'the real Claude idle', 30000);
    await sleep(2000);
    const boxSel = paneSel(imagePane) + ' .chat-box';
    const toggle = () => s.evalJs(`${q(paneSel(imagePane) + ' .pane-face-toggle')}.click()`);
    const toChat = async () => {
      await s.waitFor(`!!${q(paneSel(imagePane) + ' .pane-face-toggle')}`, 'the face button on the real Claude', 10000);
      if ((await s.evalJs(`${q(paneSel(imagePane))}.dataset.face ?? null`)) !== 'chat') await toggle();
      await s.waitFor(`${q(paneSel(imagePane))}.dataset.face === 'chat' && !!${q(boxSel)}`, 'the real Claude on the chat face');
      await s.evalJs(`${q(boxSel)}.focus()`);
      await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'the box holds the keyboard');
    };
    const setBoxText = (text) =>
      s.evalJs(`(() => { const b = ${q(boxSel)}; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(b, ${JSON.stringify(text)}); b.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    // Claude Code's prompt row: the last row starting with its glyph.
    const promptRow = async () => {
      const rows = (await screen(imageId)).rows;
      for (let i = rows.length - 1; i >= 0; i--) if (/^\s*❯/.test(rows[i])) return rows[i];
      return '';
    };
    const waitPrompt = async (test, what, ms = 5000) => {
      const until = Date.now() + ms;
      while (Date.now() < until && !test(await promptRow())) await sleep(200);
      if (!test(await promptRow())) {
        const sc = await screen(imageId);
        expect(false, `${what}, got ${JSON.stringify(await promptRow())}; screen ${sc.cols ?? '?'}x${sc.rows.length}, rows ${JSON.stringify(sc.rows.filter((r) => r.trim() !== ''))}`);
      }
    };
    const chipRead = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(paneSel(imagePane) + ' .chat-image-chip')})].map((c) => ({ label: c.querySelector('.chat-image-chip-label')?.textContent ?? null, width: c.querySelector('img.chat-image-chip-thumb')?.naturalWidth ?? 0 }))`);
    const waitChips = async (n, what) => {
      await s.waitFor(`(() => { const cs = [...document.querySelectorAll(${JSON.stringify(paneSel(imagePane) + ' .chat-image-chip')})]; return cs.length === ${n} && cs.every((c) => /^Image #\\d+$/.test(c.querySelector('.chat-image-chip-label')?.textContent ?? '') && (c.querySelector('img.chat-image-chip-thumb')?.naturalWidth ?? 0) > 0); })()`, what, 5000);
    };
    // The chips row's × (fix 748): the chips gone and Claude's prompt
    // without a marker.
    const clearSel = paneSel(imagePane) + ' .chat-image-chips-clear';
    const clearByX = async (what) => {
      // M9 fix 783: the × waits a settle time after a turn ends, so a click
      // never lands on a disabled button after a slow Stop.
      await s.waitFor(`${q(clearSel)}.disabled === false`, `the × enabled (${what})`, 5000).catch(() => {});
      const state = (await record(imageId)).state;
      const disabled = await s.evalJs(`${q(clearSel)}.disabled`);
      await s.evalJs(`${q(clearSel)}.click()`);
      try {
        await s.waitFor(`!document.querySelector(${JSON.stringify(paneSel(imagePane) + ' .chat-image-chip')})`, `no chips after the × (${what})`, 6000);
      } catch (err) {
        throw new Error(`${err.message}: state ${state}, × disabled ${disabled}, prompt row ${JSON.stringify(await promptRow())}, last rows ${JSON.stringify((await screen(imageId)).rows.slice(-8))}`);
      }
      await waitPrompt((row) => !row.includes('[Image #'), `the × cleared Claude's prompt (${what})`);
    };
    await toChat();

    // (a) Text on the clipboard pastes into the box.
    await s.evalJs(`window.emerald.clipboard.write('pasted-721')`);
    await s.key('v', 'KeyV', 86, CTRL);
    await s.waitFor(`${q(boxSel)}.value === 'pasted-721'`, 'Ctrl+V pasted the held text into the box', 3000);
    await setBoxText('');
    step('fix 721 (a): Ctrl+V with text on the clipboard pastes it into the box');

    // (b) An image on the clipboard goes into Claude's prompt, with a chip.
    const dataUrl = await s.evalJs(`(() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.fillStyle = 'rgb(220, 0, 0)'; g.fillRect(0, 0, 64, 64); return c.toDataURL('image/png'); })()`);
    fs.mkdirSync(path.dirname(attachPng), { recursive: true });
    fs.writeFileSync(attachPng, Buffer.from(dataUrl.split(',')[1], 'base64'));
    await s.evalJs(`window.emerald.clipboard.writeImage(${JSON.stringify(dataUrl)})`);
    await s.key('v', 'KeyV', 86, CTRL);
    await waitChips(1, 'a chip labelled Image #N with its thumbnail');
    await waitPrompt((row) => row.includes('[Image #'), 'the image in Claude\'s prompt');
    expect((await s.evalJs(`${q(boxSel)}.value`)) === '', 'the box holds no text after the image paste');
    await s.screenshot('m9-chat-chip.png');
    step(`fix 721 (b): Ctrl+V with an image puts ${(await chipRead())[0].label} in Claude's prompt and a chip over the box`);

    // (b2) M9 fix 748: the chips' × takes the image out of Claude's prompt
    // with one Ctrl+C, and the session neither ends nor starts a turn.
    const clearTitle = await s.evalJs(`${q(clearSel)}?.title ?? null`);
    expect(clearTitle === 'Remove the pasted text and images (clears Claude Code\'s prompt; your text stays)', `the ×'s title, got ${JSON.stringify(clearTitle)}`);
    expect((await s.evalJs(`${q(clearSel)}.disabled`)) === false, 'the × enabled while idle');
    await clearByX('b2');
    const afterX = (await record(imageId)).state;
    expect(afterX !== 'exited' && afterX !== 'working', `the session still idle after the ×, got ${afterX}`);
    step('fix 748 (b2): the chips\' × clears the image from Claude\'s prompt with one Ctrl+C, the session still idle');

    // (b3) A second paste goes in after the ×; the held clipboard still has
    // the image from (b).
    await s.key('v', 'KeyV', 86, CTRL);
    await waitChips(1, 'a chip from the second paste');
    await waitPrompt((row) => row.includes('[Image #'), 'the second paste in Claude\'s prompt');
    step('fix 748 (b3): a second paste goes in after the ×');

    // (c) The words sent after it: one prompt with the image and the words.
    const hooksLog = path.join(emeraldHome, 'logs', 'hooks.jsonl');
    const eventsFor = (id) =>
      (fs.existsSync(hooksLog) ? fs.readFileSync(hooksLog, 'utf8') : '')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
        .filter((l) => l.sessionId === id);
    const stopsBefore = eventsFor(imageId).filter((e) => e.event === 'Stop').length;
    await s.type('describe this image in one word');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`!document.querySelector(${JSON.stringify(paneSel(imagePane) + ' .chat-image-chip')})`, 'the chips gone on Send', 3000);
    const stopBy = Date.now() + 90000;
    let answered = false;
    while (Date.now() < stopBy && eventsFor(imageId).filter((e) => e.event === 'Stop').length === stopsBefore) {
      if (!answered && (await record(imageId)).state === 'needs-input') {
        await s.waitFor(`!!${q(paneSel(imagePane) + ' .chat-ask-option[data-key="1"]')}`, 'the card offers 1', 10000);
        await s.evalJs(`${q(paneSel(imagePane) + ' .chat-ask-option[data-key="1"]')}.click()`);
        answered = true;
        console.log('[verify] note: a permission was asked during the image turn; answered 1 on the card');
      }
      await sleep(250);
    }
    expect(eventsFor(imageId).filter((e) => e.event === 'Stop').length > stopsBefore, 'Stop logged for the image turn');
    const tpath = (await record(imageId)).transcriptPath;
    const users = fs.readFileSync(tpath, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((o) => o.type === 'user' && Array.isArray(o.message?.content));
    const sent = users.find((o) => o.message.content.some((p) => p.type === 'text' && (p.text ?? '').includes('describe this image in one word')));
    expect(sent !== undefined && sent.message.content.some((p) => p.type === 'image'), `the transcript's user line holds an image part and the words, got ${JSON.stringify(sent?.message.content.map((p) => p.type) ?? null)}`);
    step(`fix 721 (c): the words went after the image as one prompt (${sent.message.content.map((p) => p.type).join(', ')})`);

    // (d) The attach button: a chip and the image in Claude's prompt, and
    // the words wait in the box. The chip's number is the prompt row's,
    // with (c)'s sent marker in the scrollback above (fix 748); the ×
    // then clears the image and keeps the words. Fix 748's runs found a
    // Ctrl+C within a second of the Stop left the marker in place (Claude
    // Code still busy after its hooks), so the step starts three seconds
    // after (c)'s turn, as a person would.
    await sleep(3000);
    await toChat();
    await s.evalJs(`${q(paneSel(imagePane) + ' .chat-attach')}.click()`);
    await waitChips(1, 'a chip from the attach button');
    await waitPrompt((row) => row.includes('[Image #'), 'the attached image in Claude\'s prompt');
    await s.type('keep me');
    expect((await s.evalJs(`${q(boxSel)}.value`)) === 'keep me', 'the words wait in the box');
    const rowN = /\[Image #(\d+)\]/.exec(await promptRow())?.[1] ?? null;
    const chipLabel = (await chipRead())[0]?.label ?? null;
    expect(rowN !== null && chipLabel === `Image #${rowN}`, `the chip's number is the prompt row's, chip ${JSON.stringify(chipLabel)}, row ${JSON.stringify(await promptRow())}`);
    step('fix 721 (d): the attach button puts the chosen image in Claude\'s prompt with a chip');
    await clearByX('d');
    expect((await s.evalJs(`${q(boxSel)}.value`)) === 'keep me', `the box kept its words after the ×, got ${JSON.stringify(await s.evalJs(`${q(boxSel)}.value`))}`);
    step(`fix 748 (d): the chip read ${chipLabel}, the prompt row's number; the × cleared it and the box kept its words`);
    await setBoxText('');

    // (e) A drop of the image on the box does the same.
    await dropOn(attachPng, boxSel);
    await waitChips(1, 'a chip from the drop');
    await waitPrompt((row) => row.includes('[Image #'), 'the dropped image in Claude\'s prompt');
    expect(!(await promptRow()).includes('attach.png'), 'the path went in as an image, not as text');
    step('fix 721 (e): an image dropped on the box goes into Claude\'s prompt with a chip');
    await clearByX('e');

    // (f) M9 fix 747: an image dropped on the chat face's timeline, not
    // the box, goes into Claude's prompt as an image, with a chip.
    await dropOn(attachPng, paneSel(imagePane) + ' .chat-timeline');
    try {
      await waitChips(1, 'a chip from the drop on the timeline');
    } catch (err) {
      throw new Error(`${err.message}: chips ${JSON.stringify(await chipRead())}, prompt row ${JSON.stringify(await promptRow())}, face ${await s.evalJs(`${q(paneSel(imagePane))}.dataset.face ?? null`)}, state ${(await record(imageId)).state}, rows ${JSON.stringify((await screen(imageId)).rows.filter((r) => r.trim() !== ''))}`);
    }
    await waitPrompt((row) => row.includes('[Image #'), 'the image dropped on the timeline in Claude\'s prompt');
    expect(!(await promptRow()).includes('attach.png'), `the timeline drop went in as an image, not as text, got ${JSON.stringify(await promptRow())}`);
    step('fix 747 (f): an image dropped on the chat face\'s timeline goes into Claude\'s prompt as an image, with a chip');
    await clearByX('f');

    // (h) M9 fix 807: a drop in the moment the view still reads the session
    // as asking, after Claude Code has closed its dialog. A posted
    // PermissionRequest holds the record at needs-input while Claude's own
    // prompt stays open, which is that moment held still.
    const imageRec = await record(imageId);
    const postImage = hookPoster(imageId, { simId: imageRec.claudeSessionId, cwd: imageRec.cwd, transcript: imageRec.transcriptPath });
    await postImage({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'x' } });
    await s.waitFor(`${q(boxSel)}.disabled === true`, 'fix 807 (h): the view reads the session as asking', 5000);
    await dropOn(attachPng, paneSel(imagePane) + ' .chat-timeline');
    await waitPrompt((row) => row.includes('[Image #'), 'fix 807 (h): the image dropped while asking in Claude\'s prompt');
    try {
      await waitChips(1, 'a chip from a drop while the view reads asking');
    } catch (err) {
      throw new Error(`fix 807 (h): a drop while the view reads asking gets the prompt row's chip, chips ${JSON.stringify(await chipRead())}, row ${JSON.stringify(await promptRow())}: ${err.message}`);
    }
    const rowN807 = /\[Image #(\d+)\]/.exec(await promptRow())?.[1] ?? null;
    const chip807 = (await chipRead())[0]?.label ?? null;
    expect(rowN807 !== null && chip807 === `Image #${rowN807}`, `fix 807 (h): the chip's number is the prompt row's, chip ${JSON.stringify(chip807)}, row ${JSON.stringify(await promptRow())}`);
    step(`fix 807 (h1): an image dropped while the view still reads asking gets its chip once Claude's prompt shows the marker (${chip807})`);
    await s.evalJs(`window.dispatchEvent(new CustomEvent('emerald:chat-image', { detail: { paneId: ${JSON.stringify(imagePane)}, path: ${JSON.stringify(attachPng)} } }))`);
    await sleep(3500);
    const chips807 = await chipRead();
    expect(chips807.length === 1, `fix 807 (h): an image event with no new marker adds no chip, got ${JSON.stringify(chips807)}`);
    step('fix 807 (h2): an image event with no new marker adds no chip while asking');
    await postImage({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(imageId, (r) => r.state !== 'needs-input', 'fix 807 (h): the record left needs-input after the Stop', 5000);
    await clearByX('h');

    // (g) The same on the terminal face, cleared there with one Ctrl+C on
    // the pty (the terminal face has no ×).
    await toggle();
    await s.waitFor(`${q(paneSel(imagePane))}.dataset.face === undefined`, 'the terminal face for the drop');
    await dropOn(attachPng, paneSel(imagePane) + ' .term-host');
    await waitPrompt((row) => row.includes('[Image #'), 'the image dropped on the terminal face in Claude\'s prompt');
    expect(!(await promptRow()).includes('attach.png'), `the terminal drop went in as an image, not as text, got ${JSON.stringify(await promptRow())}`);
    step('fix 747 (g): an image dropped on the terminal face goes into Claude\'s prompt as an image');
    // Two Ctrl+Cs inside Claude Code's press-again window end the session
    // (fix 748), so ctrlC waits out the gap since (f)'s ×.
    await ctrlC(imageId);
    await waitPrompt((row) => !row.includes('[Image #'), 'Ctrl+C cleared the terminal drop');

    // M9 fix 784, decision 4: what a wrapped input and a Ctrl+J input look
    // like on the real 2.1.301 screen, from the prompt row to the composer's
    // lower rule, and what the carry makes of each on the flip to chat. The
    // carry (fix 778's carryRead) takes an input past one row as blocked.
    const composerRows = async () => {
      const rows = (await screen(imageId)).rows;
      let from = -1;
      for (let i = rows.length - 1; i >= 0; i--) {
        if (/^\s*❯/.test(rows[i])) {
          from = i;
          break;
        }
      }
      if (from < 0) return [];
      const out = [];
      for (let i = from; i < rows.length; i++) {
        if (i > from && /^─+$/.test(rows[i].trim())) break;
        out.push(rows[i]);
      }
      return out;
    };
    const hintNow = () => s.evalJs(`${q(paneSel(imagePane) + ' .chat-hint')}?.textContent ?? null`);
    for (const [name, typed, mark] of [
      ['a 200-character input', 'x'.repeat(200), 'xxxxxxxxxx'],
      ['line one, Ctrl+J, line two', 'line one\nline two', 'line one'],
    ]) {
      await typeRaw(imageId, typed);
      await waitPrompt((row) => row.includes(mark) || row.includes('[Pasted text'), `Claude's input holds ${name}`);
      console.log(`[verify] fix 784: the rows of ${name}: ${JSON.stringify(await composerRows())}`);
      await toChat();
      await sleep(1500);
      const carried = { box: await s.evalJs(`${q(boxSel)}.value`), hint: await hintNow(), input: await promptRow() };
      console.log(`[verify] fix 784: ${name} on the flip to chat: ${JSON.stringify(carried)}`);
      if (/^\s*❯\s*\[Pasted text #\d+(?: \+\d+ lines)?\]\s*$/.test(carried.input ?? '')) {
        // M9 fix 1136: an input of a paste marker alone flips to a chip.
        const chips784 = await s.evalJs(`document.querySelectorAll(${JSON.stringify(paneSel(imagePane) + ' .chat-paste-chip')}).length`);
        expect(carried.box === '' && carried.hint !== "Claude's input holds text the chat box cannot take; Show the terminal to send or clear it" && chips784 === 1, `${name} came as a paste marker, one chip on the flip, got ${JSON.stringify(carried)} and ${chips784} chips`);
        console.log(`[verify] note: fix 784: ${name} came as a paste marker, a chip on the flip`);
      } else expect(carried.box === '' && carried.hint === "Claude's input holds text the chat box cannot take; Show the terminal to send or clear it", `${name} stays in the terminal with the hint (decision 4 (b)), got ${JSON.stringify(carried)}`);
      // Back to the terminal (the box is empty, so nothing is typed) and
      // clear the input with one Ctrl+C (ctrlC, 2.2 s past the last).
      await toggle();
      await s.waitFor(`${q(paneSel(imagePane))}.dataset.face === undefined`, 'the terminal face to clear the input');
      await ctrlC(imageId);
      await waitPrompt((row) => !row.includes(mark) && !row.includes('[Pasted text'), `Ctrl+C cleared ${name}`);
    }
    step('fix 784: an input past one row on a real Claude stays in the terminal on the flip, with the hint');
    await toChat();

    // M9 fix 1136 (i): a paste into Claude's input shows as a chip labelled
    // with Claude Code's own marker. A Design Mode pick makes these two
    // acts: a bracketed paste typed into the session, and the event.
    const block1136 = Array.from({ length: 24 }, (_, k) => `line ${k + 1} of 1136`).join('\r');
    const pasteChipSel = paneSel(imagePane) + ' .chat-paste-chip';
    const pasteOnce1136 = async () => {
      await typeRaw(imageId, '\x1b[200~' + block1136 + '\x1b[201~');
      await s.evalJs(`window.dispatchEvent(new CustomEvent('emerald:chat-paste', { detail: { sessionId: ${JSON.stringify(imageId)} } }))`);
      await waitPrompt((row) => /\[Pasted text #\d+ \+23 lines\]/.test(row), 'fix 1136: Claude\'s input holds the paste\'s marker');
      const n = /\[Pasted text #(\d+) \+23 lines\]/.exec(await promptRow())[1];
      await s.waitFor(`(() => { const cs = [...document.querySelectorAll(${JSON.stringify(pasteChipSel)})]; return cs.length === 1 && cs[0].querySelector('.chat-paste-chip-label')?.textContent === ${JSON.stringify(`Pasted text #${n} · 23 lines`)}; })()`, 'fix 1136: one paste chip labelled with the marker', 5000);
      return n;
    };
    // The loop's last Ctrl+C was typed raw, which sendCtrlC's gap does not
    // see, so wait it out here: a second one within two seconds exits Claude.
    await sleep(2200);
    await pasteOnce1136();
    const title1136 = await s.evalJs(`${q(clearSel)}?.title ?? null`);
    expect(title1136 === 'Remove the pasted text and images (clears Claude Code\'s prompt; your text stays)', `fix 1136 (a): the ×'s title, got ${JSON.stringify(title1136)}`);
    await s.waitFor(`${q(clearSel)}.disabled === false`, 'fix 1136: the × enabled', 5000);
    await s.evalJs(`${q(clearSel)}.click()`);
    await s.waitFor(`!document.querySelector(${JSON.stringify(pasteChipSel)})`, 'fix 1136: no paste chip after the ×', 6000);
    await waitPrompt((row) => !row.includes('[Pasted text'), 'fix 1136: the × cleared Claude\'s prompt');
    step('fix 1136 (a): a paste into Claude\'s input shows as a chip labelled with its marker, Pasted text #N · 23 lines, and the × clears it');
    await sleep(2200);
    await pasteOnce1136();
    await setBoxText('Reply with the one word ok.');
    await s.evalJs(`${q(boxSel)}.focus()`);
    await s.key('Enter', 'Enter', 13);
    await waitRecord(imageId, (r) => r.state === 'working', 'fix 1136: the turn started', 30000);
    await waitRecord(imageId, (r) => r.state === 'idle' || r.state === 'done', 'fix 1136: the turn ended', 60000);
    await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(paneSel(imagePane) + ' .chat-prompt')})].some((p) => { const t = p.textContent ?? ''; return t.includes('line 1 of 1136') && t.includes('line 24 of 1136') && t.includes('Reply with the one word ok.') && !t.includes('pasted_content'); })`, 'fix 1136: the sent bubble shows the block and the words', 30000);
    expect((await s.evalJs(`document.querySelectorAll(${JSON.stringify(pasteChipSel)}).length`)) === 0, 'fix 1136: no paste chip after the send');
    await s.waitFor(`!document.querySelector(${JSON.stringify(paneSel(imagePane) + ' .chat-prompt-pending')})`, 'fix 1136: the Sending bubble gave way to the landed one', 5000);
    step('fix 1136 (b): a send with a pasted chip types the words after the marker, the bubble shows the block and the words, and its Sending bubble gives way to it');

    // (h) /exit, which the / menu's row sends, ends the session.
    await s.type('/exit');
    await s.key('Enter', 'Enter', 13);
    await waitRecord(imageId, (r) => r.state === 'exited' && r.exitCode === 0, 'the image Claude exited (0)', 30000);
    await waitShellOn(imagePane, imageId, 'fix 813: /exit from the box dropped the pane to a shell');
    imageId = null;
    step('fix 721 (h): /exit from the box ends the session with exit code 0, and fix 813: the pane drops to a shell');
  });

  await block('more', async () => {
    // M9 fix 723: More... from the empty pane with Chat picked starts the
    // session on the chat face, with the dialog's args.
    let moreId = null;
    try {
      let lay = await getLayout(s);
      await zreq(s, 'layout.set', { layout: { ...lay, root: { ...lay.root, sessionId: null } } });
      await s.evalJs(`localStorage.setItem('emerald.recentFolders', ${JSON.stringify(JSON.stringify([repoRoot]))})`);
      await reload();
      await s.waitFor(`!!document.querySelector('.app-body') && !!document.querySelector('.empty-folder')`, 'the empty pane with its folders', 15000);
      const norm = (p) => p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
      const picked = await s.evalJs(`(() => { const b = [...document.querySelectorAll('.empty-folder')].find((e) => e.dataset.folder.replace(/\\//g, '\\\\').replace(/\\\\+$/, '').toLowerCase() === ${JSON.stringify(norm(repoRoot))}); if (!b) return null; b.click(); return b.dataset.folder; })()`);
      expect(picked !== null, `the repo's row among the folders, got ${JSON.stringify(await s.evalJs(`[...document.querySelectorAll('.empty-folder')].map((e) => e.dataset.folder)`))}`);
      await s.evalJs(`${q('.empty-pane .empty-kind[data-kind="claude"]')}.click()`);
      await s.waitFor(`!!${q('.empty-opens-chat')}`, 'the pair');
      await s.evalJs(`${q('.empty-opens-chat')}.click()`);
      await s.evalJs(`${q('.empty-pane .empty-more')}.click()`);
      await s.waitFor(`!!${q('.dialog.new-session input[name=args]')}`, 'the dialog with its args box');
      const pairUp = await s.evalJs(`!!document.querySelector('.empty-pane .empty-opens-chat[aria-pressed="true"]') && !!document.querySelector('.dialog.new-session')`);
      expect(pairUp === true, 'the pair is up beside the open dialog');
      await s.evalJs(`${q('.dialog.new-session input[name=args]')}.focus()`);
      await s.type('--permission-mode default');
      await s.evalJs(`[...document.querySelectorAll('.dialog .dialog-actions button')].find((b) => b.textContent.trim() === 'Start').click()`);
      await s.waitFor(`!document.querySelector('.dialog.new-session') && !!document.querySelector('.pane[data-face="chat"]')`, 'the dialog closed and the session on the chat face', 15000);
      lay = await getLayout(s);
      moreId = leaves(lay)[0].sessionId;
      expect(moreId !== null, 'the pane holds the new session');
      const r = await record(moreId);
      expect(JSON.stringify(r.args) === '["--permission-mode","default"]', `the record's args, got ${JSON.stringify(r.args)}`);
      step('fix 723: More… with Chat picked starts the session on the chat face with --permission-mode default in its args');
    } finally {
      if (moreId !== null) await zreq(s, 'session.kill', { sessionId: moreId }).catch(() => {});
    }
  });

  await block('turns', async () => {
    // M9 fixes 752 and 753: a shell playing Claude with thirty short turns,
    // so the timeline scrolls, then turn A: three calls, a reply, three
    // more calls. Opening or closing A's fold keeps the reply where it
    // was and tints it once; then turns B and C read the fold dots' tones.
    const turnsDir = path.join(emeraldHome, 'chat-752');
    fs.mkdirSync(turnsDir, { recursive: true });
    const turnsFixture = path.join(turnsDir, 'fixture.jsonl');
    const bash = (id, sec) => [asstLine([useOf(id, 'Bash', { command: `echo ${id}` })], sec), resultOf(id, id, sec + 1, { toolUseResult: { stdout: id, stderr: '', interrupted: false } })];
    const lines = [];
    for (let k = 0; k < 30; k++) lines.push(userLine(`turn ${k}`, k * 10), asstLine([{ type: 'text', text: `Reply ${k}.` }], k * 10 + 1));
    lines.push(userLine('open the fold', 400), ...bash('a1', 401), ...bash('a2', 403), ...bash('a3', 405), asstLine([{ type: 'text', text: 'Halfway there.' }], 407), ...bash('a4', 408), ...bash('a5', 410), ...bash('a6', 412));
    fs.writeFileSync(turnsFixture, lines.join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: turnsDir, cols: 120, rows: 30 });
    turnsId = spawned.session.id;
    const lay = await getLayout(s);
    turnsPane = leaves(lay)[0].id;
    await bindPane(turnsPane, turnsId);
    await s.waitFor(`!!${q(paneSel(turnsPane) + ' .term-host')}`, 'the turns stub in the first pane', 10000);
    postTurns = hookPoster(turnsId, { simId: 'sim-chat-752', cwd: turnsDir, transcript: turnsFixture });
    await startStub(postTurns, turnsId, 'open the fold');
    await s.waitFor(`!!${q(paneSel(turnsPane) + ' .pane-face-toggle')}`, 'the face button on the turns stub', 10000);
    await toChat(turnsPane);
    if ((await viewWord(turnsPane)) !== 'Normal') await pickView(turnsPane, 'Normal');
    const TP = paneSel(turnsPane);
    const tlSel = TP + ' .chat-timeline';
    await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(TP + ' .chat-reply')})].some((r) => r.textContent.trim() === 'Halfway there.')`, 'turn A drawn', 10000);
    const replyOf = (text) => `[...document.querySelectorAll(${JSON.stringify(TP + ' .chat-reply')})].find((r) => r.textContent.trim() === ${JSON.stringify(text)})`;
    const room = await s.evalJs(`(() => { const t = ${q(tlSel)}; return t.scrollHeight - t.clientHeight; })()`);
    expect(room > 400, `the timeline scrolls by more than 400 px, got ${room}`);
    await s.evalJs(`(() => { const t = ${q(tlSel)}; t.scrollTop = t.scrollHeight; })()`);
    await sleep(200);
    // One toggle of A's fold (the last fold in the pane): the reply's top
    // before and 50 ms after, the timeline's box, the flash class, and the
    // tint's opacity at 50 and 350 ms, logged and not judged (the box's
    // animation setting decides it).
    const toggle = () =>
      s.evalJs(`(async () => {
        const reply = ${replyOf('Halfway there.')};
        const before = reply.getBoundingClientRect().top;
        const folds = document.querySelectorAll(${JSON.stringify(TP + ' .chat-fold')});
        folds[folds.length - 1].click();
        await new Promise((r) => setTimeout(r, 50));
        const after = ${replyOf('Halfway there.')};
        const { top, bottom } = after.getBoundingClientRect();
        const t = ${q(tlSel)}.getBoundingClientRect();
        const early = getComputedStyle(after, '::before').opacity;
        const flashed = after.classList.contains('chat-fold-flash');
        await new Promise((r) => setTimeout(r, 300));
        return { before, top, bottom, tTop: t.top, tBottom: t.bottom, flashed, early, late: getComputedStyle(after, '::before').opacity, open: folds[folds.length - 1].dataset.open ?? null };
      })()`);
    const opened = await toggle();
    console.log(`[verify] fix 752 open: ${JSON.stringify(opened)}`);
    expect(opened.open !== null || (await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(TP + ' .chat-fold')})].pop().dataset.open ?? null`)) !== null, 'the fold opened');
    expect(Math.abs(opened.top - opened.before) <= 2, `the reply stayed where it was on opening, ${opened.before} then ${opened.top}`);
    expect(opened.top >= opened.tTop - 1 && opened.bottom <= opened.tBottom + 1, `the reply is inside the timeline's box, ${JSON.stringify(opened)}`);
    expect(opened.flashed, 'the reply carries the flash on opening');
    await s.waitFor(`!${replyOf('Halfway there.')}.classList.contains('chat-fold-flash')`, 'the flash class gone by its timer', 3000);
    const closed = await toggle();
    console.log(`[verify] fix 752 close: ${JSON.stringify(closed)}`);
    expect(Math.abs(closed.top - closed.before) <= 2, `the reply stayed where it was on closing, ${closed.before} then ${closed.top}`);
    expect(closed.top >= closed.tTop - 1 && closed.bottom <= closed.tBottom + 1, `the reply is inside the timeline's box, ${JSON.stringify(closed)}`);
    expect(closed.flashed, 'the reply carries the flash on closing');
    // The paint read (fix 86's shape): two frames of the reply's box, 100
    // and 400 ms after a toggle, logged as the same or different.
    const clipOf = async () => {
      const r = await s.evalJs(`(() => { const { left, top, width, height } = ${replyOf('Halfway there.')}.getBoundingClientRect(); return { x: left - 8, y: top - 4, width: width + 16, height: height + 8 }; })()`);
      return { ...r, scale: 1 };
    };
    await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(TP + ' .chat-fold')})].pop().click()`);
    await sleep(100);
    const f1 = (await s.send('Page.captureScreenshot', { format: 'png', clip: await clipOf() })).data;
    await sleep(300);
    const f2 = (await s.send('Page.captureScreenshot', { format: 'png', clip: await clipOf() })).data;
    console.log(`[verify] fix 752 paint read: the frames at 100 and 400 ms are ${f1 === f2 ? 'the same (no fade painted)' : 'different (the fade painted)'}`);
    fs.writeFileSync(path.join(os.tmpdir(), 'emerald-verify', 'm9-chat-turns-flash-100.png'), Buffer.from(f1, 'base64'));
    fs.writeFileSync(path.join(os.tmpdir(), 'emerald-verify', 'm9-chat-turns-flash-400.png'), Buffer.from(f2, 'base64'));
    await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(TP + ' .chat-fold')})].pop().click()`);
    await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(TP + ' .chat-fold')})].pop().dataset.open === undefined`, 'the fold closed again', 3000);
    // The view still sticks after the anchor.
    await s.evalJs(`(() => { const t = ${q(tlSel)}; t.scrollTop = t.scrollHeight; })()`);
    await sleep(200);
    fs.appendFileSync(turnsFixture, [userLine('one more', 600), asstLine([{ type: 'text', text: 'One more reply.' }], 601)].join('\n') + '\n');
    await s.waitFor(`!!${replyOf('One more reply.')}`, 'the next turn drawn', 10000);
    await s.waitFor(`(() => { const t = ${q(tlSel)}; return t.scrollTop + t.clientHeight >= t.scrollHeight - 2; })()`, 'the view stuck to the end after the anchor', 3000);
    step('fix 752: opening and closing a fold keeps the reply under the calls where it was, tinted once, and the view sticks to the end after');

    // M9 fix 1171: a prompt sent with the timeline scrolled up jumps the
    // view to the end, the Sending bubble in view.
    await s.evalJs(`(() => { ${q(tlSel)}.scrollTop = 0; })()`);
    await sleep(200);
    expect(await s.evalJs(`(() => { const t = ${q(tlSel)}; return t.scrollTop + t.clientHeight < t.scrollHeight - 100; })()`), 'the timeline is scrolled up before the send');
    await s.evalJs(`${q(TP + ' .chat-box')}.focus()`);
    await s.waitFor(`document.activeElement === ${q(TP + ' .chat-box')}`, 'the turns box holds the keyboard', 3000);
    await s.type('echo top1171');
    await s.key('Enter', 'Enter', 13);
    const view1171 = `(() => { const t = ${q(tlSel)}; const tr = t.getBoundingClientRect(); const b = [...t.querySelectorAll('.chat-prompt-pending')].find((p) => p.querySelector('.chat-prompt-pending-text')?.textContent === 'echo top1171'); if (b === undefined) return { end: t.scrollTop + t.clientHeight >= t.scrollHeight - 2, bubble: null }; const br = b.getBoundingClientRect(); return { end: t.scrollTop + t.clientHeight >= t.scrollHeight - 2, bubble: br.top >= tr.top - 1 && br.bottom <= tr.bottom + 1 }; })()`;
    try {
      await s.waitFor(`(() => { const v = ${view1171}; return v.end && v.bubble === true; })()`, 'fix 1171: the view jumped to the end on the send', 3000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await s.evalJs(view1171))}, scroll ${JSON.stringify(await s.evalJs(`(() => { const t = ${q(tlSel)}; return { top: t.scrollTop, client: t.clientHeight, height: t.scrollHeight }; })()`))}`);
    }
    // Land the prompt so no Sending bubble is left for the later blocks;
    // the typed echo ran in the stub's shell, so a Stop binds it again.
    fs.appendFileSync(turnsFixture, userLine('echo top1171', 650) + '\n');
    await s.waitFor(`!${q(TP + ' .chat-prompt-pending')}`, 'fix 1171: the sent prompt landed', 5000);
    await waitRecord(turnsId, (r) => r.command == null || r.command.state !== 'running', 'the typed echo ended', 10000);
    await postTurns({ hook_event_name: 'Stop', stop_hook_active: false });
    await toChat(turnsPane);
    step('fix 1171: a prompt sent from the chat box with the timeline scrolled to its top jumps the view to the end, the Sending bubble in view');

    // Fix 753: turn B's last call fails, turn C's call is still out.
    fs.appendFileSync(
      turnsFixture,
      [
        userLine('break it', 700),
        ...bash('b1', 701),
        asstLine([useOf('b2', 'Bash', { command: 'exit 1' })], 703),
        resultOf('b2', 'Exit code 1', 704, { toolUseResult: 'Error: Exit code 1' }, true),
        asstLine([{ type: 'text', text: 'It broke.' }], 705),
        userLine('still going', 800),
        asstLine([useOf('c1', 'Bash', { command: 'sleep 60' })], 801),
      ].join('\n') + '\n',
    );
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(TP + ' .chat-fold')}).length >= 3 && !!${replyOf('It broke.')}`, 'turns B and C drawn', 10000);
    const tones = await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(TP + ' .chat-fold')})].map((d) => d.dataset.tone).slice(-3)`);
    expect(JSON.stringify(tones) === '["done","error","pending"]', `the folds of turns A, B and C, got ${JSON.stringify(tones)}`);
    step('fix 753: a fold reads done, error after a failed last call, and pending while a call runs');
  });

  await block('queued', async () => {
    // M9 fix 754: on turns' stub, a message queued while the turn runs
    // shows under the live line with Edit (Claude Code 2.1.301 pulls the
    // whole queue back, so no Remove), and one Claude read mid-turn shows
    // in its turn as a small bubble. The stub is a shell, so Edit is not
    // clicked here: PowerShell would take Up as a history recall (the
    // real block clicks it).
    const TP = paneSel(turnsPane);
    const turnsFixture = path.join(emeraldHome, 'chat-752', 'fixture.jsonl');
    const qline = (operation, content, extra = {}) => JSON.stringify({ type: 'queue-operation', operation, timestamp: at(900), sessionId: 'sim-chat-752', ...(content === undefined ? {} : { content }), ...extra });
    await toChat(turnsPane);
    await postTurns({ hook_event_name: 'UserPromptSubmit', prompt: 'still going' });
    await waitRecord(turnsId, (r) => r.state === 'working', 'the turns stub working', 10000);
    fs.appendFileSync(turnsFixture, [qline('enqueue', 'also check the footer'), qline('enqueue', '<task-notification>\n<task-id>x</task-id>\n</task-notification>')].join('\n') + '\n');
    const bubbles = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(TP + ' .chat-queued')})].map((b) => ({ text: b.querySelector('.chat-queued-text')?.textContent ?? null, edit: !!b.querySelector('button.chat-queued-edit'), remove: !!b.querySelector('button.chat-queued-remove') }))`);
    try {
      await s.waitFor(`document.querySelectorAll(${JSON.stringify(TP + ' .chat-queued')}).length === 1`, 'one queued bubble', 10000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await bubbles())}`);
    }
    const shown = await bubbles();
    expect(JSON.stringify(shown) === JSON.stringify([{ text: 'also check the footer', edit: true, remove: false }]), `the person's message queued with Edit (no Remove on the pull-all path), the notification left out, got ${JSON.stringify(shown)}`);
    const hint = await s.evalJs(`${q(TP + ' .chat-hint')}?.textContent ?? null`);
    expect(hint === '1 queued · Up to edit', `the hint with one queued, got ${JSON.stringify(hint)}`);
    step('fix 754: a message queued while the turn runs shows under the live line with Edit, the hint reading 1 queued · Up to edit');

    fs.appendFileSync(
      turnsFixture,
      [
        qline('remove', 'also check the footer', { reason: 'absorbed_mid_turn' }),
        JSON.stringify({ type: 'attachment', isSidechain: false, timestamp: at(905), attachment: { type: 'queued_command', prompt: 'also check the footer', commandMode: 'prompt', origin: { kind: 'human' }, humanTurn: true, timestamp: at(900) } }),
      ].join('\n') + '\n',
    );
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(TP + ' .chat-queued')}).length === 0 && ${q(TP + ' .chat-queued-step .chat-queued-bubble')}?.textContent === 'also check the footer'`, 'the bubble gone and the message in its turn', 10000);
    const when = await s.evalJs(`${q(TP + ' .chat-queued-step .chat-queued-time')}?.textContent ?? null`);
    expect(typeof when === 'string' && when.startsWith('sent mid-turn'), `the absorbed message's time, got ${JSON.stringify(when)}`);
    await postTurns({ hook_event_name: 'Stop', stop_hook_active: false });
    step('fix 754: a message Claude read mid-turn leaves the queue and shows in its turn, marked sent mid-turn');
  });

  await block('mod-feed', async () => {
    // M9 fix 769: a shell playing Claude whose "mod" posts Spinner and
    // Append to the sink: the live line takes the posted word, the posted
    // rows draw before the fixture has them, and once the fixture's own
    // lines land each row is drawn once, from the file.
    const feedDir = path.join(emeraldHome, 'chat-769');
    fs.mkdirSync(feedDir, { recursive: true });
    const feedFixture = path.join(feedDir, 'fixture.jsonl');
    fs.writeFileSync(feedFixture, [userLine('feed me', 0), asstLine([{ type: 'text', text: 'From the file.' }], 1)].join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: feedDir, cols: 120, rows: 30 });
    feedId = spawned.session.id;
    const lay = await getLayout(s);
    const feedPane = leaves(lay)[0].id;
    await bindPane(feedPane, feedId);
    await s.waitFor(`!!${q(paneSel(feedPane) + ' .term-host')}`, 'the feed stub in the first pane', 10000);
    const postFeed = hookPoster(feedId, { simId: 'sim-chat-769', cwd: feedDir, transcript: feedFixture });
    await startStub(postFeed, feedId, 'feed me');
    await s.waitFor(`!!${q(paneSel(feedPane) + ' .pane-face-toggle')}`, 'the face button on the feed stub', 10000);
    await toChat(feedPane);
    // Ctrl+O, not the view chip: the fixture holds no tool call or thinking
    // step yet, so fix 785 shows no chip.
    await toVerbose(feedPane);
    const FP = paneSel(feedPane);
    await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(FP + ' .chat-reply')})].some((r) => r.textContent.trim() === 'From the file.')`, 'the fixture turn drawn', 10000);

    // (b) The live line's word is the one the mod posted.
    await postFeed({ hook_event_name: 'UserPromptSubmit', prompt: 'read the notes' });
    await postFeed({ hook_event_name: 'Spinner', word: 'Feeding' });
    try {
      await s.waitFor(`${q(FP + ' .chat-live-word')}?.textContent === 'Feeding'`, 'the live word Feeding', 3000);
    } catch (err) {
      throw new Error(`${err.message}: got ${JSON.stringify(await s.evalJs(`${q(FP + ' .chat-live-word')}?.textContent ?? null`))}`);
    }
    step("fix 769: the chat view's live line takes the word the mod posted");

    // (c) Four rows posted, the fixture untouched: drawn within 2 s.
    const rows = [
      { uuid: 'u769-p', row: { type: 'user', role: 'user', content: [{ type: 'text', text: 'read the notes' }] } },
      { uuid: 'u769-t', row: { type: 'assistant', role: 'assistant', content: [useOf('r769', 'Read', { file_path: 'C:/sim/notes.md' })] } },
      { uuid: 'u769-r', row: { type: 'user', role: 'user', content: [{ type: 'tool_result', tool_use_id: 'r769', content: 'one\ntwo' }] } },
      { uuid: 'u769-a', row: { type: 'assistant', role: 'assistant', content: [{ type: 'text', text: 'Read them from the mod.' }] } },
    ];
    for (const r of rows) await postFeed({ hook_event_name: 'Append', door: 'response', ...r });
    const fedRead = (t) => t !== null && t.prompts.length === 2 && t.prompts[1].trim() === 'read the notes' && t.tools.filter((x) => x.tool === 'Read').length === 1 && t.replies.some((x) => x.trim() === 'Read them from the mod.');
    const until = Date.now() + 2000;
    let fed = await timeline(feedPane);
    while (!fedRead(fed) && Date.now() < until) {
      await sleep(100);
      fed = await timeline(feedPane);
    }
    expect(fedRead(fed), `the posted rows drawn within 2 s with the fixture untouched, got ${JSON.stringify(fed)}`);
    const liveResult = fed.tools.find((x) => x.tool === 'Read').result;
    expect(liveResult !== '2 lines', `the posted result carries no line count yet, got ${JSON.stringify(liveResult)}`);
    step('fix 769: the rows the mod posts draw before the transcript has them');

    // (d) The fixture's own lines land: each row drawn once, from the file.
    fs.appendFileSync(
      feedFixture,
      [
        userLine('read the notes', 10, { uuid: 'u769-p' }),
        asstLine([useOf('r769', 'Read', { file_path: 'C:/sim/notes.md' })], 11, { uuid: 'u769-t' }),
        resultOf('r769', 'one\ntwo', 12, { uuid: 'u769-r', toolUseResult: { file: { numLines: 2 } } }),
        asstLine([{ type: 'text', text: 'Read them from the mod.' }], 13, { uuid: 'u769-a' }),
      ].join('\n') + '\n',
    );
    const filedRead = (t) => t !== null && t.prompts.length === 2 && t.tools.filter((x) => x.tool === 'Read').length === 1 && t.tools.find((x) => x.tool === 'Read').result.startsWith('2 lines') && t.replies.filter((x) => x.trim() === 'Read them from the mod.').length === 1;
    const until2 = Date.now() + 5000;
    let filed = await timeline(feedPane);
    while (!filedRead(filed) && Date.now() < until2) {
      await sleep(150);
      filed = await timeline(feedPane);
    }
    expect(filedRead(filed), `the transcript's lines took the rows' places, one of each, got ${JSON.stringify(filed)}`);
    await postFeed({ hook_event_name: 'Stop', stop_hook_active: false });
    step("fix 769: once the transcript's lines land each row is drawn once, from the file");
  });

  await block('tail', async () => {
    // M9 fix 770: a stub over a transcript past the 8 MB read cap opens on
    // its last 2 MB under the note, takes what the file grows by, and the
    // note's button turns the pane to its terminal.
    const tailDir = path.join(emeraldHome, 'chat-770');
    fs.mkdirSync(tailDir, { recursive: true });
    const tailFixture = path.join(tailDir, 'fixture.jsonl');
    const lines = [];
    for (let k = 0; k < 450; k++) {
      lines.push(userLine(`big turn ${k}`, k * 10), asstLine([useOf(`t${k}`, 'Bash', { command: `echo ${k}` })], k * 10 + 1), resultOf(`t${k}`, 'y'.repeat(20000), k * 10 + 2), asstLine([{ type: 'text', text: `Big reply ${k}.` }], k * 10 + 3));
    }
    fs.writeFileSync(tailFixture, lines.join('\n') + '\n');
    const bytes = fs.statSync(tailFixture).size;
    expect(bytes > 8 * 1024 * 1024, `the fixture is past the 8 MB read cap, got ${bytes} bytes`);
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: tailDir, cols: 120, rows: 30 });
    tailId = spawned.session.id;
    const lay = await getLayout(s);
    const tailPane = leaves(lay)[0].id;
    await bindPane(tailPane, tailId);
    await s.waitFor(`!!${q(paneSel(tailPane) + ' .term-host')}`, 'the tail stub in the first pane', 10000);
    const postTail = hookPoster(tailId, { simId: 'sim-chat-770', cwd: tailDir, transcript: tailFixture });
    await startStub(postTail, tailId, 'big turn 449');
    await s.waitFor(`!!${q(paneSel(tailPane) + ' .pane-face-toggle')}`, 'the face button on the tail stub', 10000);
    await toChat(tailPane);
    const TP = paneSel(tailPane);
    const read = () =>
      s.evalJs(`(() => {
        const p = ${q(TP)};
        const prompts = [...p.querySelectorAll('.chat-prompt')].map((e) => e.textContent.trim());
        const note = p.querySelector('.chat-earlier');
        return { note: note?.textContent ?? null, button: !!note?.querySelector('button'), prompts: prompts.length, first: prompts[0] ?? null, last: prompts[prompts.length - 1] ?? null, replies: [...p.querySelectorAll('.chat-reply')].map((e) => e.textContent.trim()).slice(-2) };
      })()`);
    // (b) The last 2 MB under the note, about a hundred turns of 20 KB.
    try {
      await s.waitFor(`!!${q(TP + ' .chat-earlier')} && [...document.querySelectorAll(${JSON.stringify(TP + ' .chat-reply')})].some((r) => r.textContent.trim() === 'Big reply 449.')`, 'the tail drawn under the note', 10000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await read())}`);
    }
    const opened = await read();
    console.log(`[verify] fix 770 first read: ${JSON.stringify(opened)}`);
    expect(opened.note !== null && opened.note.startsWith('Earlier turns are in the terminal') && opened.button, `the note with its button, got ${JSON.stringify(opened)}`);
    expect(opened.first !== 'big turn 0' && opened.prompts > 50 && opened.prompts < 150, `the tail's turns alone, between 50 and 150 prompts and not the first, got ${JSON.stringify(opened)}`);
    step(`fix 770: a transcript of ${(bytes / 1024 / 1024).toFixed(1)} MB opens on its last ${opened.prompts} turns under the note Earlier turns are in the terminal`);

    // (c) What the file grows by is drawn; the head stays where it was.
    fs.appendFileSync(tailFixture, [userLine('tail grew', 5000), asstLine([{ type: 'text', text: 'Tail grew.' }], 5001)].join('\n') + '\n');
    await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(TP + ' .chat-reply')})].some((r) => r.textContent.trim() === 'Tail grew.')`, 'the grown turn drawn', 5000);
    const grown = await read();
    expect(grown.note !== null && grown.first === opened.first && grown.last === 'tail grew', `the grown turn drawn under the same note and first turn, got ${JSON.stringify(grown)}`);
    step('fix 770: a turn appended to the long transcript is drawn, the note and the first drawn turn kept');

    // (d) The note's button shows the terminal.
    await s.evalJs(`${q(TP + ' .chat-earlier button')}.click()`);
    await s.waitFor(`${q(TP)}.dataset.face === undefined`, 'the pane on its terminal face', 5000);
    step("fix 770: the note's Show the terminal turns the pane to its terminal");
  });

  await block('question', async () => {
    // M9 fix 777: an AskUserQuestion drawn as the terminal draws it. The
    // blocks before leave the first pane on another session when run
    // whole, so the stub is put back in it first.
    const lay = await getLayout(s);
    await bindPane(stubPane, stubId);
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .pane-face-toggle')}`, 'the stub back in the first pane', 10000);
    await toChat(stubPane);
    fs.appendFileSync(fixture, [userLine('ask me about the button', 2000), asstLine([useOf('q777', 'AskUserQuestion', { questions: [] })], 2001)].join('\n') + '\n');
    // The posts a real AskUserQuestion makes, in the order the capture's
    // hook log has them (ToolAsk is the mod's alone and the stub has none).
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'ask me about the button' });
    await post({ hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: [] } });
    await waitRecord(stubId, (r) => r.state === 'working', 'the stub working', 5000);
    // Capture 3's shape, each glyph built from its code so the console's
    // code page never meets it.
    const c = (code) => `[char]0x${code}`;
    const tabRow = `('' + ${c('2190')} + ' ' + ${c('2612')} + ' Colour ' + ${c('2610')} + ' Size ' + ${c('2610')} + ' Shape ' + ${c('2713')} + ' Submit ' + ${c('2192')})`;
    const footer = `('Enter to select ' + ${c('00B7')} + ' Tab/Arrow keys to navigate ' + ${c('00B7')} + ' Esc to cancel')`;
    const rows = ['', 'Which size should the sample button be?', '', '  1. Small', '     Fits a dense toolbar', '> 2. Medium (Recommended)', '     Matches the other buttons', '  3. Large', '     Easy to hit on a touch screen', '  4. Type something.', '', '  5. Chat about this', ''];
    // M9 fix 801: after the first answer the stub draws the next tab, a
    // second dialog the card must take a press for again; a key ends its
    // ReadKey and redraws it with the pointer on Type something (fix 803).
    const tabRow3 = `('' + ${c('2190')} + ' ' + ${c('2612')} + ' Colour ' + ${c('2612')} + ' Size ' + ${c('2610')} + ' Shape ' + ${c('2713')} + ' Submit ' + ${c('2192')})`;
    const rows3 = ['', 'Which shape should the sample button be?', '', '> 1. Round', '     Soft corners all round', '  2. Square', '     Sharp corners', '  3. Pill', '     Fully rounded ends', '  4. Type something.', '', '  5. Chat about this', ''];
    const rows3b = rows3.map((r) => (r === '> 1. Round' ? '  1. Round' : r === '  4. Type something.' ? '> 4. Type something.' : r));
    const drawRows = (list) => list.map((r) => `Write-Host '${r}'`).join('; ');
    await typeRaw(stubId, `cls; Write-Host ''; Write-Host ${tabRow}; ${drawRows(rows)}; Write-Host -NoNewline ${footer}; Read-Host | Out-Null; cls; Write-Host ''; Write-Host ${tabRow3}; ${drawRows(rows3)}; Write-Host -NoNewline ${footer}; $null = [Console]::ReadKey($true); cls; Write-Host ''; Write-Host ${tabRow3}; ${drawRows(rows3b)}; Write-Host -NoNewline ${footer}; Read-Host | Out-Null\r`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('cancel'), 'the question drawn, the cursor on its footer');
    const drawn = (await screen(stubId)).rows.find((r) => r.includes('Colour')) ?? null;
    console.log(`[verify] the tab row reads ${JSON.stringify(drawn)}`);
    await post({ hook_event_name: 'PermissionRequest', tool_name: 'AskUserQuestion', tool_input: { questions: [] } });
    await post({ hook_event_name: 'Notification', notification_type: 'permission_prompt', message: 'Claude needs your permission to use AskUserQuestion' });
    const cardSel = paneSel(stubPane) + ' .chat-step[data-kind="ask"]';
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-option[data-key="5"]')}`, 'the ask card with its five options', 10000);
    // M9 fix 802: the record reads the AskUserQuestion as a question.
    await waitRecord(stubId, (r) => r.needsInputReason === 'question', 'the AskUserQuestion reads as a question', 5000);
    const card = await s.evalJs(`(() => { const c = ${q(cardSel)}; const two = c.querySelector('.chat-ask-option[data-key="2"]'); return { heading: c.querySelector('.chat-ask-heading')?.textContent ?? null, question: c.querySelector('.chat-ask-question')?.textContent ?? null, tabs: [...c.querySelectorAll('.chat-ask-tab')].map((t) => ({ name: t.textContent.replace(/^✓/, ''), state: t.dataset.state, current: t.dataset.current ?? null })), screen: !!c.querySelector('.chat-ask-screen'), keys: [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key), label: two?.querySelector('.chat-ask-label')?.textContent ?? null, desc: two?.querySelector('.chat-ask-desc')?.textContent ?? null, pointer: two?.dataset.pointer ?? null, input: !!c.querySelector('.chat-ask-input') }; })()`);
    expect(card.heading === 'Claude has a question', `the heading, got ${card.heading}`);
    expect(card.question === 'Which size should the sample button be?', `the question, got ${JSON.stringify(card.question)}`);
    expect(card.tabs.map((t) => t.name).join(',') === 'Colour,Size,Shape', `the tabs' names, got ${JSON.stringify(card.tabs)}`);
    expect(card.tabs.map((t) => t.state).join(',') === 'answered,open,open', `the tabs' states, got ${JSON.stringify(card.tabs)}`);
    expect(card.tabs.map((t) => t.current).join(',') === ',true,', `Size alone current, got ${JSON.stringify(card.tabs)}`);
    expect(!card.screen, 'no screen excerpt for a question the card draws');
    expect(card.keys.join(',') === '1,2,3,4,5,esc', `five options and Esc, got ${JSON.stringify(card.keys)}`);
    expect(card.label === 'Medium (Recommended)' && card.desc === 'Matches the other buttons' && card.pointer === 'true', `option 2 with its description and the pointer, got ${JSON.stringify(card)}`);
    expect(!card.input, 'no answer box for a question the card draws');
    await s.screenshot('m9-chat-question.png');
    step('fix 777: the ask card draws an AskUserQuestion, its tabs, its question and each option\'s description, and the row reads as a question');
    await s.waitFor(`document.activeElement === ${q(cardSel)}`, 'the card holds the keyboard');
    await s.key('2', 'Digit2', 50);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('cancel2'), 'the 2 key reached the session');
    // M9 fix 801: a second press before the dialog moves sends nothing
    // (a 1 typed into Claude Code's empty prompt, before it).
    await s.key('2', 'Digit2', 50);
    await s.evalJs(`${q(cardSel + ' .chat-ask-option[data-key="1"]')}.click()`);
    await sleep(1500);
    const twice = await cursorRow(stubId);
    expect(twice.trim().endsWith('cancel2'), `fix 801: the second press sent nothing, the cursor row reads ${JSON.stringify(twice)}`);
    const sent801 = await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(cardSel + ' button.chat-ask-option')})].map((b) => b.dataset.sent ?? null)`);
    expect(sent801.length > 0 && sent801.every((v) => v === 'true'), `fix 801: every option of the sent card is marked sent, got ${JSON.stringify(sent801)}`);
    step('fix 801: a second press on an answered dialog sends nothing, and the card dims');
    await typeRaw(stubId, '\r');
    await s.waitFor(`${q(cardSel + ' .chat-ask-question')}?.textContent === 'Which shape should the sample button be?' && !${q(cardSel + ' button.chat-ask-option[data-sent]')}`, 'fix 801: the next tab re-arms the card', 10000);
    step('fix 801: the next tab re-arms the card');
    // M9 fix 803: the Type something row is an input; Enter sends the
    // row's digit (the stub's ReadKey takes it and redraws the pointer on
    // row 4), then the text and the Enter, which end its Read-Host. A
    // stray 4 would read cancel4Pill...
    // M9 fix 1045: the pointer border is on row 1 until the person works in
    // the free row, then on that row alone, text typed or not.
    const pointed1045 = () => s.evalJs(`[...${q(cardSel)}.querySelectorAll('[data-pointer="true"]')].map((e) => e.dataset.key)`);
    const before1045 = await pointed1045();
    expect(JSON.stringify(before1045) === '["1"]', `fix 1045: the pointer border is on row 1 before the focus, got ${JSON.stringify(before1045)}`);
    await s.evalJs(`${q(cardSel + ' .chat-ask-free-input')}.focus()`);
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-free[data-pointer="true"]')}`, 'fix 1045: the free row is marked from its focus', 5000);
    const focused1045 = await pointed1045();
    expect(JSON.stringify(focused1045) === '["4"]', `fix 1045: the free row alone is marked after the focus, got ${JSON.stringify(focused1045)}`);
    await s.type('Pill shaped please');
    const typed1045 = await pointed1045();
    expect(JSON.stringify(typed1045) === '["4"]', `fix 1045: the free row alone is marked with the text typed, got ${JSON.stringify(typed1045)}`);
    await s.key('Enter', 'Enter', 13);
    const freeUntil = Date.now() + 10000;
    let freeIn = false;
    while (!freeIn && Date.now() < freeUntil) {
      freeIn = (await screen(stubId)).rows.some((r) => r.trim().endsWith('cancelPill shaped please'));
      if (!freeIn) await sleep(200);
    }
    expect(freeIn, `fix 803: the free answer reached the session after the row's digit, the rows read ${JSON.stringify((await screen(stubId)).rows.filter((r) => r.trim() !== '').slice(-4))}`);
    step('fix 803: the Type something row takes a free answer, sent with the digit, the text and Enter; fix 1045: the row is marked as chosen from its focus, row 1\'s pointer border gone');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'the Read-Host ended at the prompt', 10000);
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`!${q(cardSel)} && ${q(paneSel(stubPane) + ' .chat-box')}?.disabled === false`, 'the card gone and the box back');
    step('fix 777: the 2 key answers the question card, and the turn ending takes it away');
    // M9 fix 845: a multi-select as the capture of 2.1.302 draws it, the
    // pointer on option 3. The stub's four ReadKeys take the click on 2
    // (a toggle, redrawn ticked), the two Downs the Submit button sends in
    // one write (redrawn one row on each) and its Enter.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'pick the checks' });
    await post({ hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: [] } });
    await waitRecord(stubId, (r) => r.state === 'working', 'fix 845: the stub working', 5000);
    const tabRowM = `(' ' + ${c('2610')} + ' Checks')`;
    const tick = (row) => row.replace('[x]', `[' + ${c('2714')} + ']`);
    const rowsM = ['', 'Which checks should the sample run?', '', '  1. [ ] Lint', '     Style only', '  2. [ ] Types', '     The compiler', '> 3. [ ] Tests', '     The unit suites', '  4. [ ] Type something', '     Submit', '', '  5. Chat about this', ''];
    const rowsM1 = rowsM.map((r) => (r === '  2. [ ] Types' ? '  2. [x] Types' : r));
    const rowsM2 = rowsM1.map((r) => (r === '> 3. [ ] Tests' ? '  3. [ ] Tests' : r === '  4. [ ] Type something' ? '> 4. [ ] Type something' : r));
    const rowsM3 = rowsM2.map((r) => (r === '> 4. [ ] Type something' ? '  4. [ ] Type something' : r === '     Submit' ? '>    Submit' : r));
    const drawM = (list) => `cls; Write-Host ''; Write-Host ${tabRowM}; ${list.map((r) => `Write-Host ('${tick(r)}')`).join('; ')}; Write-Host -NoNewline ${footer}`;
    // M9 fix 879: the Submit row's Enter goes to the Review your answers
    // tab as the capture of 2.1.302 draws it, with no footer.
    const tabRowR = `('' + ${c('2190')} + '  ' + ${c('2612')} + ' Checks  ' + ${c('2714')} + ' Submit  ' + ${c('2192')})`;
    const rowsR = ['', 'Review your answers', '', ' (dot) Which checks should the sample run?', '   (to) Types', '', 'Ready to submit your answers?', '', '> 1. Submit answers', '  2. Cancel'];
    const glyphR = (row) => row.replace('(dot)', `' + ${c('25CF')} + '`).replace('(to)', `' + ${c('2192')} + '`);
    const drawR = `cls; Write-Host ''; Write-Host ${tabRowR}; ${rowsR.map((r) => `Write-Host ('${glyphR(r)}')`).join('; ')}`;
    await typeRaw(stubId, `${drawM(rowsM)}; $a = [Console]::ReadKey($true); ${drawM(rowsM1)}; $b = [Console]::ReadKey($true); ${drawM(rowsM2)}; $c = [Console]::ReadKey($true); ${drawM(rowsM3)}; $d = [Console]::ReadKey($true); ${drawR}; $e = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('got ' + $a.KeyChar + ' ' + $b.Key + ' ' + $c.Key + ' ' + $d.Key + ' ' + $e.KeyChar); Read-Host | Out-Null\r`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('cancel'), 'fix 845: the multi-select drawn, the cursor on its footer');
    await post({ hook_event_name: 'PermissionRequest', tool_name: 'AskUserQuestion', tool_input: { questions: [] } });
    await post({ hook_event_name: 'Notification', notification_type: 'permission_prompt', message: 'Claude needs your permission to use AskUserQuestion' });
    await s.waitFor(`!!${q(cardSel + ' [data-key="submit"]')}`, 'fix 845: the multi-select card with its Submit button', 10000);
    const cardM = await s.evalJs(`(() => { const c = ${q(cardSel)}; return { keys: [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key), submit: c.querySelector('[data-key="submit"] .chat-ask-label')?.textContent ?? null, free: c.querySelector('.chat-ask-free-input')?.value ?? null, descs: [...c.querySelectorAll('.chat-ask-desc')].map((d) => d.textContent) }; })()`);
    expect(cardM.keys.join(',') === '1,2,3,4,5,submit,esc', `fix 845: five options, Submit and Esc, got ${JSON.stringify(cardM)}`);
    expect(cardM.submit === 'Submit', `fix 845: the button reads Submit, got ${JSON.stringify(cardM)}`);
    expect(cardM.free === '', `fix 845: the free row's field is empty, got ${JSON.stringify(cardM)}`);
    expect(!cardM.descs.includes('Submit'), `fix 845: no option's description reads Submit, got ${JSON.stringify(cardM)}`);
    await s.evalJs(`${q(cardSel + ' .chat-ask-option[data-key="2"]')}.click()`);
    await s.waitFor(`${q(cardSel + ' .chat-ask-option[data-key="2"] .chat-ask-label')}?.textContent === '[✔] Types' && !${q(cardSel + ' button.chat-ask-option[data-sent]')}`, 'fix 845: option 2 ticked and the card taking a press again', 5000);
    await s.screenshot('m9-chat-multi-select.png');
    await s.evalJs(`${q(cardSel + ' [data-key="submit"]')}.click()`);
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-review')} && !${q(cardSel + ' button.chat-ask-option[data-sent]')}`, 'fix 845: the toggle, the Downs and the Enter reached the session, its review drawn', 10000);
    step('fix 845: a multi-select ask card ticks by click and submits with its Submit button, the Downs to the Submit row and Enter');
    const cardR = await s.evalJs(`(() => { const c = ${q(cardSel)}; return { question: c.querySelector('.chat-ask-question')?.textContent ?? null, items: [...c.querySelectorAll('.chat-ask-review-item')].map((i) => [i.querySelector('.chat-ask-review-q')?.textContent ?? null, i.querySelector('.chat-ask-review-a')?.textContent ?? null]), keys: [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key), labels: [...c.querySelectorAll('.chat-ask-option .chat-ask-label')].map((l) => l.textContent), screen: !!c.querySelector('.chat-ask-screen'), input: !!c.querySelector('.chat-ask-input') }; })()`);
    console.log(`[verify] fix 879: the review card reads ${JSON.stringify(cardR)}`);
    expect(cardR.question === 'Review your answers', `fix 879: the review's title, got ${JSON.stringify(cardR)}`);
    expect(JSON.stringify(cardR.items) === JSON.stringify([['Which checks should the sample run?', 'Types']]), `fix 879: the question with its answer, got ${JSON.stringify(cardR)}`);
    expect(cardR.labels.slice(0, 2).join(',') === 'Submit answers,Cancel', `fix 879: Submit answers and Cancel as the options, got ${JSON.stringify(cardR)}`);
    // Escape on the review cancels the ask (the capture of 2.1.302), so the
    // dialog's Cancel is the one Cancel; Left goes back to the questions.
    expect(cardR.keys.join(',') === '1,2,back', `fix 879: the two options and Back, no second Cancel, got ${JSON.stringify(cardR)}`);
    expect(!cardR.screen && !cardR.input, `fix 879: no excerpt and no box, got ${JSON.stringify(cardR)}`);
    await s.screenshot('m9-chat-review.png');
    await s.evalJs(`${q(cardSel + ' .chat-ask-option[data-key="1"]')}.click()`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('got 2 DownArrow DownArrow Enter 1'), 'fix 879: Submit answers sent its digit');
    step('fix 879: the ask card draws Claude Code\'s Review your answers tab, the question with its answer, Submit answers and Cancel as digits and one Cancel');
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 845: the Read-Host ended at the prompt', 10000);
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`!${q(cardSel)} && ${q(paneSel(stubPane) + ' .chat-box')}?.disabled === false`, 'fix 845: the card gone and the box back');
    // M9 fix 1057: a two-question ask revisited. The person types in the
    // Type something box on Size and presses the answered Colour tab; the
    // box gives the keyboard back to the card and the row marked is the one
    // Claude Code ticked there (Blue), not the free row.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'ask me two things' });
    await post({ hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: [] } });
    await waitRecord(stubId, (r) => r.state === 'working', 'fix 1057: the stub working', 5000);
    const tabRowV = `('' + ${c('2190')} + ' ' + ${c('2612')} + ' Colour ' + ${c('2610')} + ' Size ' + ${c('2192')})`;
    const rowsV1 = ['', 'Which size?', '', '> 1. Small', '     Small', '  2. Large', '     Large', '  3. Type something.', '', '  4. Chat about this', ''];
    const rowsV2 = ['', 'Which colour?', '', '> 1. Red', '     Red', `  2. Blue ' + ${c('2714')} + '`, '     Blue', '  3. Type something.', '', '  4. Chat about this', ''];
    const drawV = (rows) => `cls; Write-Host ${tabRowV}; ${rows.map((r) => `Write-Host ('${r}')`).join('; ')}; Write-Host -NoNewline ${footer}`;
    await typeRaw(stubId, `${drawV(rowsV1)}; $a = [Console]::ReadKey($true); ${drawV(rowsV2)}; $b = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('got ' + $a.Key + ' ' + $b.KeyChar); Read-Host | Out-Null\r`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('cancel'), 'fix 1057: the ask drawn, the cursor on its footer');
    await post({ hook_event_name: 'PermissionRequest', tool_name: 'AskUserQuestion', tool_input: { questions: [] } });
    await post({ hook_event_name: 'Notification', notification_type: 'permission_prompt', message: 'Claude needs your permission to use AskUserQuestion' });
    await s.waitFor(`${q(cardSel + ' .chat-ask-question')}?.textContent === 'Which size?'`, 'fix 1057: the card on Size', 10000);
    await s.evalJs(`${q(cardSel + ' .chat-ask-free-input')}.focus()`);
    await s.waitFor(`document.activeElement === ${q(cardSel + ' .chat-ask-free-input')}`, 'fix 1057: the box focused');
    await s.type('Medium please');
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-free[data-pointer="true"]')}`, 'fix 1057: the free row marked while typing');
    await s.evalJs(`${q(cardSel + ' button.chat-ask-tab[data-state="answered"]')}.click()`);
    await s.waitFor(`${q(cardSel + ' .chat-ask-question')}?.textContent === 'Which colour?' && !${q(cardSel + ' [data-sent]')}`, 'fix 1057: the card on Colour', 10000);
    const read1057 = () => s.evalJs(`(() => { const c = ${q(cardSel)}; return { keys: [...c.querySelectorAll('[data-pointer="true"]')].map((b) => b.dataset.key), card: document.activeElement === c, input: c.querySelector('.chat-ask-free-input')?.value ?? null }; })()`);
    let r1057 = await read1057();
    for (let t = Date.now(); Date.now() - t < 3000 && !(r1057.keys.join(',') === '2' && r1057.card); ) {
      await sleep(100);
      r1057 = await read1057();
    }
    expect(r1057.keys.join(',') === '2' && r1057.card && r1057.input === '', `fix 1057: the ticked row marked and the card holding the keyboard, got ${JSON.stringify(r1057)}`);
    step('fix 1057: a revisited tab marks the answer Claude Code ticked there, the Type something box\'s focus handed back to the card');
    await s.key('2', 'Digit2', 50);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('got LeftArrow 2'), 'fix 1057: the card kept the keyboard, its digit sent');
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 1057: the Read-Host ended at the prompt', 10000);
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`!${q(cardSel)} && ${q(paneSel(stubPane) + ' .chat-box')}?.disabled === false`, 'fix 1057: the card gone and the box back');
  });

  await block('ask-once', async () => {
    // M9 fix 801: a Bash permission answered from the card, the stub
    // clearing its dialog as Claude Code does once the key lands while the
    // row is still needs-input. The stub is put back in the first pane
    // first, as the question block does, so this also runs alone.
    const lay = await getLayout(s);
    await bindPane(stubPane, stubId);
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .pane-face-toggle')}`, 'the stub back in the first pane', 10000);
    await toChat(stubPane);
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'run the probe' });
    await post({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'echo ask-801' } });
    await waitRecord(stubId, (r) => r.state === 'working', 'the stub working', 5000);
    await typeRaw(stubId, "cls; Write-Host ''; Write-Host ' Bash command'; Write-Host '  echo ask-801'; Write-Host ' Do you want to proceed?'; Write-Host ' > 1. Yes'; Write-Host '   2. No'; Write-Host -NoNewline ' Esc to cancel'; $null = [Console]::ReadKey($true); cls; Write-Host -NoNewline 'ran ask-801'; Read-Host | Out-Null\r");
    await waitCursorRow(stubId, (row) => row.trim().endsWith('cancel'), 'the permission drawn, the cursor on its footer');
    await post({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'echo ask-801' } });
    const cardSel = paneSel(stubPane) + ' .chat-step[data-kind="ask"]';
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-option[data-key="2"]')}`, 'the ask card with its two options', 10000);
    await s.evalJs(`${q(cardSel + ' .chat-ask-option[data-key="1"]')}.click()`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('ran ask-801'), 'the stub took the key and cleared its dialog');
    await sleep(2500);
    const card = await s.evalJs(`(() => { const c = ${q(cardSel)}; if (!c) return null; return { keys: [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key), sent: [...c.querySelectorAll('button.chat-ask-option')].map((b) => b.dataset.sent ?? null), input: !!c.querySelector('.chat-ask-input'), excerpt: c.querySelector('.chat-ask-screen')?.textContent ?? null }; })()`);
    console.log(`[verify] fix 801: the card after the dialog cleared reads ${JSON.stringify(card)}`);
    expect(card !== null, 'fix 801: the card stays while the row is needs-input');
    expect(card.keys.join(',') === '1,2,esc', `fix 801: the card keeps the options it answered, got ${JSON.stringify(card)}`);
    expect(card.sent.every((v) => v === 'true'), `fix 801: every option of the sent card is marked sent, got ${JSON.stringify(card)}`);
    expect(!card.input, `fix 801: no answer box opens under a card whose dialog went, got ${JSON.stringify(card)}`);
    step('fix 801: a card whose dialog went keeps what it answered and opens no box');
    await s.evalJs(`${q(cardSel + ' .chat-ask-option[data-key="2"]')}.click()`);
    await sleep(1500);
    const after = await cursorRow(stubId);
    expect(after.trim().endsWith('ran ask-801'), `fix 801: a press on the sent card sends nothing, the cursor row reads ${JSON.stringify(after)}`);
    step('fix 801: a press on the sent card sends nothing');
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'the Read-Host ended at the prompt', 10000);
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`!${q(cardSel)} && ${q(paneSel(stubPane) + ' .chat-box')}?.disabled === false`, 'the card gone and the box back');
    // M9 fix 880: the same permission answered in the terminal, never the
    // card: the card dims on what was asked and opens no box.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'run the second probe' });
    await post({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'echo ask-880' } });
    await waitRecord(stubId, (r) => r.state === 'working', 'fix 880: the stub working', 5000);
    await typeRaw(stubId, "cls; Write-Host ''; Write-Host ' Bash command'; Write-Host '  echo ask-880'; Write-Host ' Do you want to proceed?'; Write-Host ' > 1. Yes'; Write-Host '   2. No'; Write-Host -NoNewline ' Esc to cancel'; $null = [Console]::ReadKey($true); cls; Write-Host -NoNewline 'ran ask-880'; Read-Host | Out-Null\r");
    await waitCursorRow(stubId, (row) => row.trim().endsWith('cancel'), 'fix 880: the permission drawn, the cursor on its footer');
    await post({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'echo ask-880' } });
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-option[data-key="2"]')}`, 'fix 880: the ask card with its two options', 10000);
    await typeRaw(stubId, '1');
    await waitCursorRow(stubId, (row) => row.trim().endsWith('ran ask-880'), 'fix 880: the terminal took the key and cleared its dialog');
    await sleep(2500);
    const card880 = await s.evalJs(`(() => { const c = ${q(cardSel)}; if (!c) return null; return { keys: [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key), sent: [...c.querySelectorAll('button.chat-ask-option')].map((b) => b.dataset.sent ?? null), input: !!c.querySelector('.chat-ask-input'), excerpt: c.querySelector('.chat-ask-screen')?.textContent ?? null }; })()`);
    console.log(`[verify] fix 880: the card after the terminal's answer reads ${JSON.stringify(card880)}`);
    expect(card880 !== null, 'fix 880: the card stays while the row is needs-input');
    expect(card880.keys.join(',') === '1,2,esc', `fix 880: the card keeps what was asked, got ${JSON.stringify(card880)}`);
    expect(card880.sent.length > 0 && card880.sent.every((v) => v === 'true'), `fix 880: every option is marked sent, got ${JSON.stringify(card880)}`);
    expect(!card880.input, `fix 880: no answer box, got ${JSON.stringify(card880)}`);
    step('fix 880: a permission answered in the terminal leaves the chat card dimmed on what was asked, with no box');
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 880: the Read-Host ended at the prompt', 10000);
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`!${q(cardSel)} && ${q(paneSel(stubPane) + ' .chat-box')}?.disabled === false`, 'fix 880: the card gone and the box back');
  });

  await block('ask-tabs', async () => {
    // M9 fix 922: a three-question ask on the stub; the card's tabs but the
    // current one are buttons that send a Left or a Right per tab between
    // the current tab and theirs. The stub redraws on each key.
    const lay = await getLayout(s);
    await bindPane(stubPane, stubId);
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .pane-face-toggle')}`, 'the stub back in the first pane', 10000);
    await toChat(stubPane);
    fs.appendFileSync(fixture, [userLine('ask me about the tabs', 2100), asstLine([useOf('q922', 'AskUserQuestion', { questions: [] })], 2101)].join('\n') + '\n');
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'ask me about the tabs' });
    await post({ hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: [] } });
    await waitRecord(stubId, (r) => r.state === 'working', 'fix 922: the stub working', 5000);
    const c = (code) => `[char]0x${code}`;
    const footer = `('Enter to select ' + ${c('00B7')} + ' Tab/Arrow keys to navigate ' + ${c('00B7')} + ' Esc to cancel')`;
    const drawRows = (list) => list.map((r) => `Write-Host '${r}'`).join('; ');
    const tabRowA = `('' + ${c('2190')} + ' ' + ${c('2612')} + ' Colour ' + ${c('2612')} + ' Size ' + ${c('2610')} + ' Shape ' + ${c('2713')} + ' Submit ' + ${c('2192')})`;
    const rowsShape = ['', 'Which shape should the sample button be?', '', '> 1. Round', '     Soft corners all round', '  2. Square', '     Sharp corners', '  3. Pill', '     Fully rounded ends', '  4. Type something.', '', '  5. Chat about this', ''];
    const rowsSize = ['', 'Which size should the sample button be?', '', '  1. Small', '     Fits a dense toolbar', '> 2. Medium (Recommended)', '     Matches the other buttons', '  3. Large', '     Easy to hit on a touch screen', '  4. Type something.', '', '  5. Chat about this', ''];
    const rowsColour = ['', 'Which colour should the sample button be?', '', '> 1. Green', '     Matches the brand', '  2. Grey', '     Stays quiet', '  3. Red', '     Draws the eye', '  4. Type something.', '', '  5. Chat about this', ''];
    await typeRaw(stubId, `cls; Write-Host ''; Write-Host ${tabRowA}; ${drawRows(rowsShape)}; Write-Host -NoNewline ${footer}; $a = [Console]::ReadKey($true); $b = [Console]::ReadKey($true); cls; Write-Host ''; Write-Host ${tabRowA}; ${drawRows(rowsColour)}; Write-Host -NoNewline ${footer}; $c = [Console]::ReadKey($true); cls; Write-Host ''; Write-Host ${tabRowA}; ${drawRows(rowsSize)}; Write-Host -NoNewline ${footer}; $d = [Console]::ReadKey($true); cls; Write-Host ''; Write-Host ${tabRowA}; ${drawRows(rowsColour)}; Write-Host -NoNewline ${footer}; $e = [Console]::ReadKey($true); cls; Write-Host ''; Write-Host ${tabRowA}; ${drawRows(rowsSize)}; Write-Host -NoNewline ${footer}; $f = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('got ' + $a.Key + ' ' + $b.Key + ' ' + $c.Key + ' ' + $d.Key + ' ' + $e.Key + ' ' + $f.KeyChar); Read-Host | Out-Null\r`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('cancel'), 'fix 922: the question drawn, the cursor on its footer');
    await post({ hook_event_name: 'PermissionRequest', tool_name: 'AskUserQuestion', tool_input: { questions: [] } });
    await post({ hook_event_name: 'Notification', notification_type: 'permission_prompt', message: 'Claude needs your permission to use AskUserQuestion' });
    const cardSel = paneSel(stubPane) + ' .chat-step[data-kind="ask"]';
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-option[data-key="5"]')}`, 'fix 922: the ask card with its five options', 10000);
    const tabs922 = () => s.evalJs(`[...${q(cardSel)}.querySelectorAll('.chat-ask-tab')].map((t) => t.tagName + ':' + t.textContent.replace(/^✓/, '') + ':' + (t.dataset.current ?? ''))`);
    const t1 = await tabs922();
    expect(JSON.stringify(t1) === JSON.stringify(['BUTTON:Colour:', 'BUTTON:Size:', 'SPAN:Shape:true']), `fix 922: every tab but the current one a button, got ${JSON.stringify(t1)}`);
    const title1 = await s.evalJs(`${q(cardSel + ' button.chat-ask-tab')}.title`);
    expect(title1 === 'Sends ← to the session 2 times, back to this question', `fix 922: Colour's title, got ${JSON.stringify(title1)}`);
    step('fix 922: an ask card draws every tab but the current one as a button');
    await s.evalJs(`${q(cardSel + ' button.chat-ask-tab[data-state="answered"]')}.click()`);
    await s.waitFor(`${q(cardSel + ' .chat-ask-question')}?.textContent === 'Which colour should the sample button be?' && !${q(cardSel + ' [data-sent]')}`, 'fix 922: the dialog on Colour, the card taking a press again', 10000);
    const t2 = await tabs922();
    expect(JSON.stringify(t2) === JSON.stringify(['SPAN:Colour:true', 'BUTTON:Size:', 'BUTTON:Shape:']), `fix 922: Colour current after the click, got ${JSON.stringify(t2)}`);
    step('fix 922: a click on an earlier tab sends a Left per tab back, and the card reads that tab as current while the dialog draws its question');
    await s.evalJs(`(() => { for (const b of document.querySelectorAll(${JSON.stringify(cardSel + ' button.chat-ask-tab')})) if (b.textContent.replace(/^✓/, '') === 'Size') { b.click(); return; } })()`);
    await s.waitFor(`${q(cardSel + ' .chat-ask-question')}?.textContent === 'Which size should the sample button be?' && !${q(cardSel + ' [data-sent]')}`, 'fix 922: the dialog on Size, the card taking a press again', 10000);
    const t3 = await tabs922();
    expect(JSON.stringify(t3) === JSON.stringify(['BUTTON:Colour:', 'SPAN:Size:true', 'BUTTON:Shape:']), `fix 922: Size current after the click, got ${JSON.stringify(t3)}`);
    step('fix 922: a click on a later tab from a visited one sends a Right, the card following it');
    // M9 fix 959: the dialog's tab keys on the card, the focus kept on it.
    await s.evalJs(`${q(cardSel)}.focus()`);
    await s.waitFor(`document.activeElement === ${q(cardSel)}`, 'fix 959: the card holds the keyboard');
    await s.key('Tab', 'Tab', 9, SHIFT);
    await s.waitFor(`${q(cardSel + ' .chat-ask-question')}?.textContent === 'Which colour should the sample button be?' && !${q(cardSel + ' [data-sent]')}`, 'fix 959: the dialog on Colour after Shift+Tab', 10000);
    const t4 = await tabs922();
    const focus4 = await s.evalJs(`document.activeElement === ${q(cardSel)}`);
    expect(JSON.stringify(t4) === JSON.stringify(['SPAN:Colour:true', 'BUTTON:Size:', 'BUTTON:Shape:']) && focus4, `fix 959: Colour current after Shift+Tab with the focus on the card, got ${JSON.stringify(t4)} focus ${focus4}`);
    await s.key('ArrowRight', 'ArrowRight', 39);
    await s.waitFor(`${q(cardSel + ' .chat-ask-question')}?.textContent === 'Which size should the sample button be?' && !${q(cardSel + ' [data-sent]')}`, 'fix 959: the dialog on Size after Right', 10000);
    const t5 = await tabs922();
    const focus5 = await s.evalJs(`document.activeElement === ${q(cardSel)}`);
    expect(JSON.stringify(t5) === JSON.stringify(['BUTTON:Colour:', 'SPAN:Size:true', 'BUTTON:Shape:']) && focus5, `fix 959: Size current after Right with the focus on the card, got ${JSON.stringify(t5)} focus ${focus5}`);
    step('fix 959: Shift+Tab and Right on the ask card walk its tabs one at a time, the card keeping the keyboard');
    await s.evalJs(`${q(cardSel + ' .chat-ask-option[data-key="2"]')}.click()`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('got LeftArrow LeftArrow RightArrow LeftArrow RightArrow 2'), 'fix 922: the stub got two Lefts, a Right, a Left and a Right and the answer');
    step('fix 922: the stub got two Lefts, a Right, a Left and a Right from the keys, and the answer');
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 922: the Read-Host ended at the prompt', 10000);
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await s.waitFor(`!${q(cardSel)} && ${q(paneSel(stubPane) + ' .chat-box')}?.disabled === false`, 'fix 922: the card gone and the box back');
  });

  await block('switch', async () => {
    // M9 fix 976: Claude Code's "Change effort level?" and "Switch model?"
    // confirmations, which no hook marks, read off the screen of a Claude
    // at rest. The rows are the bundle's strings (2.1.310's bfe over the
    // shared confirm): a capture on a real Claude showed no dialog, the
    // typed /effort taking the level at once.
    await bindPane(stubPane, stubId);
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .pane-face-toggle')}`, 'the stub back in the first pane', 10000);
    await toChat(stubPane);
    // The block before ends a command with the conversation's hooks landed
    // during it, which is the leaving (M9 fix 360): the read is only for a
    // Claude, so the stub comes back as one through a resume's SessionStart.
    const brief = (r) => JSON.stringify({ state: r?.state, reason: r?.needsInputReason, claude: r?.claudeSessionId, command: r?.command?.state ?? null });
    console.log(`[verify] fix 976: the stub at the block's start ${brief(await record(stubId))}`);
    if ((await record(stubId))?.claudeSessionId === null) {
      await post({ hook_event_name: 'SessionStart', source: 'resume' });
      await waitRecord(stubId, (r) => r.claudeSessionId !== null, 'fix 976: the stub bound again', 5000);
    }
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(stubId, (r) => r.state === 'done' || r.state === 'idle', 'fix 976: the stub at rest', 5000);
    const c = (code) => `[char]0x${code}`;
    const rule = `([string]${c('2500')} * 60)`;
    const draw = (title, body, yes, no) => `cls; Write-Host ''; Write-Host ${rule}; Write-Host ' ${title}'; Write-Host ' Your next response will be slower and use more tokens'; Write-Host ''; Write-Host ' ${body}'; Write-Host ''; Write-Host '${yes}'; Write-Host '${no}'; Write-Host ''`;
    const cardSel = paneSel(stubPane) + ' .chat-step[data-kind="ask"]';
    const boxSel = paneSel(stubPane) + ' .chat-box';
    const badgeSel = `.sidebar-row[data-session-id=${JSON.stringify(stubId)}] .sidebar-row-state`;
    const readCard = () => s.evalJs(`(() => { const c = ${q(cardSel)}; const box = ${q(boxSel)}; return { card: c !== null, heading: c?.querySelector('.chat-ask-heading')?.textContent ?? null, keys: c === null ? [] : [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key), labels: c === null ? [] : [...c.querySelectorAll('button.chat-ask-option')].filter((b) => b.dataset.key !== 'esc').map((b) => b.querySelector('.chat-ask-label')?.textContent ?? b.textContent), titles: c === null ? [] : [...c.querySelectorAll('button.chat-ask-option')].filter((b) => b.dataset.key !== 'esc').map((b) => b.title), disabled: box.disabled, placeholder: box.placeholder, badge: ${q(badgeSel)}?.textContent ?? null }; })()`);
    // (a) The numbered shape, as Claude Code draws it unless overDraft
    // hides the digits: the pointer on Yes, a digit answers.
    await typeRaw(stubId, `${draw('Change effort level?', 'This conversation is cached for the current effort level. Switching to high means the full history gets re-read on your next message.', '> 1. Yes, switch to high', '  2. No, go back')}; $k = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('got976 ' + $k.KeyChar); Read-Host | Out-Null\r`);
    await waitRecord(stubId, (r) => r.state === 'needs-input' && r.needsInputReason === 'switch', 'fix 976: the record at needs-input/switch off the numbered dialog', 5000);
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-option[data-key="2"]')}`, 'fix 976: the ask card with its two options', 10000);
    const a = await readCard();
    console.log(`[verify] fix 976: the numbered dialog's card reads ${JSON.stringify(a)}`);
    expect(a.badge === 'needs input: confirm a switch', `fix 976: the row's badge, got ${JSON.stringify(a.badge)}`);
    expect(a.heading === 'Change effort level?', `fix 976: the card's heading is the dialog's title, got ${JSON.stringify(a.heading)}`);
    expect(JSON.stringify(a.keys) === JSON.stringify(['1', '2', 'esc']), `fix 976: the card's keys, got ${JSON.stringify(a.keys)}`);
    expect(JSON.stringify(a.labels.map((l) => l.trim())) === JSON.stringify(['Yes, switch to high', 'No, go back']), `fix 976: the card's labels, got ${JSON.stringify(a.labels)}`);
    expect(JSON.stringify(a.titles) === JSON.stringify(['Sends 1 to the session', 'Sends 2 to the session']), `fix 1004: the numbered card's titles name its digits, got ${JSON.stringify(a.titles)}`);
    expect(a.disabled && a.placeholder === 'Answer the ask above, or press Esc to cancel', `fix 976: the box disabled under the card, got ${JSON.stringify(a)}`);
    step('fix 976 (a): a Change effort level? dialog on a resting Claude is an ask card with its title, its two options and the box held');
    await s.evalJs(`${q(cardSel + ' .chat-ask-option[data-key="2"]')}.click()`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('got976 2'), 'fix 976: the stub got the No key');
    await waitRecord(stubId, (r) => r.state === 'idle', 'fix 976: the record back at idle once the dialog went', 5000);
    await s.waitFor(`!${q(cardSel)} && ${q(boxSel)}?.disabled === false`, 'fix 976: the card gone and the box back', 5000);
    step('fix 976 (a): No sends its digit, and the row goes back to idle with the card gone');
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 976: the Read-Host ended at the prompt', 10000);
    // (b) The digitless shape (overDraft): the pointer on No, the card's
    // Yes sends an Up and an Enter.
    await typeRaw(stubId, `${draw('Switch model?', 'This conversation is cached for the current model. Switching to Opus 5.6 means the full history gets re-read on your next message.', '  Yes, switch to Opus 5.6', '> No, go back')}; $a = [Console]::ReadKey($true); $b = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('got976 ' + $a.Key + ' ' + $b.Key); Read-Host | Out-Null\r`);
    await waitRecord(stubId, (r) => r.state === 'needs-input' && r.needsInputReason === 'switch', 'fix 976: the record at needs-input/switch off the digitless dialog', 5000);
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-option[data-key="2"]')}`, 'fix 976: the digitless dialog\'s card with its two options', 10000);
    const b = await readCard();
    console.log(`[verify] fix 976: the digitless dialog's card reads ${JSON.stringify(b)}`);
    expect(b.heading === 'Switch model?', `fix 976: the digitless card's heading, got ${JSON.stringify(b.heading)}`);
    expect(JSON.stringify(b.labels.map((l) => l.trim())) === JSON.stringify(['Yes, switch to Opus 5.6', 'No, go back']), `fix 976: the digitless card's labels, got ${JSON.stringify(b.labels)}`);
    expect(JSON.stringify(b.titles) === JSON.stringify(['Sends the arrow keys and Enter to the session', 'Sends the arrow keys and Enter to the session']), `fix 1004: the digitless card's titles say it sends the arrows and Enter, got ${JSON.stringify(b.titles)}`);
    step('fix 976 (b): a Switch model? dialog drawn without digits still offers both options');
    await s.evalJs(`${q(cardSel + ' .chat-ask-option[data-key="1"]')}.click()`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('got976 UpArrow Enter'), 'fix 976: the stub got an Up and an Enter');
    await waitRecord(stubId, (r) => r.state === 'idle', 'fix 976: the record back at idle once the digitless dialog went', 5000);
    await s.waitFor(`!${q(cardSel)}`, 'fix 976: the digitless card gone', 5000);
    step('fix 976 (b): Yes on the digitless dialog moves the pointer up and confirms, and the row goes back to idle');
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 976: the second Read-Host ended at the prompt', 10000);
    // (c) M9 fix 1004: the same digitless dialog answered from the sidebar's
    // card, which offered only its Cancel before.
    await typeRaw(stubId, `${draw('Switch model?', 'This conversation is cached for the current model. Switching to Opus 5.6 means the full history gets re-read on your next message.', '  Yes, switch to Opus 5.6', '> No, go back')}; $a = [Console]::ReadKey($true); $b = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('got976 ' + $a.Key + ' ' + $b.Key); Read-Host | Out-Null\r`);
    await waitRecord(stubId, (r) => r.state === 'needs-input' && r.needsInputReason === 'switch', 'fix 1004: the record at needs-input/switch off the digitless dialog', 5000);
    const popSel = `.answer-popover[data-session-id=${JSON.stringify(stubId)}]`;
    const badge1004 = await s.evalJs(`(() => { const el = ${q(badgeSel)}; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    await s.click(badge1004.x, badge1004.y);
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(popSel + ' .answer-popover-option[data-key="1"], ' + popSel + ' .answer-popover-option[data-key="2"]')}).length === 2`, 'fix 1004: the sidebar card with Yes and No', 5000).catch(async (err) => {
      const at = await s.evalJs(`(() => { const e = document.elementFromPoint(${badge1004.x}, ${badge1004.y}); return { at: e ? e.tagName + '.' + e.className : null, popovers: [...document.querySelectorAll('.answer-popover')].map((c) => c.className + ' ' + [...c.querySelectorAll('[data-key]')].map((b) => b.dataset.key).join(',')), window: [innerWidth, innerHeight] }; })()`);
      throw new Error(`${err.message}: clicked ${JSON.stringify(badge1004)}, ${JSON.stringify(at)}`);
    });
    const pop = await s.evalJs(`(() => { const c = document.querySelector(${JSON.stringify(popSel)}); const digits = [...c.querySelectorAll('.answer-popover-option')].filter((b) => b.dataset.key !== 'esc'); return { heading: c.querySelector('.answer-popover-heading')?.textContent ?? null, keys: [...c.querySelectorAll('.answer-popover-option')].map((b) => b.dataset.key), labels: digits.map((b) => b.querySelector('.answer-popover-label')?.textContent ?? null), titles: digits.map((b) => b.title) }; })()`);
    console.log(`[verify] fix 1004: the sidebar card reads ${JSON.stringify(pop)}`);
    expect(pop.heading === 'Switch model?', `fix 1004: the sidebar card's heading, got ${JSON.stringify(pop.heading)}`);
    expect(JSON.stringify(pop.keys) === JSON.stringify(['1', '2', 'esc']), `fix 1004: the sidebar card's keys, got ${JSON.stringify(pop.keys)}`);
    expect(JSON.stringify(pop.labels) === JSON.stringify(['Yes, switch to Opus 5.6', 'No, go back']), `fix 1004: the sidebar card's labels, got ${JSON.stringify(pop.labels)}`);
    expect(JSON.stringify(pop.titles) === JSON.stringify(['Sends the arrow keys and Enter to the session', 'Sends the arrow keys and Enter to the session']), `fix 1004: the sidebar card's titles, got ${JSON.stringify(pop.titles)}`);
    await s.evalJs(`${q(popSel + ' .answer-popover-option[data-key="1"]')}.click()`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('got976 UpArrow Enter'), 'fix 1004: the sidebar card sent an Up and an Enter');
    await waitRecord(stubId, (r) => r.state === 'idle', 'fix 1004: the record back at idle once the dialog went', 5000);
    await s.waitFor(`!document.querySelector('.answer-popover')`, 'fix 1004: the sidebar card gone', 5000);
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 1004: the third Read-Host ended at the prompt', 10000);
    step('fix 1004: the digitless switch card says it sends the arrows and Enter, and the sidebar card offers Yes and No and answers by the pointer');
    // (d) M9 fix 1247: the same dialog raised mid-turn, as Claude Code
    // 2.1.346 draws it over an empty prompt box (shared's
    // trust-dialog.test.ts REAL_2_1_346, from its first rule down), puts the
    // working row at needs input, holds through a tool hook of the turn
    // going on behind it, and goes back to working when it is answered. The
    // glyphs are built from their code points so the typed line is ASCII.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'work through a switch' });
    await waitRecord(stubId, (r) => r.state === 'working', 'fix 1247: the stub working', 5000);
    {
      const R = `([string]${c('2500')} * 60)`;
      const lines = [
        R,
        "'  Switch model?'",
        "'  Your next response will be slower and use more tokens'",
        "''",
        "'  This conversation is cached for the current model. Switching to Opus'",
        "'  5.5 means the full history gets re-read.'",
        "''",
        `('  ' + ${c('276F')} + ' 1. Yes, switch to Opus 5.6')`,
        "'    2. No, go back'",
        "''",
        `('  enter to confirm ' + ${c('00B7')} + ' esc to cancel')`,
        "''",
        R,
        `([string]${c('276F')})`,
        R,
        `('  ' + ${c('23F8')} + ' manual mode on                                   ' + ${c('25D0')} + ' medium ' + ${c('00B7')} + ' /effort')`,
      ];
      await typeRaw(stubId, `cls; foreach ($r1247 in @(${lines.join(', ')})) { Write-Host $r1247 }; $k = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('got1247 ' + $k.KeyChar); Read-Host | Out-Null\r`);
    }
    await waitRecord(stubId, (r) => r.state === 'needs-input' && r.needsInputReason === 'switch', 'fix 1247: the record at needs-input/switch mid-turn', 5000);
    await s.waitFor(`!!${q(cardSel + ' .chat-ask-option[data-key="2"]')}`, 'fix 1247: the mid-turn ask card with its two options', 10000);
    const d = await readCard();
    console.log(`[verify] fix 1247: the mid-turn dialog's card reads ${JSON.stringify(d)}`);
    expect(d.heading === 'Switch model?', `fix 1247: the mid-turn card's heading is the dialog's title, got ${JSON.stringify(d.heading)}`);
    expect(JSON.stringify(d.keys) === JSON.stringify(['1', '2', 'esc']), `fix 1247: the mid-turn card's keys, got ${JSON.stringify(d.keys)}`);
    expect(d.badge === 'needs input: confirm a switch', `fix 1247: the row's badge, got ${JSON.stringify(d.badge)}`);
    expect(d.disabled, `fix 1247: the box disabled under the card, got ${JSON.stringify(d)}`);
    await post({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command: 'ls' } });
    await sleep(1000);
    {
      const r = await record(stubId);
      expect(r?.state === 'needs-input' && r?.needsInputReason === 'switch', `fix 1247: a tool hook of the turn leaves the row at needs-input/switch, got ${brief(r)}`);
    }
    await s.evalJs(`${q(cardSel + ' .chat-ask-option[data-key="2"]')}.click()`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('got1247 2'), 'fix 1247: the stub got the No key');
    await waitRecord(stubId, (r) => r.state === 'working', 'fix 1247: the record back at working once the dialog went', 5000);
    await s.waitFor(`!${q(cardSel)}`, 'fix 1247: the mid-turn card gone', 5000);
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 1247: the Read-Host ended at the prompt', 10000);
    step("fix 1247: a Switch model? raised mid-turn puts the row at needs input with its card, holds through a tool hook, and goes back to working when it goes");
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    // A Stop after the resume above leaves the row at idle, as at the start.
    await waitRecord(stubId, (r) => r.state === 'done' || r.state === 'idle', 'fix 976: the stub at rest at the block\'s end', 5000);
    await s.waitFor(`${q(boxSel)}?.disabled === false`, 'fix 976: the box back at the block\'s end');
  });

  await block('btw', async () => {
    // M9 fix 1005: /btw from the box opens a side strip beside the chat
    // with the question and the answer Claude Code's panel draws, read off
    // the screen, since the side question is never written to the
    // transcript. The stub draws the panel's rows as the bundle shapes
    // them (2.1.314): the question row, the answer two columns further in
    // (or the spinner row while it answers) and the footer's key hints.
    await bindPane(stubPane, stubId);
    await s.waitFor(`!!${q(paneSel(stubPane) + ' .pane-face-toggle')}`, 'fix 1005: the stub back in the first pane', 10000);
    await toChat(stubPane);
    if ((await record(stubId))?.claudeSessionId === null) {
      await post({ hook_event_name: 'SessionStart', source: 'resume' });
      await waitRecord(stubId, (r) => r.claudeSessionId !== null, 'fix 1005: the stub bound again', 5000);
    }
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(stubId, (r) => r.state === 'done' || r.state === 'idle', 'fix 1005: the stub at rest', 5000);
    const boxSel = paneSel(stubPane) + ' .chat-box';
    const sideSel = paneSel(stubPane) + ' aside.chat-side[aria-label="Side question"]';
    // (a) The / menu lists /btw as a sent row, and a pick completes it.
    await s.evalJs(`${q(boxSel)}.focus()`);
    await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'fix 1005: the box holds the keyboard');
    // A block before (fix 716's mention) can leave a draft in the stub's box.
    await s.key('a', 'KeyA', 65, CTRL);
    await s.key('Backspace', 'Backspace', 8);
    await s.waitFor(`${q(boxSel)}.value === ''`, 'fix 1005: the box empty at the block\'s start', 3000);
    await s.type('/bt');
    await s.waitFor(`document.querySelector('.chat-menu .chat-menu-row[data-active="true"]')?.dataset.name === '/btw'`, 'fix 1005: the menu on /btw', 3000).catch(async (err) => {
      throw new Error(`${err.message}: box ${JSON.stringify(await s.evalJs(`${q(boxSel)}.value`))}, rows ${JSON.stringify(await s.evalJs(`[...document.querySelectorAll('.chat-menu .chat-menu-row')].map((r) => (r.dataset.active === 'true' ? '>' : '') + r.dataset.name + ':' + r.dataset.section)`))}`);
    });
    const active = await s.evalJs(`(() => { const r = document.querySelector('.chat-menu .chat-menu-row[data-active="true"]'); return { name: r?.dataset.name ?? null, section: r?.dataset.section ?? null }; })()`);
    expect(active.section === 'sent', `fix 1005 (a): /btw a sent row, got ${JSON.stringify(active)}`);
    await s.key('Tab', 'Tab', 9);
    await s.waitFor(`${q(boxSel)}.value === '/btw ' && !document.querySelector('.chat-menu')`, 'fix 1005: Tab completed /btw with the menu gone', 3000);
    const rowsA = (await screen(stubId)).rows;
    expect(!rowsA.some((r) => r.includes('/btw')), `fix 1005 (a): the pick sent nothing, got ${JSON.stringify(rowsA.filter((r) => r.trim() !== '').slice(-4))}`);
    step('fix 1005 (a): /btw is a sent row of the / menu and a pick completes it');
    // (b) The stub takes the box's send as its Read-Host's input and draws
    // the pending panel, then the answered one three seconds on. The rows
    // are a real 2.1.314 capture's: the pending footer is `Esc to close`
    // alone, the answered one carries the other keys, and the spinner's
    // glyph turns (✽ · ✻ ✢).
    const c = (code) => `[char]0x${code}`;
    const answeredFooter = `('  ' + ${c('2191')} + '/' + ${c('2193')} + ' to scroll ' + ${c('B7')} + ' c to copy ' + ${c('B7')} + ' f to fork ' + ${c('B7')} + ' Esc to close')`;
    const panel = (body, footer) => `cls; Write-Host ''; Write-Host ('  /btw ' + $q.Substring(5)); Write-Host ''; ${body}; Write-Host ''; Write-Host ${footer}`;
    const pendingRows = `Write-Host ('    ' + ${c('273B')} + ' Answering' + ${c('2026')})`;
    const answerRows = `Write-Host '    You are in the fixture folder, a scratch folder the'; Write-Host '    harness made for this run.'; Write-Host ''; Write-Host '    It holds one file.'`;
    await typeRaw(stubId, `$q = Read-Host; ${panel(pendingRows, "'  Esc to close'")}; Start-Sleep -Milliseconds 3000; ${panel(answerRows, answeredFooter)}; $k = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('gotbtw ' + $k.Key); Read-Host | Out-Null\r`);
    await waitRecord(stubId, (r) => r.command?.state === 'running', 'fix 1005: the stub\'s Read-Host running', 10000);
    await s.evalJs(`${q(boxSel)}.focus()`);
    await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'fix 1005: the box holds the keyboard again');
    await s.type('what folder am I in');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`!!${q(sideSel)}`, 'fix 1005: the side strip', 2000).catch(async (err) => {
      throw new Error(`${err.message}: box ${JSON.stringify(await s.evalJs(`${q(boxSel)}.value`))}, hint ${JSON.stringify(await s.evalJs(`${q(paneSel(stubPane) + ' .chat-hint')}?.textContent ?? null`))}`);
    });
    const p = await s.evalJs(`(() => { const a = ${q(sideSel)}; return { state: a.dataset.state, question: a.querySelector('.chat-side-question')?.textContent ?? null, pending: a.querySelector('.chat-side-pending')?.textContent ?? null }; })()`);
    console.log(`[verify] fix 1005: the strip at the send reads ${JSON.stringify(p)}`);
    expect(p.state === 'pending' && p.question === 'what folder am I in' && p.pending === 'Answering…', `fix 1005 (b): the strip pending on the question, got ${JSON.stringify(p)}`);
    expect((await s.evalJs(`!!${q(paneSel(stubPane) + ' .chat-fallback')}`)) === false, 'fix 1005 (b): no fallback bar after a /btw');
    await s.waitFor(`${q(sideSel)}?.dataset.state === 'answered'`, 'fix 1005: the strip answered', 8000).catch(async (err) => {
      throw new Error(`${err.message}: strip ${JSON.stringify(await s.evalJs(`${q(sideSel)}?.outerHTML ?? null`))}, rows ${JSON.stringify((await screen(stubId)).rows.filter((r) => r.trim() !== '').slice(-8))}`);
    });
    const answer = await s.evalJs(`${q(sideSel + ' .chat-side-answer')}?.textContent ?? null`);
    expect(answer === 'You are in the fixture folder, a scratch folder the harness made for this run.\n\nIt holds one file.', `fix 1005 (b): the strip's answer, got ${JSON.stringify(answer)}; fix 1058 (a): its wrapped rows joined back into a paragraph`);
    expect((await s.evalJs(`!!${q(paneSel(stubPane) + ' .chat-fallback')}`)) === false, 'fix 1005 (b): still no fallback bar');
    await s.screenshot('m9-chat-btw.png');
    step('fix 1005 (b): /btw from the box opens the side strip, Answering… and then the answer read off the panel; fix 1058 (a): its wrapped rows joined back into a paragraph');
    const close1058 = await s.evalJs(`(() => { const a = ${q(sideSel)}; return { bg: getComputedStyle(a.querySelector('.chat-side-close')).backgroundColor, color: getComputedStyle(a.querySelector('.chat-side-close')).color, muted: getComputedStyle(a.querySelector('.chat-side-question')).color }; })()`);
    expect(close1058.bg === 'rgba(0, 0, 0, 0)' && close1058.color === close1058.muted, `fix 1058 (b): the close has no ground and the muted colour, got ${JSON.stringify(close1058)}`);
    step('fix 1058 (b): the strip\'s close is a quiet dismiss, no ground and muted');
    // (c) Escape with the box focused closes the strip and sends the
    // panel's close key, one Escape and no stop.
    await s.evalJs(`${q(boxSel)}.focus()`);
    await s.key('Escape', 'Escape', 27);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('gotbtw Escape'), 'fix 1005: the stub took the Escape');
    await s.waitFor(`!${q(sideSel)}`, 'fix 1005: the strip gone', 3000);
    const r1005 = await record(stubId);
    expect(r1005.state !== 'working', `fix 1005 (c): no turn started, got ${r1005.state}`);
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 1005: the Read-Host ended at the prompt', 10000);
    step('fix 1005 (c): Escape closes the strip and the panel, and the stub took one Escape');
    // M9 fix 1058 (c): the panel answering under a working turn. The turn's
    // row is indented one column so the daemon's scanner (glyph at column
    // one) leaves it to the screen read; the record carries no liveVerb.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'ask aside while working' });
    await waitRecord(stubId, (r) => r.state === 'working', 'fix 1058: the stub working', 5000);
    await typeRaw(stubId, `cls; Write-Host (' ' + ${c('273B')} + ' Churning' + ${c('2026')}); Write-Host ''; Write-Host '  /btw what folder am I in'; Write-Host ''; Write-Host ('    ' + ${c('273D')} + ' Answering' + ${c('2026')}); Write-Host ''; Write-Host -NoNewline '  Esc to close'; Read-Host | Out-Null\r`);
    const liveWord = () => s.evalJs(`${q(paneSel(stubPane) + ' .chat-live-word')}?.textContent ?? null`);
    let word1058 = await liveWord();
    for (let t = Date.now(); Date.now() - t < 3000 && word1058 !== 'Churning'; ) {
      await sleep(100);
      word1058 = await liveWord();
    }
    expect(word1058 === 'Churning', `fix 1058 (c): the live line keeps the turn's word, got ${JSON.stringify(word1058)}`);
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 1058: the Read-Host ended at the prompt', 10000);
    step('fix 1058 (c): with the /btw panel answering under a working turn, the live line keeps the turn\'s word');
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(stubId, (r) => r.state === 'done' || r.state === 'idle', 'fix 1005: the stub at rest at the block\'s end', 5000);
    await s.waitFor(`${q(boxSel)}?.disabled === false`, 'fix 1005: the box back at the block\'s end');
    // M9 fix 1134 (d): the capture's narrow pane: the footer wraps over
    // three rows, so no single row says "Esc to close". The strip must
    // still read the answer, and its close must send the panel's Escape.
    const narrowFooter = `Write-Host ('  ' + ${c('2191')} + '/' + ${c('2193')} + ' to scroll ' + ${c('B7')} + ' c to copy'); Write-Host ('  ' + ${c('B7')} + ' f to fork ' + ${c('B7')} + ' Esc to'); Write-Host '  close'`;
    await typeRaw(stubId, `$q = Read-Host; cls; Write-Host ''; Write-Host ('  /btw what folder' + ${c('2026')}); Write-Host ''; Write-Host ('    ' + ${c('273B')} + ' Answering' + ${c('2026')}); Write-Host ''; Write-Host '  Esc to close'; Start-Sleep -Milliseconds 3000; cls; Write-Host ''; Write-Host ('  /btw what folder' + ${c('2026')}); Write-Host ''; Write-Host '    You are in the'; Write-Host '    fixture folder.'; Write-Host ''; ${narrowFooter}; $k = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('gotbtw ' + $k.Key); Read-Host | Out-Null\r`);
    await waitRecord(stubId, (r) => r.command?.state === 'running', 'fix 1134: the stub\'s Read-Host running', 10000);
    await s.evalJs(`${q(boxSel)}.focus()`);
    await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'fix 1134: the box holds the keyboard');
    await s.type('/btw what folder am I in');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`${q(sideSel)}?.dataset.state === 'answered'`, 'fix 1134: the strip answered off the wrapped footer', 8000).catch(async (err) => {
      throw new Error(`${err.message}: strip ${JSON.stringify(await s.evalJs(`${q(sideSel)}?.outerHTML ?? null`))}, rows ${JSON.stringify((await screen(stubId)).rows.filter((r) => r.trim() !== '').slice(-8))}`);
    });
    const answer1134 = await s.evalJs(`${q(sideSel + ' .chat-side-answer')}?.textContent ?? null`);
    expect(answer1134 === 'You are in the fixture folder.', `fix 1134 (d): the strip's answer, got ${JSON.stringify(answer1134)}`);
    await s.evalJs(`${q(sideSel + ' .chat-side-close')}.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }))`);
    await waitCursorRow(stubId, (row) => row.trim().endsWith('gotbtw Escape'), 'fix 1134: the stub took the Escape');
    await s.waitFor(`!${q(sideSel)}`, 'fix 1134: the strip gone', 3000);
    expect((await record(stubId)).state !== 'working', 'fix 1134 (d): no turn started');
    await typeRaw(stubId, '\r');
    await waitRecord(stubId, (r) => r.command?.state !== 'running', 'fix 1134: the Read-Host ended at the prompt', 10000);
    step('fix 1134 (d): a /btw panel whose footer wraps over three rows reads its answer in the strip, and the strip\'s close sends the panel its Escape');
  });

  await block('box', async () => {
    // M9 fix 779: a shell playing Claude draws Claude Code's suggested
    // prompt row with Write-Host (the first character inverse, the rest
    // dim, as Claude Code's placeholder renderer draws it) and waits at a
    // Read-Host; the box shows the suggestion ghosted and Tab takes it.
    // Its own stub, put in the first leaf of whatever the blocks before
    // left, as menus does.
    const boxDir = path.join(emeraldHome, 'chat-779');
    fs.mkdirSync(boxDir, { recursive: true });
    const boxFixture = path.join(boxDir, 'fixture.jsonl');
    fs.writeFileSync(boxFixture, [userLine('suggest', 0), asstLine([{ type: 'text', text: 'Suggested.' }], 2)].join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: boxDir, cols: 120, rows: 30 });
    boxId = spawned.session.id;
    const lay = await getLayout(s);
    const boxPane = leaves(lay)[0].id;
    await bindPane(boxPane, boxId);
    await s.waitFor(`!!${q(paneSel(boxPane) + ' .term-host')}`, 'the box stub in the first pane', 10000);
    const postBox = hookPoster(boxId, { simId: 'sim-chat-779', cwd: boxDir, transcript: boxFixture });
    await startStub(postBox, boxId, 'suggest');
    const boxSel = paneSel(boxPane) + ' .chat-box';
    const toBox = async () => {
      await s.waitFor(`!!${q(paneSel(boxPane) + ' .pane-face-toggle')}`, 'the face button on the box stub', 10000);
      await toChat(boxPane);
      await s.waitFor(`!!${q(boxSel)}`, 'the box on the chat face');
      await s.evalJs(`${q(boxSel)}.focus()`);
      await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'the box holds the keyboard');
    };
    const setBoxText = (text) =>
      s.evalJs(`(() => { const b = ${q(boxSel)}; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(b, ${JSON.stringify(text)}); b.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    const boxState = () => s.evalJs(`(() => { const b = ${q(boxSel)}; return { value: b.value, placeholder: b.placeholder, ghost: b.hasAttribute('data-ghost') }; })()`);
    const rowsWith = async (text) => (await screen(boxId)).rows.filter((r) => r.includes(text));
    const waitRows = async (pred, what, ms) => {
      const until = Date.now() + ms;
      while (Date.now() < until && !pred((await screen(boxId)).rows)) await sleep(200);
      const rows = (await screen(boxId)).rows;
      expect(pred(rows), `${what}, got ${JSON.stringify(rows)}`);
    };
    // The command ending at the shell's prompt reads as Claude leaving
    // (the ask block's note); a Stop binds the stub again.
    const rebind = async (what) => {
      await waitRecord(boxId, (r) => r.command?.state !== 'running', what, 10000);
      await postBox({ hook_event_name: 'Stop', stop_hook_active: false });
      await sleep(300);
      await toBox();
    };
    const DRAW = "cls; Write-Host ([char]0x276F + ' ' + [char]27 + '[7mR' + [char]27 + '[27m' + [char]27 + '[2mun the tests' + [char]27 + '[22m'); $a = Read-Host; cls; Write-Host ('got ' + $a)\r";
    await toBox();

    // (a) The suggestion drawn on the prompt row shows in the empty box.
    await typeRaw(boxId, DRAW);
    try {
      await s.waitFor(`${q(boxSel)}.hasAttribute('data-ghost') && ${q(boxSel)}.placeholder === 'Run the tests'`, 'the suggestion ghosted in the box', 5000);
    } catch (err) {
      const r = await record(boxId);
      throw new Error(`${err.message}: box ${JSON.stringify(await boxState())}, state ${r?.state}, command ${JSON.stringify(r?.command)}, face ${await s.evalJs(`${q(paneSel(boxPane))}.dataset.face ?? null`)}, shaded ${await s.evalJs(`${q(paneSel(boxPane))}.dataset.shaded ?? null`)}, renderer's read ${await s.evalJs(`window.emerald.request('pty.screen', { sessionId: ${JSON.stringify(boxId)} }).then((r) => JSON.stringify(r.ghost ?? 'absent'))`)}, screen ${JSON.stringify(await screen(boxId))}`);
    }
    step('fix 779 (a): the suggested prompt on Claude\'s prompt row shows ghosted in the empty chat box');

    // (b) Tab takes it into the box and types nothing into the session.
    await s.key('Tab', 'Tab', 9);
    await s.waitFor(`${q(boxSel)}.value === 'Run the tests' && !${q(boxSel)}.hasAttribute('data-ghost')`, 'Tab took the suggestion', 3000);
    await sleep(300);
    expect((await rowsWith('Run the tests')).length === 1, `nothing typed at the Read-Host, got ${JSON.stringify((await screen(boxId)).rows)}`);
    step('fix 779 (b): Tab puts the suggestion in the box, the ghost goes, and nothing reaches the session');

    // (c) The taken suggestion is edited and sent; the placeholder is back.
    await s.type(' now');
    await s.key('Enter', 'Enter', 13);
    await waitRows((rows) => rows.some((r) => r.includes('got Run the tests now')), 'the stub got the edited suggestion', 10000);
    const wholePlaceholder = `Message session: "${(await record(boxId)).name}"\n/ for commands · @ for a file`;
    await s.waitFor(`${q(boxSel)}.placeholder === ${JSON.stringify(wholePlaceholder)} && !${q(boxSel)}.hasAttribute('data-ghost')`, 'the placeholder back', 3000);
    step('fix 779 (c): the suggestion, edited, is sent as a prompt, and the placeholder comes back');
    await rebind('the Read-Host ended at the prompt');

    // (d) The ghost shows only while the box is empty, and Enter on the
    // empty box sends nothing, as Claude Code's own Enter.
    await typeRaw(boxId, DRAW);
    await s.waitFor(`${q(boxSel)}.hasAttribute('data-ghost')`, 'the suggestion ghosted again', 5000);
    await setBoxText('x');
    await s.waitFor(`!${q(boxSel)}.hasAttribute('data-ghost')`, 'no ghost while the box holds text', 3000);
    await setBoxText('');
    await s.waitFor(`${q(boxSel)}.hasAttribute('data-ghost') && ${q(boxSel)}.placeholder === 'Run the tests'`, 'the ghost back in the emptied box', 3000);
    await s.key('Enter', 'Enter', 13);
    await sleep(1500);
    expect((await rowsWith('got')).length === 0, `Enter on the empty box sent nothing, got ${JSON.stringify((await screen(boxId)).rows)}`);
    step('fix 779 (d): no ghost while the box holds text, back when emptied, and Enter on the empty box sends nothing');
    await typeRaw(boxId, '\r');
    await waitRows((rows) => rows.some((r) => r.startsWith('got')), 'the Read-Host ended', 10000);
    await rebind('the second Read-Host ended at the prompt');

    // M9 fix 780: the / menu lists every built-in that runs at the prompt.
    // (e) /rename is a sent row with its hint, and Enter sends it bare
    // with no bar, since it opens nothing.
    const activeRow = () => s.evalJs(`(() => { const r = document.querySelector('.chat-menu .chat-menu-row[data-active="true"]'); return r === null ? null : { name: r.dataset.name ?? null, hint: r.dataset.hint ?? null, section: r.dataset.section ?? null, shownHint: r.querySelector('.chat-menu-hint')?.textContent ?? null }; })()`);
    const fallbackShown = () => s.evalJs(`!!${q(paneSel(boxPane) + ' .chat-fallback')}`);
    await s.type('/ren');
    try {
      await s.waitFor(`document.querySelector('.chat-menu .chat-menu-row[data-active="true"]')?.dataset.name === '/rename'`, 'the menu on /rename', 5000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await activeRow())}`);
    }
    const ren = await activeRow();
    expect(ren.hint === '[name]' && ren.shownHint === '[name]' && ren.section === 'sent', `the /rename row with its hint, got ${JSON.stringify(ren)}`);
    await s.key('Enter', 'Enter', 13);
    await waitRows((rows) => rows.some((r) => r.includes('/rename')), 'the stub got /rename', 10000);
    await sleep(1500);
    expect(!(await fallbackShown()), 'no fallback bar after /rename');
    step('fix 780 (e): /ren lists /rename with its [name] hint, and Enter sends it with no bar');
    await rebind('the stub back at its prompt after /rename');

    // (f) /add-dir needs its path: Enter completes it and sends nothing;
    // the completed box, a path typed, sends and brings the bar.
    await s.type('/add');
    try {
      await s.waitFor(`document.querySelector('.chat-menu .chat-menu-row[data-active="true"]')?.dataset.name === '/add-dir'`, 'the menu on /add-dir', 5000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await activeRow())}`);
    }
    expect((await activeRow()).hint === '<path>', `the /add-dir row's hint, got ${JSON.stringify(await activeRow())}`);
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`${q(boxSel)}.value === '/add-dir ' && !document.querySelector('.chat-menu')`, 'Enter completed /add-dir and closed the menu', 3000);
    await sleep(500);
    expect((await rowsWith('/add-dir')).length === 0, `nothing sent on the completion, got ${JSON.stringify((await screen(boxId)).rows)}`);
    await s.type('src');
    await s.key('Enter', 'Enter', 13);
    await waitRows((rows) => rows.some((r) => r.includes('/add-dir src')), 'the stub got /add-dir src', 10000);
    await s.waitFor(`!!${q(paneSel(boxPane) + ' .chat-fallback')}`, 'the fallback bar after /add-dir src', 5000);
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!${q(paneSel(boxPane) + ' .chat-fallback')}`, 'the fallback bar gone on Escape', 2000);
    step('fix 780 (f): /add-dir completes on Enter with its <path> hint, and the completed send brings the bar');
    await rebind('the stub back at its prompt after /add-dir');

    // (g) A model named after /model skips its dialog: no bar.
    await s.type('/model sonnet');
    await s.key('Enter', 'Enter', 13);
    await waitRows((rows) => rows.some((r) => r.includes('/model sonnet')), 'the stub got /model sonnet', 10000);
    await sleep(1500);
    expect(!(await fallbackShown()), 'no fallback bar after /model sonnet');
    step('fix 780 (g): /model with a model named sends with no fallback bar');
    await rebind('the stub back at its prompt after /model sonnet');

    // M9 fix 809: Claude Code's stock Try "..." placeholder, its dim run
    // broken by a plain space after Try, is not offered as the suggestion
    // Try. (h) draws that shape and reads the box.
    const DRAW_TRY = "cls; Write-Host ([char]0x276F + ' ' + [char]27 + '[7mT' + [char]27 + '[27m' + [char]27 + '[2mry' + [char]27 + '[22m' + ' ' + [char]27 + '[2m\"fix lint errors\"' + [char]27 + '[22m'); $a = Read-Host; cls; Write-Host ('got ' + $a)\r";
    await typeRaw(boxId, DRAW_TRY);
    // The typed command line carries the same words, so wait for the drawn
    // row: the one that starts with the arrow.
    await waitRows((rows) => rows.filter((r) => r.startsWith('❯') && r.includes('fix lint errors')).length === 1, 'the Try draw on one row', 5000);
    const tryGhost = await s.evalJs(`window.emerald.request('pty.screen', { sessionId: ${JSON.stringify(boxId)} }).then((r) => JSON.stringify(r.ghost ?? null))`);
    if (JSON.parse(tryGhost)?.text === 'Try') {
      console.log(`[verify] fix 809: the stub's Try draw reaches the renderer cut, ghost ${tryGhost}`);
    } else {
      console.log(`[verify] note: fix 809: the stub's Try draw came whole, ghost ${tryGhost}`);
    }
    await sleep(1000);
    const tryBox = await boxState();
    expect(!tryBox.ghost && tryBox.placeholder.startsWith('Message '), `the Try placeholder is not ghosted, got ${JSON.stringify(tryBox)}`);
    await typeRaw(boxId, '\r');
    await waitRows((rows) => rows.some((r) => r.startsWith('got')), 'the Read-Host ended after the Try draw', 10000);
    step('fix 809 (h): Claude Code\'s stock Try "..." placeholder, drawn with a plain space breaking its dim run, is not ghosted in the box');
    await rebind('the stub back at its prompt after the Try draw');

    // M9 fix 810: the placeholder names the session in quotes on its first
    // line and keeps the hints on a second. (i) renames the stub to a long
    // name, narrows the box and reads how many lines the placeholder takes
    // in a mirror of the box's width and font.
    const oldName = (await record(boxId)).name;
    const longName = 'Batch 5514: workflow order, agent model and suite hygiene';
    await zreq(s, 'session.rename', { sessionId: boxId, name: longName });
    await s.waitFor(`${q(boxSel)}.placeholder.startsWith('Message session: "Batch 5514')`, 'the placeholder naming the long session', 3000);
    await s.evalJs(`${q(paneSel(boxPane) + ' .chat-dock-inner')}.style.maxWidth = '340px'`);
    // The first line is cut to the box's room once the observer has read the narrow box.
    await s.waitFor(`${q(boxSel)}.placeholder.split('\\n')[0].endsWith('…"')`, 'the first line cut with an ellipsis at the narrow box', 3000);
    await sleep(300);
    const placeholderRead = await s.evalJs(`(() => {
      const b = ${q(boxSel)};
      const cs = getComputedStyle(b);
      const m = document.createElement('div');
      m.style.cssText = 'position: fixed; visibility: hidden; left: 0; top: 0; white-space: pre-wrap; overflow-wrap: break-word;';
      m.style.width = (b.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) + 'px';
      m.style.font = cs.font;
      m.style.lineHeight = cs.lineHeight;
      m.textContent = b.placeholder;
      document.body.appendChild(m);
      const lines = Math.round(m.offsetHeight / 18);
      m.remove();
      return { lines, placeholder: b.placeholder, clientWidth: b.clientWidth, scrollHeight: b.scrollHeight, clientHeight: b.clientHeight };
    })()`);
    expect(placeholderRead.lines <= 2, `the placeholder takes at most 2 lines at the narrow box, got ${JSON.stringify(placeholderRead)}`);
    expect(placeholderRead.placeholder.split('\n')[1] === '/ for commands · @ for a file', `the hints on the second line, got ${JSON.stringify(placeholderRead)}`);
    expect(placeholderRead.placeholder.split('\n')[0].startsWith('Message session: "Batch 5514') && placeholderRead.placeholder.split('\n')[0].endsWith('…"'), `the first line cut inside its quotes, got ${JSON.stringify(placeholderRead)}`);
    expect(placeholderRead.scrollHeight <= placeholderRead.clientHeight, `fix 846: the empty box shows no scrollbar, got ${JSON.stringify(placeholderRead)}`);
    await s.screenshot('m9-chat-placeholder-long.png');
    await s.evalJs(`${q(paneSel(boxPane) + ' .chat-dock-inner')}.style.maxWidth = ''`);
    await zreq(s, 'session.rename', { sessionId: boxId, name: oldName });
    const shortPlaceholder = `Message session: "${oldName}"\n/ for commands · @ for a file`;
    await s.waitFor(`${q(boxSel)}.placeholder === ${JSON.stringify(shortPlaceholder)}`, 'the short placeholder back', 3000);
    step(`fix 810 (i): the placeholder names a long-named session in quotes on its first line and keeps the hints on the second at a 340px dock (${JSON.stringify(placeholderRead)})`);

    // M9 fix 811: /mcp's hint is 56 characters; it is cut with an ellipsis
    // and the description keeps a third of the row. (j)
    await s.type('/mcp');
    try {
      await s.waitFor(`document.querySelector('.chat-menu .chat-menu-row[data-active="true"]')?.dataset.name === '/mcp'`, 'the menu on /mcp', 5000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await activeRow())}`);
    }
    const mcpRow = await s.evalJs(`(() => {
      const r = document.querySelector('.chat-menu .chat-menu-row[data-active="true"]');
      const h = r.querySelector('.chat-menu-hint');
      const d = r.querySelector('.chat-menu-desc');
      return { hintCut: h.scrollWidth > h.clientWidth, desc: d.clientWidth, row: r.clientWidth, inside: r.lastElementChild.getBoundingClientRect().right <= r.getBoundingClientRect().right + 0.5, title: r.title, hint: r.dataset.hint, descText: d.textContent };
    })()`);
    expect(mcpRow.hintCut, `the long hint is cut with an ellipsis, got ${JSON.stringify(mcpRow)}`);
    expect(mcpRow.desc * 3 >= mcpRow.row, `the description keeps a third of the row, got ${JSON.stringify(mcpRow)}`);
    expect(mcpRow.inside, `the row's last child stays inside the row, got ${JSON.stringify(mcpRow)}`);
    expect(mcpRow.title === `${mcpRow.hint} · ${mcpRow.descText}`, `the row's tooltip reads hint · description, got ${JSON.stringify(mcpRow)}`);
    await s.key('Escape', 'Escape', 27);
    await setBoxText('');
    await s.waitFor(`!document.querySelector('.chat-menu')`, 'the menu gone', 3000);
    step(`fix 811 (j): /mcp's long hint is cut with an ellipsis, the description keeps a third of the row, and the row's tooltip reads hint · description (${JSON.stringify(mcpRow)})`);

    // M9 fix 957: the box is never squished under its two rows. A second
    // layout tab hides the first, the window reloads with the chat pane
    // behind, and the tab comes back; a measure taken while hidden wrote 0px.
    const firstTab = (await getTabs(s)).currentTabId;
    await s.evalJs("document.querySelector('.tab-add').click()");
    await s.waitFor(`document.querySelectorAll('.tab.tab-panes').length === 2 && !!${q(`.layout-tab[hidden] ${paneSel(boxPane)} .chat-box`)}`, 'the second layout tab in front, the first behind', 10000);
    const secondTab = (await getTabs(s)).currentTabId;
    await reload();
    await s.waitFor(`!!${q(`.layout-tab[hidden] ${paneSel(boxPane)} .chat-box`)}`, 'the chat face kept behind its tab after the reload', 15000);
    const boxGot = () => s.evalJs(`(() => { const b = ${q(boxSel)}; return { offsetHeight: b.offsetHeight, clientHeight: b.clientHeight, scrollHeight: b.scrollHeight, style: b.style.height, placeholder: b.placeholder }; })()`);
    // Fix 975: text set while the tab is hidden leaves the box's height
    // alone (the fit skips a box with no width), and the box grows to it
    // once the tab is back (fix 957's observer refits a box laid out again).
    const hiddenHeight = await s.evalJs(`${q(boxSel)}.style.height`);
    await setBoxText('line 1\nline 2\nline 3\nline 4');
    await sleep(300);
    expect((await s.evalJs(`${q(boxSel)}.style.height`)) === hiddenHeight, `fix 975: the hidden box's height left alone, ${JSON.stringify(hiddenHeight)} then ${JSON.stringify(await s.evalJs(`${q(boxSel)}.style.height`))}`);
    await s.evalJs(`${q(`.tab.tab-panes[data-tab-id=${JSON.stringify(firstTab)}]`)}.click()`);
    await s.waitFor(`!!${q(`.layout-tab:not([hidden]) ${paneSel(boxPane)} .chat-box`)}`, 'the first tab back in front', 10000);
    try {
      await s.waitFor(`(() => { const b = ${q(boxSel)}; return b.offsetHeight >= 86 && b.scrollHeight <= b.clientHeight; })()`, 'fix 975: the box at its four lines after its tab came back', 3000);
    } catch (err) {
      const got = await boxGot();
      throw new Error(`fix 975: the box did not grow to its four lines when its tab came back; the observer never fired (boxObserve, ChatView.tsx:329), got ${JSON.stringify(got)}`);
    }
    try {
      await s.waitFor(`(() => { const b = ${q(boxSel)}; return b.offsetHeight >= 50 && b.scrollHeight <= b.clientHeight; })()`, 'fix 957: the box at its two rows after its tab came back', 3000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await boxGot())}`);
    }
    await setBoxText('');
    try {
      await s.waitFor(`${q(boxSel)}.offsetHeight === 50`, 'fix 975: the box back at two rows once emptied', 3000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await boxGot())}`);
    }
    await s.evalJs(`${q(`.tab.tab-panes[data-tab-id=${JSON.stringify(secondTab)}] .tab-close`)}.click()`);
    await s.waitFor(`document.querySelectorAll('.tab.tab-panes').length === 1`, 'the second tab closed', 10000);
    step('fix 957: a chat box mounted in a hidden layout tab keeps its two rows when the tab comes back; fix 975: text set while hidden grows the box to four lines when the tab comes back');

    // M9 fix 1193: a right-click on a misspelt word lists its suggestions
    // and Add to dictionary above Cut, Copy and Paste, through main's
    // context-menu params; Add to dictionary is held to main.log under a
    // private home, since Electron writes the word to the OS dictionary.
    const spellPoint = () =>
      s.evalJs(`(() => { const b = ${q(boxSel)}; const r = b.getBoundingClientRect(); const cs = getComputedStyle(b); return { x: r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth) + 8, y: r.top + parseFloat(cs.paddingTop) + 9 }; })()`);
    const boxMenuLabels = () => s.evalJs(`[...document.querySelectorAll('.chat-box-menu .menu-item .menu-label')].map((e) => e.textContent)`);
    const caretAt = (n) => s.evalJs(`${q(boxSel)}.setSelectionRange(${n}, ${n})`);
    const boxRightClick = async () => {
      const at = await spellPoint();
      await s.rightClick(at.x, at.y);
      await s.waitFor(`!!document.querySelector('.chat-box-menu')`, 'fix 1193: the box menu opened', 3000);
      return boxMenuLabels();
    };
    const escBoxMenu = async () => {
      await s.key('Escape', 'Escape', 27);
      await s.waitFor(`!document.querySelector('.chat-box-menu')`, 'fix 1193: Escape closed the box menu', 3000);
    };
    // Fix 1210: Blink marks a typed word only when an insertion ends on the
    // word's boundary and the page has a moment before the next one, and
    // never a value set by the setter, so the text goes in as one insert per
    // word, each but the last ending on its space with a second after it,
    // as a person's keys put it in (back to back, recieve was missed three
    // runs of four); Windows' checker answers within the 2 s after.
    const typeSpelt = async (text, caret) => {
      await s.evalJs(`${q(boxSel)}.focus()`);
      await setBoxText('');
      const words = text.split(/(?<= )/);
      for (const [i, word] of words.entries()) {
        await s.type(word);
        if (i < words.length - 1) await sleep(1000);
      }
      await sleep(2000);
      await caretAt(caret);
    };
    const spellMenu = async (text, caret) => {
      let labels = await boxRightClick();
      if (!labels.includes('receive')) {
        console.log(`[verify] note: fix 1193: no suggestion on the first right-click (${JSON.stringify(labels)}); typed again`);
        await escBoxMenu();
        await typeSpelt(text, caret);
        labels = await boxRightClick();
      }
      return labels;
    };
    const mainLog1193 = path.join(emeraldHome, 'logs', 'main.log');
    await s.evalJs(`${q(boxSel)}.focus()`);
    await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'fix 1193: the box holds the keyboard', 3000);
    await typeSpelt('recieve then', 12);
    // Fix 1210 found why no harness window spellchecked at the batch of
    // fixes 1186 to 1201 (the words went in as one insert ending mid-word,
    // which Blink never marks; typeSpelt types them as a person's keys do),
    // so the spelling rows are an expect; the uncancelled contextmenu still
    // reaching main is read on the same right-click. Main's params read
    // spellcheckEnabled false on every right-click, marked word or not.
    const labels1193 = await spellMenu('recieve then', 12);
    expect(labels1193.includes('receive'), `fix 1193: the box menu offers receive for recieve, got ${JSON.stringify(labels1193)}`);
    {
      const addAt = labels1193.indexOf('Add to dictionary');
      expect(
        labels1193.indexOf('receive') < addAt && labels1193[addAt + 1] === 'Cut' && labels1193.slice(-3).join() === 'Cut,Copy,Paste',
        `fix 1193: the suggestions and Add to dictionary above Cut, Copy and Paste, got ${JSON.stringify(labels1193)}`,
      );
      await s.evalJs(`[...document.querySelectorAll('.chat-box-menu .menu-item')].find((b) => b.querySelector('.menu-label').textContent === 'receive').click()`);
      await s.waitFor(`${q(boxSel)}.value === 'receive then' && ${q(boxSel)}.selectionStart === 7`, 'fix 1193: the pick replaced the misspelt word, the caret after it', 3000);
      await typeSpelt('recieve then', 12);
      const labelsAdd = await spellMenu('recieve then', 12);
      expect(labelsAdd.includes('Add to dictionary'), `fix 1193: Add to dictionary on the second right-click, got ${JSON.stringify(labelsAdd)}`);
      await s.evalJs(`[...document.querySelectorAll('.chat-box-menu .menu-item')].find((b) => b.querySelector('.menu-label').textContent === 'Add to dictionary').click()`);
      await s.waitFor(`!document.querySelector('.chat-box-menu')`, 'fix 1193: the menu gone after Add to dictionary', 3000);
      {
        const until = Date.now() + 3000;
        const held = () => (fs.existsSync(mainLog1193) ? fs.readFileSync(mainLog1193, 'utf8') : '').split('\n').filter((l) => l.includes('dictionary word held under a private EMERALD_HOME: recieve')).length;
        while (Date.now() < until && held() === 0) await sleep(100);
        expect(held() === 1, `fix 1193: one held dictionary line for recieve in main.log, got ${held()}`);
      }
      // The word is taken once: the map entry went with Add to dictionary.
      expect((await s.evalJs(`window.emerald.spell.addWord('recieve')`)) === false, 'fix 1193: Add to dictionary takes a word once, the menu that showed it gone');
      expect((await s.evalJs(`${q(boxSel)}.value`)) === 'recieve then', 'fix 1193: Add to dictionary left the box text as it was');
    }
    expect((await s.evalJs(`document.activeElement === ${q(boxSel)}`)) === true, 'fix 1193: the box kept the keyboard through the right-click and its menu');
    {
      const lines = (fs.existsSync(mainLog1193) ? fs.readFileSync(mainLog1193, 'utf8') : '').split('\n');
      expect(!lines.some((l) => l.includes('dictionary word held under a private EMERALD_HOME: ') && !l.includes(': recieve')), 'fix 1193: no other dictionary word held');
    }
    await setBoxText('then');
    await caretAt(4);
    const plain1193 = await boxRightClick();
    expect(JSON.stringify(plain1193) === '["Cut","Copy","Paste"]', `fix 1193: a right-click on a word spelt right opens Cut, Copy and Paste alone, got ${JSON.stringify(plain1193)}`);
    await escBoxMenu();
    await setBoxText('');
    step('fix 1193: a right-click in the chat box reaches main and opens its menu with the box keeping the keyboard; where a misspelling is offered, its suggestions and Add to dictionary sit above Cut, Copy and Paste, a pick replaces the word and Add to dictionary is held under a private home');
  });

  await block('send', async () => {
    // M9 fixes 781 to 784: a shell playing Claude in a folder of its own,
    // in the first pane on the chat face, for the box's sends.
    const sendDir = path.join(emeraldHome, 'chat-781');
    fs.mkdirSync(sendDir, { recursive: true });
    const sendFixture = path.join(sendDir, 'fixture.jsonl');
    fs.writeFileSync(sendFixture, [userLine('send me', 0), asstLine([{ type: 'text', text: 'Ready to send.' }], 1)].join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: sendDir, cols: 120, rows: 30 });
    sendId = spawned.session.id;
    const lay = await getLayout(s);
    sendPane = leaves(lay)[0].id;
    await bindPane(sendPane, sendId);
    await s.waitFor(`!!${q(paneSel(sendPane) + ' .term-host')}`, 'the send stub in the first pane', 10000);
    const postSend = hookPoster(sendId, { simId: 'sim-chat-781', cwd: sendDir, transcript: sendFixture });
    await startStub(postSend, sendId, 'send me');
    await s.waitFor(`!!${q(paneSel(sendPane) + ' .pane-face-toggle')}`, 'the face button on the send stub', 10000);
    await toChat(sendPane);
    const SP = paneSel(sendPane);
    const boxSel = SP + ' .chat-box';
    await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(SP + ' .chat-reply')})].some((r) => r.textContent.trim() === 'Ready to send.')`, 'the send stub drawn', 10000);
    const typeInBox = async (text) => {
      await s.evalJs(`${q(boxSel)}.focus()`);
      await s.waitFor(`document.activeElement === ${q(boxSel)}`, 'the box holds the keyboard', 3000);
      await s.type(text);
    };
    const rowsNow = async () => (await screen(sendId)).rows.map((r) => r.trim());

    // Fix 781: two sends 200 ms apart. Typed with no chain, the second's
    // text landed inside the first's Enter pause and PowerShell ran one
    // line, `echo one781echo two781`.
    await typeInBox('echo one781');
    await s.key('Enter', 'Enter', 13);
    await sleep(200);
    await typeInBox('echo two781');
    await s.key('Enter', 'Enter', 13);
    const twoBy = Date.now() + 10000;
    let rows = await rowsNow();
    while (Date.now() < twoBy && !(rows.includes('one781') && rows.includes('two781'))) {
      await sleep(250);
      rows = await rowsNow();
    }
    expect(rows.includes('one781') && rows.includes('two781') && !rows.some((r) => r.includes('one781echo')), `two lines, one781 and two781, got ${JSON.stringify(rows.filter((r) => r !== '').slice(-8))}`);
    step('fix 781: two sends 200 ms apart from the box reach the session as two lines');
    // Their prompt lines, so fix 782's bubbles for them give way.
    fs.appendFileSync(sendFixture, [userLine('echo one781', 10), userLine('echo two781', 11)].join('\n') + '\n');
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(SP + ' .chat-prompt-pending')}).length === 0`, 'no pending bubble after the 781 lines', 5000);

    // Fix 782 (a): a send shows at once as Sending and gives way to its
    // prompt line with no frame holding both.
    const pendingOf = (text) => `[...document.querySelectorAll(${JSON.stringify(SP + ' .chat-prompt-pending')})].find((e) => e.querySelector('.chat-prompt-pending-text')?.textContent === ${JSON.stringify(text)})`;
    const promptsOf = (text) => `[...document.querySelectorAll(${JSON.stringify(SP + ' .chat-prompt')})].filter((e) => e.textContent === ${JSON.stringify(text)}).length`;
    await s.evalJs(`(() => {
      const col = ${q(SP + ' .chat-column')};
      window.__both782 = false;
      const check = () => { if (!!(${pendingOf('echo pend782')}) && ${promptsOf('echo pend782')} > 0) window.__both782 = true; };
      window.__obs782 = new MutationObserver(check);
      window.__obs782.observe(col, { subtree: true, childList: true, characterData: true });
    })()`);
    await typeInBox('echo pend782');
    await s.key('Enter', 'Enter', 13);
    const sentAt = Date.now();
    await s.waitFor(`${pendingOf('echo pend782')}?.dataset.pending === 'sending'`, 'the pend782 bubble marked sending', 1000);
    console.log(`[verify] fix 782: the bubble drew ${Date.now() - sentAt} ms after the Enter`);
    await sleep(2000);
    fs.appendFileSync(sendFixture, userLine('echo pend782', 30) + '\n');
    await s.waitFor(`!(${pendingOf('echo pend782')}) && ${promptsOf('echo pend782')} === 1`, 'the bubble gone and one pend782 prompt', 5000);
    const both = await s.evalJs(`(() => { window.__obs782.disconnect(); return window.__both782; })()`);
    expect(both !== true, 'no frame held the bubble and the prompt line together');
    step('fix 782 (a): a sent message shows at once as Sending and gives way to its prompt line with no double');

    // Fix 782 (b): no prompt line, so Not seen yet 15 s on; the next send
    // clears it.
    const markOf = (text) => s.evalJs(`(() => { const e = ${pendingOf(text)}; return e ? { state: e.dataset.pending, words: e.querySelector('.chat-prompt-pending-mark')?.textContent ?? null } : null; })()`);
    await typeInBox('echo unseen782');
    await s.key('Enter', 'Enter', 13);
    const unseenFrom = Date.now();
    await s.waitFor(`!!(${pendingOf('echo unseen782')})`, 'the unseen782 bubble', 2000);
    await sleep(Math.max(0, unseenFrom + 10000 - Date.now()));
    const atTen = await markOf('echo unseen782');
    expect(atTen?.state === 'sending', `still Sending at 10 s, got ${JSON.stringify(atTen)}`);
    await s.waitFor(`${pendingOf('echo unseen782')}?.dataset.pending === 'unseen'`, 'the unseen782 bubble marked unseen', 12000);
    const unseen = await markOf('echo unseen782');
    expect(unseen?.words === 'Not seen yet', `the mark reads Not seen yet, got ${JSON.stringify(unseen)}`);
    console.log(`[verify] fix 782: Not seen yet ${Date.now() - unseenFrom} ms after the send`);
    await typeInBox('echo next782');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`!(${pendingOf('echo unseen782')})`, 'the unseen782 bubble gone on the next send', 1000);
    step('fix 782 (b): a message with no prompt line reads Not seen yet after 15 s, and the next send clears it');
    fs.appendFileSync(sendFixture, userLine('echo next782', 40) + '\n');
    await s.waitFor(`!(${pendingOf('echo next782')})`, 'the next782 bubble gone with its line', 5000);

    // M9 fix 921: a `!` send draws a pending bubble marked Running, since
    // Claude Code writes the run's input line only when it ends; it gives
    // way to the bash block. The stub's PowerShell answers `!echo` with an
    // error, which nothing reads.
    await typeInBox('!echo pend921');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`${pendingOf('!echo pend921')}?.dataset.pending === 'sending'`, 'the pend921 bubble marked sending', 2000);
    const running921 = await markOf('!echo pend921');
    expect(running921?.words === 'Running', `fix 921: a ! send reads Running, got ${JSON.stringify(running921)}`);
    fs.appendFileSync(sendFixture, [userLine('<bash-input>echo pend921</bash-input>', 50), userLine('<bash-stdout>pend921</bash-stdout><bash-stderr></bash-stderr>', 52, { turnOrigin: 'human' })].join('\n') + '\n');
    await s.waitFor(
      `!(${pendingOf('!echo pend921')}) && [...document.querySelectorAll(${JSON.stringify(SP + ' .chat-bash-command')})].filter((e) => e.textContent === 'echo pend921').length === 1`,
      'the pend921 bubble gone and its bash block drawn',
      5000,
    );
    step('fix 921: a ! send shows a pending bubble marked Running until its bash block lands');

    // M9 fix 980: a message Claude Code writes wrapped in <pasted_content>
    // tags, on its prompt line and on its enqueue, gives way to its bubble
    // and draws unwrapped (the fix of 84d96968); one under a wrapper the
    // view does not know keeps its bubble and is named in the console.
    const shellDone980 = async (word) => {
      const by = Date.now() + 8000;
      while (Date.now() < by && !(await rowsNow()).includes(word)) await sleep(200);
      await waitRecord(sendId, (r) => r.command == null || r.command.state !== 'running', `the stub back at its prompt after echo ${word}`, 5000);
    };
    const pendingList980 = q(SP + ' .chat-pending-list');
    await typeInBox('echo pasted980');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`${pendingOf('echo pasted980')}?.dataset.pending === 'sending'`, 'the pasted980 bubble marked sending', 2000);
    fs.appendFileSync(sendFixture, userLine('<pasted_content id="t1">echo pasted980</pasted_content id="t1">', 60) + '\n');
    await s.waitFor(`!(${pendingOf('echo pasted980')}) && ${promptsOf('echo pasted980')} === 1 && !${pendingList980}`, 'the pasted980 bubble gone and one unwrapped prompt', 5000);
    expect((await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(SP + ' .chat-prompt')})].some((e) => e.textContent.includes('pasted_content'))`)) === false, 'fix 980: no prompt bubble shows the tags');
    await shellDone980('pasted980');
    await postSend({ hook_event_name: 'UserPromptSubmit', prompt: 'echo pasted980' });
    await waitRecord(sendId, (r) => r.state === 'working', 'the send stub working', 5000);
    await typeInBox('echo queued980');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`${pendingOf('echo queued980')}?.dataset.pending === 'sending'`, 'the queued980 bubble marked sending', 2000);
    fs.appendFileSync(sendFixture, line({ type: 'queue-operation', operation: 'enqueue', content: '<pasted_content id="t2">echo queued980</pasted_content id="t2">', timestamp: at(61) }) + '\n');
    await s.waitFor(`!(${pendingOf('echo queued980')}) && !${pendingList980} && [...document.querySelectorAll(${JSON.stringify(SP + ' .chat-queued .chat-queued-text')})].map((e) => e.textContent).join('|') === 'echo queued980'`, 'the queued980 card unwrapped and no pending bubble', 5000);
    step('fix 980 (a): a message written wrapped in <pasted_content> tags, as a prompt line and as a queued card, takes its Sending bubble\'s place and draws without the tags');
    const mark980 = s.consoleLog.length;
    const warn980 = '[emerald] chat: a message landed while a sent one waits and matched no pending key: "<later_wrap>echo stray980</later_wrap>"';
    await typeInBox('echo stray980');
    await s.key('Enter', 'Enter', 13);
    await s.waitFor(`${pendingOf('echo stray980')}?.dataset.pending === 'sending'`, 'the stray980 bubble marked sending', 2000);
    fs.appendFileSync(sendFixture, line({ type: 'queue-operation', operation: 'enqueue', content: '<later_wrap>echo stray980</later_wrap>', timestamp: at(62) }) + '\n');
    const warnBy980 = Date.now() + 5000;
    while (Date.now() < warnBy980 && !s.consoleLog.slice(mark980).some((l) => l.includes(warn980))) await sleep(100);
    expect(s.consoleLog.slice(mark980).some((l) => l.includes(warn980)), `fix 980: the unknown wrapper named in the console, got ${JSON.stringify(s.consoleLog.slice(mark980))}`);
    expect((await markOf('echo stray980'))?.state === 'sending', 'fix 980: the unknown wrapper leaves its bubble at Sending');
    fs.appendFileSync(sendFixture, [line({ type: 'queue-operation', operation: 'dequeue', timestamp: at(63) }), line({ type: 'queue-operation', operation: 'dequeue', timestamp: at(63) }), userLine('echo queued980', 63), userLine('echo stray980', 64)].join('\n') + '\n');
    await s.waitFor(`!${pendingList980} && !${q(SP + ' .chat-queued')}`, 'no pending bubble and no queued card after the 980 lines', 5000);
    await shellDone980('stray980');
    await postSend({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(sendId, (r) => r.state !== 'working', 'the send stub idle after 980', 5000);
    step('fix 980 (b): a message under a wrapper the view does not know keeps its Sending bubble and is named in the console, its first 40 characters');

    // Fix 782 (c): the second of two quick sends waits behind the first's
    // Enter pause (fix 781's chain), finds the stub asking, and is refused:
    // its bubble keeps the refusal and its text goes back in the box.
    await typeInBox('echo first782');
    await s.key('Enter', 'Enter', 13);
    await sleep(200);
    await typeInBox('echo second782');
    await s.key('Enter', 'Enter', 13);
    await postSend({ hook_event_name: 'UserPromptSubmit', prompt: 'echo first782' });
    await postSend({ hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'x' } });
    try {
      await s.waitFor(`${pendingOf('echo second782')}?.dataset.pending === 'refused' && ${q(boxSel)}.value === 'echo second782'`, 'the second782 bubble refused and its text back in the box', 5000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify({ mark: await markOf('echo second782'), box: await s.evalJs(`${q(boxSel)}.value`), state: (await record(sendId))?.state })}`);
    }
    const refused = await markOf('echo second782');
    expect(refused?.words === 'Answer what it is waiting on first', `the refusal's words on the bubble, got ${JSON.stringify(refused)}`);
    // The Stop waits for the stub's `echo first782` to end: a hook that
    // lands while a shell's command runs makes the prompt's return read as
    // Claude leaving the shell (fix 360's rule), which drops the stub's
    // Claude mark and its chat face (seen once under the merged tree).
    try {
      const firstBy = Date.now() + 8000;
      while (Date.now() < firstBy && !(await rowsNow()).includes('first782')) await sleep(200);
      await waitRecord(sendId, (r) => r.command == null || r.command.state !== 'running', 'the stub back at its prompt after echo first782', 5000);
    } catch (err) {
      throw new Error(`${err.message}: rows ${JSON.stringify((await rowsNow()).filter((r) => r !== '').slice(-4))}`);
    }
    await postSend({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(sendId, (r) => r.state !== 'needs-input', 'the send stub past its ask', 5000);
    step('fix 782 (c): a send refused behind an ask keeps its bubble with the refusal and puts its text back in the box');
    // The box empty again, so no later flip carries the refused text.
    await s.evalJs(`(() => { const b = ${q(boxSel)}; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(b, ''); b.dispatchEvent(new Event('input', { bubbles: true })); })()`);

    // Fix 783 (a): a chip by the view's own image event (nothing pasted
    // into the shell; attachPng exists only under the image block, so its
    // thumbnail may be broken, which no read here looks at). The × stays
    // disabled for the settle time after the turn ends.
    const chipSel = SP + ' .chat-image-chip';
    const xSel = SP + ' .chat-image-chips-clear';
    // The view waits for a marker before it chips an image event while it
    // reads the session as asking, and the window's store can trail the daemon's record after 782 (c)'s
    // Stop, so the box enabled again is the view's own word that it is not.
    await s.waitFor(`${q(boxSel)}?.disabled === false`, 'the box enabled after the ask', 5000);
    // What the pane did from here, for a miss: the chips row and the box
    // coming and going, with the time.
    await s.evalJs(`(() => {
      const p = ${q(SP)};
      const t0 = Date.now();
      window.__log783 = [];
      let last = '';
      window.__obs783a = new MutationObserver(() => {
        const box = p.querySelector('.chat-box');
        const now = (p.dataset.face ?? 'terminal') + ' chips ' + p.querySelectorAll('.chat-image-chip').length + ' x ' + !!p.querySelector('.chat-image-chips-clear') + ' box ' + (box === null ? 'none' : box === window.__box783a ? 'same' : 'new');
        window.__box783a = box;
        if (now !== last) window.__log783.push((Date.now() - t0) + ' ms ' + now);
        last = now;
      });
      window.__box783a = p.querySelector('.chat-box');
      window.__obs783a.observe(p, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-face'] });
      return true;
    })()`);
    const log783 = async () => {
      const r = await record(sendId);
      return { pane: await s.evalJs(`window.__log783 ?? null`), bound: r?.claudeSessionId ?? null, lastEventAt: r?.lastEventAt ?? null, command: r?.command ?? null };
    };
    await s.evalJs(`window.dispatchEvent(new CustomEvent('emerald:chat-image', { detail: { paneId: ${JSON.stringify(sendPane)}, path: ${JSON.stringify(attachPng)} } }))`);
    try {
      await s.waitFor(`document.querySelectorAll(${JSON.stringify(chipSel)}).length === 1`, 'one chip on the send stub', 5000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await log783())}, state ${(await record(sendId))?.state}`);
    }
    await postSend({ hook_event_name: 'UserPromptSubmit', prompt: 'chip turn' });
    await waitRecord(sendId, (r) => r.state === 'working', 'the send stub working', 5000);
    try {
      await s.waitFor(`${q(xSel)}?.disabled === true`, 'the × disabled while working', 3000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await log783())}, state ${(await record(sendId))?.state}`);
    }
    await postSend({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(sendId, (r) => r.state !== 'working', 'the send stub past its turn', 5000);
    const leftAt = Date.now();
    const stillDisabled = await s.evalJs(`${q(xSel)}?.disabled ?? null`);
    const readIn = Date.now() - leftAt;
    if (stillDisabled === null) {
      await sleep(500);
      throw new Error(`no × after the Stop: ${JSON.stringify(await log783())}, state ${(await record(sendId))?.state}`);
    }
    try {
      await s.waitFor(`${q(xSel)}?.disabled === false`, 'the × enabled after the settle time', 3000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await log783())}, state ${(await record(sendId))?.state}, rows ${JSON.stringify((await rowsNow()).filter((r) => r !== '').slice(-4))}`);
    }
    const settled = Date.now() - leftAt;
    console.log(`[verify] fix 783: the × enabled ${settled} ms after the record left working (disabled read ${readIn} ms after: ${stillDisabled})`);
    expect(stillDisabled === true, `the × disabled within 300 ms of the turn's end, got ${stillDisabled} at ${readIn} ms`);
    expect(settled >= 1300, `the × waited the settle time, enabled after ${settled} ms`);
    step('fix 783 (a): the × stays disabled for the settle time after the turn ends');

    // Fix 783 (b): a click shows the busy look while it reads; the stub's
    // prompt holds no marker, so the chips go with no Ctrl+C.
    await s.evalJs(`(() => {
      const x = ${q(xSel)};
      window.__busy783 = [];
      window.__obs783 = new MutationObserver(() => window.__busy783.push({ busy: x.dataset.busy ?? null, title: x.title }));
      window.__obs783.observe(x, { attributes: true });
    })()`);
    await s.evalJs(`${q(xSel)}.click()`);
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(chipSel)}).length === 0`, 'no chip after the ×', 5000);
    const seen783 = await s.evalJs(`(() => { window.__obs783.disconnect(); return { marks: window.__busy783, x: !!${q(xSel)} }; })()`);
    expect(seen783.marks.some((m) => m.busy === 'true' && m.title === 'Waiting for Claude Code'), `the × carried data-busy and Waiting for Claude Code, got ${JSON.stringify(seen783.marks)}`);
    expect(seen783.x === false, 'the × gone with the chips row');
    step('fix 783 (b): the × carries data-busy and Waiting for Claude Code while it reads, until the chips go');

    // Fix 784 (a): text typed on the terminal face moves into the box on
    // the flip to chat. The stub's PowerShell is given a `❯ ` prompt and
    // no grey history prediction, so its input row reads as Claude Code's.
    const face = () => s.evalJs(`${q(SP)}.dataset.face ?? null`);
    const flip = async (want) => {
      await s.evalJs(`${q(SP + ' .pane-face-toggle')}.click()`);
      await s.waitFor(`(${q(SP)}.dataset.face ?? null) === ${JSON.stringify(want)}`, `the send stub on the ${want ?? 'terminal'} face`, 5000);
    };
    const lastRows = async () => (await rowsNow()).filter((r) => r !== '').slice(-6);
    const promptText = async () => {
      const r = (await screen(sendId)).rows;
      for (let i = r.length - 1; i >= 0; i--) if (r[i].trimStart().startsWith('❯')) return r[i].trimStart().slice(1).trim();
      return null;
    };
    if ((await face()) === 'chat') await flip(null);
    await typeRaw(sendId, "try { Set-PSReadLineOption -PredictionSource None } catch {}; function prompt { [string][char]0x276F + ' ' }\r");
    try {
      const promptBy = Date.now() + 10000;
      while (Date.now() < promptBy && (await lastRows()).at(-1) !== '❯') await sleep(200);
      expect((await lastRows()).at(-1) === '❯', 'the stub shows a bare ❯ prompt');
    } catch (err) {
      throw new Error(`${err.message}: the last rows ${JSON.stringify(await lastRows())} (the stub shell's code page is the suspect, not the fix)`);
    }
    await typeRaw(sendId, 'hello from the cli');
    const typedBy = Date.now() + 5000;
    while (Date.now() < typedBy && (await promptText()) !== 'hello from the cli') await sleep(200);
    expect((await promptText()) === 'hello from the cli', `the stub's input holds the text, got ${JSON.stringify(await lastRows())}`);
    // Fix 1002: the carry's harness console lines, counted since a mark.
    const carryLines = (mark, what) => s.consoleLog.slice(mark).filter((l) => l.includes(`[emerald] chat carry ${what} `));
    const mark1002 = s.consoleLog.length;
    await flip('chat');
    try {
      await s.waitFor(`${q(boxSel)}.value === 'hello from the cli'`, 'the box holds the terminal input', 4000);
    } catch (err) {
      throw new Error(`${err.message}: box ${JSON.stringify(await s.evalJs(`${q(boxSel)}.value`))}, hint ${JSON.stringify(await s.evalJs(`${q(SP + ' .chat-hint')}?.textContent ?? null`))}, rows ${JSON.stringify(await lastRows())}`);
    }
    const emptyBy = Date.now() + 3000;
    while (Date.now() < emptyBy && (await promptText()) !== '') await sleep(200);
    expect((await promptText()) === '', `the stub's input emptied, got ${JSON.stringify(await lastRows())}`);
    step('fix 784 (a): text typed in the terminal face moves into the chat box and leaves Claude\'s input');
    await sleep(1000);
    const carries1002 = { start: carryLines(mark1002, 'start'), moved: carryLines(mark1002, 'moved') };
    expect(carries1002.start.length === 1 && carries1002.moved.length === 1, `one carry started and moved on the flip, got ${JSON.stringify(s.consoleLog.slice(mark1002).filter((l) => l.includes('[emerald] chat carry')))}`);
    step('fix 1002 (a): the flip to chat carries the input once, one start and one moved line');

    // Fix 784 (b): the box's text goes back into the input on the flip to
    // the terminal, with no Enter.
    await s.evalJs(`(() => { const b = ${q(boxSel)}; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(b, 'back to the cli'); b.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await flip(null);
    const backBy = Date.now() + 3000;
    while (Date.now() < backBy && (await promptText()) !== 'back to the cli') await sleep(200);
    expect((await promptText()) === 'back to the cli', `the input holds the box's text, got ${JSON.stringify(await lastRows())}`);
    await sleep(1000);
    const after = await lastRows();
    expect(after.at(-1) === '❯ back to the cli', `no Enter: the input row is still the last, got ${JSON.stringify(after)}`);
    // PSReadLine's Escape clears the line. Fix 1002: the flip back waits
    // for the input to read empty, so its mount finds nothing to carry (a
    // flip at once read `back to the cli` and carried it, the trace found).
    await typeRaw(sendId, '\x1b');
    const clearBy = Date.now() + 3000;
    while (Date.now() < clearBy && (await promptText()) !== '') await sleep(200);
    expect((await promptText()) === '', `the Escape cleared the input, got ${JSON.stringify(await lastRows())}`);
    const markBack1002 = s.consoleLog.length;
    await flip('chat');
    step('fix 784 (b): the box\'s text goes back into Claude\'s input with no Enter on the flip to the terminal');
    await sleep(1000);
    expect(carryLines(markBack1002, 'start').length === 0, `no carry on the flip back over an empty input, got ${JSON.stringify(s.consoleLog.slice(markBack1002).filter((l) => l.includes('[emerald] chat carry')))}`);
    step('fix 1002 (b): the flip back to chat over an empty input starts no carry');

    // Fix 1002 (c), fix 1060: a flip to chat, to the terminal and back to
    // chat inside the carry's few hundred ms; the first view's carry ends
    // after the second mounted, and its parked text must reach the second.
    await flip(null);
    await typeRaw(sendId, 'carry1060 words');
    const in1060 = Date.now() + 5000;
    while (Date.now() < in1060 && (await promptText()) !== 'carry1060 words') await sleep(200);
    expect((await promptText()) === 'carry1060 words', `the stub input holds the text, got ${JSON.stringify(await lastRows())}`);
    const mark1060 = s.consoleLog.length;
    const run1060 = await s.evalJs(`(async () => {
      const seen = [];
      const was = console.log;
      console.log = (...a) => { const l = a.join(' '); if (l.includes('[emerald] chat carry')) seen.push({ l, t: performance.now() }); return was.apply(console, a); };
      const pane = ${q(SP)};
      const toggle = () => pane.querySelector('.pane-face-toggle').click();
      const until = async (f) => { const by = performance.now() + 3000; while (performance.now() < by && !f()) await new Promise((r) => setTimeout(r, 5)); return f(); };
      try {
        toggle();
        await until(() => pane.dataset.face === 'chat');
        await until(() => seen.some((x) => x.l.includes('chat carry start')));
        toggle();
        await until(() => (pane.dataset.face ?? null) === null);
        toggle();
        await until(() => pane.dataset.face === 'chat');
        return { seen, second: performance.now() };
      } finally {
        console.log = was;
      }
    })()`);
    const started1060 = run1060?.seen?.find((x) => x.l.includes('chat carry start'));
    const moved1060 = run1060?.seen?.find((x) => x.l.includes('chat carry moved'));
    if (started1060 === undefined) throw new Error(`fix 1002 (c): no carry start line, got ${JSON.stringify(run1060)}`);
    if (moved1060 !== undefined && moved1060.t < run1060.second) throw new Error(`fix 1002 (c): the carry ended before the flip back (start to second chat ${Math.round(run1060.second - started1060.t)} ms); the fixture missed its window, not a regression`);
    try {
      await s.waitFor(`${q(boxSel)}.value === 'carry1060 words'`, 'the parked text in the second view\'s box', 4000);
    } catch (err) {
      throw new Error(`${err.message}: box ${JSON.stringify(await s.evalJs(`${q(boxSel)}.value`))}, hint ${JSON.stringify(await s.evalJs(`${q(SP + ' .chat-hint')}?.textContent ?? null`))}, rows ${JSON.stringify(await lastRows())}`);
    }
    expect(carryLines(mark1060, 'start').length === 1 && carryLines(mark1060, 'moved').length === 1, `one carry started and moved, got ${JSON.stringify(s.consoleLog.slice(mark1060).filter((l) => l.includes('[emerald] chat carry')))}`);
    const empty1060 = Date.now() + 3000;
    while (Date.now() < empty1060 && (await promptText()) !== '') await sleep(200);
    expect((await promptText()) === '', `the stub's input emptied, got ${JSON.stringify(await lastRows())}`);
    await s.evalJs(`(() => { const b = ${q(boxSel)}; const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; set.call(b, ''); b.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    step('fix 1002 (c): a flip to the terminal and back while the carry runs still lands the text in the box');

    // Fix 972: a pick, or a `/` command sent from the box, reads Claude's
    // input first. A draft there moves into the box before the command
    // types, and an input past one row refuses with nothing typed.
    await postSend({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' } });
    const chip972 = SP + ' .chat-chip[data-chip="model"]';
    const menu972 = '.menu.chat-model-menu';
    await s.waitFor(`!!${q(chip972)}`, 'the model chip on the send stub', 5000);
    const pick972 = async (level) => {
      await s.evalJs(`${q(chip972)}.click()`);
      await s.waitFor(`!!document.querySelector(${JSON.stringify(menu972)})`, 'the model menu', 3000);
      await s.evalJs(`${q(menu972 + ` [data-segments="Effort"] .menu-segment[data-value="${level}"]`)}.click()`);
      await s.waitFor(`!document.querySelector(${JSON.stringify(menu972)})`, `the menu gone after ${level}`, 3000);
    };
    const boxValue = () => s.evalJs(`${q(boxSel)}?.value ?? null`);
    const waitPrompt = async (want, ms) => {
      const by = Date.now() + ms;
      while (Date.now() < by && !want(await promptText())) await sleep(200);
      expect(want(await promptText()), `the stub's input, got ${JSON.stringify(await lastRows())}`);
    };
    const waitRow972 = async (row, ms) => {
      const by = Date.now() + ms;
      while (Date.now() < by && !(await rowsNow()).includes(row)) await sleep(200);
      expect((await rowsNow()).includes(row), `a row ${JSON.stringify(row)}, got ${JSON.stringify(await lastRows())}`);
    };
    // The PowerShell error for `/effort` ends a command at the prompt,
    // which can read as Claude leaving; a Stop binds the stub again.
    const back972 = async () => {
      const by = Date.now() + 1500;
      while (Date.now() < by && (await face()) === 'chat') await sleep(150);
      if ((await face()) === 'chat') return;
      await postSend({ hook_event_name: 'Stop', stop_hook_active: false });
      await sleep(300);
      await toChat(sendPane);
      if ((await promptText()) !== '') {
        console.log(`[verify] note: fix 972: the draft went back to the input on the rebind`);
        await typeRaw(sendId, '\x1b');
        await waitPrompt((t) => t === '', 3000);
      }
    };
    // Through a character and back, so the box's change clears any hint an
    // earlier step left (a value set to what it holds fires no change).
    const emptyBox = () => s.evalJs(`(() => { const b = ${q(boxSel)}; const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set; for (const v of ['x', '']) { set.call(b, v); b.dispatchEvent(new Event('input', { bubbles: true })); } })()`);
    const why972 = async () => `box ${JSON.stringify(await boxValue())}, hint ${JSON.stringify(await s.evalJs(`${q(SP + ' .chat-hint')}?.textContent ?? null`))}, state ${(await record(sendId))?.state}, face ${await face()}, rows ${JSON.stringify(await lastRows())}, console ${JSON.stringify(s.consoleLog.filter((l) => l.includes('[emerald]')).slice(-4))}`;
    await emptyBox();
    if ((await promptText()) !== '') {
      await typeRaw(sendId, '\x1b');
      await waitPrompt((t) => t === '', 3000);
    }
    // (a) An effort pick over a draft.
    await typeRaw(sendId, 'draft972 words');
    await waitPrompt((t) => t === 'draft972 words', 5000);
    await pick972('low');
    try {
      await s.waitFor(`${q(boxSel)}.value === 'draft972 words'`, 'the draft in the box', 4000);
    } catch (err) {
      throw new Error(`${err.message}: ${await why972()}`);
    }
    await waitRow972('❯ /effort low', 5000);
    expect(!(await rowsNow()).some((r) => r.includes('draft972 words/effort')), `the draft and the command not on one row, got ${JSON.stringify(await lastRows())}`);
    await back972();
    await emptyBox();
    // (b) A /effort sent from the box over a draft.
    await typeRaw(sendId, 'draft972b');
    await waitPrompt((t) => t === 'draft972b', 5000);
    await typeInBox('/effort high');
    await s.key('Enter', 'Enter', 13);
    try {
      await s.waitFor(`${q(boxSel)}.value === 'draft972b'`, 'the second draft in the box', 4000);
    } catch (err) {
      throw new Error(`${err.message}: box ${JSON.stringify(await boxValue())}, rows ${JSON.stringify(await lastRows())}`);
    }
    await waitRow972('❯ /effort high', 5000);
    expect(!(await rowsNow()).some((r) => r.includes('draft972b/effort')), `the draft and the command not on one row, got ${JSON.stringify(await lastRows())}`);
    await back972();
    await emptyBox();
    // (c) An input past one row: refused, nothing typed.
    await typeRaw(sendId, 'wrap972 ' + 'y'.repeat(125));
    await waitPrompt((t) => t !== null && t.startsWith('wrap972'), 3000);
    await pick972('medium');
    await s.waitFor(`${q(SP + ' .chat-hint')}?.textContent === ${JSON.stringify("Claude Code's input holds text; send or clear it in the terminal first")}`, 'the pick refused on the hint line', 4000);
    await sleep(1500);
    expect(((await promptText()) ?? '').startsWith('wrap972'), `the wrapped input left alone, got ${JSON.stringify(await lastRows())}`);
    expect(!(await rowsNow()).some((r) => r.includes('/effort medium')), `no /effort medium typed, got ${JSON.stringify(await lastRows())}`);
    await typeRaw(sendId, '\x1b');
    await waitPrompt((t) => t === '', 3000);
    await emptyBox();
    step('fix 972: an effort pick moves Claude\'s input into the box before it types, a /effort sent from the box does the same, and an input past one row refuses the pick and types nothing');

    // Fix 1059: auto mode's "Teach auto mode" notice, drawn under the
    // prompt box, holds the keys; a pick is refused in its own words and
    // types nothing. The rows are the notice's shape in the stub.
    {
      const notice = 'Teach auto mode about your environment?';
      const words = `Claude Code is asking '${notice}'; answer it in the terminal first`;
      await typeRaw(sendId, `$r = [string][char]0x2500 * 40; $p = [string][char]0x276F; Clear-Host; Write-Host 'done'; Write-Host $r; Write-Host $p; Write-Host $r; Write-Host '  auto mode on (shift+tab to cycle)'; Write-Host $r; Write-Host '  ${notice}'; Write-Host '  Auto mode works better when it knows your environment. Takes about a minute.'; Write-Host "  $p 1. Yes"; Write-Host '    2. Not now'; Write-Host "    3. Don't show again"; Write-Host '  Enter to confirm'; function prompt { ' ' }\r`);
      const by = Date.now() + 5000;
      while (Date.now() < by && !((await rowsNow()).includes(notice) && (await rowsNow()).includes('❯ 1. Yes'))) await sleep(200);
      expect((await rowsNow()).includes(notice), `the notice drawn, got ${JSON.stringify(await lastRows())}`);
      await pick972('low');
      try {
        await s.waitFor(`${q(SP + ' .chat-hint')}?.textContent === ${JSON.stringify(words)}`, 'the pick refused in the notice\'s words', 4000);
      } catch (err) {
        throw new Error(`${err.message}: ${await why972()}`);
      }
      await sleep(1500);
      expect(!(await rowsNow()).some((r) => r.includes('/effort low')), `no /effort low typed, got ${JSON.stringify(await lastRows())}`);
      await typeRaw(sendId, "Clear-Host; function prompt { [string][char]0x276F + ' ' }\r");
      const back = Date.now() + 5000;
      while (Date.now() < back && (await lastRows()).at(-1) !== '❯') await sleep(200);
      await emptyBox();
    }
    step('fix 1059: a pick under auto mode\'s Teach auto mode notice is refused in the notice\'s words and types nothing');

    // Fix 1003: a pick made at once after the flip to chat finds the
    // mount's carry running, waits for it to move the draft into the box,
    // then types the command alone.
    await flip(null);
    await typeRaw(sendId, 'draft1003 words');
    await waitPrompt((t) => t === 'draft1003 words', 5000);
    const mark1003 = s.consoleLog.length;
    await flip('chat');
    await pick972('max');
    try {
      await s.waitFor(`${q(boxSel)}.value === 'draft1003 words'`, 'the draft in the box', 6000);
    } catch (err) {
      throw new Error(`${err.message}: ${await why972()}`);
    }
    try {
      await waitRow972('❯ /effort max', 8000);
    } catch (err) {
      throw new Error(`${err.message}: ${await why972()}`);
    }
    expect(!(await rowsNow()).some((r) => r.includes('draft1003 words/effort')), `the draft and the command not on one row, got ${JSON.stringify(await lastRows())}`);
    const lines1003 = s.consoleLog.slice(mark1003).filter((l) => l.includes('[emerald] chat carry'));
    expect(carryLines(mark1003, 'start').length === 1 && carryLines(mark1003, 'moved').length === 1, `one carry started and moved, got ${JSON.stringify(lines1003)}`);
    const hint1003 = await s.evalJs(`${q(SP + ' .chat-hint')}?.textContent ?? ''`);
    expect(hint1003 === '', `no hint after the pick, got ${JSON.stringify(hint1003)}`);
    await back972();
    await emptyBox();
    step('fix 1003: an effort pick made while the flip back to chat moves Claude\'s input into the box waits for the move, then types /effort max alone');
  });

  await block('chips', async () => {
    // M9 fixes 785 and 786: a shell playing Claude whose transcript holds a
    // prompt and a reply alone, so the view chip is absent; Ctrl+O cycles
    // the mode with the chip hidden, and a thinking step brings the chip.
    const lay = await getLayout(s);
    const chipsPane = leaves(lay)[0].id;
    const before = leaves(lay)[0].sessionId;
    const chipsDir = path.join(emeraldHome, 'chat-785');
    fs.mkdirSync(chipsDir, { recursive: true });
    const chipsFixture = path.join(chipsDir, 'fixture.jsonl');
    fs.writeFileSync(chipsFixture, [userLine('say hello', 0), asstLine([{ type: 'text', text: 'Hello.' }], 1)].join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: chipsDir, cols: 120, rows: 30 });
    chipsId = spawned.session.id;
    await bindPane(chipsPane, chipsId);
    await s.waitFor(`!!${q(paneSel(chipsPane) + ' .term-host')}`, 'the chips stub in the first pane', 10000);
    const postChips = hookPoster(chipsId, { simId: 'sim-chat-785', cwd: chipsDir, transcript: chipsFixture });
    await startStub(postChips, chipsId, 'say hello');
    await s.waitFor(`!!${q(paneSel(chipsPane) + ' .pane-face-toggle')}`, 'the face button on the chips stub', 10000);
    await toChat(chipsPane);
    await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(paneSel(chipsPane) + ' .chat-reply')})].some((r) => r.textContent.trim() === 'Hello.')`, 'the reply drawn', 5000);
    await sleep(1000);
    expect((await s.evalJs(`!!${q(viewChip(chipsPane))}`)) === false, 'fix 785: no view chip on a transcript of a prompt and a reply');
    expect(['Normal', 'Thinking', 'Verbose'].includes(await viewWord(chipsPane)), `the view root names a mode, got ${JSON.stringify(await viewWord(chipsPane))}`);
    for (let i = 0; i < 3 && (await viewWord(chipsPane)) !== 'Thinking'; i++) {
      await s.evalJs(`${q(paneSel(chipsPane) + ' .chat-box')}.focus()`);
      await s.key('o', 'KeyO', 79, CTRL);
      await sleep(150);
    }
    await waitView(chipsPane, 'Thinking');
    expect((await s.evalJs(`!!${q(viewChip(chipsPane))}`)) === false, 'Ctrl+O cycles the mode with the chip hidden');
    // M9 fix 797: an update line is a reply in every mode, so it brings no chip.
    fs.appendFileSync(chipsFixture, asstLine([{ type: 'thinking', thinking: 'Found the reply. Now checking the chip.\n\n', signature: 'x' }], 1.5, { thinkingDisplay: 'updates', thinkingDurationMs: 9 }) + '\n');
    await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(paneSel(chipsPane) + ' .chat-reply[data-kind="update"]')})].some((r) => r.textContent.trim() === 'Found the reply. Now checking the chip.')`, 'the update line drawn as a reply', 5000);
    await sleep(300);
    expect((await s.evalJs(`!!${q(viewChip(chipsPane))}`)) === false, 'fix 797: an update line is a reply, so no view chip comes with it');
    fs.appendFileSync(chipsFixture, asstLine([{ type: 'thinking', thinking: '', signature: 'x' }], 2, { thinkingDurationMs: 2000 }) + '\n');
    await s.waitFor(`${q(viewChip(chipsPane) + ' .chat-chip-word')}?.textContent === 'Thinking'`, 'the view chip, reading the mode picked while it was hidden', 5000);
    await pickView(chipsPane, 'Normal');
    step('fix 785: the view chip is absent on a prompt and a reply, Ctrl+O still cycles the mode, and a thinking step brings the chip reading the mode picked while it was hidden; an update line (fix 797) brings none');

    // M9 fix 786: a model the list does not name is the menu's first row,
    // ticked and not pickable; a listed one ticks its own row.
    const modelChip = paneSel(chipsPane) + ' .chat-chip[data-chip="model"]';
    const chipsMenu = '.menu.chat-model-menu';
    const modelRows = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(chipsMenu + ' .menu-item')})].map((b) => ({ label: b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') ?? '', checked: b.dataset.checked ?? null, line: b.querySelector('.menu-line')?.textContent ?? null, disabled: b.disabled === true }))`);
    const openModel = async () => {
      await s.evalJs(`${q(modelChip)}.click()`);
      await s.waitFor(`!!${q(chipsMenu)}`, 'the model menu', 3000);
    };
    const closeModel = async () => {
      await s.key('Escape', 'Escape', 27);
      await s.waitFor(`!${q(chipsMenu)}`, 'the model menu gone', 2000);
    };
    const ticks = (rows) => rows.filter((r) => r.checked === 'true').map((r) => r.label);
    const listed = ['Default', 'Opus 5.6', 'Sonnet 5.6', 'Haiku 5.5', 'Fable 5.2', 'Opus Plan'];
    await postChips({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-9-9', display_name: 'Opus 9.9' } });
    await s.waitFor(`${q(modelChip + ' .chat-chip-word')}?.textContent === 'Opus 9.9'`, 'the model chip reading Opus 9.9', 5000);
    await openModel();
    {
      const rows = await modelRows();
      expect(JSON.stringify(rows.map((r) => r.label)) === JSON.stringify(['Model', 'Opus 9.9', ...listed]), `the heading, Opus 9.9 and the six models, got ${JSON.stringify(rows.map((r) => r.label))}`);
      expect(JSON.stringify(ticks(rows)) === '["Opus 9.9"]', `Opus 9.9 ticked alone, got ${JSON.stringify(ticks(rows))}`);
      expect(rows[1].line === 'Current model' && rows[1].disabled === true, `row 1 reads Current model and is disabled, got ${JSON.stringify(rows[1])}`);
      await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(chipsMenu + ' .menu-item')})][1].click()`);
      await sleep(500);
      expect((await s.evalJs(`!!${q(chipsMenu)}`)) === true, 'a click on the disabled Current model row leaves the menu open');
    }
    await closeModel();
    await postChips({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' } });
    await s.waitFor(`${q(modelChip + ' .chat-chip-word')}?.textContent === 'Opus 5.6'`, 'the model chip reading Opus 5.6', 5000);
    await openModel();
    {
      const rows = await modelRows();
      expect(JSON.stringify(rows.map((r) => r.label)) === JSON.stringify(['Model', ...listed]), `the heading and the six models alone, got ${JSON.stringify(rows.map((r) => r.label))}`);
      expect(JSON.stringify(ticks(rows)) === '["Opus 5.6"]', `Opus 5.6 ticked alone, got ${JSON.stringify(ticks(rows))}`);
    }
    await closeModel();
    step('fix 786: a session on Opus 9.9 reads a ticked Current model row first, not pickable, above the six models; on Opus 5.6 the list alone, its row ticked');

    // The layout as the block found it: the first pane on its earlier
    // session, which opens on its terminal face.
    if (before !== null) await bindPane(chipsPane, before);
  });

  await block('model-names', async () => {
    // M9 fix 1150: a pick of a family row learns the name the status line
    // shows next, so a Claude Code update that moves the alias renames the
    // row. A shell playing Claude, as the chips block's; the footer block's
    // Sonnet pick has already learned Sonnet 5.6, so the key starts empty.
    const lay = await getLayout(s);
    const namesPane = leaves(lay)[0].id;
    const before = leaves(lay)[0].sessionId;
    const namesDir = path.join(emeraldHome, 'chat-1150');
    fs.mkdirSync(namesDir, { recursive: true });
    const namesFixture = path.join(namesDir, 'fixture.jsonl');
    fs.writeFileSync(namesFixture, [userLine('say hello', 0), asstLine([{ type: 'text', text: 'Hello.' }], 1)].join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: namesDir, cols: 120, rows: 30 });
    namesId = spawned.session.id;
    await bindPane(namesPane, namesId);
    await s.waitFor(`!!${q(paneSel(namesPane) + ' .term-host')}`, 'the names stub in the first pane', 10000);
    const postNames = hookPoster(namesId, { simId: 'sim-chat-1150', cwd: namesDir, transcript: namesFixture });
    await startStub(postNames, namesId, 'say hello');
    await s.waitFor(`!!${q(paneSel(namesPane) + ' .pane-face-toggle')}`, 'the face button on the names stub', 10000);
    await s.evalJs(`localStorage.removeItem('emerald.modelNames')`);
    await toChat(namesPane);
    await s.waitFor(`[...document.querySelectorAll(${JSON.stringify(paneSel(namesPane) + ' .chat-reply')})].some((r) => r.textContent.trim() === 'Hello.')`, 'the reply drawn', 5000);
    const chip = paneSel(namesPane) + ' .chat-chip[data-chip="model"]';
    const menu = '.menu.chat-model-menu';
    const rows = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(menu + ' .menu-item')})].map((b) => ({ label: b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') ?? '', checked: b.dataset.checked ?? null, line: b.querySelector('.menu-line')?.textContent ?? null }))`);
    const open = async () => {
      await s.evalJs(`${q(chip)}.click()`);
      await s.waitFor(`!!${q(menu)}`, 'the model menu', 3000);
    };
    const close = async () => {
      await s.key('Escape', 'Escape', 27);
      await s.waitFor(`!${q(menu)}`, 'the model menu gone', 2000);
    };
    const waitChipWord = (word) => s.waitFor(`${q(chip + ' .chat-chip-word')}?.textContent === ${JSON.stringify(word)}`, `the model chip reading ${word}`, 5000);
    const ticks = (rs) => rs.filter((r) => r.checked === 'true').map((r) => r.label);
    await postNames({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' } });
    await waitChipWord('Opus 5.6');
    await readLoop(namesId, 3, '1150');
    await open();
    await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(menu + ' .menu-item')})].find((b) => b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') === 'Fable 5.2').click()`);
    await s.waitFor(`!${q(menu)}`, 'the menu gone after Fable 5.2', 3000);
    {
      // The pick reaching the session is the sign the send went out (the
      // learning starts at the send's outcome). Its exact text is read again
      // since fix 1266: the window's keys had always left whole and in
      // order, and the stub lost them (see readLoop). A bare `got` beside
      // it is a line nobody typed, so it is said rather than passed over.
      const until = Date.now() + 15000;
      const lines = async () => (await screen(namesId)).rows.map((r) => r.trimEnd()).filter((r) => r !== '');
      const typed = async () => (await lines()).includes('got /model fable');
      while (Date.now() < until && !(await typed())) await sleep(200);
      const hint = await s.evalJs(`${q(paneSel(namesPane) + ' .chat-hint')}?.textContent ?? null`);
      const seen = await lines();
      expect(seen.includes('got /model fable'), `the pick typed /model fable, got ${JSON.stringify(seen.slice(-6))}, the hint ${JSON.stringify(hint)}`);
      if (seen.includes('got')) console.log(`[verify] fix 1266: a stray empty line reached the names stub, rows ${JSON.stringify(seen.slice(-6))}`);
    }
    await postNames({ hook_event_name: 'StatusLine', model: { id: 'claude-fable-5-3', display_name: 'Fable 5.3' } });
    await waitChipWord('Fable 5.3');
    {
      // M9 fix 1237: the pick's send resolves after its hold (up to
      // PICK_SETTLE_MS past the Enter), and the learning starts there, so
      // the menu is opened only once the name is learned. Read before it,
      // the rows beat the learning on a quiet box and failed every run at
      // the batch 1245 close-out, on the base commit too.
      const keptBy = Date.now() + 3000;
      while (Date.now() < keptBy && (await s.evalJs(`localStorage.getItem('emerald.modelNames')`)) !== '{"fable":"Fable 5.3"}') await sleep(100);
      const kept = await s.evalJs(`localStorage.getItem('emerald.modelNames')`);
      expect(kept === '{"fable":"Fable 5.3"}', `the learned name kept per profile, got ${JSON.stringify(kept)}`);
    }
    await open();
    {
      const rs = await rows();
      const want = ['Model', 'Default', 'Opus 5.6', 'Sonnet 5.6', 'Haiku 5.5', 'Fable 5.3', 'Opus Plan'];
      expect(JSON.stringify(rs.map((r) => r.label)) === JSON.stringify(want), `the fable row renamed Fable 5.3, got ${JSON.stringify(rs.map((r) => r.label))}`);
      expect(JSON.stringify(ticks(rs)) === '["Fable 5.3"]', `Fable 5.3 ticked alone, got ${JSON.stringify(ticks(rs))}`);
      expect(rs.every((r) => r.line !== 'Current model'), `no Current model row, got ${JSON.stringify(rs)}`);
    }
    await close();
    await postNames({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' } });
    await waitChipWord('Opus 5.6');
    await open();
    {
      const rs = await rows();
      expect(rs.some((r) => r.label === 'Fable 5.3'), `the Fable 5.3 row kept with no pick, got ${JSON.stringify(rs.map((r) => r.label))}`);
      expect(JSON.stringify(ticks(rs)) === '["Opus 5.6"]', `Opus 5.6 ticked alone, got ${JSON.stringify(ticks(rs))}`);
    }
    await close();
    step('fix 1150: a pick of Fable followed by a status line naming Fable 5.3 renames the row and ticks it, with no Current model row, and the name is kept per profile');

    // No later block reads a learned name.
    await s.evalJs(`localStorage.removeItem('emerald.modelNames')`);
    if (before !== null) await bindPane(namesPane, before);
  });

  await block('pane-model', async () => {
    // M9 fixes 1222 and 1223: a click on the pane title's model words opens
    // the chat's model and effort menu under them, on the terminal face. A
    // shell playing Claude, as the model-names block's.
    const lay = await getLayout(s);
    const pmPane = leaves(lay)[0].id;
    const before = leaves(lay)[0].sessionId;
    const pmDir = path.join(emeraldHome, 'chat-1223');
    fs.mkdirSync(pmDir, { recursive: true });
    const pmFixture = path.join(pmDir, 'fixture.jsonl');
    fs.writeFileSync(pmFixture, [userLine('say hello', 0), asstLine([{ type: 'text', text: 'Hello.' }], 1)].join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: pmDir, cols: 120, rows: 30 });
    paneModelId = spawned.session.id;
    const id = paneModelId;
    await bindPane(pmPane, id);
    await s.waitFor(`!!${q(paneSel(pmPane) + ' .term-host')}`, 'the 1223 stub in the first pane', 10000);
    const post = hookPoster(id, { simId: 'sim-chat-1223', cwd: pmDir, transcript: pmFixture });
    await startStub(post, id, 'say hello');
    await s.waitFor(`!!${q(paneSel(pmPane) + ' .pane-face-toggle')}`, 'the face button on the 1223 stub', 10000);
    if ((await s.evalJs(`${q(paneSel(pmPane))}.dataset.face ?? null`)) === 'chat') {
      await s.evalJs(`${q(paneSel(pmPane) + ' .pane-face-toggle')}.click()`);
      await s.waitFor(`(${q(paneSel(pmPane))}.dataset.face ?? null) === null`, 'the 1223 stub on the terminal face', 5000);
    }
    await s.evalJs(`localStorage.removeItem('emerald.modelNames')`);
    const words = paneSel(pmPane) + ' .pane-title .pane-context-model';
    const anchor = paneSel(pmPane) + ' .pane-title .pane-context';
    const menu = '.menu.pane-model-menu[data-menu="pane-model"]';
    const note = paneSel(pmPane) + ' .corner-note.in-pane';
    const wordsText = () => s.evalJs(`${q(words)}?.textContent ?? null`);
    const waitWords = async (want) => {
      try {
        await s.waitFor(`${q(words)}?.textContent === ${JSON.stringify(want)}`, `the title's words ${want}`, 5000);
      } catch (err) {
        throw new Error(`${err.message}: got ${JSON.stringify(await wordsText())}`);
      }
    };
    const read = () =>
      s.evalJs(`(() => {
        const m = ${q(menu)};
        if (!m) return null;
        const label = (b) => b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') ?? '';
        return {
          rows: [...m.querySelectorAll('.menu-item')].map((b) => ({ label: label(b), heading: b.classList.contains('menu-heading'), checked: b.dataset.checked ?? null, disabled: b.disabled === true, title: b.title })),
          segs: [...m.querySelectorAll('.menu-segment')].map((b) => ({ word: b.dataset.value, active: b.dataset.active === 'true', disabled: b.disabled, title: b.title })),
          top: m.getBoundingClientRect().top,
        };
      })()`);
    const open = async () => {
      await s.evalJs(`${q(words)}.click()`);
      await s.waitFor(`!!${q(menu)}`, 'the title model menu', 3000);
    };
    const close = async () => {
      await s.key('Escape', 'Escape', 27);
      await s.waitFor(`!${q(menu)}`, 'the title model menu gone', 2000);
    };
    const pickRow = async (label) => {
      await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(menu + ' .menu-item')})].find((b) => b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') === ${JSON.stringify(label)}).click()`);
      await s.waitFor(`!${q(menu)}`, `the menu gone after ${label}`, 3000);
    };
    const rowsNow = async () => (await screen(id)).rows;
    const waitRow = async (prefix, what) => {
      const until = Date.now() + 5000;
      while (Date.now() < until && !(await rowsNow()).some((r) => r.startsWith(prefix))) await sleep(200);
      expect((await rowsNow()).some((r) => r.startsWith(prefix)), `${what}, got ${JSON.stringify((await rowsNow()).filter((r) => r.trim() !== '').slice(-6))}`);
    };

    // 1. The hover over the words still opens the context card.
    await post({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' }, effort: { level: 'high' } });
    await waitWords('Opus 5.6 · high');
    const card = `.context-popover[data-session-id=${JSON.stringify(id)}]`;
    await hoverForCard(s, words, card, 'fix 1223: the context card over the words');
    await s.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 300 });
    await s.waitFor(`!document.querySelector('.context-popover')`, 'the card gone after the leave', 3000);
    step("fix 1223: the hover over the title's model words still opens the context card");

    // 2. A click opens the menu under the words, not the pinned card; a
    // click on the dial still pins the card.
    await open();
    {
      const r = await read();
      const spanBottom = await s.evalJs(`${q(words)}.getBoundingClientRect().bottom`);
      const pinned = await s.evalJs(`${q(anchor)}.dataset.popoverOpen ?? null`);
      expect(!(await s.evalJs(`!!document.querySelector('.menu.chat-model-menu')`)), 'no chat model menu');
      expect(pinned !== 'pinned', `the card not pinned by the click on the words, got ${pinned}`);
      expect(r.top >= spanBottom - 0.5, `the menu under the words, top ${r.top} against the words' bottom ${spanBottom}`);
      const want = ['Model', 'Default', 'Opus 5.6', 'Sonnet 5.6', 'Haiku 5.5', 'Fable 5.2', 'Opus Plan'];
      expect(JSON.stringify(r.rows.map((x) => x.label)) === JSON.stringify(want), `the rows, got ${JSON.stringify(r.rows.map((x) => x.label))}`);
      expect(JSON.stringify(r.rows.filter((x) => x.checked === 'true').map((x) => x.label)) === '["Opus 5.6"]', `Opus 5.6 ticked alone, got ${JSON.stringify(r.rows)}`);
      expect(JSON.stringify(r.segs.map((x) => x.word)) === JSON.stringify(['low', 'medium', 'high', 'xhigh', 'max']), `the five segments, got ${JSON.stringify(r.segs)}`);
      expect(JSON.stringify(r.segs.filter((x) => x.active).map((x) => x.word)) === '["high"]', `high alone lit, got ${JSON.stringify(r.segs)}`);
      expect(r.rows.every((x) => !x.disabled) && r.segs.every((x) => !x.disabled), `nothing disabled, got ${JSON.stringify(r)}`);
    }
    await close();
    // No window is posted, so the reading draws no dial: a click on the
    // anchor itself (verify:context's openCard) stands for the dial's.
    await s.evalJs(`${q(anchor)}.click()`);
    await s.waitFor(`${q(anchor)}?.dataset.popoverOpen === 'pinned'`, 'the card pinned by a click on the reading', 3000);
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!document.querySelector('.context-popover')`, 'the pinned card closed', 3000);
    step('fix 1223: a click on the words opens the model and effort menu under them, Opus 5.6 and high lit, and a click on the reading still pins the card');

    // 3. Picks type /model and /effort into the session.
    await readLoop(id, 4, '1223');
    await open();
    await pickRow('Sonnet 5.6');
    await waitRow('got /model sonnet', 'fix 1223: the Sonnet pick typed');
    expect(!(await s.evalJs(`!!${q(note)}`)), `no pane note on a clean pick, got ${JSON.stringify(await s.evalJs(`${q(note)}?.textContent ?? null`))}`);
    await open();
    await s.evalJs(`${q(menu + ' .menu-segment[data-value="low"]')}.click()`);
    await s.waitFor(`!${q(menu)}`, 'the menu gone after low', 3000);
    await waitRow('got /effort low', 'fix 1223: the low pick typed');
    step('fix 1223: a pick of Sonnet 5.6 and of low from the title type /model sonnet and /effort low into the session');

    // 4. The learned name is shared with the chat (fix 1222's one module).
    await open();
    await pickRow('Fable 5.2');
    await waitRow('got /model fable', 'fix 1223: the Fable pick typed');
    await post({ hook_event_name: 'StatusLine', model: { id: 'claude-fable-5-3', display_name: 'Fable 5.3' }, effort: { level: 'high' } });
    await waitWords('Fable 5.3 · high');
    await open();
    {
      const r = await read();
      expect(r.rows.some((x) => x.label === 'Fable 5.3'), `the fable row renamed, got ${JSON.stringify(r.rows.map((x) => x.label))}`);
      expect(JSON.stringify(r.rows.filter((x) => x.checked === 'true').map((x) => x.label)) === '["Fable 5.3"]', `Fable 5.3 ticked alone, got ${JSON.stringify(r.rows)}`);
      // M9 fix 1237: the learning starts when the pick's hold ends.
      const keptBy = Date.now() + 3000;
      while (Date.now() < keptBy && (await s.evalJs(`localStorage.getItem('emerald.modelNames')`)) !== '{"fable":"Fable 5.3"}') await sleep(100);
      const kept = await s.evalJs(`localStorage.getItem('emerald.modelNames')`);
      expect(kept === '{"fable":"Fable 5.3"}', `the learned name kept, got ${JSON.stringify(kept)}`);
    }
    await close();
    await s.evalJs(`localStorage.removeItem('emerald.modelNames')`);
    await post({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' }, effort: { level: 'high' } });
    await waitWords('Opus 5.6 · high');
    await typeRaw(id, '\x03');
    await sleep(500);
    step("fix 1222: the title's Fable pick learns Fable 5.3 off the status line, in the key the chat reads");

    // 5. While the turn works, MID_TURN decides (fix 1222's probe read 'send').
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'work a while' });
    await waitRecord(id, (r) => r.state === 'working', 'the 1223 stub working', 5000);
    await open();
    {
      const r = await read();
      const items = r.rows.filter((x) => !x.heading);
      const midTurn = items.every((x) => x.disabled && x.title === 'After this turn') && r.segs.every((x) => x.disabled && x.title === 'After this turn') ? 'after' : items.every((x) => x.label === 'Default' || !x.disabled) && r.segs.every((x) => !x.disabled) ? 'send' : 'mixed';
      expect(midTurn === 'send', `fix 1222: MID_TURN is send, so nothing is disabled while working, got ${midTurn}: ${JSON.stringify(r)}`);
    }
    await close();
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(id, (r) => ['idle', 'done'].includes(r.state), 'the 1223 stub idle after its Stop', 5000);
    step('fix 1222: while the turn works the title menu sends (MID_TURN send, the probe of 2.1.340)');

    // 6. Waiting on a person: every row and segment disabled with the reason.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'edit the file' });
    await post({ hook_event_name: 'PermissionRequest', tool_name: 'Edit', tool_input: { file_path: 'C:/sim/session.ts' } });
    await waitRecord(id, (r) => r.state === 'needs-input', 'the 1223 stub needs input', 5000);
    await open();
    {
      const r = await read();
      const items = r.rows.filter((x) => !x.heading);
      const why = 'Answer what it is waiting on first';
      expect(items.length > 0 && items.every((x) => x.disabled && x.title === why), `every row disabled with ${why}, got ${JSON.stringify(items)}`);
      expect(r.segs.every((x) => x.disabled && x.title === why), `every segment disabled with ${why}, got ${JSON.stringify(r.segs)}`);
    }
    await close();
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(id, (r) => ['idle', 'done'].includes(r.state), 'the 1223 stub idle after the ask', 5000);
    step('fix 1223: a session waiting on a person opens the menu with every row and segment disabled, titled Answer what it is waiting on first');

    // 7. A draft in Claude Code's input refuses with the pane's note.
    const lastRows = async () => (await rowsNow()).filter((r) => r !== '').slice(-6);
    const promptText = async () => {
      const r = await rowsNow();
      for (let i = r.length - 1; i >= 0; i--) if (r[i].trimStart().startsWith('❯')) return r[i].trimStart().slice(1).trim();
      return null;
    };
    await typeRaw(id, "try { Set-PSReadLineOption -PredictionSource None } catch {}; function prompt { [string][char]0x276F + ' ' }\r");
    {
      const promptBy = Date.now() + 10000;
      while (Date.now() < promptBy && (await lastRows()).at(-1) !== '❯') await sleep(200);
      expect((await lastRows()).at(-1) === '❯', `the stub shows a bare ❯ prompt, got ${JSON.stringify(await lastRows())}`);
    }
    await typeRaw(id, 'draft1223 words');
    {
      const typedBy = Date.now() + 5000;
      while (Date.now() < typedBy && (await promptText()) !== 'draft1223 words') await sleep(200);
      expect((await promptText()) === 'draft1223 words', `the stub's input holds the draft, got ${JSON.stringify(await lastRows())}`);
    }
    await open();
    await pickRow('Haiku 5.5');
    await s.waitFor(`${q(note)}?.textContent === ${JSON.stringify("Claude Code's input holds text; send or clear it first")}`, "the pane's note on the refused pick", 3000);
    await sleep(1500);
    expect(!(await rowsNow()).some((r) => r.includes('/model haiku')), `nothing typed, got ${JSON.stringify(await lastRows())}`);
    expect((await promptText()) === 'draft1223 words', `the draft kept, got ${JSON.stringify(await lastRows())}`);
    await typeRaw(id, '\x1b');
    step("fix 1223: a pick over a draft in Claude Code's input refuses with the pane's note and types nothing");

    // 8. M9 fix 1237: Claude Code's "Switch model?" drawn mid-turn above an
    // empty prompt box (2.1.340's rows, chat-model.test.ts's
    // MID_TURN_SWITCH, with 2.1.346's lower-case footer, M9 fix 1246). The
    // stub draws it and waits on one key, so a pick
    // that typed would show `got1237 /`. The glyphs are built from their
    // code points so the typed line is ASCII.
    await post({ hook_event_name: 'UserPromptSubmit', prompt: 'work through a switch' });
    await waitRecord(id, (r) => r.state === 'working', 'the 1237 stub working', 5000);
    {
      const R = '([string][char]0x2500 * 60)';
      const lines = [
        R,
        "'  Switch model?'",
        "'  Your next response will be slower and use more tokens'",
        "''",
        "'  This conversation is cached for the current model. Switching to Haiku'",
        "'  5.5 means the full history gets re-read.'",
        "''",
        "('  ' + [char]0x276F + ' 1. Yes, switch to Haiku 5.5')",
        "'    2. No, go back'",
        "''",
        "('  enter to confirm ' + [char]0x00B7 + ' esc to cancel')",
        "''",
        R,
        '([string][char]0x276F)',
        R,
        "('  ' + [char]0x23F5 + [char]0x23F5 + ' auto mode on')",
      ];
      await typeRaw(id, `cls; foreach ($r1237 in @(${lines.join(', ')})) { Write-Host $r1237 }; $k = [Console]::ReadKey($true); cls; Write-Host -NoNewline ('got1237 ' + $k.KeyChar); Read-Host | Out-Null\r`);
    }
    const dialogUp = async () => (await rowsNow()).some((r) => r.trim() === 'Switch model?');
    {
      const until = Date.now() + 5000;
      while (Date.now() < until && !(await dialogUp())) await sleep(200);
      expect(await dialogUp(), `fix 1237: the stub draws the switch dialog, got ${JSON.stringify(await lastRows())}`);
    }
    const refusal1237 = "Claude Code is asking 'Switch model?'; answer it first";
    // M9 fix 1247: the daemon now reads the dialog mid-turn and puts the
    // row at needs-input/switch, so the title's menu opens with every row
    // disabled (fix 1223's step 6) and the pick never reaches sendPick; the
    // chip's pick below still does, and its read of the dialog refuses it.
    await waitRecord(id, (r) => r.state === 'needs-input' && r.needsInputReason === 'switch', 'fix 1247: the 1237 stub at needs-input/switch', 5000);
    await open();
    {
      const r = await read();
      const items = r.rows.filter((x) => !x.heading);
      const why = 'Answer what it is waiting on first';
      expect(items.length > 0 && items.every((x) => x.disabled && x.title === why), `fix 1247: every title row disabled with ${why} while the switch dialog is up mid-turn, got ${JSON.stringify(items)}`);
    }
    await close();
    await toChat(pmPane);
    await s.evalJs(`${q(paneSel(pmPane) + ' .chat-chip[data-chip="model"]')}.click()`);
    await s.waitFor(`!!document.querySelector('.menu.chat-model-menu')`, 'fix 1237: the chat model menu', 3000);
    await s.evalJs(`[...document.querySelectorAll('.menu.chat-model-menu .menu-item')].find((b) => b.querySelector('.menu-label')?.textContent.replace(/^✓/, '') === 'Sonnet 5.6').click()`);
    try {
      await s.waitFor(`${q(paneSel(pmPane) + ' .chat-hint')}?.textContent === ${JSON.stringify(refusal1237)}`, "fix 1237: the chat's hint on the chip's pick", 4000);
    } catch (err) {
      throw new Error(`${err.message}: got ${JSON.stringify(await s.evalJs(`${q(paneSel(pmPane) + ' .chat-hint')}?.textContent ?? null`))}, rows ${JSON.stringify(await lastRows())}`);
    }
    await sleep(2000);
    expect(!(await rowsNow()).some((r) => r.startsWith('got1237')), `fix 1237: nothing typed into the dialog, got ${JSON.stringify(await lastRows())}`);
    expect(await dialogUp(), `fix 1237: the dialog still up, got ${JSON.stringify(await lastRows())}`);
    await typeRaw(id, '2');
    await waitCursorRow(id, (row) => row.trim().endsWith('got1237 2'), 'fix 1237: the stub got the No key');
    await waitRecord(id, (r) => r.state === 'working', 'fix 1247: the 1237 stub back at working once the dialog went', 5000);
    await typeRaw(id, '\r');
    await post({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(id, (r) => ['idle', 'done'].includes(r.state), 'the 1237 stub idle after its Stop', 5000);
    await s.evalJs(`${q(paneSel(pmPane) + ' .pane-face-toggle')}.click()`);
    await s.waitFor(`(${q(paneSel(pmPane))}.dataset.face ?? null) === null`, 'the 1237 stub back on the terminal face', 5000);
    step("fix 1237: while Claude Code's Switch model? dialog is up mid-turn the title's menu is disabled (the row at needs input, fix 1247) and the chip's pick refuses with the dialog's title, and nothing is typed into it");

    if (before !== null) await bindPane(pmPane, before);
  });

  await block('review-base', async () => {
    // M9 fix 790: a shell playing Claude in a fixture repository. Its
    // session committed an edit and another to a file outside the folder;
    // the diff chip counts the first alone and opens the review on the
    // commit the session started on, where the committed file shows.
    const dir790 = path.join(emeraldHome, 'chat-790');
    fs.rmSync(dir790, { recursive: true, force: true });
    fs.mkdirSync(dir790, { recursive: true });
    const repo790 = fs.realpathSync.native(dir790);
    const git790 = (...args) => execFileSync('git', args, { cwd: repo790, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    git790('init', '-q', '-b', 'main');
    git790('config', 'user.name', 'emerald verify');
    git790('config', 'user.email', 'verify@example.com');
    git790('config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(repo790, 'notes.txt'), 'one\n');
    git790('add', '.');
    git790('commit', '-q', '-m', 'seed');
    const fixture790 = path.join(fs.realpathSync.native(emeraldHome), 'chat-790.jsonl');
    fs.writeFileSync(fixture790, '');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: repo790, cols: 120, rows: 30 });
    reviewId790 = spawned.session.id;
    const lay = await getLayout(s);
    const pane790 = leaves(lay)[0].id;
    await bindPane(pane790, reviewId790);
    await s.waitFor(`!!${q(paneSel(pane790) + ' .term-host')}`, 'the 790 stub in the first pane', 10000);
    const post790 = hookPoster(reviewId790, { simId: 'sim-chat-790', cwd: repo790, transcript: fixture790 });
    await post790({ hook_event_name: 'SessionStart', source: 'startup' });
    const start790 = (await waitRecord(reviewId790, (r) => (r.spans?.at(-1)?.startHead ?? null) !== null, 'the span read its start commit', 10000)).spans.at(-1).startHead;
    expect(start790 === git790('rev-parse', 'HEAD'), `the span's start commit is the seed, got ${start790}`);
    // The session's work, committed.
    fs.writeFileSync(path.join(repo790, 'notes.txt'), 'one\ntwo\nthree\n');
    git790('commit', '-q', '-am', 'session work');
    const outside790 = path.join(os.tmpdir(), 'outside-790.md');
    fs.writeFileSync(
      fixture790,
      [
        userLine('add two lines', 0),
        asstLine([useOf('e790', 'Edit', { file_path: path.join(repo790, 'notes.txt'), old_string: 'one', new_string: 'one\ntwo\nthree' })], 1),
        resultOf('e790', 'ok', 2, { toolUseResult: { filePath: path.join(repo790, 'notes.txt'), structuredPatch: [{ lines: [' one', '+two', '+three'] }] } }),
        asstLine([useOf('e790b', 'Edit', { file_path: outside790, old_string: 'x', new_string: 'y' })], 3),
        resultOf('e790b', 'ok', 4, { toolUseResult: { filePath: outside790, structuredPatch: [{ lines: ['+a', '+b', '+c', '+d', '+e'] }] } }),
        asstLine([{ type: 'text', text: 'Committed.' }], 5),
      ].join('\n') + '\n',
    );
    await post790({ hook_event_name: 'UserPromptSubmit', prompt: 'add two lines' });
    await post790({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(reviewId790, (r) => r.transcriptPath !== null && ['idle', 'done'].includes(r.state), 'the 790 stub bound with its transcript', 10000);
    await s.waitFor(`!!${q(paneSel(pane790) + ' .pane-face-toggle')}`, 'the face button on the 790 stub', 10000);
    await toChat(pane790);
    const chipSel = paneSel(pane790) + ' .chat-chip[data-chip="diff"]';
    try {
      await s.waitFor(`${q(chipSel + ' .chat-chip-word')}?.textContent === '+2 −0'`, 'the diff chip counts the edit under the folder alone', 5000);
    } catch (err) {
      throw new Error(`${err.message}: got ${JSON.stringify(await s.evalJs(`${q(chipSel + ' .chat-chip-word')}?.textContent ?? null`))}`);
    }
    await s.evalJs(`${q(chipSel)}.click()`);
    await s.waitFor(`document.querySelector('.review-tab')?.dataset.state === 'ready' && document.querySelector('.review-tab').dataset.base === 'session'`, 'the review tab on the session base', 10000);
    const read = await s.evalJs(`(() => { const t = document.querySelector('.review-tab'); return { baseHash: t.dataset.baseHash, files: t.dataset.files, list: [...document.querySelectorAll('.review-file')].map((f) => f.dataset.rel), on: document.querySelector('.review-chip[data-base="session"]').dataset.on }; })()`);
    expect(read.baseHash === start790 && read.files === '1' && JSON.stringify(read.list) === '["notes.txt"]' && read.on === 'true', `the review is on the start commit with the committed file, got ${JSON.stringify(read)}`);
    await s.evalJs(`document.querySelector('.review-chip[data-base="head"]').click()`);
    await s.waitFor(`document.querySelector('.review-tab')?.dataset.base === 'head' && document.querySelector('.review-tab').dataset.files === '0'`, 'HEAD shows no file, the commit took the change off it', 10000);
    await s.key('w', 'KeyW', 87, CTRL);
    await s.waitFor(`!document.querySelector('.review-tab')`, 'the review tab closed');
    // The strip fronts the tab beside the closed one, which in a whole run
    // is the paths block's notes-716.md file tab, not Panes; put Panes back
    // in front, so the next block's pane is on screen and its box can take
    // the keyboard.
    await s.evalJs(`${q('.tab[data-tab="panes"]')}.click()`);
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === 'panes'`, 'back on the panes tab after the review', 5000);
    step('M9 fix 790: the diff chip counts only the edit under the folder, +2 −0, and opens the review on the start commit with the committed file; HEAD shows none');
  });

  await block('mod-ask', async () => {
    // M9 fix 774: a real permission dialog, then an Escape at it. 2.1.301
    // ends the turn with a TurnComplete (reason answer, is_aborted false)
    // and no Stop, so the row stayed needs-input and the box disabled
    // until the TurnComplete idled it. One real Claude in the first pane.
    const spawned = await zreq(s, 'session.spawn', { kind: 'claude', cwd: repoRoot, args: ['--permission-mode', 'default'], cols: 120, rows: 30 });
    askId = spawned.session.id;
    const lay = await getLayout(s);
    const askPane = leaves(lay)[0].id;
    await bindPane(askPane, askId, { focus: false });
    await waitRecord(askId, (r) => r.state === 'idle' && r.claudeSessionId !== null, 'the real Claude idle', 30000);
    await s.waitFor(`!!${q(paneSel(askPane) + ' .pane-face-toggle')}`, 'the face button on the real Claude', 10000);
    await toChat(askPane);
    await sleep(2000);
    const AP = paneSel(askPane);
    const hooksLog = path.join(emeraldHome, 'logs', 'hooks.jsonl');
    const eventsFor = (id) =>
      (fs.existsSync(hooksLog) ? fs.readFileSync(hooksLog, 'utf8') : '')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
        .filter((l) => l.sessionId === id);
    const countOf = (name) => eventsFor(askId).filter((e) => e.event === name).length;
    const sendBox = async (text) => {
      await s.evalJs(`${q(AP + ' .chat-box')}.focus()`);
      try {
        await s.waitFor(`document.activeElement === ${q(AP + ' .chat-box')}`, 'the box holds the keyboard');
      } catch (err) {
        throw new Error(`${err.message}: ${JSON.stringify(await s.evalJs(`(() => { const p = ${q(AP)}; const b = p?.querySelector('.chat-box'); const a = document.activeElement; const r = p?.getBoundingClientRect(); return { pane: !!p, face: p?.dataset.face ?? null, box: !!b, disabled: b?.disabled ?? null, active: a ? a.tagName + '.' + a.className : null, rect: r ? { w: r.width, h: r.height } : null, panes: document.querySelectorAll('.pane').length, tabs: [...document.querySelectorAll('.tab-strip .tab, [role=tab]')].map((t) => t.textContent.slice(0, 30)) }; })()`))}, record ${JSON.stringify((({ state, kind, claudeSessionId }) => ({ state, kind, claudeSessionId }))(await record(askId)))}`);
      }
      await s.type(text);
      await s.key('Enter', 'Enter', 13);
    };
    // No ask in 90 s fails with the record and the screen: a ping that
    // stops asking is a change on the box to look at, not a pass.
    const waitAsk = async (words, what) => {
      const until = Date.now() + 90000;
      while (Date.now() < until) {
        const r = await record(askId);
        if (r.state === 'needs-input' && (words === null || r.askedFor?.words === words)) return r;
        await sleep(250);
      }
      const r = await record(askId);
      expect(false, `${what}: no ask in 90 s, record ${JSON.stringify({ state: r.state, reason: r.needsInputReason, askedFor: r.askedFor ?? null })}, last rows ${JSON.stringify((await screen(askId)).rows.filter((x) => x.trim() !== '').slice(-6))}`);
    };
    const stopsBefore = countOf('Stop');
    await sendBox('Use the Bash tool to run exactly this command and nothing else: ping -n 1 127.0.0.1');
    await waitAsk('Bash: ping -n 1 127.0.0.1', 'fix 774: the ping asks under default mode');
    await sleep(1000);
    await typeRaw(askId, '\x1b');
    const readAsk = async () => {
      const r = await record(askId);
      return { state: r.state, askedFor: r.askedFor ?? null, card: await s.evalJs(`!!${q(AP + ' .chat-step[data-kind="ask"]')}`), disabled: await s.evalJs(`${q(AP + ' .chat-box')}?.disabled ?? null`) };
    };
    const freed = (g) => g.state === 'idle' && g.askedFor === null && !g.card && g.disabled === false;
    let got = await readAsk();
    for (const end = Date.now() + 5000; Date.now() < end && !freed(got); await sleep(200)) got = await readAsk();
    expect(freed(got), `fix 774: an Escape at the real dialog leaves the row idle, the ask gone and the box enabled, got ${JSON.stringify(got)}`);
    console.log(`[verify] note: Stop lines for the session ${stopsBefore} before the ask, ${countOf('Stop')} after the Escape`);
    step('fix 774: an Escape at a real permission dialog puts the row at idle, the card gone and the box enabled');

    // M9 fix 775: an answered ask goes back to working once the call runs.
    // The run-in-background pill draws on the first output a Bash run
    // gives past 2000 ms and the mod posts ToolRunning off it. A bare
    // ping's output reaches Claude Code only at its end (the probe of fix
    // 775: the pill at 11 s of ping -n 11), so the loop echoes a line a
    // second, and its ping makes it ask; it is working before its
    // PostToolUse. The daemon's spinner read moves it, mostly inside 4 s
    // of the answer (223 to 3770 ms over the kept logs of 2026-10-16), and
    // the mod's ToolRunning lands about 12 s in, so the wait runs until
    // the row reads working or the PostToolUse lands, up to 20 s (M9 fix
    // 826).
    await sendBox('Use the Bash tool to run this exact command in the foreground, not in the background: for i in 1 2 3 4 5 6 7 8 9 10; do ping -n 2 127.0.0.1 > /dev/null; echo tick$i; done. Then reply with exactly the word ran775 and nothing else.');
    await waitAsk(null, 'fix 775: the long ping asks');
    await sleep(1000);
    const postsBefore = countOf('PostToolUse');
    const stops775 = countOf('Stop');
    await typeRaw(askId, '1');
    const answeredAt = Date.now();
    let state = (await record(askId)).state;
    let posts = postsBefore;
    while (Date.now() - answeredAt < 20000 && state !== 'working' && posts === postsBefore) {
      await sleep(200);
      state = (await record(askId)).state;
      posts = countOf('PostToolUse');
    }
    const ms = Date.now() - answeredAt;
    expect(state === 'working' && posts === postsBefore, `fix 775: working ${ms} ms after the answer and before the ping's PostToolUse, got ${JSON.stringify({ state, posts: posts - postsBefore })}`);
    if (ms > 4000) console.log(`[verify] note: fix 775: working read ${ms} ms after the answer, past the 4 s the spinner read usually takes`);
    const turnBy = Date.now() + 90000;
    while (Date.now() < turnBy && countOf('Stop') === stops775) await sleep(250);
    expect(countOf('Stop') > stops775, 'fix 775: the ping turn ended with its Stop');
    // The mod's ToolRunning draws off the call's progress row, which on
    // Windows comes near the run's end, so it is read once the turn is
    // over; the move itself came off the daemon's spinner read.
    expect(eventsFor(askId).some((e) => e.event === 'ToolRunning' && e.mod === true), "fix 775: the mod's ToolRunning is in the log");
    // Only this answer's lines: a reused home carries an earlier run's log (M9 fix 826).
    const bySpinner = fs.readFileSync(path.join(emeraldHome, 'logs', 'emmerd.log'), 'utf8').split('\n').some((l) => l.includes('permission answered: the spinner drew again') && Date.parse(l.slice(0, 24)) >= answeredAt);
    step(`fix 775: the answered ask read working ${ms} ms after the answer, before the call's PostToolUse (${bySpinner ? "off the daemon's spinner read" : "off the mod's ToolRunning"})`);
  });

  await block('notes', async () => {
    // M9 fix 805: a stub over a fixture holding a task notification, an
    // agent's report, another session's message and a failed task, each
    // drawn as one line in the turn they arrive in.
    const notesDir = path.join(emeraldHome, 'chat-805');
    fs.mkdirSync(notesDir, { recursive: true });
    const notesFixture = path.join(notesDir, 'fixture.jsonl');
    // The long form (the home may be named by its 8.3 short form), so the
    // link's path, which keeps whatever form the line names, reads plain.
    const outputFile = path.join(fs.realpathSync.native(notesDir), 'notes.output');
    fs.writeFileSync(outputFile, 'fast gate output\n');
    const handbackBody = '[Subagent hand-back] The text below is the final report of a subagent this session delegated to. The report follows:\n  Rehearsal finished.\n  Nothing broke.';
    fs.writeFileSync(
      notesFixture,
      [
        userLine('start the background check', 0),
        asstLine([{ type: 'text', text: 'Started it.' }], 1),
        userLine(
          `<task-notification>\n<task-id>b0dgbzd9d</task-id>\n<tool-use-id>toolu_805</tool-use-id>\n<output-file>${outputFile}</output-file>\n<status>completed</status>\n<summary>Background command "Fast gate" completed (exit code 0)</summary>\n</task-notification>`,
          30,
          { origin: { kind: 'task-notification', producer: 'session-task', runId: 'r805' }, promptSource: 'system' },
        ),
        asstLine([{ type: 'text', text: 'Notes answered.' }], 31),
        userLine(`Another Claude session sent a message:\n<agent-message from="a54489f352dea06c4">\n${handbackBody}\n</agent-message>\nThe note after the frame.`, 40, {
          isMeta: true,
          origin: { kind: 'peer', from: 'a54489f352dea06c4', senderTaskId: 'a54489f352dea06c4', name: 'general-purpose', body: handbackBody, handback: true },
        }),
        userLine('Another Claude session sent a message:\n<cross-session-message from="uds:verify-805" from-name="Plan batch B" from-mode="prompting">\nPlan batch B here: holding my write.\n</cross-session-message>', 50, {
          isMeta: true,
          origin: { kind: 'peer', from: 'uds:verify-805', name: 'Plan batch B', fromMode: 'prompting', body: 'Plan batch B here: holding my write.' },
        }),
        userLine('<task-notification>\n<task-id>b1slow</task-id>\n<tool-use-id>toolu_805b</tool-use-id>\n<status>failed</status>\n<summary>Background command "Slow gate" failed with exit code 1</summary>\n</task-notification>', 60, {
          origin: { kind: 'task-notification', producer: 'session-task', runId: 'r805b' },
          promptSource: 'system',
        }),
      ].join('\n') + '\n',
    );
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: notesDir, cols: 120, rows: 30 });
    notesId = spawned.session.id;
    const lay = await getLayout(s);
    notesPane = leaves(lay)[0].id;
    await bindPane(notesPane, notesId);
    await s.waitFor(`!!${q(paneSel(notesPane) + ' .term-host')}`, 'the notes stub in the first pane', 10000);
    const postNotes = hookPoster(notesId, { simId: 'sim-chat-805', cwd: notesDir, transcript: notesFixture });
    await startStub(postNotes, notesId, 'start the background check');
    await s.waitFor(`!!${q(paneSel(notesPane) + ' .pane-face-toggle')}`, 'the face button on the notes stub', 10000);
    await toChat(notesPane);
    const NP = paneSel(notesPane);
    const read = () =>
      s.evalJs(`(() => {
        const p = ${q(NP)};
        if (!p) return null;
        return {
          prompts: [...p.querySelectorAll('.chat-prompt')].map((e) => e.textContent),
          notes: [...p.querySelectorAll('.chat-notification')].map((e) => [e.dataset.source ?? null, e.dataset.tone ?? null, e.querySelector('.chat-notification-text')?.textContent ?? null, e.querySelector('.chat-notification-output')?.textContent ?? null]),
          outputPath: p.querySelector('.chat-notification-output')?.dataset.path ?? null,
          replies: [...p.querySelectorAll('.chat-reply')].map((e) => e.textContent.trim()),
        };
      })()`);
    const want = [
      ['task', 'quiet', 'Background command "Fast gate" completed (exit code 0)', 'output'],
      ['agent', 'quiet', 'Report from general-purpose · Rehearsal finished.', null],
      ['peer', 'quiet', 'Message from Plan batch B · Plan batch B here: holding my write.', null],
      ['task', 'error', 'Background command "Slow gate" failed with exit code 1', null],
    ];
    const longOutput = fs.realpathSync.native(outputFile);
    const good = (r) =>
      r !== null &&
      r.prompts.length === 1 &&
      !r.prompts.some((x) => x.includes('<task-notification>')) &&
      JSON.stringify(r.notes) === JSON.stringify(want) &&
      r.outputPath === longOutput &&
      JSON.stringify(r.replies) === JSON.stringify(['Started it.', 'Notes answered.']);
    let got = await read();
    const by = Date.now() + 10000;
    while (Date.now() < by && !good(got)) {
      await sleep(200);
      got = await read();
    }
    expect(good(got), `fix 805: one turn, its four lines Claude Code wrote for itself drawn as one line each, got ${JSON.stringify({ ...got, want: longOutput })}`);
    step('fix 805: a task notification, an agent report, another session\'s message and a failed task each drawn as one line in the one turn, the output a path link');
  });

  await block('copy', async () => {
    // M9 fix 806: Copy on select in the chat view, on the notes stub idle
    // on its chat face; every copy out of a pane shows a corner note.
    const CP = paneSel(notesPane);
    const clip = () => s.evalJs(`window.emerald.clipboard.read().then((c) => c.text)`);
    const setClip = (text) => s.evalJs(`window.emerald.clipboard.write(${JSON.stringify(text)})`);
    const note = () => s.evalJs(`document.querySelector('.corner-note')?.textContent ?? null`);
    // The setting through the pane menu, as verify:keys turns it (a
    // contextmenu on the pane element itself, the item found by its label).
    const toggle = async () => {
      await s.evalJs(`(() => { const el = ${q(CP)}; const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + 40 })); })()`);
      await s.waitFor(`document.querySelector('.pane-menu')?.dataset.paneId === ${JSON.stringify(notesPane)}`, 'the pane menu');
      const was = await s.evalJs(`(() => { const it = [...document.querySelectorAll('.pane-menu .menu-item')].find((b) => b.querySelector('.menu-label').textContent.replace(/^✓/, '') === 'Copy on select'); if (!it) return null; const on = it.dataset.checked === 'true'; it.click(); return on; })()`);
      expect(was !== null, 'fix 806: Copy on select is on the pane menu');
      await s.evalJs(`document.querySelector('.pane-menu') && document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
      await s.waitFor(`!document.querySelector('.pane-menu')`, 'the pane menu closed', 3000).catch(() => {});
      return was;
    };
    // The reply's own text node selected, then the left button let go on it.
    const selectReply = () =>
      s.evalJs(`(() => {
        const el = [...document.querySelectorAll(${JSON.stringify(CP + ' .chat-reply')})].find((e) => e.textContent.trim() === 'Notes answered.');
        if (!el) return false;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node !== null && node.data.trim() !== 'Notes answered.') node = walker.nextNode();
        if (node === null) return false;
        const range = document.createRange();
        range.setStart(node, node.data.indexOf('Notes answered.'));
        range.setEnd(node, node.data.indexOf('Notes answered.') + 'Notes answered.'.length);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
        return true;
      })()`);
    const waitNoNote = () => s.waitFor(`!document.querySelector('.corner-note')`, 'the corner note gone', 4000);

    await toChat(notesPane);
    await setClip('before-806');
    expect((await toggle()) === false, 'fix 806: Copy on select starts off');
    // One line: counted in characters.
    expect(await selectReply(), 'fix 806: the reply selected');
    const oneBy = Date.now() + 3000;
    while (Date.now() < oneBy && ((await clip()) !== 'Notes answered.' || (await note()) !== 'Copied 15 characters')) await sleep(100);
    const one = { clip: await clip(), note: await note() };
    expect(one.clip === 'Notes answered.' && one.note === 'Copied 15 characters', `fix 806: a selected reply in the chat view is copied as the mouse is let go, with its corner note, got ${JSON.stringify(one)}`);
    // M9 fix 849: the note in the pane's bottom right, above the box and
    // left of the timeline's scrollbar.
    const note849 = await s.evalJs(`(() => {
      const p = ${q(CP)};
      const box = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; };
      const n = p.querySelector('.corner-note.in-pane');
      const t = p.querySelector('.chat-timeline');
      const tr = t.getBoundingClientRect();
      return { pane: box(p), note: n ? box(n) : null, box: box(p.querySelector('.chat-box')), scrollbarLeft: tr.right - (t.offsetWidth - t.clientWidth), count: document.querySelectorAll('.corner-note').length };
    })()`);
    const n849 = note849.note;
    const p849 = note849.pane;
    expect(n849 !== null && note849.count === 1, `fix 849: one note, in the pane, got ${JSON.stringify(note849)}`);
    expect(n849.left >= p849.left && n849.right <= p849.right && n849.top >= p849.top && n849.bottom <= p849.bottom && n849.right > p849.left + p849.width / 2 && n849.bottom > p849.top + p849.height / 2, `fix 849: the note in the pane's bottom right, got ${JSON.stringify(note849)}`);
    expect(n849.bottom <= note849.box.top + 0.5 && n849.right <= note849.scrollbarLeft + 0.5, `fix 849: the note above the box and left of the scrollbar, got ${JSON.stringify(note849)}`);
    step('fix 806: with Copy on select on, a selection in the chat view copies on release and the corner reads Copied 15 characters, the note in the pane\'s bottom right above the box (fix 849)');

    // Across the turn, from the prompt to its last reply: counted in lines.
    await waitNoNote();
    await s.evalJs(`(() => {
      const p = ${q(CP)};
      const replies = [...p.querySelectorAll('.chat-reply')];
      const range = document.createRange();
      range.setStartBefore(p.querySelector('.chat-prompt'));
      range.setEndAfter(replies[replies.length - 1]);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      replies[replies.length - 1].dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
    })()`);
    await s.waitFor(`window.emerald.clipboard.read().then((c) => typeof c.text === 'string' && /\\n/.test(c.text))`, 'fix 806: the turn copied with its line breaks', 3000);
    const many = await clip();
    const lines = many.replace(/(\r\n|\r|\n)$/, '').split(/\r\n|\r|\n/).length;
    expect(lines >= 3, `fix 806: the turn's copy spans at least three lines, got ${lines}: ${JSON.stringify(many.slice(0, 200))}`);
    await s.waitFor(`document.querySelector('.corner-note')?.textContent === ${JSON.stringify(`Copied ${lines} lines`)}`, `fix 806: the corner reads Copied ${lines} lines`, 3000);
    step(`fix 806: a selection across the turn copies ${lines} lines and the corner says so`);

    // The box is left out: a selection there is editing.
    await s.evalJs(`${q(CP + ' .chat-box')}.focus()`);
    await s.type('box text 806');
    await s.evalJs(`(() => { const b = ${q(CP + ' .chat-box')}; b.setSelectionRange(0, 8); b.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 })); })()`);
    await sleep(1000);
    expect((await clip()) === many, `fix 806: a selection in the box is not copied, got ${JSON.stringify(await clip())}`);
    await s.key('a', 'KeyA', 65, CTRL);
    await s.key('Backspace', 'Backspace', 8);
    await s.waitFor(`${q(CP + ' .chat-box')}.value === ''`, 'the box cleared', 3000);
    step('fix 806: a selection in the chat box is left alone');

    // Off again: nothing copied and no note.
    expect((await toggle()) === true, 'fix 806: Copy on select was on, now off again');
    await waitNoNote();
    await setClip('after-806');
    expect(await selectReply(), 'fix 806: the reply selected again');
    await sleep(1000);
    const off = { clip: await clip(), note: await note() };
    expect(off.clip === 'after-806' && off.note === null, `fix 806: with Copy on select off a selection copies nothing and shows no note, got ${JSON.stringify(off)}`);
    await s.evalJs('window.getSelection().removeAllRanges()');
    step('fix 806: with Copy on select off the same selection copies nothing and shows no note');

    // M9 fix 1047: the pane menu's Copy row. A right-click on the reply
    // reaches the pane's handler by the conversation's route.
    await waitNoNote();
    await setClip('before-1047');
    expect(await selectReply(), 'fix 1047: the reply selected');
    const openMenu1047 = async () => {
      await s.evalJs(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(CP + ' .chat-reply')})].find((e) => e.textContent.trim() === 'Notes answered.'); const r = el.getBoundingClientRect(); el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })); })()`);
      await s.waitFor(`document.querySelector('.pane-menu')?.dataset.paneId === ${JSON.stringify(notesPane)}`, 'fix 1047: the pane menu on the notes pane', 3000);
    };
    const rows1047 = () => s.evalJs(`[...document.querySelectorAll('.pane-menu .menu-item')].map((b) => ({ label: b.querySelector('.menu-label').textContent.replace(/^✓/, ''), disabled: b.disabled, sep: b.classList.contains('menu-sep'), hint: b.querySelector('.menu-hint')?.textContent ?? null, title: b.title }))`);
    await openMenu1047();
    const menu1047 = await rows1047();
    const ci1047 = menu1047.findIndex((r) => r.label === 'Copy');
    expect(ci1047 >= 0 && menu1047[ci1047 + 1]?.label === 'Copy on select', `fix 1047: Copy sits directly above Copy on select, got ${JSON.stringify(menu1047.map((r) => r.label))}`);
    expect(!menu1047[ci1047].disabled && menu1047[ci1047].hint === 'Ctrl+Shift+C' && menu1047[ci1047].sep && !menu1047[ci1047 + 1].sep, `fix 1047: the Copy row is enabled, hinted and carries the rule, got ${JSON.stringify(menu1047.slice(ci1047, ci1047 + 2))}`);
    await s.evalJs(`[...document.querySelectorAll('.pane-menu .menu-item')].find((b) => b.querySelector('.menu-label').textContent === 'Copy').click()`);
    await s.waitFor(`window.emerald.clipboard.read().then((c) => c.text === 'Notes answered.')`, 'fix 1047: the Copy row copied the reply', 3000);
    await s.waitFor(`${q(CP + ' .corner-note.in-pane')}?.textContent === 'Copied 15 characters'`, 'fix 1047: the Copied 15 characters note', 3000);
    await s.waitFor(`!document.querySelector('.pane-menu')`, 'fix 1047: the menu closed', 3000);
    expect((await s.evalJs('window.getSelection().toString()')) === 'Notes answered.', 'fix 1047: the selection is left in place');
    await s.evalJs('window.getSelection().removeAllRanges()');
    await openMenu1047();
    const none1047 = (await rows1047()).find((r) => r.label === 'Copy');
    expect(none1047 !== undefined && none1047.disabled && none1047.title === 'Nothing selected', `fix 1047: with nothing selected Copy is disabled as Nothing selected, got ${JSON.stringify(none1047)}`);
    await s.evalJs(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    await s.waitFor(`!document.querySelector('.pane-menu')`, 'fix 1047: the menu closed by Escape', 3000);
    await waitNoNote();
    step('fix 1047: a reply selected and right-clicked offers Copy above Copy on select; Copy puts it on the clipboard with the Copied 15 characters note and leaves it selected, and with nothing selected the row is disabled as Nothing selected');

    // M9 fix 849: Ctrl+C on a selection, the Copy command the Edit menu's
    // item runs, sent over CDP. A document copy listener, which runs after
    // React's root listener, records whether the view took the copy and
    // cancels the browser's own, so no read here writes the person's
    // clipboard whatever the view did.
    await setClip('before-849');
    await s.evalJs('document.activeElement?.blur()');
    expect(await selectReply(), 'fix 849: the reply selected, Copy on select off');
    await sleep(300);
    await s.evalJs(`document.addEventListener('copy', (e) => { window.__copy849 = { handled: e.defaultPrevented }; e.preventDefault(); }, { once: true })`);
    await s.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67, nativeVirtualKeyCode: 67, modifiers: CTRL, commands: ['copy'] });
    await s.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67, nativeVirtualKeyCode: 67, modifiers: CTRL });
    const copyBy849 = Date.now() + 3000;
    const inPane849 = () => s.evalJs(`${q(CP + ' .corner-note.in-pane')}?.textContent ?? null`);
    while (Date.now() < copyBy849 && ((await clip()) !== 'Notes answered.' || (await inPane849()) !== 'Copied 15 characters')) await sleep(100);
    const ctrlC849 = { clip: await clip(), note: await inPane849(), copy: await s.evalJs('window.__copy849 ?? null') };
    expect(ctrlC849.copy?.handled === true && ctrlC849.clip === 'Notes answered.' && ctrlC849.note === 'Copied 15 characters', `fix 849: Ctrl+C on the selection copied through the window's clipboard with the note in the pane, got ${JSON.stringify(ctrlC849)}`);
    await s.evalJs('window.getSelection().removeAllRanges()');
    step('fix 849: Ctrl+C on a selection in the chat view copies through the window\'s clipboard with its note in the pane');

    // M9 fix 882: a click on the conversation's text keeps the keyboard in
    // the view, the timeline taking it, so Ctrl+O cycles the mode from there.
    // The notes pane is the focused one first, so nothing moves the focus
    // during the click.
    const lay882 = await getLayout(s);
    if (lay882.focusedPaneId !== notesPane) {
      await zreq(s, 'layout.set', { layout: { ...lay882, focusedPaneId: notesPane } });
      const by882 = Date.now() + 5000;
      while (Date.now() < by882 && (await getLayout(s)).focusedPaneId !== notesPane) await sleep(100);
    }
    await sleep(300);
    const mode882 = await s.evalJs(`${q(CP + ' .chat-view')}.dataset.chatView`);
    await s.evalJs('document.activeElement?.blur()');
    const at882 = await s.evalJs(`(() => {
      const el = [...document.querySelectorAll(${JSON.stringify(CP + ' .chat-reply')})].find((e) => e.textContent.trim() === 'Notes answered.');
      if (!el) return null;
      el.scrollIntoView({ block: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);
    expect(at882 !== null, 'fix 882: the reply to click on');
    await s.click(at882.x, at882.y);
    await sleep(300);
    const focus882 = await s.evalJs(`(() => { const a = document.activeElement; return { tag: a?.tagName ?? null, cls: a?.className ?? null, timeline: a === ${q(CP + ' .chat-timeline')} }; })()`);
    console.log(`[verify] fix 882: a click on the reply leaves focus on ${JSON.stringify(focus882)}`);
    expect(focus882.timeline, `fix 882: the click on the reply puts the keyboard on the timeline, got ${JSON.stringify(focus882)}`);
    const modes882 = ['normal', 'thinking', 'verbose'];
    const from882 = modes882.indexOf(mode882);
    expect(from882 >= 0, `fix 882: the view's mode, got ${JSON.stringify(mode882)}`);
    await s.key('o', 'KeyO', 79, CTRL);
    await waitView(notesPane, modes882[(from882 + 1) % 3]);
    await s.key('o', 'KeyO', 79, CTRL);
    await waitView(notesPane, modes882[(from882 + 2) % 3]);
    await s.key('o', 'KeyO', 79, CTRL);
    await waitView(notesPane, mode882);
    await s.evalJs('window.getSelection().removeAllRanges()');
    step('fix 882: a click on the conversation\'s text keeps the keyboard in the chat view, Ctrl+O cycling its mode from there');
  });

  // The daemon restarts in here, so this block stays the file's last.
  await block('trust', async () => {
    // M9 fix 808: a real Claude started from the empty pane on the chat
    // face in a folder under %TEMP% that Claude Code has never seen. It
    // stops at the folder trust dialog, which no hook reports; the daemon
    // reads it off the screen as needs-input/trust and the view draws it
    // as a card. The block never presses Yes, which would write a trusted
    // folder into the person's own Claude config; it leaves by No, exit.
    const before808 = await getLayout(s);
    const firstPane = leaves(before808)[0].id;
    const made = path.join(os.tmpdir(), 'emerald-verify', `trust-${Date.now()}`);
    fs.mkdirSync(made, { recursive: true });
    trustDir = fs.realpathSync.native(made);
    const folder = path.basename(trustDir);
    const empty = (n) => (n.kind === 'pane' ? (n.id === firstPane ? { ...n, sessionId: null } : n) : { ...n, first: empty(n.first), second: empty(n.second) });
    await zreq(s, 'layout.set', { layout: { ...before808, root: empty(before808.root), focusedPaneId: firstPane } });
    await s.evalJs(`localStorage.setItem('emerald.recentFolders', ${JSON.stringify(JSON.stringify([trustDir]))})`);
    await reload();
    const FP = paneSel(firstPane);
    await s.waitFor(`!!document.querySelector('.app-body') && !!${q(FP + ' .empty-folder')}`, 'fix 808: the empty pane with its folders', 15000);
    const norm = (p) => p.replace(/\//g, '\\').replace(/\\+$/, '').toLowerCase();
    const picked = await s.evalJs(`(() => { const b = [...document.querySelectorAll(${JSON.stringify(FP + ' .empty-folder')})].find((e) => e.dataset.folder.replace(/\\//g, '\\\\').replace(/\\\\+$/, '').toLowerCase() === ${JSON.stringify(norm(trustDir))}); if (!b) return null; b.click(); return b.dataset.folder; })()`);
    expect(picked !== null, `fix 808: the trust folder's row among the folders, got ${JSON.stringify(await s.evalJs(`[...document.querySelectorAll('.empty-folder')].map((e) => e.dataset.folder)`))}`);
    await s.evalJs(`${q(FP + ' .empty-pane .empty-kind[data-kind="claude"]')}.click()`);
    await s.waitFor(`!!${q(FP + ' .empty-opens-chat')}`, 'fix 808: the pair');
    await s.evalJs(`${q(FP + ' .empty-opens-chat')}.click()`);
    await s.waitFor(`${q(FP + ' .empty-pane .empty-start')}?.disabled === false`, 'fix 808: Start ready');
    // Every text the starting line shows, from before Start.
    await s.evalJs(`(() => {
      window.__starting808 = [];
      const seen = () => {
        for (const el of document.querySelectorAll('.chat-starting')) if (!window.__starting808.includes(el.textContent)) window.__starting808.push(el.textContent);
      };
      new MutationObserver(seen).observe(document.body, { subtree: true, childList: true, characterData: true });
    })()`);
    await s.evalJs(`${q(FP + ' .empty-pane .empty-start')}.click()`);
    await s.waitFor(`${q(FP)}?.dataset.face === 'chat'`, 'fix 808: the new session on the chat face', 15000);
    trustId = leaves(await getLayout(s)).find((p) => p.id === firstPane).sessionId;
    expect(trustId !== null, 'fix 808: the pane holds the new session');

    // (a) The starting line, before the dialog.
    const asking808 = Date.now() + 20000;
    let r808 = await record(trustId);
    while (Date.now() < asking808 && !(r808.state === 'needs-input' && r808.needsInputReason === 'trust')) {
      await sleep(200);
      r808 = await record(trustId);
    }
    const startingSeen = await s.evalJs(`window.__starting808`);
    expect(startingSeen.includes(`Starting Claude in ${folder}…`), `fix 808 (a): the chat view said Starting Claude in ${folder}…, saw ${JSON.stringify(startingSeen)}`);
    step(`fix 808 (a): the chat view says Starting Claude in ${folder}… before the dialog`);

    // (b) The dialog as an ask with its own reason, a card with its two
    // answers in the drawn order, no box.
    expect(r808.state === 'needs-input' && r808.needsInputReason === 'trust', `fix 808 (b): the record reads needs-input/trust within 20 s, got ${JSON.stringify({ state: r808.state, reason: r808.needsInputReason })}, rows ${JSON.stringify((await screen(trustId)).rows.filter((x) => x.trim() !== ''))}`);
    const rowStateSel = `.sidebar-row[data-session-id=${JSON.stringify(trustId)}] .sidebar-row-state`;
    await s.waitFor(`${q(rowStateSel)}?.textContent === 'needs input: folder trust'`, 'fix 808 (b): the row reads needs input: folder trust', 5000).catch(async (err) => {
      throw new Error(`${err.message}, got ${JSON.stringify(await s.evalJs(`${q(rowStateSel)}?.textContent ?? null`))}`);
    });
    const cardSel = FP + ' .chat-ask-step[data-kind="trust"]';
    await s.waitFor(`${q(cardSel)}?.querySelectorAll('[data-pick]').length === 2`, 'fix 808 (b): the trust card with its two answers', 5000);
    const card808 = () => s.evalJs(`(() => { const c = ${q(cardSel)}; if (!c) return null; return { heading: c.querySelector('.chat-ask-heading')?.textContent ?? null, labels: [...c.querySelectorAll('[data-pick] .chat-ask-label')].map((l) => l.textContent), picks: [...c.querySelectorAll('[data-pick]')].map((b) => b.dataset.pick), pointer: c.querySelector('[data-pointer="true"]')?.dataset.pick ?? null, input: !!c.querySelector('.chat-ask-input'), screen: c.querySelector('.chat-ask-screen')?.textContent ?? null }; })()`);
    // M9 fix 1280: the installed Claude Code draws one of two dialogs, told
    // apart by the first row under the rule; the reads that differ take the
    // shape met, and a third shape is a failure with its rows.
    const rows1280 = (await screen(trustId)).rows;
    const first1280 = rows1280.find((x) => x.trim() !== '' && !/^─+$/.test(x.trim()))?.trim() ?? null;
    expect(first1280 === 'Accessing workspace:' || first1280 === 'Trust this folder?', `fix 1280: a trust dialog of a known shape, its first row ${JSON.stringify(first1280)}, rows ${JSON.stringify(rows1280.filter((x) => x.trim() !== ''))}`);
    const reworded = first1280 === 'Trust this folder?';
    console.log(`[verify] fix 1280: the dialog opens with ${JSON.stringify(first1280)}`);
    const c1 = await card808();
    expect(c1.heading === 'Trust this folder?', `fix 808 (b): the card's heading, got ${JSON.stringify(c1.heading)}`);
    expect(JSON.stringify(c1.labels) === JSON.stringify(['No, exit', 'Yes, I trust this folder']), `fix 808 (b): the two answers as drawn, got ${JSON.stringify(c1.labels)}`);
    expect(c1.input === false, 'fix 808 (b): the trust card has no answer box');
    expect(c1.pointer === 'no', `fix 808 (b): the pointer on No, exit as the dialog opens, got ${JSON.stringify(c1.pointer)}`);
    if (reworded) expect(c1.screen !== null && !c1.screen.includes('Trust this folder?'), `fix 1280 (b): the question is the card's heading and not in its text, got ${JSON.stringify(c1.screen)}`);
    else expect((c1.screen ?? '').startsWith('Accessing workspace:'), `fix 808 (b): the card shows the dialog's text, got ${JSON.stringify(c1.screen)}`);
    expect((await s.evalJs(`${q(FP + ' .chat-box')}?.disabled ?? null`)) === true, 'fix 808 (b): the chat box is disabled while the dialog is up');
    step('fix 808 (b): the trust dialog reads needs input: folder trust, a card with its two answers and no box');
    // M9 fix 847: (1) the box names the trust question; (2) the folder on a
    // line of its own, the session's own path, cut from the left at a
    // narrow card; (3) where a click in the timeline leaves focus, logged;
    // (4) the view's Escape leaves the dialog up.
    const ph847 = await s.evalJs(`${q(FP + ' .chat-box')}?.placeholder ?? null`);
    expect(ph847 === 'Answer the trust question above', `fix 847: the box's placeholder names the trust question, got ${JSON.stringify(ph847)}`);
    const pathSel847 = cardSel + ' .chat-ask-path';
    const path847 = await s.evalJs(`(() => { const el = ${q(pathSel847)}; return el === null ? null : { title: el.title, text: el.textContent, white: getComputedStyle(el).whiteSpace }; })()`);
    expect(path847 !== null, `fix 847: the card draws the folder on a line of its own, the card reads ${JSON.stringify(await card808())}`);
    expect(norm(path847.title) === norm(trustDir) && path847.text === path847.title, `fix 847: the folder line is the session's folder with the whole path in its title, got ${JSON.stringify(path847)} for ${JSON.stringify(trustDir)}`);
    await s.evalJs(`${q(cardSel)}.style.maxWidth = '260px'`);
    await sleep(300);
    const cut847 = await s.evalJs(`(() => { const el = ${q(pathSel847)}; return { sw: el.scrollWidth, cw: el.clientWidth, h: el.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(el).lineHeight) }; })()`);
    expect(cut847.sw > cut847.cw && cut847.h < 2 * cut847.lh, `fix 847: at a 260 px card the folder is cut on one line, got ${JSON.stringify(cut847)}`);
    await s.screenshot('m9-chat-trust-path.png');
    await s.evalJs(`${q(cardSel)}.style.maxWidth = ''`);
    const tl847 = await s.evalJs(`(() => { const r = ${q(FP + ' .chat-timeline')}.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + 20 }; })()`);
    await s.click(tl847.x, tl847.y);
    await sleep(300);
    console.log(`[verify] fix 847: a click in the timeline leaves focus on ${JSON.stringify(await s.evalJs(`(() => { const a = document.activeElement; return { tag: a?.tagName ?? null, cls: a?.className ?? null, inView: !!a?.closest('.chat-view') }; })()`))}`);
    await s.evalJs(`${q(FP + ' .chat-timeline')}.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))`);
    await sleep(1000);
    const after847 = await record(trustId);
    expect(after847.state === 'needs-input' && after847.needsInputReason === 'trust', `fix 847: the view's Escape left the trust dialog up, got ${JSON.stringify({ state: after847.state, reason: after847.needsInputReason })}`);
    step('fix 847: the trust card\'s box reads Answer the trust question above, its folder sits on one line cut from the left with the whole path in its title, and the view\'s Escape leaves the dialog up');
    // M9 fix 881: the dialog's text as paragraphs, the safety check one
    // line from Quick safety check: to first., however the TUI wrapped it.
    // On the reworded dialog the sentence starts its own line, never joined
    // to the path over it (M9 fix 1280).
    const c881 = await card808();
    const lines881 = (c881.screen ?? '').split('\n');
    if (reworded) {
      expect(lines881.some((l) => l.startsWith('Files here can run code without asking.')), `fix 1280: Files here can run code without asking. starts a line of its own, got ${JSON.stringify(lines881)}`);
      step('fix 881, on the reworded dialog (fix 1280): the trust card draws the dialog\'s text as paragraphs, Files here can run code without asking. starting its own line under the folder');
    } else {
      const para881 = lines881.find((l) => l.startsWith('Quick safety check:')) ?? null;
      expect(para881 !== null && para881.trimEnd().endsWith('first.'), `fix 881: the safety check is one paragraph from Quick safety check: to first., got ${JSON.stringify(lines881)}`);
      step('fix 881, on the older dialog: the trust card draws the dialog\'s text as paragraphs, Quick safety check: to first. on one line');
    }

    // (c) The card follows the dialog's pointer, moved in the terminal
    // after the dialog's refuse window.
    await sleep(1000);
    await typeRaw(trustId, '\x1b[B');
    await s.waitFor(`${q(cardSel + ' [data-pointer="true"]')}?.dataset.pick === 'yes'`, 'fix 808 (c): the card follows the pointer to Yes', 3000).catch(async (err) => {
      throw new Error(`${err.message}: card ${JSON.stringify(await card808())}, rows ${JSON.stringify((await screen(trustId)).rows.filter((x) => x.trim() !== '').slice(-6))}`);
    });
    // The sidebar's card under the badge: the same two answers, no box;
    // Escape closes it and sends nothing to the session.
    // After the whole script the sidebar holds every earlier block's rows,
    // so the row is brought into view before its badge is clicked.
    const badge = await s.evalJs(`(() => { const el = ${q(rowStateSel)}; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    await s.click(badge.x, badge.y);
    await s.waitFor(`document.querySelectorAll('.answer-popover.answer-popover-trust [data-pick]').length === 2`, 'fix 808 (c): the sidebar card with the two answers', 5000).catch(async (err) => {
      const at = await s.evalJs(`(() => { const e = document.elementFromPoint(${badge.x}, ${badge.y}); return { at: e ? e.tagName + '.' + e.className : null, popovers: [...document.querySelectorAll('.answer-popover')].map((c) => c.className), window: [innerWidth, innerHeight] }; })()`);
      throw new Error(`${err.message}: clicked ${JSON.stringify(badge)}, ${JSON.stringify(at)}`);
    });
    const pop = await s.evalJs(`(() => { const c = document.querySelector('.answer-popover.answer-popover-trust'); return { heading: c.querySelector('.answer-popover-heading')?.textContent ?? null, labels: [...c.querySelectorAll('[data-pick] .answer-popover-label')].map((l) => l.textContent), input: !!c.querySelector('.answer-popover-input'), pointer: c.querySelector('[data-pointer="true"]')?.dataset.pick ?? null }; })()`);
    expect(JSON.stringify(pop.labels) === JSON.stringify(['No, exit', 'Yes, I trust this folder']) && pop.input === false && pop.heading === 'Trust this folder?', `fix 808 (c): the sidebar card's answers, got ${JSON.stringify(pop)}`);
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!document.querySelector('.answer-popover')`, 'fix 808 (c): Escape closes the sidebar card', 3000);
    await sleep(500);
    const r808c = await record(trustId);
    expect(r808c.state === 'needs-input' && r808c.needsInputReason === 'trust', `fix 808 (c): the Escape reached no session, got ${JSON.stringify({ state: r808c.state, reason: r808c.needsInputReason })}`);
    step('fix 808 (c): the card follows the dialog\'s pointer and the sidebar card offers the same two answers');

    // (d) No, exit from the card: an arrow up from Yes and Enter. The
    // pointer is read once more first, since a press from a stale pointer
    // would confirm Yes.
    const c2 = await card808();
    expect(c2.pointer === 'yes', `fix 808 (d): the pointer still on Yes before No is pressed, got ${JSON.stringify(c2)}`);
    await s.waitFor(`${q(cardSel + ' [data-pick="no"]')}?.disabled === false`, 'fix 808 (d): No, exit enabled', 3000);
    await s.evalJs(`${q(cardSel + ' [data-pick="no"]')}.click()`);
    await waitRecord(trustId, (r) => r.state === 'exited', 'fix 808 (d): No, exit ended the session', 10000);
    await s.waitFor(`!${q(cardSel)}`, 'fix 808 (d): the trust card gone', 5000);
    step('fix 808 (d): No, exit from the card ends the session');

    await zreq(s, 'session.kill', { sessionId: trustId }).catch(() => {});
    await zreq(s, 'session.remove', { sessionId: trustId }).catch(() => {});
    trustId = null;

    // (e) M9 fix 1280: a Claude in a subfolder of a git repository is asked
    // about the repository, which read as no dialog at all before. The card
    // names the root a Yes would trust, not the session's folder; the step
    // leaves by No, exit, never Yes.
    if (reworded) {
      const repo1280 = path.join(trustDir, 'repo');
      const sub1280 = path.join(repo1280, 'packages', 'one');
      fs.mkdirSync(sub1280, { recursive: true });
      execFileSync('git', ['init'], { cwd: repo1280, stdio: 'ignore' });
      trustId = (await zreq(s, 'session.spawn', { kind: 'claude', cwd: sub1280, cols: 120, rows: 30 })).session.id;
      await bindPane(firstPane, trustId);
      await waitRecord(trustId, (r) => r.state === 'needs-input' && r.needsInputReason === 'trust', 'fix 1280 (e): a Claude in a repository\'s subfolder at needs-input/trust', 20000).catch(async (err) => {
        throw new Error(`${err.message}, rows ${JSON.stringify((await screen(trustId)).rows.filter((x) => x.trim() !== ''))}`);
      });
      await s.waitFor(`!!${q(FP + ' .pane-face-toggle')}`, 'fix 1280 (e): the face button on the new session', 10000);
      await toChat(firstPane);
      await s.waitFor(`${q(cardSel)}?.querySelectorAll('[data-pick]').length === 2`, 'fix 1280 (e): the trust card with its two answers', 5000);
      const c1280 = await card808();
      expect(c1280.heading === 'Trust this repository?', `fix 1280 (e): the card's heading asks about the repository, got ${JSON.stringify(c1280)}`);
      expect(JSON.stringify(c1280.labels) === JSON.stringify(['No, exit', 'Yes, I trust this repository']), `fix 1280 (e): the two answers as drawn, got ${JSON.stringify(c1280.labels)}`);
      const title1280 = await s.evalJs(`${q(pathSel847)}?.title ?? null`);
      expect(title1280 !== null && norm(title1280) === norm(repo1280), `fix 1280 (e): the folder line names the repository's root ${JSON.stringify(repo1280)}, got ${JSON.stringify(title1280)}, the card reads ${JSON.stringify(c1280)}`);
      await s.screenshot('m9-chat-trust-repository.png');
      await s.waitFor(`${q(cardSel + ' [data-pick="no"]')}?.disabled === false`, 'fix 1280 (e): No, exit enabled', 3000);
      // Past the dialog's refuse window, as (c) waits.
      await sleep(1000);
      await s.evalJs(`${q(cardSel + ' [data-pick="no"]')}.click()`);
      await waitRecord(trustId, (r) => r.state === 'exited', 'fix 1280 (e): No, exit ended the session', 10000);
      await zreq(s, 'session.kill', { sessionId: trustId }).catch(() => {});
      await zreq(s, 'session.remove', { sessionId: trustId }).catch(() => {});
      trustId = null;
      step('fix 1280 (e): in a repository\'s subfolder the card asks Trust this repository?, names the repository\'s root and leaves by No, exit');
    } else console.log('[verify] note: fix 1280 (e) skipped, the old dialog');
    // The pane back on the session it held, on the current revision.
    const now808 = await getLayout(s);
    await zreq(s, 'layout.set', { layout: { ...now808, root: before808.root, focusedPaneId: before808.focusedPaneId } });
  });

  await block('remote', async () => {
    // M9 fixes 889 and 890: (a) a shell playing Claude in the first pane,
    // on the chat face.
    const remoteDir = path.join(emeraldHome, 'chat-889');
    fs.mkdirSync(remoteDir, { recursive: true });
    const remoteFixture = path.join(remoteDir, 'fixture.jsonl');
    fs.writeFileSync(remoteFixture, [userLine('turn on remote control', 0), asstLine([{ type: 'text', text: 'Ready.' }], 1)].join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: remoteDir, cols: 120, rows: 30 });
    remoteId = spawned.session.id;
    const remotePane = leaves(await getLayout(s))[0].id;
    await bindPane(remotePane, remoteId);
    await s.waitFor(`!!${q(paneSel(remotePane) + ' .term-host')}`, 'the remote stub in the first pane', 10000);
    const postRemote = hookPoster(remoteId, { simId: 'sim-chat-889', cwd: remoteDir, transcript: remoteFixture });
    await startStub(postRemote, remoteId, 'turn on remote control');
    await s.waitFor(`!!${q(paneSel(remotePane) + ' .pane-face-toggle')}`, 'the face button on the remote stub', 10000);
    await toChat(remotePane);
    const RP = paneSel(remotePane);
    const chip889 = () => s.evalJs(`(() => { const c = ${q(RP + ' .chat-chip[data-chip="rc"]')}; return c === null ? null : { word: c.querySelector('.chat-chip-word')?.textContent ?? null, state: c.dataset.state ?? null, title: c.title }; })()`);
    const shown = async () => (await screen(remoteId)).rows.filter((r) => r.trim() !== '').slice(-6);
    const waitChip = async (word, state, what) => {
      try {
        await s.waitFor(`(() => { const c = ${q(RP + ' .chat-chip[data-chip="rc"]')}; return !!c && c.querySelector('.chat-chip-word')?.textContent === ${JSON.stringify(word)} && c.dataset.state === ${JSON.stringify(state)}; })()`, what, 5000);
      } catch (err) {
        throw new Error(`${err.message}: chip ${JSON.stringify(await chip889())}, screen ${JSON.stringify(await shown())}`);
      }
    };

    // (a2) M9 fix 923: before any connect line, the chip's click shows the
    // terminal, and /remote-control with no pill on the screen brings the
    // bar. One command in the stub: the pill until a key, then the mode row
    // alone and a Read-Host for the send.
    await typeRaw(
      remoteId,
      `$r = ('  ' + [char]0x23F8 + ' manual mode on (shift+tab to cycle)' + (' ' * 10)); cls; Write-Host ''; Write-Host ($r + '/rc active'); $null = [Console]::ReadKey($true); cls; Write-Host ''; Write-Host $r; $x = Read-Host; cls; Write-Host ('got ' + $x); Read-Host | Out-Null\r`,
    );
    await waitChip('/rc active', 'active', 'fix 923: the chip reads /rc active');
    expect((await chip889()).title === 'Remote Control; its link is in the terminal', `fix 923: no link read yet, the chip's title says it is in the terminal, got ${JSON.stringify(await chip889())}`);
    await s.evalJs(`${q(RP + ' .chat-chip[data-chip="rc"]')}.click()`);
    await s.waitFor(`${q(RP)}.dataset.face === undefined`, 'fix 923 (2): the chip with no link read shows the terminal', 5000);
    await toChat(remotePane);
    step("fix 923 (2): with no connect line read, the rc chip's click turns the pane to its terminal, where the link is");
    await typeRaw(remoteId, ' ');
    await s.waitFor(`!${q(RP + ' .chat-chip[data-chip="rc"]')}`, 'fix 923: the chip gone with the pill', 5000);
    const boxA2 = RP + ' .chat-box';
    await s.evalJs(`${q(boxA2)}.focus()`);
    await s.waitFor(`document.activeElement === ${q(boxA2)}`, 'fix 923: the remote box holds the keyboard', 5000);
    await s.type('/remote');
    await s.waitFor(`document.querySelector('.chat-menu .chat-menu-row[data-active="true"]')?.dataset.name === '/remote-control'`, 'fix 923 (1): the menu on /remote-control', 5000);
    await s.key('Enter', 'Enter', 13);
    {
      const until = Date.now() + 10000;
      while (Date.now() < until && !(await screen(remoteId)).rows.some((r) => r.trim() === 'got /remote-control')) await sleep(200);
      expect((await screen(remoteId)).rows.some((r) => r.trim() === 'got /remote-control'), `fix 923 (1): the stub got /remote-control, got ${JSON.stringify(await shown())}`);
    }
    try {
      await s.waitFor(`!!${q(RP + ' .chat-fallback')}`, 'fix 923 (1): the bar', 3000);
    } catch {
      expect(false, 'fix 923 (1): /remote-control sent with no pill on the screen brings the fallback bar');
    }
    step("fix 923 (1): /remote-control sent with no pill on the screen brings the bar, for the terminal's one-time Enable Remote Control");
    // The bar gone before (e) reads its own; then the command ends. A
    // command's end at the prompt drops this stub's face (fix 360), while
    // ask-once ends commands on its stub and stays on the chat face.
    await s.evalJs(`${q(RP + ' .chat-fallback-show')}.click()`);
    await s.waitFor(`${q(RP)}.dataset.face === undefined`, 'fix 923: the terminal face', 5000);
    await toChat(remotePane);
    await typeRaw(remoteId, '\r');
    await waitRecord(remoteId, (r) => r.command?.state !== 'running', 'fix 923: the stub\'s command ended at the prompt', 10000);
    await sleep(1000);
    if (!(await s.evalJs(`!!${q(RP + ' .pane-face-toggle')}`))) {
      console.log("[verify] fix 923: the command's end unbound the remote stub (fix 360); started again");
      await startStub(postRemote, remoteId, 'turn on remote control');
      await s.waitFor(`!!${q(RP + ' .pane-face-toggle')}`, 'fix 923: the face button back on the remote stub', 10000);
    } else {
      console.log("[verify] fix 923: the command's end kept the remote stub's face");
    }
    await toChat(remotePane);

    // (b) Remote control's connect line lands in the transcript ten minutes
    // after the reply: a divider in the turn with its link, the prompt row's
    // length untouched. Port 9 is the discard port, as in the beside block.
    const url889 = 'http://127.0.0.1:9/889';
    const said889 = `/remote-control is active · Continue here, on your phone, or at ${url889}`;
    await s.waitFor(`!!${q(RP + ' .chat-prompt-time')}`, 'the prompt row\'s time', 5000);
    const timeBefore = await s.evalJs(`${q(RP + ' .chat-prompt-time')}.textContent`);
    fs.appendFileSync(remoteFixture, line({ type: 'system', subtype: 'bridge_status', content: said889, url: url889, isMeta: false, timestamp: at(600), uuid: 'verify-889' }) + '\n');
    const notes889 = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(RP + ' .chat-command-note')})].map((n) => ({ text: n.querySelector('.chat-command-note-text')?.textContent ?? null, url: n.dataset.url ?? null, link: n.querySelector('a.chat-command-note-link')?.getAttribute('href') ?? null }))`);
    try {
      await s.waitFor(`(() => { const n = document.querySelectorAll(${JSON.stringify(RP + ' .chat-command-note')}); return n.length === 1 && n[0].querySelector('.chat-command-note-text')?.textContent === ${JSON.stringify(said889)} && !!n[0].querySelector(${JSON.stringify(`a.chat-command-note-link[href="${url889}"]`)}); })()`, 'fix 889 (b): the connect line drawn as a divider with its link', 5000);
    } catch (err) {
      throw new Error(`${err.message}: notes ${JSON.stringify(await notes889())}`);
    }
    const timeAfter = await s.evalJs(`${q(RP + ' .chat-prompt-time')}.textContent`);
    expect(timeAfter === timeBefore, `fix 889: the connect line drawn as a divider with its link, the turn's length not stretched to it, got ${JSON.stringify([timeBefore, timeAfter])}`);
    step('fix 889 (b): remote control\'s connect line is a divider in its turn with the link, the turn\'s length untouched');

    // (c) The divider's link Ctrl+clicked opens a browser pane beside.
    const link889 = `${q(RP + ` a.chat-command-note-link[href="${url889}"]`)}`;
    const leafWith = async (view) => leaves(await getLayout(s)).find((p) => JSON.stringify(p.view) === JSON.stringify(view)) ?? null;
    const waitLeaf = async (view, what) => {
      const until = Date.now() + 5000;
      while ((await leafWith(view)) === null && Date.now() < until) await sleep(150);
      const leaf = await leafWith(view);
      expect(leaf !== null, `${what}, got ${JSON.stringify(leaves(await getLayout(s)).map((p) => p.view))}`);
      return leaf;
    };
    const closePane = async (id) => {
      await s.evalJs(`${q(`[data-pane-id=${JSON.stringify(id)}] .pane-hide`)}.click()`);
      await s.waitFor(`!${q(`[data-pane-id=${JSON.stringify(id)}]`)}`, 'the pane beside closed', 5000);
    };
    const panesBefore = await s.evalJs(`document.querySelectorAll('.pane').length`);
    await s.evalJs(`${link889}.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ctrlKey: true }))`);
    const page889 = await waitLeaf({ kind: 'browser', url: url889 }, 'fix 889 (c): the Ctrl+click opened a browser pane on the divider\'s link');
    {
      const split = ((node) => {
        const find = (n) => (n.kind !== 'split' ? null : n.first.id === page889.id || n.second.id === page889.id ? n : (find(n.first) ?? find(n.second)));
        return find(node);
      })((await getLayout(s)).root);
      expect(split !== null && split.first.id === remotePane && split.second.id === page889.id, `fix 889 (c): the browser pane beside the chat's pane, got ${JSON.stringify(split && { first: split.first.id, second: split.second.id })}`);
    }
    await closePane(page889.id);
    await s.waitFor(`document.querySelectorAll('.pane').length === ${panesBefore}`, 'the panes back as they were', 5000);
    step('fix 889 (c): the divider\'s link Ctrl+clicked opens a browser pane beside the chat\'s pane');

    // (d) The rc chip through its states, all inside one command in the
    // stub, since the command's end at the prompt drops the face (fix 360).
    // The pane's terminal is about 80 columns (the harness pane is 678 px),
    // so the mode row is padded short of that and the pill stays on its row.
    await typeRaw(
      remoteId,
      `$r = ('  ' + [char]0x23F8 + ' manual mode on (shift+tab to cycle)' + (' ' * 10)); cls; Write-Host ''; Write-Host ($r + '/rc connecting' + [char]0x2026); $null = [Console]::ReadKey($true); cls; Write-Host ''; Write-Host ($r + '/rc active'); $null = [Console]::ReadKey($true); cls; Write-Host ''; Write-Host ($r + '/rc'); $x = Read-Host; cls; Write-Host ('got ' + $x); Read-Host | Out-Null\r`,
    );
    await waitChip('/rc connecting…', 'connecting', 'fix 889 (d): the chip reads /rc connecting…');
    await typeRaw(remoteId, ' ');
    await waitChip('/rc active', 'active', 'fix 889 (d): the chip reads /rc active');
    expect((await chip889()).title === url889, `fix 889 (d): the chip's title is the divider's link, got ${JSON.stringify(await chip889())}`);
    await typeRaw(remoteId, ' ');
    {
      const until = Date.now() + 5000;
      while (Date.now() < until && !(await screen(remoteId)).rows.some((r) => r.trimEnd().endsWith(' /rc'))) await sleep(150);
      expect((await screen(remoteId)).rows.some((r) => r.trimEnd().endsWith(' /rc')), `fix 889 (d): the bare /rc on the screen, got ${JSON.stringify(await shown())}`);
    }
    await sleep(2000);
    {
      const c = await chip889();
      expect(c !== null && c.word === '/rc active' && c.state === 'active', `fix 889 (d): the bare /rc reads as active, got ${JSON.stringify(c)}`);
    }
    await s.screenshot('m9-chat-fix889-rc.png');
    const mainLog = path.join(emeraldHome, 'logs', 'main.log');
    const held889 = () => {
      try {
        return fs.readFileSync(mainLog, 'utf8').split('\n').filter((l) => l.includes(`link held under a private EMERALD_HOME: ${url889}`)).length;
      } catch {
        return 0;
      }
    };
    const heldBefore = held889();
    await s.evalJs(`${q(RP + ' .chat-chip[data-chip="rc"]')}.click()`);
    {
      const until = Date.now() + 3000;
      while (held889() <= heldBefore && Date.now() < until) await sleep(100);
    }
    expect(held889() === heldBefore + 1, `fix 889 (d): the chip's click sent its link to the browser, got ${held889() - heldBefore} held lines`);
    step('fix 889 (d): the rc chip reads the pill off the screen, connecting then active, the bare /rc as active, its title the link and its click the browser');

    // (e) /remote-control from the menu, its send while the chip reads
    // active bringing the bar; the stub's Read-Host takes the send.
    const box889 = RP + ' .chat-box';
    await s.evalJs(`${q(box889)}.focus()`);
    await s.waitFor(`document.activeElement === ${q(box889)}`, 'the remote box holds the keyboard', 5000);
    const activeRow889 = () => s.evalJs(`(() => { const r = document.querySelector('.chat-menu .chat-menu-row[data-active="true"]'); return r === null ? null : { name: r.dataset.name ?? null, hint: r.dataset.hint ?? null, section: r.dataset.section ?? null, shownHint: r.querySelector('.chat-menu-hint')?.textContent ?? null, desc: r.querySelector('.chat-menu-desc')?.textContent ?? null }; })()`);
    await s.type('/remote');
    try {
      await s.waitFor(`document.querySelector('.chat-menu .chat-menu-row[data-active="true"]')?.dataset.name === '/remote-control'`, 'fix 890 (e): the menu on /remote-control', 5000);
    } catch (err) {
      throw new Error(`${err.message}: ${JSON.stringify(await activeRow889())}`);
    }
    {
      const row = await activeRow889();
      expect(row.hint === '[name]' && row.shownHint === '[name]' && row.section === 'sent' && row.desc === 'Control this session from your phone or claude.ai/code', `fix 890 (e): the /remote-control row with its hint and Claude Code's description, got ${JSON.stringify(row)}`);
    }
    await s.key('Enter', 'Enter', 13);
    {
      const until = Date.now() + 10000;
      while (Date.now() < until && !(await screen(remoteId)).rows.some((r) => r.trim() === 'got /remote-control')) await sleep(200);
      expect((await screen(remoteId)).rows.some((r) => r.trim() === 'got /remote-control'), `fix 890 (e): the stub got /remote-control, got ${JSON.stringify(await shown())}`);
    }
    try {
      await s.waitFor(`!!${q(RP + ' .chat-fallback')}`, 'fix 890: the bar', 3000);
    } catch {
      expect(false, `fix 890: /remote-control sent while the chip reads active brings the fallback bar, got ${JSON.stringify({ chip: await chip889(), bar: false })}`);
    }
    await s.waitFor(`!${q(RP + ' .chat-chip[data-chip="rc"]')}`, 'fix 890 (e): the chip gone with the pill', 5000);
    step('fix 890 (e): /remote-control is a sent row with its hint and Claude Code\'s description, and its send while the chip reads active brings the bar; the chip goes with the pill');

    // (f) The stub's command ends at its prompt.
    await typeRaw(remoteId, '\r');
    await waitRecord(remoteId, (r) => r.command?.state !== 'running', 'the remote stub\'s command ended at the prompt', 10000);
  });

  await block('notices', async () => {
    // M9 fix 1211: the rows Claude Code draws between its prompt box and its
    // mode row show under the chat box. A stub of its own, rebound into the
    // first pane as the remote block does.
    const noticesDir = path.join(emeraldHome, 'chat-1211');
    fs.mkdirSync(noticesDir, { recursive: true });
    const noticesFixture = path.join(noticesDir, 'fixture.jsonl');
    fs.writeFileSync(noticesFixture, [userLine('show the notices', 0), asstLine([{ type: 'text', text: 'Shown.' }], 1)].join('\n') + '\n');
    const spawned1211 = await zreq(s, 'session.spawn', { kind: 'shell', cwd: noticesDir, cols: 120, rows: 30 });
    noticesId = spawned1211.session.id;
    const noticesPane = leaves(await getLayout(s))[0].id;
    await bindPane(noticesPane, noticesId);
    await s.waitFor(`!!${q(paneSel(noticesPane) + ' .term-host')}`, 'the notices stub in the first pane', 10000);
    const post1211 = hookPoster(noticesId, { simId: 'sim-chat-1211', cwd: noticesDir, transcript: noticesFixture });
    await startStub(post1211, noticesId, 'show the notices');
    await s.waitFor(`!!${q(paneSel(noticesPane) + ' .pane-face-toggle')}`, 'the face button on the notices stub', 10000);
    await toChat(noticesPane);
    const NP = paneSel(noticesPane);
    const shown1211 = async () => (await screen(noticesId)).rows.filter((r) => r.trim() !== '').slice(-6);
    const rows1211 = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(NP + ' .chat-notices .chat-notice')})].map((n) => ({ text: n.textContent, warn: n.dataset.warn !== undefined }))`);
    const waitRows = async (want, what) => {
      try {
        await s.waitFor(`JSON.stringify([...document.querySelectorAll(${JSON.stringify(NP + ' .chat-notices .chat-notice')})].map((n) => ({ text: n.textContent, warn: n.dataset.warn !== undefined }))) === ${JSON.stringify(JSON.stringify(want))}`, what, 5000);
      } catch (err) {
        throw new Error(`${err.message}: rows ${JSON.stringify(await rows1211())}, screen ${JSON.stringify(await shown1211())}`);
      }
    };
    // The colour of a probe span inside .chat-notices set to a CSS value.
    const probe1211 = (value) => s.evalJs(`(() => { const p = document.createElement('span'); p.textContent = 'x'; p.style.color = ${JSON.stringify(value)}; document.querySelector(${JSON.stringify(NP + ' .chat-notices')}).appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; })()`);
    const color1211 = (i) => s.evalJs(`getComputedStyle(document.querySelectorAll(${JSON.stringify(NP + ' .chat-notices .chat-notice')})[${i}]).color`);

    await typeRaw(
      noticesId,
      `$r = [string][char]0x2500 * 40; $p = [string][char]0x276F; $w = [string][char]0x26A0; $m = ('  ' + [char]0x23F5 + [char]0x23F5 + ' auto mode on (shift+tab to cycle)'); cls; Write-Host 'done'; Write-Host $r; Write-Host $p; Write-Host $r; Write-Host ('  ' + $w + ' demo-mod: sent 10:30'); Write-Host ''; Write-Host $m; $null = [Console]::ReadKey($true); cls; Write-Host 'done'; Write-Host $r; Write-Host $p; Write-Host $r; Write-Host ('  ' + $w + ' demo-mod: sent 10:30'); Write-Host '  Plain notice'; Write-Host ''; Write-Host $m; $null = [Console]::ReadKey($true); cls; Write-Host 'done'; Write-Host $r; Write-Host $p; Write-Host $r; Write-Host ''; Write-Host $m; Read-Host | Out-Null\r`,
    );
    // (a) The mod's row, in the warning colour, and a same-rows read changes nothing.
    await waitRows([{ text: '⚠ demo-mod: sent 10:30', warn: true }], 'fix 1211 (a): the mod\'s row under the chat box');
    expect(await s.evalJs(`document.querySelector(${JSON.stringify(NP + ' .chat-notices')})?.nextElementSibling?.classList.contains('chat-foot') === true`), 'fix 1211 (a): the notices sit right before the foot');
    {
      const warn = await color1211(0);
      const accent = await probe1211('var(--notice-warn)');
      const dim = await probe1211('var(--muted)');
      expect(warn === accent && warn !== dim, `fix 1211 (a): the ⚠ row takes --notice-warn, not --muted, got ${JSON.stringify({ warn, accent, dim })}`);
    }
    await s.evalJs(`(() => { const el = document.querySelector(${JSON.stringify(NP + ' .chat-notices')}); window.__notices1211 = { el, mutations: 0 }; new MutationObserver((l) => { window.__notices1211.mutations += l.length; }).observe(el, { childList: true, subtree: true, characterData: true, attributes: true }); })()`);
    await sleep(2500);
    {
      const r = await s.evalJs(`({ mutations: window.__notices1211.mutations, same: window.__notices1211.el === document.querySelector(${JSON.stringify(NP + ' .chat-notices')}) && document.contains(window.__notices1211.el) })`);
      expect(r.mutations === 0 && r.same, `fix 1211 (a): two reads with the same rows changed nothing and kept the element, got ${JSON.stringify(r)}`);
    }
    step('fix 1211 (a): a mod\'s row under the prompt box shows under the chat box in the warning colour, and a read with the same rows changes nothing');

    // (b) A second row, plain and dim.
    await typeRaw(noticesId, ' ');
    await waitRows([{ text: '⚠ demo-mod: sent 10:30', warn: true }, { text: 'Plain notice', warn: false }], 'fix 1211 (b): two rows in screen order');
    {
      const plain = await color1211(1);
      const dim = await probe1211('var(--muted)');
      expect(plain === dim, `fix 1211 (b): the plain row is dim, got ${JSON.stringify({ plain, dim })}`);
    }
    await s.screenshot('m9-chat-fix1211-notices.png');
    step('fix 1211 (b): two rows in the band show in order, the plain one dim');

    // (c) The band clears.
    await typeRaw(noticesId, ' ');
    try {
      await s.waitFor(`!document.querySelector(${JSON.stringify(NP + ' .chat-notices')})`, 'fix 1211 (c): the notices gone', 5000);
    } catch (err) {
      throw new Error(`${err.message}: rows ${JSON.stringify(await rows1211())}, screen ${JSON.stringify(await shown1211())}`);
    }
    step('fix 1211 (c): the band cleared, the rows go');

    // (d) The stub's command ends at its prompt.
    await typeRaw(noticesId, '\r');
    await waitRecord(noticesId, (r) => r.command?.state !== 'running', 'the notices stub\'s command ended at the prompt', 10000);
  });

  await block('narrow', async () => {
    // M9 fix 1147: a chat pane narrower than its foot row. A stub in the
    // left pane of a split, an empty pane beside it, the width set by the
    // split's ratio alone.
    const before1147 = await getLayout(s);
    const narrowDir = path.join(emeraldHome, 'chat-1147');
    fs.mkdirSync(narrowDir, { recursive: true });
    const narrowFixture = path.join(narrowDir, 'fixture.jsonl');
    const narrowLines = [userLine('narrow the pane', 0), asstLine([{ type: 'thinking', thinking: '', signature: 'x' }], 1, { thinkingDurationMs: 1000 }), asstLine([{ type: 'text', text: 'Narrowed.' }], 2)];
    fs.writeFileSync(narrowFixture, narrowLines.join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: narrowDir, cols: 120, rows: 30 });
    narrowId = spawned.session.id;
    await zreq(s, 'layout.set', {
      layout: {
        ...before1147,
        focusedPaneId: 'n1147-a',
        root: {
          kind: 'split',
          id: 'n1147',
          direction: 'row',
          ratio: 0.95,
          first: { kind: 'pane', id: 'n1147-a', sessionId: narrowId, view: null },
          second: { kind: 'pane', id: 'n1147-b', sessionId: null, view: null },
        },
      },
    });
    const NP = paneSel('n1147-a');
    await s.waitFor(`!!${q(NP + ' .term-host')}`, 'the narrow stub in its pane', 10000);
    const postNarrow = hookPoster(narrowId, { simId: 'sim-chat-1147', cwd: narrowDir, transcript: narrowFixture });
    await startStub(postNarrow, narrowId, 'narrow the pane');
    await s.waitFor(`!!${q(NP + ' .pane-face-toggle')}`, 'the face button on the narrow stub', 10000);
    await toChat('n1147-a');
    const narrowCwd = (await record(narrowId)).cwd;
    const narrowFile = path.join(narrowCwd, 'narrow.ts');
    fs.appendFileSync(
      narrowFixture,
      [asstLine([useOf('e1147', 'Edit', { file_path: narrowFile, old_string: 'a', new_string: 'b' })], 3), resultOf('e1147', 'ok', 4, { toolUseResult: { filePath: narrowFile, structuredPatch: [{ lines: ['-a', '+b'] }] } })].join('\n') + '\n',
    );
    await postNarrow({ hook_event_name: 'StatusLine', model: { id: 'claude-opus-5-6', display_name: 'Opus 5.6' }, effort: { level: 'medium' } });
    await typeRaw(narrowId, `$m = @(('  ' + [char]0x23F8 + ' manual mode on'), ('  ' + [char]0x23F5 + [char]0x23F5 + ' accept edits on (shift+tab to cycle)'), ('  ' + [char]0x23F8 + ' plan mode on (shift+tab to cycle)')); $i = 0; Write-Host $m[0]; while ($i -lt 2) { $k = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown'); if ($k.VirtualKeyCode -eq 9) { $i += 1; Write-Host $m[$i] } }; Write-Host ('tabs ' + $i)\r`);
    const chipsSeen = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(NP + ' .chat-chip')})].map((c) => c.dataset.chip + '=' + (c.querySelector('.chat-chip-word')?.textContent ?? ''))`);
    const waitNarrowChip = async (chip, want) => {
      try {
        await s.waitFor(`${q(NP + ` .chat-chip[data-chip="${chip}"] .chat-chip-word`)}?.textContent === ${JSON.stringify(want)}`, `the ${chip} chip reading ${want}`, 5000);
      } catch (err) {
        throw new Error(`${err.message}: record cwd ${narrowCwd}, chips ${JSON.stringify(await chipsSeen())}`);
      }
    };
    await waitNarrowChip('view', 'Normal');
    await s.waitFor(`!!${q(NP + ' .chat-chip[data-chip="diff"]')}`, 'the diff chip', 5000).catch(async (err) => {
      throw new Error(`${err.message}: record cwd ${narrowCwd}, chips ${JSON.stringify(await chipsSeen())}`);
    });
    await waitNarrowChip('model', 'Opus 5.6 · medium');
    await waitNarrowChip('mode', 'Manual');
    const geo1147 = () =>
      s.evalJs(`(() => {
        const pane = ${q(NP)};
        const pr = pane.getBoundingClientRect();
        const foot = pane.querySelector('.chat-foot');
        const fr = foot.getBoundingClientRect();
        const y = fr.top + fr.height / 2;
        const kids = [...foot.children].map((c) => {
          const b = c.getBoundingClientRect();
          const rest = c.querySelector('.chat-chip-rest');
          const caret = c.querySelector('.chat-chip-caret');
          return { cls: c.className, chip: c.dataset.chip ?? null, display: getComputedStyle(c).display, left: b.left, right: b.right, width: b.width, lead: c.querySelector('.chat-chip-lead')?.textContent ?? null, rest: rest === null ? null : getComputedStyle(rest).display, caret: caret === null ? null : getComputedStyle(caret).display, title: c.title ?? null };
        });
        const view = pane.querySelector('.chat-view');
        const wrap = pane.querySelector('.term-wrap');
        const stop = pane.querySelector('.chat-stop');
        const sw = pane.querySelector('.chat-send-word');
        const tw = pane.querySelector('.chat-stop-word');
        const xs = [];
        for (let x = Math.max(0, pr.left - 40); x < pr.left; x += 2) xs.push(x);
        for (let x = pr.right + 1; x <= pr.right + 120; x += 2) xs.push(x);
        const stray = xs.filter((x) => document.elementFromPoint(x, y)?.closest('.pane')?.dataset.paneId === 'n1147-a');
        return {
          left: pr.left, right: pr.right, width: pr.width, y, kids, stray,
          dockPad: getComputedStyle(pane.querySelector('.chat-dock')).paddingLeft,
          viewClip: getComputedStyle(view).overflowX, wrapClip: getComputedStyle(wrap).overflowX,
          sendWord: sw === null ? null : getComputedStyle(sw).display, stopWord: tw === null ? null : getComputedStyle(tw).display,
          stopBefore: stop === null ? null : getComputedStyle(stop, '::before').content,
        };
      })()`);
    const drawn = (g) => g.kids.filter((k) => k.display !== 'none' && k.width > 0);
    const byChip = (g, chip) => g.kids.find((k) => k.chip === chip);
    const insideAll = (g) => drawn(g).every((k) => k.left >= g.left - 0.5 && k.right <= g.right + 0.5);
    const widths = (g) => drawn(g).map((k) => `${k.chip ?? k.cls} ${Math.round(k.width)}`).join(', ');
    const rowSum = (g, skip) => {
      const ks = drawn(g).filter((k) => !skip.includes(k.chip ?? k.cls));
      return Math.ceil(ks.reduce((n, k) => n + k.width, 0) + 6 * (ks.length - 1) + 48);
    };
    const widthAt = async (ratio, lo, hi) => {
      const lay = await getLayout(s);
      const setRatio = (n) => (n.kind === 'split' ? (n.id === 'n1147' ? { ...n, ratio } : { ...n, first: setRatio(n.first), second: setRatio(n.second) }) : n);
      await zreq(s, 'layout.set', { layout: { ...lay, root: setRatio(lay.root) } });
      try {
        await s.waitFor(`(() => { const w = ${q(NP)}.getBoundingClientRect().width; return w >= ${lo} && w <= ${hi}; })()`, `the narrow pane between ${lo} and ${hi} px`, 3000);
      } catch (err) {
        throw new Error(`${err.message}: got ${(await geo1147()).width}`);
      }
    };
    const working = async () => {
      await postNarrow({ hook_event_name: 'UserPromptSubmit', prompt: 'keep going' });
      await s.waitFor(`!!${q(NP + ' .chat-stop')}`, 'Stop while working', 3000);
    };
    const idle = async () => {
      await postNarrow({ hook_event_name: 'Stop', stop_hook_active: false });
      await s.waitFor(`!${q(NP + ' .chat-stop')}`, 'Stop gone when idle', 3000);
    };

    // (a) the full row, wide.
    await widthAt(0.95, 460, 2000);
    await working();
    const ga = await geo1147();
    expect(ga.width >= 460, `fix 1147 (a): the pane is 460 px or more, got ${ga.width}`);
    const dnA = drawn(ga).map((k) => k.chip);
    expect(['mode', 'model', 'view', 'diff'].every((c) => dnA.includes(c)), `fix 1147 (a): mode, model, view and diff drawn, got ${JSON.stringify(dnA)}`);
    expect(['mode', 'model', 'view'].every((c) => byChip(ga, c).rest !== 'none' && byChip(ga, c).caret !== 'none'), `fix 1147 (a): the menu chips' rest and caret drawn, got ${JSON.stringify(ga.kids.map((k) => [k.chip, k.rest, k.caret]))}`);
    expect(insideAll(ga) && ga.stray.length === 0, `fix 1147 (a): every drawn child inside the pane and nothing stray, got ${JSON.stringify({ left: ga.left, right: ga.right, kids: ga.kids.map((k) => [k.chip ?? k.cls, k.left, k.right]), stray: ga.stray })}`);
    const full = rowSum(ga, ['chat-hint', 'diff']);
    console.log(`[verify] note: fix 1147 full working row at ${Math.round(ga.width)} px: ${widths(ga)}, ${full} px`);
    expect(full <= 450, `fix 1147 (a): the full working row is ${full} px, over the 450 px the CSS assumes; raise 450 to ${Math.ceil(full / 10) * 10} in style.css and here`);
    step(`fix 1147 (a): at ${Math.round(ga.width)} px the foot row shows its chips whole, inside the pane`);
    const bPane = await s.evalJs(`${q(paneSel('n1147-b'))}.getBoundingClientRect().width`);
    const total = ga.width + bPane;
    await typeRaw(narrowId, '\t');
    await waitNarrowChip('mode', 'Accept edits');

    // (b) a four-pane row's width.
    await widthAt(335 / total, 325, 380);
    const gb = await geo1147();
    const dnB = drawn(gb).map((k) => k.chip ?? k.cls);
    const leadsB = ['mode', 'model', 'view'].map((c) => byChip(gb, c).lead);
    expect(JSON.stringify(leadsB) === '["Accept","Opus 5.6","N"]', `fix 1147 (b): the leads, got ${JSON.stringify(leadsB)}`);
    expect(['mode', 'model', 'view'].every((c) => byChip(gb, c).rest === 'none' && byChip(gb, c).caret === 'none' && drawn(gb).includes(byChip(gb, c))), `fix 1147 (b): the menu chips drawn with rest and caret none, got ${JSON.stringify(gb.kids.map((k) => [k.chip, k.display, k.rest, k.caret]))}`);
    expect(['rc', 'agents', 'diff'].every((c) => byChip(gb, c) === undefined || byChip(gb, c).display === 'none'), `fix 1147 (b): rc, agents and diff gone, got ${JSON.stringify(dnB)}`);
    expect(dnB.includes('chat-attach') && dnB.includes('chat-hint') && dnB.includes('secondary chat-stop') && gb.sendWord !== 'none', `fix 1147 (b): paperclip, hint, Stop and Send's word drawn, got ${JSON.stringify(dnB)}`);
    expect(insideAll(gb) && gb.stray.length === 0, `fix 1147 (b): every drawn child inside the pane and nothing stray, got ${JSON.stringify({ left: gb.left, right: gb.right, kids: gb.kids.map((k) => [k.chip ?? k.cls, k.display, k.left, k.right]), stray: gb.stray })}`);
    const titlesB = ['mode', 'model', 'view'].map((c) => byChip(gb, c).title);
    expect(titlesB[0].startsWith('Accept edits: ') && titlesB[1].startsWith('Opus 5.6 · medium: ') && titlesB[2].startsWith('Normal: '), `fix 1147 (b): the titles lead with the full words, got ${JSON.stringify(titlesB)}`);
    const short = rowSum(gb, ['chat-hint']);
    console.log(`[verify] note: fix 1147 short working row at ${Math.round(gb.width)} px: ${widths(gb)}, ${short} px`);
    expect(short <= 320, `fix 1147 (b): the short working row is ${short} px, over the 320 px the CSS assumes; a four-pane row would lose its model chip`);
    step(`fix 1147 (b): at ${Math.round(gb.width)} px, a four-pane row's width, the mode, model and view chips show Accept, Opus 5.6 and N with their full words in their titles, the model chip whole, the row inside the pane`);
    await idle();

    // (c) under 320 px.
    await widthAt(260 / total, 210, 310);
    const gc = await geo1147();
    const dnC = drawn(gc).map((k) => k.chip ?? k.cls);
    expect(gc.kids.filter((k) => k.cls.includes('chat-chip')).every((k) => k.display === 'none'), `fix 1147 (c): every chip gone, got ${JSON.stringify(dnC)}`);
    expect(dnC.includes('chat-attach') && dnC.includes('chat-hint') && gc.sendWord !== 'none', `fix 1147 (c): the paperclip, the hint and Send's word drawn, got ${JSON.stringify(dnC)}`);
    expect(gc.dockPad === '24px', `fix 1147 (c): the dock's sides 24px, got ${gc.dockPad}`);
    expect(insideAll(gc) && gc.stray.length === 0, `fix 1147 (c): every drawn child inside the pane and nothing stray, got ${JSON.stringify({ left: gc.left, right: gc.right, kids: gc.kids.map((k) => [k.chip ?? k.cls, k.display, k.left, k.right]), stray: gc.stray })}`);
    step('fix 1147 (c): under 320 px the chips go, the paperclip, the hint and Send\'s word stay, the row inside the pane');

    // (d) under 200 px.
    await widthAt(120 / total, 80, 180);
    await working();
    const gd = await geo1147();
    const dnD = drawn(gd).map((k) => k.chip ?? k.cls);
    expect(gd.kids.find((k) => k.cls.includes('chat-attach')).display === 'none' && gd.kids.find((k) => k.cls.includes('chat-hint')).display === 'none' && gd.sendWord === 'none' && gd.stopWord === 'none', `fix 1147 (d): the paperclip, the hint and both words gone, got ${JSON.stringify(dnD)}`);
    expect(gd.stopBefore === '"■"', `fix 1147 (d): Stop's glyph, got ${gd.stopBefore}`);
    expect(gd.dockPad === '4px', `fix 1147 (d): the dock's sides 4px, got ${gd.dockPad}`);
    expect(dnD.includes('secondary chat-stop') && dnD.includes('chat-send') && insideAll(gd) && gd.stray.length === 0, `fix 1147 (d): Stop and Send drawn and inside, nothing stray, got ${JSON.stringify({ left: gd.left, right: gd.right, kids: gd.kids.map((k) => [k.chip ?? k.cls, k.display, k.left, k.right]), stray: gd.stray })}`);
    step('fix 1147 (d): under 200 px Send and Stop show their glyphs alone, the paperclip and the hint go, the dock\'s sides are 4 px, the row inside the pane');
    await idle();

    // (e) the clamp.
    await widthAt(0.05, 0, 100);
    const ge = await geo1147();
    const sendE = ge.kids.find((k) => k.cls.includes('chat-send'));
    expect(ge.stray.length === 0 && sendE.right <= ge.right + 0.5 && ge.viewClip === 'clip' && ge.wrapClip === 'clip', `fix 1147 (e): nothing stray, Send's right inside, the view and the wrap clip, got ${JSON.stringify({ stray: ge.stray, sendRight: sendE.right, paneRight: ge.right, view: ge.viewClip, wrap: ge.wrapClip })}`);
    console.log(`[verify] note: fix 1147 (e): Send's left ${Math.round(sendE.left)} against the pane's ${Math.round(ge.left)} at ${Math.round(ge.width)} px`);
    step('fix 1147 (e): at the 0.05 clamp nothing of the chat paints past the pane\'s edges, Send\'s right edge inside it, and the view and the wrap clip');

    // M9 fix 1172: a paste marker Claude Code wrapped onto a second row of
    // its box (read on a real 2.1.325 at 30 columns, the rule 30 long) is
    // one chip. The pane widened first so the terminal does not wrap the
    // stub's own rows.
    await widthAt(0.95, 460, 2000);
    // The mode loop above ends after its second Tab, which the steps
    // before never send: one Tab ends it, so the draw reaches the prompt.
    if (!(await screen(narrowId)).rows.some((r) => r.trim() === 'tabs 2')) {
      await typeRaw(narrowId, '\t');
      const until = Date.now() + 5000;
      while (Date.now() < until && !(await screen(narrowId)).rows.some((r) => r.trim() === 'tabs 2')) await sleep(200);
      expect((await screen(narrowId)).rows.some((r) => r.trim() === 'tabs 2'), `fix 1172: the stub's mode loop ended, got ${JSON.stringify((await screen(narrowId)).rows)}`);
    }
    // The loop ending at the shell's prompt reads as Claude leaving (the
    // box block's rebind); a Stop binds the stub again.
    await waitRecord(narrowId, (r) => r.command == null || r.command.state !== 'running', 'fix 1172: the mode loop ended', 10000);
    await postNarrow({ hook_event_name: 'Stop', stop_hook_active: false });
    await sleep(300);
    await toChat('n1147-a');
    await typeRaw(narrowId, "cls; $r = [string][char]0x2500 * 30; Write-Host $r; Write-Host ([char]0x276F + ' [Pasted text #1 +23'); Write-Host '  lines]'; Write-Host $r; $a = Read-Host\r");
    {
      const until = Date.now() + 5000;
      while (Date.now() < until && !(await screen(narrowId)).rows.some((r) => r.startsWith('❯ [Pasted text #1 +23'))) await sleep(200);
      const rows = (await screen(narrowId)).rows;
      expect(rows.some((r) => r.startsWith('❯ [Pasted text #1 +23')), `fix 1172: the stub drew the wrapped box, got ${JSON.stringify(rows)}`);
    }
    await s.evalJs(`window.dispatchEvent(new CustomEvent('emerald:chat-paste', { detail: { sessionId: ${JSON.stringify(narrowId)} } }))`);
    const chips1172 = `[...document.querySelectorAll(${JSON.stringify(NP + ' .chat-paste-chip')})].map((c) => c.querySelector('.chat-paste-chip-label')?.textContent ?? null)`;
    try {
      await s.waitFor(`(() => { const cs = ${chips1172}; return cs.length === 1 && cs[0] === 'Pasted text #1 · 23 lines'; })()`, 'fix 1172: one paste chip off the wrapped marker', 5000);
    } catch (err) {
      throw new Error(`${err.message}: chips ${JSON.stringify(await s.evalJs(chips1172))}, hint ${JSON.stringify(await s.evalJs(`${q(NP + ' .chat-hint')}?.textContent ?? null`))}, screen ${JSON.stringify((await screen(narrowId)).rows)}`);
    }
    step('fix 1172: a paste marker Claude Code wrapped onto a second row of its box shows as one chip, Pasted text #1 · 23 lines');

    await zreq(s, 'session.kill', { sessionId: narrowId });
    await waitRecord(narrowId, (r) => r.state === 'exited', 'the narrow stub ended', 10000);
    narrowId = null;
    const nowLay = await getLayout(s);
    await zreq(s, 'layout.set', { layout: { ...nowLay, root: before1147.root, focusedPaneId: before1147.focusedPaneId } });
  });

  await block('exited', async () => {
    // M9 fix 804: (a) nothing else live, so the restart below stops no
    // real Claude; then a stub on the chat face over a two-turn fixture.
    for (const x of (await zreq(s, 'session.list', {})).sessions.filter((x) => x.state !== 'exited')) {
      await zreq(s, 'session.kill', { sessionId: x.id }).catch(() => {});
      await waitRecord(x.id, (r) => r.state === 'exited', `session ${x.id} exited before the restart`, 10000);
    }
    const exitedDir = path.join(emeraldHome, 'chat-804');
    fs.mkdirSync(exitedDir, { recursive: true });
    const exitedFixture = path.join(exitedDir, 'fixture.jsonl');
    fs.writeFileSync(
      exitedFixture,
      [userLine('first exited turn', 0), asstLine([{ type: 'text', text: 'First kept reply.' }], 1), userLine('second exited turn', 10), asstLine([{ type: 'text', text: 'Second kept reply.' }], 11)].join('\n') + '\n',
    );
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: exitedDir, cols: 120, rows: 30 });
    exitedId = spawned.session.id;
    const lay = await getLayout(s);
    const exitedPane = leaves(lay)[0].id;
    await bindPane(exitedPane, exitedId);
    await s.waitFor(`!!${q(paneSel(exitedPane) + ' .term-host')}`, 'the exited stub in the first pane', 10000);
    const postExited = hookPoster(exitedId, { simId: 'sim-chat-804', cwd: exitedDir, transcript: exitedFixture });
    const bound = await startStub(postExited, exitedId, 'second exited turn');
    const boundPath = bound.transcriptPath;
    await s.waitFor(`!!${q(paneSel(exitedPane) + ' .pane-face-toggle')}`, 'the face button on the exited stub', 10000);
    await toChat(exitedPane);
    const EP = paneSel(exitedPane);
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(EP + ' .chat-reply')}).length === 2`, 'both replies drawn on the live stub', 10000);
    // M9 fix 846: the box names the session before the kill, and again
    // after the Resume below.
    const line846 = `Message session: "${(await record(exitedId)).name}"`;
    await s.waitFor(`${q(EP + ' .chat-box')}?.placeholder.split('\\n')[0] === ${JSON.stringify(line846)}`, 'fix 846: the live box names the session', 3000);
    const read = () =>
      s.evalJs(`(() => {
        const p = ${q(EP)};
        if (!p) return null;
        const view = p.querySelector('.chat-view');
        const timeline = p.querySelector('.chat-timeline');
        return {
          face: p.dataset.face ?? null,
          prompts: p.querySelectorAll('.chat-prompt').length,
          replies: [...p.querySelectorAll('.chat-reply')].map((e) => e.textContent.trim()),
          exited: view?.dataset.exited === '',
          opacity: timeline === null ? null : getComputedStyle(timeline).opacity,
          dock: !!p.querySelector('.chat-dock'),
          box: !!p.querySelector('.chat-box'),
          notice: p.querySelector('[data-exited-notice] .pane-exited-notice-body')?.textContent ?? null,
          // M9 fix 841: the notice's parts on one opaque card inside the pane; Close beside Resume since fix 861.
          card: (() => { const c = p.querySelector('.pane-exited-notice-card'); if (c === null) return null; const cr = c.getBoundingClientRect(); const pr = p.getBoundingClientRect(); return { bg: getComputedStyle(c).backgroundColor, inside: cr.left >= pr.left - 0.5 && cr.right <= pr.right + 0.5 && cr.top >= pr.top - 0.5 && cr.bottom <= pr.bottom + 0.5, parts: !!c.querySelector('.pane-exited-notice-body') && !!c.querySelector('.pane-exited-notice-resume') && !!c.querySelector('.pane-exited-notice-close') }; })(),
        };
      })()`);
    const keptRead = (r) =>
      r !== null &&
      r.face === 'chat' &&
      r.prompts === 2 &&
      JSON.stringify(r.replies) === JSON.stringify(['First kept reply.', 'Second kept reply.']) &&
      r.exited &&
      r.opacity === '0.55' &&
      !r.dock &&
      r.notice === "This session's process has ended; its conversation is kept." &&
      r.card !== null &&
      /^rgb\(\d+, \d+, \d+\)$/.test(r.card.bg) &&
      r.card.inside &&
      r.card.parts;
    const waitKept = async (message) => {
      const until = Date.now() + 5000;
      let r = await read();
      while (Date.now() < until && !keptRead(r)) {
        await sleep(200);
        r = await read();
      }
      expect(keptRead(r), `${message}, got ${JSON.stringify(r)}`);
      return r;
    };

    // (b) Killed under a running daemon: the turns stay, dimmed, under the
    // notice, with no box.
    await zreq(s, 'session.kill', { sessionId: exitedId });
    await waitRecord(exitedId, (r) => r.state === 'exited', 'the exited stub exited', 10000);
    await waitKept('fix 804: a stub killed on the chat face keeps its two turns dimmed under the notice with no box');
    await s.screenshot('m9-chat-fix841-card.png');
    step('fix 804 (b): a stub killed on the chat face keeps its two turns, dimmed to 0.55, under the notice, with no box, on a solid card (fix 841)');

    // (c) After a daemon restart the restored record still names its
    // transcript, so the face draws the same.
    const oldPid = JSON.parse(fs.readFileSync(path.join(emeraldHome, 'daemon.json'), 'utf8')).pid;
    await s.evalJs('window.emerald.restartDaemon()');
    await s.waitFor(`!!document.querySelector('.banner')`, 'disconnected while the daemon restarts');
    await s.waitFor(`!document.querySelector('.banner')`, 'connected again', 15000);
    const newPid = JSON.parse(fs.readFileSync(path.join(emeraldHome, 'daemon.json'), 'utf8')).pid;
    expect(newPid !== oldPid, `fix 804: a new daemon, pid ${oldPid} to ${newPid}`);
    const restored = await waitRecord(exitedId, (r) => r.state === 'exited', 'the exited stub restored', 10000);
    expect(restored.transcriptPath === boundPath, `fix 804: the restored record names its transcript, got ${JSON.stringify(restored.transcriptPath)} for ${JSON.stringify(boundPath)}`);
    await s.waitFor(`${q(EP)}?.dataset.face === 'chat'`, 'the restored stub back on the chat face', 10000);
    await waitKept("fix 804: after a daemon restart the restored stub's chat face draws its two turns dimmed under the notice");
    step(`fix 804 (c): after a daemon restart (pid ${oldPid} to ${newPid}) the restored stub keeps its transcript and its chat face draws the two turns dimmed under the notice`);

    // (d) Resume keeps the transcript until the new process names one, so
    // the face carries on with no blank. The shell stub reads as a shell
    // between the Resume and its SessionStart, so its pane shows the
    // terminal for that moment; a real Claude stays claude throughout, and
    // the read here is the record's path, not the frames.
    await s.evalJs(`${q(EP + ' .pane-exited-notice-resume')}.click()`);
    const resumed = await waitRecord(exitedId, (r) => r.state !== 'exited', 'the exited stub resumed', 10000);
    expect(resumed.transcriptPath === boundPath, `fix 804: the resumed record keeps its transcript until the new process names one, got ${JSON.stringify(resumed.transcriptPath)}`);
    await postExited({ hook_event_name: 'SessionStart', source: 'resume' });
    await postExited({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(exitedId, (r) => r.transcriptPath === boundPath && ['idle', 'done'].includes(r.state), 'the resumed stub bound again', 10000);
    const liveRead = (r) => r !== null && r.face === 'chat' && r.replies.length === 2 && !r.exited && r.box && r.notice === null;
    let after = await read();
    const liveBy = Date.now() + 10000;
    while (Date.now() < liveBy && !liveRead(after)) {
      await sleep(200);
      after = await read();
    }
    expect(liveRead(after), `fix 804: after the Resume and its SessionStart the chat face is live again with both turns, the box and no notice, got ${JSON.stringify(after)}`);
    step('fix 804 (d): Resume kept the transcript on the record, and once the new process started the face carried on live with both turns and its box');
    const box846 = () => s.evalJs(`(() => { const b = ${q(EP + ' .chat-box')}; return b === null ? null : { first: b.placeholder.split('\\n')[0], scrollHeight: b.scrollHeight, clientHeight: b.clientHeight }; })()`);
    const by846 = Date.now() + 3000;
    let r846 = await box846();
    while (Date.now() < by846 && (r846 === null || r846.first !== line846)) {
      await sleep(200);
      r846 = await box846();
    }
    expect(r846 !== null && r846.first === line846, `fix 846: after the kill and the Resume the box names the session again, want ${JSON.stringify(line846)}, got ${JSON.stringify(r846)}`);
    expect(r846.scrollHeight <= r846.clientHeight, `fix 846: the box shows no scrollbar after the Resume, got ${JSON.stringify(r846)}`);
    step('fix 846: after the kill and the Resume the box names the session again, and shows no scrollbar');

    // (e) M9 fix 861: killed again, the card's Close, titled as the title
    // bar's ×, forgets the stub and closes its pane. A real press, which
    // also proves the button takes the pointer through the card's none.
    await zreq(s, 'session.kill', { sessionId: exitedId });
    await waitRecord(exitedId, (r) => r.state === 'exited', 'the stub exited again for Close', 10000);
    await s.waitFor(`!!${q(EP + ' .pane-exited-notice-close')}`, 'fix 861: Close on the exited card', 10000);
    const close861 = await s.evalJs(`(() => { const b = ${q(EP + ' .pane-exited-notice-close')}; const r = b.getBoundingClientRect(); return { text: b.textContent, title: b.title, x: r.x + r.width / 2, y: r.y + r.height / 2, xTitle: ${q(EP + ' .pane-close')}?.title ?? null }; })()`);
    const name861 = (await record(exitedId)).name;
    expect(close861.text === 'Close' && close861.title === close861.xTitle && close861.title.startsWith(`Close: forget ${name861} and `), `fix 861: the card's Close is titled as the title bar's ×, got ${JSON.stringify(close861)}`);
    await s.click(close861.x, close861.y);
    const closedBy = Date.now() + 5000;
    let closed861 = false;
    while (Date.now() < closedBy && !closed861) {
      closed861 = (await zreq(s, 'session.list', {})).sessions.every((x) => x.id !== exitedId) && leaves(await getLayout(s)).every((l) => l.sessionId !== exitedId);
      if (!closed861) await sleep(200);
    }
    expect(closed861, 'fix 861: Close forgot the stub and closed its pane');
    exitedId = null;
    step("fix 861 (e): the exited card's Close, titled as the title bar's ×, forgot the stub and closed its pane");
  });

  await block('plan-doc', async () => {
    // M9 fix 1169: a plan waiting for approval. The stub half: a shell
    // playing Claude whose transcript ends on a pending ExitPlanMode and
    // whose screen draws the plan dialog. The plan's file holds a Tests
    // section the transcript's text does not, so a Tests part in the tab
    // proves the file was read. `exited` may have restarted the daemon and
    // an earlier block's tab may still be open, so this block sets its own
    // layout and reads by selector, never by a tab count.
    const planDir = path.join(emeraldHome, 'chat-1169');
    fs.mkdirSync(planDir, { recursive: true });
    const transcriptText = '# Plan 1169\n\n## Steps\n\n1. Add the reader.\n2. Wire the card.\n';
    const planMd = path.join(planDir, 'plan-1169.md');
    fs.writeFileSync(planMd, `${transcriptText}\n## Tests\n\n- One unit test.\n`);
    const feedback = path.join(planDir, 'feedback.txt');
    fs.rmSync(feedback, { force: true });
    const planFixture = path.join(planDir, 'fixture.jsonl');
    fs.writeFileSync(planFixture, [userLine('plan it', 0), asstLine([{ type: 'text', text: 'Planning.' }], 1)].join('\n') + '\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: planDir, cols: 120, rows: 30 });
    planId = spawned.session.id;
    await zreq(s, 'layout.set', { layout: { ...(await getLayout(s)), focusedPaneId: 'p1169', root: { kind: 'pane', id: 'p1169', sessionId: planId, view: null } } });
    // An earlier block's file tab may be in front of the panes.
    await s.evalJs(`${q('.tab[data-tab="panes"]')}?.click()`);
    const PP = paneSel('p1169');
    await s.waitFor(`!!${q(PP + ' .term-host')}`, 'the plan stub in its pane', 10000);
    const postPlan = hookPoster(planId, { simId: 'sim-chat-1169', cwd: planDir, transcript: planFixture });
    await startStub(postPlan, planId, 'plan it');
    await s.waitFor(`!!${q(PP + ' .pane-face-toggle')}`, 'the face button on the plan stub', 10000);
    await toChat('p1169');
    fs.appendFileSync(planFixture, [userLine('write the plan', 10), asstLine([useOf('x1169', 'ExitPlanMode', { plan: transcriptText, planFilePath: planMd })], 11)].join('\n') + '\n');
    await postPlan({ hook_event_name: 'UserPromptSubmit', prompt: 'write the plan' });
    await postPlan({ hook_event_name: 'PreToolUse', tool_name: 'ExitPlanMode', tool_input: {} });
    await waitRecord(planId, (r) => r.state === 'working', 'the plan stub working', 5000);
    // The dialog as Claude Code 2.1.322 draws it, in raw mode: a 3 moves
    // the pointer to the field (its placeholder drawn), then every chunk is
    // kept, and an Enter on its own over a second after the last chunk
    // writes what came to feedback.txt; an Escape before the 3 writes ESC.
    const dialogScript = path.join(planDir, 'plan-dialog.mjs');
    fs.writeFileSync(
      dialogScript,
      [
        "import fs from 'node:fs';",
        "import path from 'node:path';",
        'const out = path.join(path.dirname(process.argv[1]), "feedback.txt");',
        `const head = ${JSON.stringify([' Ready to code?', " Here is Claude's plan:", ' # Plan 1169', ' Claude has written up a plan and is ready to execute. Would you like to proceed?'])};`,
        `const foot = ${JSON.stringify(['      shift+tab to approve with this feedback', ' ctrl+g to edit in Notepad · plan-1169.md'])};`,
        'const draw = (opts) => process.stdout.write("\\x1b[2J\\x1b[H" + [...head, ...opts, ...foot].join("\\r\\n") + "\\r\\n");',
        `draw(${JSON.stringify(['> 1. Yes, and auto-accept edits', '  2. Yes, and manually approve edits', '  3. No, keep planning'])});`,
        'process.stdin.setRawMode(true);',
        "process.stdin.setEncoding('utf8');",
        'let moved = false;',
        "let got = '';",
        'let last = 0;',
        'const end = (text) => { fs.writeFileSync(out, text); process.stdin.setRawMode(false); process.exit(0); };',
        "process.stdin.on('data', (chunk) => {",
        '  const now = Date.now();',
        '  if (!moved) {',
        '    if (chunk === "\\x1b") end("ESC");',
        `    else if (chunk.includes('3')) { moved = true; last = now; draw(${JSON.stringify(['  1. Yes, and auto-accept edits', '  2. Yes, and manually approve edits', '> 3. Tell Claude what to change'])}); }`,
        '    return;',
        '  }',
        '  if (chunk === "\\r" && now - last > 1000) end(got);',
        '  got += chunk;',
        '  last = now;',
        '});',
      ].join('\n') + '\n',
    );
    await typeRaw(planId, `node "${dialogScript}"\r`);
    const dialogUntil = Date.now() + 10000;
    const dialogUp = async () => (await screen(planId)).rows.some((r) => r.trimEnd().endsWith('3. No, keep planning'));
    while (Date.now() < dialogUntil && !(await dialogUp())) await sleep(200);
    expect(await dialogUp(), `the stub's plan dialog drawn, rows ${JSON.stringify((await screen(planId)).rows.filter((x) => x.trim() !== '').slice(-8))}`);
    await postPlan({ hook_event_name: 'PermissionRequest', tool_name: 'ExitPlanMode', tool_input: {} });
    const card = q(PP + ' .chat-step[data-kind="ask"]');
    await s.waitFor(`!!${card}?.querySelector('.chat-ask-plan-open')`, 'fix 1169: the plan card with Open the plan', 5000);
    // The options wait for the first screen read after the ask (as edit-ask waits).
    await s.waitFor(`!!${card}?.querySelector('.chat-ask-option[data-key="3"]')`, 'the plan card with its options', 5000);
    const c = await s.evalJs(
      `(() => { const c = ${card}; return { heading: c.querySelector('.chat-ask-heading')?.textContent ?? null, title: c.querySelector('.chat-ask-plan-title')?.textContent ?? null, open: c.querySelector('.chat-ask-plan-open')?.textContent ?? null, screen: !!c.querySelector('.chat-ask-screen'), keys: [...c.querySelectorAll('.chat-ask-option')].map((b) => b.dataset.key).join(',') }; })()`,
    );
    expect(c.heading === "Claude's plan is ready", `fix 1169: the heading, got ${JSON.stringify(c)}`);
    expect(c.title === 'Plan 1169', `fix 1169: the plan's title, got ${JSON.stringify(c)}`);
    expect(c.open === 'Open the plan' && !c.screen, `fix 1169: Open the plan and no screen excerpt, got ${JSON.stringify(c)}`);
    expect(c.keys === '1,2,3,esc', `fix 1169: the options, got ${JSON.stringify(c)}`);
    await s.screenshot('m9-chat-plan-card.png');
    step('fix 1169: a plan waiting for approval heads the card with its title and Open the plan');

    await s.evalJs(`${card}.querySelector('.chat-ask-plan-open').click()`);
    const tabSel = (id) => `.plan-tab[data-session-id=${JSON.stringify(id)}]`;
    const TP = tabSel(planId);
    await s.waitFor(`${q(TP)}?.dataset.source === 'file'`, 'fix 1169: the plan tab reading the file', 5000);
    const name1169 = (await record(planId)).name;
    const tabName1169 = `Plan · ${name1169}`;
    try {
      await s.waitFor(`${q('.tab[data-tab^="emerald://plan/"] .tab-name')}?.textContent === ${JSON.stringify(tabName1169)}`, 'the plan tab titled', 3000);
    } catch {}
    const t = await s.evalJs(
      `(() => { const t = ${q(TP)}; return { lines: [...t.querySelectorAll('.plan-block')].map((b) => b.dataset.line).join(','), h2: [...t.querySelectorAll('.plan-block h2')].map((h) => h.textContent), name: ${q('.tab[data-tab^="emerald://plan/"] .tab-name')}?.textContent ?? null }; })()`,
    );
    expect(t.lines === '1,3,5,6,8,10', `fix 1169: the parts' lines, got ${JSON.stringify(t)}`);
    expect(t.h2.includes('Tests'), `fix 1169: the file's Tests part (the transcript's text has none), got ${JSON.stringify(t)}`);
    expect(t.name === tabName1169, `fix 1169: the tab's name, want ${JSON.stringify(tabName1169)}, got ${JSON.stringify(t)}`);
    step(`fix 1169: Open the plan opens the plan's file as a tab cut into six parts, titled ${tabName1169}`);

    // A comment on the second step, a general one, then Send comments.
    await s.evalJs(`${q(TP + ' .plan-block[data-line="6"] .plan-block-comment')}.click()`);
    await s.waitFor(`document.activeElement === ${q(TP + ' .review-comment-input')}`, 'the comment box focused', 3000);
    await s.type('Wire it after the reader.');
    await s.key('Enter', 'Enter', 13, CTRL);
    await s.waitFor(`${q(TP)}?.dataset.comments === '1' && !!${q(TP + ' .review-comment[data-line="6"]')}`, 'the comment kept on line 6', 3000);
    await s.evalJs(`${q(TP + ' .review-general-line')}.click()`);
    await s.waitFor(`document.activeElement === ${q(TP + ' .review-general-box')}`, 'the general box focused', 3000);
    await s.type('Keep it to one commit.');
    await s.evalJs(`${q(TP + ' .plan-send')}.click()`);
    const sentUntil = Date.now() + 10000;
    while (Date.now() < sentUntil && !fs.existsSync(feedback)) await sleep(200);
    expect(fs.existsSync(feedback), `fix 1169: the stub's dialog took an answer within 10 s, rows ${JSON.stringify((await screen(planId)).rows.filter((x) => x.trim() !== '').slice(-6))}`);
    await sleep(200);
    const got1169 = fs.readFileSync(feedback, 'utf8').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const want1169 = 'Comments on the plan:\n\nLine 6: 2. Wire the card.\nWire it after the reader.\n\nOverall: Keep it to one commit.';
    expect(got1169 === want1169, `fix 1169: the dialog's field got the comments and the general line, want ${JSON.stringify(want1169)}, got ${JSON.stringify(got1169)}`);
    await s.waitFor(`${q(TP + ' .plan-sent')}?.dataset.outcome === 'sent' && ${q(TP)}?.dataset.comments === '0'`, 'the Sent line and the comments cleared', 5000);
    step('fix 1169: Send comments moved to the No, keep planning row, typed the comments and the general line, then Enter alone');
    await zreq(s, 'session.kill', { sessionId: planId });
    planId = null;

    // The real half: one real Claude in plan mode, two short turns, which
    // proves what the stub cannot: that today's Claude Code writes the plan
    // into the recorded input, that planFeedback reads its real dialog, and
    // that the text lands in the field whole.
    const real = await zreq(s, 'session.spawn', { kind: 'claude', cwd: repoRoot, args: ['--permission-mode', 'plan'], cols: 120, rows: 30 });
    planRealId = real.session.id;
    await bindPane('p1169', planRealId, { focus: false });
    // The stub's plan tab is in front; the box takes the keyboard only with the panes shown.
    await s.evalJs(`${q('.tab[data-tab="panes"]')}?.click()`);
    await waitRecord(planRealId, (r) => r.state === 'idle' && r.claudeSessionId !== null, 'the real Claude idle in plan mode', 30000);
    await s.waitFor(`!!${q(PP + ' .pane-face-toggle')}`, 'the face button on the real Claude', 10000);
    await toChat('p1169');
    await sleep(2000);
    await s.evalJs(`${q(PP + ' .chat-box')}.focus()`);
    await s.waitFor(`document.activeElement === ${q(PP + ' .chat-box')}`, 'the box holds the keyboard', 5000);
    // The plan's own words ("then present the plan for approval") had a
    // real Opus 5.5 answer with the plan as text and no ExitPlanMode at its
    // first run, so the tool is named.
    // M9 fix 1194: ExitPlanMode is deferred on 2.1.325 and loads through ToolSearch, which "do not search" forbade.
    await s.type('Do not read files or run commands. Plan how to add a file named hello-1169.txt holding the word hi: one heading and two numbered steps, nothing else, then load the ExitPlanMode tool with ToolSearch if it is deferred and call it to present the plan for approval.');
    await s.key('Enter', 'Enter', 13);
    // The transcript's ExitPlanMode tool uses; none for a null path or a
    // file not written yet.
    const planUses = (transcriptPath) => {
      if (transcriptPath == null || !fs.existsSync(transcriptPath)) return [];
      return fs
        .readFileSync(transcriptPath, 'utf8')
        .split('\n')
        .filter(Boolean)
        .flatMap((l) => {
          try {
            const o = JSON.parse(l);
            return Array.isArray(o.message?.content) ? o.message.content.filter((p) => p?.type === 'tool_use' && p.name === 'ExitPlanMode') : [];
          } catch {
            return [];
          }
        });
    };
    // M9 fix 1174: a real Claude that ends its turn with the plan as text
    // and no ExitPlanMode call (the close-out of fixes 1158 to 1170 met it
    // in 4 s) is asked once more by name; a second text answer fails.
    const askUntil = Date.now() + 120000;
    let opened = false;
    let sawWorking = false;
    let nudged = false;
    while (Date.now() < askUntil && !opened) {
      opened = await s.evalJs(`!!${q(PP + ' .chat-ask-plan-open')}`);
      if (opened) break;
      const r = await record(planRealId);
      if (r?.state === 'working') sawWorking = true;
      else if (!nudged && sawWorking && (r?.state === 'idle' || r?.state === 'done') && planUses(r.transcriptPath).length === 0) {
        nudged = true;
        console.log('[verify] note: fix 1169: the real Claude answered in text; asked once more for ExitPlanMode');
        await s.evalJs(`${q(PP + ' .chat-box')}.focus()`);
        await s.waitFor(`document.activeElement === ${q(PP + ' .chat-box')}`, 'fix 1174: the box holds the keyboard for the nudge', 3000);
        await s.type('Call the ExitPlanMode tool now to present that plan.');
        await s.key('Enter', 'Enter', 13);
      }
      await sleep(500);
    }
    if (!opened) {
      const r = await record(planRealId);
      expect(false, `fix 1169: no plan card on the real Claude in 120 s, record ${JSON.stringify({ state: r.state, reason: r.needsInputReason, askedFor: r.askedFor ?? null })}, last rows ${JSON.stringify((await screen(planRealId)).rows.filter((x) => x.trim() !== '').slice(-6))}, nudged ${nudged}`);
    }
    const transcriptPath = (await record(planRealId)).transcriptPath;
    const toolUses = planUses(transcriptPath);
    const use = toolUses.at(-1);
    expect(use !== undefined, 'fix 1169: the real transcript holds an ExitPlanMode tool_use');
    console.log(`[verify] note: fix 1169: the real plan's input carries plan ${typeof use.input?.plan === 'string' ? use.input.plan.length : 'no'} chars, planFilePath ${use.input?.planFilePath ?? 'none'}`);
    console.log(`[verify] note: fix 1169: the real dialog's rows ${JSON.stringify((await screen(planRealId)).rows.filter((x) => x.trim() !== ''))}`);
    await s.evalJs(`${q(PP + ' .chat-ask-plan-open')}.click()`);
    const RT = tabSel(planRealId);
    await s.waitFor(`!!${q(RT)} && ${q(RT)}.dataset.source !== 'none'`, 'fix 1169: the real plan tab with a source', 5000);
    console.log(`[verify] note: fix 1169: the real plan tab reads its ${await s.evalJs(`${q(RT)}.dataset.source`)}`);
    await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(RT + ' .plan-block')})].at(-1).querySelector('.plan-block-comment').click()`);
    await s.waitFor(`document.activeElement === ${q(RT + ' .review-comment-input')}`, 'the real comment box focused', 3000);
    const realComment = 'Name the file hello-1169.md instead.';
    await s.type(realComment);
    await s.key('Enter', 'Enter', 13, CTRL);
    await s.waitFor(`${q(RT)}?.dataset.comments === '1'`, 'the real comment kept', 3000);
    await s.evalJs(`${q(RT + ' .plan-send')}.click()`);
    const backUntil = Date.now() + 30000;
    const fedBack = () =>
      fs
        .readFileSync(transcriptPath, 'utf8')
        .split('\n')
        .filter(Boolean)
        .some((l) => {
          try {
            const o = JSON.parse(l);
            return Array.isArray(o.message?.content) && o.message.content.some((p) => p?.type === 'tool_result' && p.tool_use_id === use.id && JSON.stringify(p.content).includes(realComment));
          } catch {
            return false;
          }
        });
    let back = fedBack();
    while (Date.now() < backUntil && !back) {
      await sleep(500);
      back = fedBack();
    }
    expect(back, `fix 1169: the comment came back to Claude as the dialog's feedback within 30 s, last rows ${JSON.stringify((await screen(planRealId)).rows.filter((x) => x.trim() !== '').slice(-8))}, sent ${JSON.stringify(await s.evalJs(`${q(RT + ' .plan-sent')}?.dataset.outcome ?? null`))}`);
    step('fix 1169: on a real plan the comment went into No, keep planning and came back to Claude as the dialog\'s feedback');
    await zreq(s, 'session.kill', { sessionId: planRealId });
    planRealId = null;
  });

  await block('findings', async () => {
    // M9 fix 1170: a shell playing Claude in a fixture repository whose
    // session committed an edit, over a fixture holding three /code-review
    // replies as Claude Code 2.1.322 writes a forked review's result: the
    // formatter's list, the fork's own lines, and No findings.
    await s.evalJs(`${q('.tab[data-tab="panes"]')}.click()`);
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === 'panes'`, 'the panes tab in front for the findings block', 5000);
    const dir1170 = path.join(emeraldHome, 'chat-1170');
    fs.rmSync(dir1170, { recursive: true, force: true });
    fs.mkdirSync(dir1170, { recursive: true });
    const repo1170 = fs.realpathSync.native(dir1170);
    const git1170 = (...args) => execFileSync('git', args, { cwd: repo1170, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    git1170('init', '-q', '-b', 'main');
    git1170('config', 'user.name', 'emerald verify');
    git1170('config', 'user.email', 'verify@example.com');
    git1170('config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(repo1170, 'notes.txt'), 'one\n');
    git1170('add', '.');
    git1170('commit', '-q', '-m', 'seed');
    const fixture1170 = path.join(fs.realpathSync.native(emeraldHome), 'chat-1170.jsonl');
    fs.writeFileSync(fixture1170, '');
    const spawned = await zreq(s, 'session.spawn', { kind: 'shell', cwd: repo1170, cols: 120, rows: 30 });
    findingsId = spawned.session.id;
    findingsPane = leaves(await getLayout(s))[0].id;
    await bindPane(findingsPane, findingsId);
    await s.waitFor(`!!${q(paneSel(findingsPane) + ' .term-host')}`, 'the 1170 stub in the first pane', 10000);
    const post1170 = hookPoster(findingsId, { simId: 'sim-chat-1170', cwd: repo1170, transcript: fixture1170 });
    await post1170({ hook_event_name: 'SessionStart', source: 'startup' });
    const start1170 = (await waitRecord(findingsId, (r) => (r.spans?.at(-1)?.startHead ?? null) !== null, 'the span read its start commit', 10000)).spans.at(-1).startHead;
    fs.writeFileSync(path.join(repo1170, 'notes.txt'), 'one\ntwo\nthree\n');
    git1170('commit', '-q', '-am', 'session work');
    const LIST =
      '3 findings, most severe first:\n\n' +
      '1. `notes.txt:2`: The second line is never read.\n\n   Failure scenario: A two-line file stops the loop at line 1.\n\n' +
      '2. `notes.txt:3`: The last line is dropped.\n\n   Failure scenario: Three lines read as two.\n\n' +
      '3. `src/a.ts`: The save is not awaited.';
    const LINES = 'Reviewed the diff.\n- `notes.txt:2` — The loop stops one line early.\nsrc/b.ts:7 — The save is not awaited.';
    const review = (args, text, t) => [
      userLine('<local-command-caveat>Caveat: The messages below were generated by the user while running local commands.</local-command-caveat>', t, { isMeta: true }),
      userLine(`<command-name>/code-review</command-name>\n            <command-message>code-review</command-message>\n            <command-args>${args}</command-args>`, t),
      line({ type: 'system', subtype: 'local_command', content: `<local-command-stdout>${text}</local-command-stdout>`, level: 'info', isMeta: false, timestamp: at(t + 1) }),
    ];
    // The shape the first real run met (findings-real, 2026-11-12): the
    // review in the background, its launch line carrying a
    // <forked-skill-launch> tail, and the fork's JSON as the <result> of
    // the task notification that ends it.
    const RESULT = '```json\n[\n  {\n    "file": "notes.txt",\n    "line": 3,\n    "summary": "The last line is dropped.",\n    "failure_scenario": "Three lines read as two."\n  }\n]\n```\n\nThe diff changes one file. It is the only real bug.';
    const background = [
      userLine("<local-command-caveat>The command below was run directly in Claude Code, not sent to you as a request, and its output goes straight to the user. It's recorded here as context for later messages.</local-command-caveat>", 40, { isMeta: true }),
      userLine('/code-review medium', 40),
      line({ type: 'system', subtype: 'local_command', content: '<local-command-stdout>Running in the background as @code-review</local-command-stdout>\n<forked-skill-launch>{"agentId":"a1170","skillName":"code-review","description":"/code-review medium"}</forked-skill-launch>', level: 'info', isMeta: false, timestamp: at(41) }),
      userLine(`<task-notification>\n<task-id>a1170</task-id>\n<status>completed</status>\n<summary>Agent "/code-review medium" finished</summary>\n<result>${RESULT}</result>\n<usage><tool_uses>1</tool_uses></usage>\n</task-notification>`, 50, { origin: { kind: 'task-notification', producer: 'session-task', runId: 'r1170' } }),
      asstLine([{ type: 'text', text: 'The review found one bug.' }], 51),
    ];
    fs.writeFileSync(
      fixture1170,
      [userLine('change the notes', 0), asstLine([{ type: 'text', text: 'Changed.' }], 1), ...review('high', LIST, 10), ...review('low', LINES, 20), ...review('', 'No findings.', 30), ...background].join('\n') + '\n',
    );
    await post1170({ hook_event_name: 'UserPromptSubmit', prompt: 'change the notes' });
    await post1170({ hook_event_name: 'Stop', stop_hook_active: false });
    await waitRecord(findingsId, (r) => r.transcriptPath !== null && ['idle', 'done'].includes(r.state), 'the 1170 stub bound with its transcript', 10000);
    await s.waitFor(`!!${q(paneSel(findingsPane) + ' .pane-face-toggle')}`, 'the face button on the 1170 stub', 10000);
    await toChat(findingsPane);
    const FP = paneSel(findingsPane);

    // (a) Both shapes draw as cards, No findings. as the divider.
    const readCards = () =>
      s.evalJs(`(() => {
        const p = ${q(FP)};
        if (!p) return null;
        return {
          cards: [...p.querySelectorAll('.chat-findings')].map((c) => ({
            shape: c.dataset.shape ?? null,
            title: c.querySelector('.chat-findings-title')?.textContent ?? null,
            rows: [...c.querySelectorAll('.chat-finding')].map((r) => [r.dataset.n ?? null, r.dataset.file ?? null, r.dataset.line ?? null, r.querySelector('.chat-finding-place')?.textContent ?? null, r.querySelector('.chat-finding-summary')?.textContent ?? null, r.querySelector('.chat-finding-scenario')?.textContent ?? null, r.querySelector('.chat-finding-fix')?.textContent ?? null]),
          })),
          notes: [...p.querySelectorAll('.chat-command-note-text')].map((e) => e.textContent),
          fork: [...p.querySelectorAll('.chat-command-note[data-fork]')].map((e) => e.dataset.fork),
        };
      })()`);
    const wantCards = [
      {
        shape: 'list',
        title: 'Code review · 3 findings',
        rows: [
          ['1', 'notes.txt', '2', 'notes.txt:2', 'The second line is never read.', 'A two-line file stops the loop at line 1.', 'Fix this one'],
          ['2', 'notes.txt', '3', 'notes.txt:3', 'The last line is dropped.', 'Three lines read as two.', 'Fix this one'],
          ['3', 'src/a.ts', null, 'src/a.ts', 'The save is not awaited.', null, 'Fix this one'],
        ],
      },
      {
        shape: 'lines',
        title: 'Code review · 2 findings',
        rows: [
          ['1', 'notes.txt', '2', 'notes.txt:2', 'The loop stops one line early.', null, 'Fix this one'],
          ['2', 'src/b.ts', '7', 'src/b.ts:7', 'The save is not awaited.', null, 'Fix this one'],
        ],
      },
      {
        shape: 'json',
        title: 'Code review · 1 finding',
        rows: [['1', 'notes.txt', '3', 'notes.txt:3', 'The last line is dropped.', 'Three lines read as two.', 'Fix this one']],
      },
    ];
    const cardsOk = (r) => r !== null && JSON.stringify(r.cards) === JSON.stringify(wantCards) && JSON.stringify(r.notes.slice(-2)) === JSON.stringify(['No findings.', 'Running in the background as @code-review']) && JSON.stringify(r.fork) === '["code-review"]';
    let cards = await readCards();
    for (const end = Date.now() + 5000; Date.now() < end && !cardsOk(cards); await sleep(200)) cards = await readCards();
    expect(cardsOk(cards), `fix 1170 (a): three cards and the divider, got ${JSON.stringify(cards)}`);
    step("fix 1170 (a), fix 1176: a /code-review reply draws as a card in each of its three shapes (the formatter's list, the fork's lines, a background review's JSON), No findings. as the divider, and the background launch as the divider Running in the background as @code-review");

    // (b) A place opens the review on the session's start at its line;
    // Walk through in diff at the first finding's.
    const card1 = `${FP} .chat-findings[data-shape="list"]`;
    const row = (n) => `${card1} .chat-finding[data-n="${n}"]`;
    await s.evalJs(`${q(row(2) + ' .chat-finding-place')}.click()`);
    const tabRead = `(() => { const t = document.querySelector('.review-tab'); const d = document.querySelector('.review-diff'); return t === null ? null : { state: t.dataset.state ?? null, base: t.dataset.base ?? null, baseHash: t.dataset.baseHash ?? null, selected: t.dataset.selected ?? null, line: d?.dataset.findingLine ?? null }; })()`;
    const waitTab = async (line, what) => {
      const ok = `(() => { const r = ${tabRead}; return r !== null && r.state === 'ready' && r.base === 'session' && r.selected === 'notes.txt' && r.line === ${JSON.stringify(line)}; })()`;
      try {
        await s.waitFor(ok, what, 10000);
      } catch (err) {
        throw new Error(`${err.message}: got ${JSON.stringify(await s.evalJs(tabRead))}`);
      }
    };
    await waitTab('3', "fix 1170 (b): row 2's place opens the review at line 3");
    const opened = await s.evalJs(tabRead);
    expect(opened.baseHash === start1170, `fix 1170 (b): the review is on the session's start ${start1170}, got ${JSON.stringify(opened)}`);
    await s.evalJs(`${q(card1 + ' .chat-findings-walk')}.click()`);
    await waitTab('2', 'fix 1170 (b): Walk through in diff opens at the first finding, line 2');
    await s.key('w', 'KeyW', 87, CTRL);
    await s.waitFor(`!document.querySelector('.review-tab')`, 'the review tab closed');
    await s.evalJs(`${q('.tab[data-tab="panes"]')}.click()`);
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === 'panes'`, 'back on the panes tab after the review', 5000);
    step("fix 1170 (b): a finding's place opens the review on the session's start at its line, and Walk through in diff at the first finding's");

    // (c) Fix this one types its finding; Apply fixes the two still open.
    const pendingRead = `[...document.querySelectorAll(${JSON.stringify(FP + ' .chat-prompt-pending-text')})].map((e) => e.textContent)`;
    const sentRead = `[...document.querySelectorAll(${JSON.stringify(card1 + ' .chat-finding')})].map((r) => ({ n: r.dataset.n, sent: r.dataset.sent === 'true' || r.dataset.sent === '', fix: r.querySelector('.chat-finding-fix').textContent, disabled: r.querySelector('.chat-finding-fix').disabled }))`;
    const waitSent = async (text, sentNs, what) => {
      const bubble = `${pendingRead}.includes(${JSON.stringify(text)})`;
      try {
        await s.waitFor(bubble, `${what}: the bubble`, 5000);
      } catch (err) {
        throw new Error(`${err.message}: got ${JSON.stringify(await s.evalJs(pendingRead))}`);
      }
      const squeezed = text.replace(/\s+/g, '');
      let typed = false;
      for (const end = Date.now() + 5000; Date.now() < end && !typed; ) {
        typed = (await screen(findingsId)).rows.join('').replace(/\s+/g, '').includes(squeezed);
        if (!typed) await sleep(200);
      }
      expect(typed, `${what}: the text typed into the stub, last rows ${JSON.stringify((await screen(findingsId)).rows.filter((x) => x.trim() !== '').slice(-6))}`);
      const want = (r) => r.every((x) => (sentNs.includes(Number(x.n)) ? x.sent && x.disabled && x.fix === 'Sent' : !x.sent && !x.disabled && x.fix === 'Fix this one'));
      let rows = await s.evalJs(sentRead);
      for (const end = Date.now() + 3000; Date.now() < end && !want(rows); await sleep(200)) rows = await s.evalJs(sentRead);
      expect(want(rows), `${what}: rows ${JSON.stringify(sentNs)} marked sent, got ${JSON.stringify(rows)}`);
    };
    await s.evalJs(`${q(row(2) + ' .chat-finding-fix')}.click()`);
    await waitSent('Fix finding 2 of the code review above. 2: notes.txt:3, The last line is dropped.', [2], 'fix 1170 (c): Fix this one on row 2');
    await s.evalJs(`${q(card1 + ' .chat-findings-apply')}.click()`);
    await waitSent('Fix findings 1 and 3 of the code review above. 1: notes.txt:2, The second line is never read. 3: src/a.ts, The save is not awaited.', [1, 2, 3], 'fix 1170 (c): Apply fixes');
    expect(await s.evalJs(`${q(card1 + ' .chat-findings-apply')}.disabled === true`), 'fix 1170 (c): Apply fixes disabled once every finding is sent');
    step('fix 1170 (c): Fix this one types its finding, and Apply fixes one prompt naming the two still open');

    // M9 fix 1177: a background review that ends after the next prompt, and
    // a background agent's result in a fold.
    const taskOrigin = { kind: 'task-notification', producer: 'session-task', runId: 'r1177' };
    fs.appendFileSync(
      fixture1170,
      [
        userLine("<local-command-caveat>The command below was run directly in Claude Code, not sent to you as a request, and its output goes straight to the user. It's recorded here as context for later messages.</local-command-caveat>", 60, { isMeta: true }),
        userLine('/code-review low', 60),
        line({ type: 'system', subtype: 'local_command', content: '<local-command-stdout>Running in the background as @code-review</local-command-stdout>\n<forked-skill-launch>{"agentId":"a1177","skillName":"code-review","description":"/code-review low"}</forked-skill-launch>', level: 'info', isMeta: false, timestamp: at(61) }),
        userLine('and the footer', 62),
        asstLine([{ type: 'text', text: 'Looking.' }], 63),
        userLine('<task-notification>\n<task-id>a1177</task-id>\n<status>completed</status>\n<summary>Agent "/code-review low" finished</summary>\n<result>[{"file":"notes.txt","line":2,"summary":"The second line is never read."}]</result>\n</task-notification>', 70, { origin: taskOrigin }),
        userLine(`<task-notification>\n<task-id>b1177</task-id>\n<output-file>${path.join(repo1170, 'b1177.output')}</output-file>\n<status>completed</status>\n<summary>Agent "survey the docs" finished</summary>\n<result>The docs hold **three** pages.</result>\n</task-notification>`, 71, { origin: taskOrigin }),
        asstLine([{ type: 'text', text: 'Both done.' }], 72),
      ].join('\n') + '\n',
    );
    const read1177 = `(() => {
      const p = ${q(FP)};
      if (!p) return null;
      const turns = [...p.querySelectorAll('.chat-turn')];
      const later = turns.find((t) => t.querySelector('.chat-prompt')?.textContent.trim() === 'and the footer');
      // An earlier fixture turn (fix 1170's lines review) has the same prompt; the launch is the last.
      const launch = [...turns].reverse().find((t) => t.querySelector('.chat-prompt')?.textContent.trim() === '/code-review low');
      const card = later?.querySelector('.chat-findings[data-shape="json"]') ?? null;
      return {
        card: card === null ? null : { title: card.querySelector('.chat-findings-title')?.textContent ?? null, rows: [...card.querySelectorAll('.chat-finding')].map((r) => [r.dataset.n ?? null, r.dataset.file ?? null, r.dataset.line ?? null]) },
        fork: launch?.querySelector('.chat-command-note[data-fork="code-review"] .chat-command-note-text')?.textContent ?? null,      };
    })()`;
    const ok1177d = (r) => r !== null && r.card !== null && r.card.title === 'Code review · 1 finding' && JSON.stringify(r.card.rows) === JSON.stringify([['1', 'notes.txt', '2']]) && r.fork === 'Running in the background as @code-review';
    let got1177 = await s.evalJs(read1177);
    for (const end = Date.now() + 5000; Date.now() < end && !ok1177d(got1177); await sleep(200)) got1177 = await s.evalJs(read1177);
    expect(ok1177d(got1177), `fix 1177 (d): the review's card in the later turn and the launch's divider, got ${JSON.stringify(got1177)}`);
    step('fix 1177 (d): a background review that ends after the next prompt draws its findings as a card in that later turn');

    const note1177 = `(() => {
      const n = [...document.querySelectorAll(${JSON.stringify(FP + ' .chat-notification')})].find((e) => e.querySelector('.chat-notification-text')?.textContent === 'Agent "survey the docs" finished');
      if (!n) return null;
      return { output: n.querySelector('.chat-notification-output')?.textContent ?? null, fold: n.querySelector('.chat-notification-fold')?.textContent ?? null, report: n.querySelector('.chat-notification-report') !== null, strong: n.querySelector('.chat-notification-report .chat-md strong')?.textContent ?? null };
    })()`;
    const click1177 = () => s.evalJs(`[...document.querySelectorAll(${JSON.stringify(FP + ' .chat-notification')})].find((e) => e.querySelector('.chat-notification-text')?.textContent === 'Agent "survey the docs" finished').querySelector('.chat-notification-fold').click()`);
    const waitNote1177 = async (want, what) => {
      let r = await s.evalJs(note1177);
      for (const end = Date.now() + 5000; Date.now() < end && !want(r); await sleep(200)) r = await s.evalJs(note1177);
      expect(want(r), `${what}, got ${JSON.stringify(r)}`);
    };
    await waitNote1177((r) => r !== null && r.output === 'output' && r.fold === 'Show result' && !r.report, 'fix 1177 (e): the line with output and a closed fold');
    await click1177();
    await waitNote1177((r) => r !== null && r.fold === 'Hide result' && r.report && r.strong === 'three', 'fix 1177 (e): the fold open on the Markdown result');
    await click1177();
    await waitNote1177((r) => r !== null && r.fold === 'Show result' && !r.report, 'fix 1177 (e): the fold closed again');
    step("fix 1177 (e): a background agent's result opens in a fold under its line, the output link kept");
  });

  await block('findings-real', async () => {
    // M9 fix 1170: a real Claude runs /code-review medium on a seeded
    // diff in a folder under the checkout (its trust, as fix 722's
    // folder), with git, Read, Grep and Glob allowed and never a bypass
    // mode. The first read of a real review's reply: a failure here is
    // Claude Code printing something neither reader takes.
    await s.evalJs(`${q('.tab[data-tab="panes"]')}.click()`);
    await s.waitFor(`document.querySelector('.tab-strip')?.dataset.activeTab === 'panes'`, 'the panes tab in front for the real review', 5000);
    const stamp = Date.now().toString(36);
    reviewRealDir = path.join(repoRoot, '.chat-review-' + stamp);
    fs.mkdirSync(reviewRealDir);
    const gitR = (...args) => execFileSync('git', args, { cwd: reviewRealDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    gitR('init', '-q', '-b', 'main');
    gitR('config', 'user.name', 'emerald verify');
    gitR('config', 'user.email', 'verify@example.com');
    gitR('config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(reviewRealDir, 'even.js'), 'export function isEven(n) {\n  return n % 2 === 0;\n}\n');
    gitR('add', '.');
    gitR('commit', '-q', '-m', 'seed');
    fs.writeFileSync(path.join(reviewRealDir, 'even.js'), 'export function isEven(n) {\n  return n % 2 === 1;\n}\n');
    const spawned = await zreq(s, 'session.spawn', { kind: 'claude', cwd: reviewRealDir, args: ['--allowedTools', 'Bash(git:*)', 'Read', 'Grep', 'Glob'], cols: 120, rows: 30 });
    reviewRealId = spawned.session.id;
    const realPane = leaves(await getLayout(s))[0].id;
    await bindPane(realPane, reviewRealId);
    const RP = paneSel(realPane);
    const trustYes = `${RP} .chat-ask-step[data-kind="trust"] [data-pick="yes"]`;
    let trusted = false;
    let rec = null;
    for (const end = Date.now() + 45000; Date.now() < end; ) {
      rec = await record(reviewRealId);
      if (rec !== undefined && rec.state === 'idle' && rec.claudeSessionId !== null && rec.transcriptPath) break;
      if ((await s.evalJs(`${q(RP)}?.dataset.face ?? null`)) !== 'chat' && (await s.evalJs(`!!${q(RP + ' .pane-face-toggle')}`))) await toChat(realPane);
      if (!trusted && (await s.evalJs(`${q(trustYes)}?.disabled === false`))) {
        trusted = true;
        await sleep(1000);
        await s.evalJs(`${q(trustYes)}.click()`);
        console.log("[verify] note: the trust dialog showed in the review folder; answered by the card's Yes");
      }
      await sleep(200);
    }
    expect(rec !== undefined && rec.state === 'idle' && rec.claudeSessionId !== null && !!rec.transcriptPath, `the reviewing Claude idle with its transcript path, got ${JSON.stringify(rec)?.slice(0, 300)}`);
    reviewRealProject = path.dirname(rec.transcriptPath);
    await toChat(realPane);
    await sleep(1500);
    await s.evalJs(`${q(RP + ' .chat-box')}.focus()`);
    await s.waitFor(`document.activeElement === ${q(RP + ' .chat-box')}`, 'the box holds the keyboard');
    await s.type('/code-review medium');
    await s.key('Enter', 'Enter', 13);
    // The turn whose prompt reads /code-review medium, holding a card or
    // a divider. A permission the review asks for is answered Yes and
    // logged; the read is the reply's shape, not the review's tools.
    const turnRead = `(() => {
      const p = ${q(RP)};
      if (!p) return null;
      const turn = [...p.querySelectorAll('.chat-turn')].find((t) => t.querySelector('.chat-prompt')?.textContent.trim() === '/code-review medium');
      if (!turn) return { turn: false };
      const card = turn.querySelector('.chat-findings');
      const note = [...turn.querySelectorAll('.chat-command-note')].filter((n) => !n.title.startsWith('Running in the background as ')).at(-1) ?? null;
      return { turn: true, card: card === null ? null : { shape: card.dataset.shape, files: [...card.querySelectorAll('.chat-finding')].map((r) => r.dataset.file) }, note: note === null ? null : note.title };
    })()`;
    let got = null;
    let answered = 0;
    const reviewBy = Date.now() + 240000;
    while (Date.now() < reviewBy) {
      got = await s.evalJs(turnRead);
      const r = await record(reviewRealId);
      // A divider alone ends the wait only once the turn is over, since a
      // note the review prints on its way is not its reply.
      if (got !== null && got.turn && (got.card !== null || (got.note !== null && ['idle', 'done'].includes(r?.state)))) break;
      if (r?.state === 'needs-input' && answered < 6) {
        answered += 1;
        console.log(`[verify] note: fix 1170 real review asked ${JSON.stringify(r.askedFor ?? r.needsInputReason ?? null)}; Enter on its first option`);
        await sleep(800);
        await typeRaw(reviewRealId, '\r');
        await sleep(1500);
      }
      await sleep(1000);
    }
    // The transcript from the /code-review line on, logged in short form
    // and kept under the harness home, since the finally removes the
    // project folder: this block is the first read of a real review's
    // reply, and its shape is the finding whatever the expects say.
    const realTranscript = (await record(reviewRealId))?.transcriptPath ?? rec.transcriptPath;
    if (fs.existsSync(realTranscript)) {
      fs.copyFileSync(realTranscript, path.join(emeraldHome, 'chat-1170-real.jsonl'));
      const lines = fs.readFileSync(realTranscript, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
      const from = lines.findLastIndex((o) => JSON.stringify(o.message?.content ?? '').includes('<command-name>/code-review'));
      for (const o of lines.slice(Math.max(0, from))) {
        const c = o.message?.content;
        const text = typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => (p.type === 'text' ? p.text : p.type === 'tool_use' ? `[tool_use ${p.name}]` : `[${p.type}]`)).join(' ') : (o.content ?? '');
        console.log(`[verify] note: fix 1170 real transcript ${o.type}${o.subtype ? '/' + o.subtype : ''}${o.isMeta ? ' meta' : ''}${o.isSidechain ? ' side' : ''}: ${JSON.stringify(String(text).slice(0, 1200))}`);
      }
    } else console.log(`[verify] note: fix 1170 real transcript not found at ${realTranscript}`);
    const tail = (await screen(reviewRealId)).rows.filter((x) => x.trim() !== '').slice(-12);
    console.log(`[verify] note: fix 1170 real review printed ${JSON.stringify(got?.card !== null && got?.card !== undefined ? `a card, shape ${got.card.shape}, files ${JSON.stringify(got.card.files)}` : got?.note ?? null)}`);
    expect(got !== null && got.turn && (got.card !== null || got.note !== null), `fix 1170 (d): the /code-review medium turn drew a card or a divider in 240 s, got ${JSON.stringify(got)}, last rows ${JSON.stringify(tail)}`);
    expect(got.card !== null && got.card.files.some((f) => f.endsWith('even.js')), `fix 1170 (d): the real reply draws as a card naming even.js, got ${JSON.stringify(got)}`);
    step(`fix 1170 (d): a real /code-review medium on a seeded diff draws as a card naming even.js (shape ${got.card.shape})`);
    await zreq(s, 'session.kill', { sessionId: reviewRealId }).catch(() => {});
    await waitRecord(reviewRealId, (r) => r.state === 'exited', 'the reviewing Claude exited', 10000);
    reviewRealId = null;
  });

  step(`PASS (${blocksRun()})`);
} catch (err) {
  console.error('[verify] FAIL', err);
  await s.screenshot('m9-chat-fail.png').catch(() => {});
  console.error(s.logs.join(''));
  console.error(s.consoleLog.slice(-15).join('\n'));
  process.exitCode = 1;
} finally {
  if (realId !== null) await zreq(s, 'session.kill', { sessionId: realId }).catch(() => {});
  if (freshId !== null) await zreq(s, 'session.kill', { sessionId: freshId }).catch(() => {});
  if (menusId !== null) await zreq(s, 'session.kill', { sessionId: menusId }).catch(() => {});
  if (boxId !== null) await zreq(s, 'session.kill', { sessionId: boxId }).catch(() => {});
  if (imageId !== null) await zreq(s, 'session.kill', { sessionId: imageId }).catch(() => {});
  if (turnsId !== null) await zreq(s, 'session.kill', { sessionId: turnsId }).catch(() => {});
  if (feedId !== null) await zreq(s, 'session.kill', { sessionId: feedId }).catch(() => {});
  if (tailId !== null) await zreq(s, 'session.kill', { sessionId: tailId }).catch(() => {});
  if (sendId !== null) await zreq(s, 'session.kill', { sessionId: sendId }).catch(() => {});
  if (chipsId !== null) await zreq(s, 'session.kill', { sessionId: chipsId }).catch(() => {});
  if (namesId !== null) await zreq(s, 'session.kill', { sessionId: namesId }).catch(() => {});
  if (paneModelId !== null) await zreq(s, 'session.kill', { sessionId: paneModelId }).catch(() => {});
  if (reviewId790 !== null) await zreq(s, 'session.kill', { sessionId: reviewId790 }).catch(() => {});
  if (askId !== null) await zreq(s, 'session.kill', { sessionId: askId }).catch(() => {});
  if (notesId !== null) await zreq(s, 'session.kill', { sessionId: notesId }).catch(() => {});
  if (exitedId !== null) await zreq(s, 'session.kill', { sessionId: exitedId }).catch(() => {});
  if (trustId !== null) await zreq(s, 'session.kill', { sessionId: trustId }).catch(() => {});
  if (remoteId !== null) await zreq(s, 'session.kill', { sessionId: remoteId }).catch(() => {});
  if (noticesId !== null) await zreq(s, 'session.kill', { sessionId: noticesId }).catch(() => {});
  if (narrowId !== null) await zreq(s, 'session.kill', { sessionId: narrowId }).catch(() => {});
  if (planId !== null) await zreq(s, 'session.kill', { sessionId: planId }).catch(() => {});
  if (planRealId !== null) await zreq(s, 'session.kill', { sessionId: planRealId }).catch(() => {});
  if (findingsId !== null) await zreq(s, 'session.kill', { sessionId: findingsId }).catch(() => {});
  if (reviewRealId !== null) await zreq(s, 'session.kill', { sessionId: reviewRealId }).catch(() => {});
  s.close();
  killTree(s.child);
  stopDaemon();
  // M9 fix 808's folder under %TEMP%, never trusted, so Claude Code made
  // no project folder for it.
  if (trustDir !== null) {
    await sleep(500);
    try {
      fs.rmSync(trustDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch (err) {
      console.log(`[verify] note: left ${trustDir} (${err.message})`);
    }
  }
  // M9 fix 722's folders: the fresh folder under the checkout, and the
  // project folder Claude Code made for it, only when it is the run's own.
  if (freshDir !== null) {
    await sleep(1000);
    try {
      fs.rmSync(freshDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch (err) {
      console.log(`[verify] note: left ${freshDir} (${err.message})`);
    }
    if (freshProject !== null && fs.existsSync(freshProject)) {
      if (path.basename(freshProject).toLowerCase().includes(path.basename(freshDir).slice('.chat-fresh-'.length))) {
        try {
          fs.rmSync(freshProject, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
        } catch (err) {
          console.log(`[verify] note: left ${freshProject} (${err.message})`);
        }
      } else console.log(`[verify] note: left ${freshProject}`);
    }
  }
  // M9 fix 1170's folder under the checkout, and the project folder
  // Claude Code made for it, only when its name holds the folder's stamp.
  if (reviewRealDir !== null) {
    await sleep(1000);
    try {
      fs.rmSync(reviewRealDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch (err) {
      console.log(`[verify] note: left ${reviewRealDir} (${err.message})`);
    }
    if (reviewRealProject !== null && fs.existsSync(reviewRealProject)) {
      if (path.basename(reviewRealProject).toLowerCase().includes(path.basename(reviewRealDir).slice('.chat-review-'.length))) {
        try {
          fs.rmSync(reviewRealProject, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
        } catch (err) {
          console.log(`[verify] note: left ${reviewRealProject} (${err.message})`);
        }
      } else console.log(`[verify] note: left ${reviewRealProject}`);
    }
  }
  setTimeout(() => process.exit(process.exitCode ?? 0), 500);
}
