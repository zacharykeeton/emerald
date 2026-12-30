// M9 fixes 1254 to 1256 acceptance: idle Claude sessions put to sleep under
// pressure and woken by any touch. The window's daemon runs on a stand-in
// claude (sleep-claude.mjs) behind a claude.cmd of npm's shape at the head
// of its PATH, every PATH folder holding a claude.exe dropped and its home
// pointed under the harness home, since findClaude looks in
// ~/.local/bin first: no sleep this script drives can reach the person's
// own claude. The gate's knobs are shortened: an age of three seconds, one
// session kept awake by count, a tick every half second and a wake
// timeout of four seconds, so every Claude at done or idle that is off the
// front panes and untouched for three seconds falls asleep by itself
// within about four, the newest touched alone kept. Each block keeps the
// sessions it needs awake on the front tab's panes, and reads a sleep it
// did not ask for as the gate working, not a failure. States between
// pushes are read off the home's logs/emmerd.log `session state` lines.
// The last block (M9 fix 1259) stands in for an update: the window closed,
// the daemon stopped and the window launched again beside an install marker
// naming this build, the sessions live at that stop resumed and no other.
// Uses a private home and pipe unless the environment already names them.
// Run: npm run verify:sleep -w @emerald/app
// One block and what it needs: npm run verify:sleep -w @emerald/app -- --only=sleep
// The block names: npm run verify:sleep -w @emerald/app -- --list
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.env['EMERALD_HOME'] ??= path.join(os.tmpdir(), 'emerald-verify', 'm9-sleep-home');
process.env['EMERALD_PIPE'] ??= '\\\\.\\pipe\\emmerd-verify-m9-sleep';
const { blockRunner, daemonRecord, expect, freshPort, killDaemonIfSame, killTree, launch, repoRoot, sleep, step, stopDaemon, zreq } = await import('./cdp.mjs');

// wake reads the sessions the sleep block put in their states; restart
// runs after them, since it ends the daemon every live stand-in hangs off,
// and resume last, since it launches the window twice more.
const BLOCKS = [
  { name: 'sleep', fixes: ['fix-1254'], needs: [] },
  { name: 'wake', fixes: ['fix-1255'], needs: ['sleep'] },
  { name: 'look', fixes: ['fix-1256'], needs: ['sleep'] },
  { name: 'restart', fixes: ['fix-1254', 'fix-1255'], needs: ['sleep'] },
  { name: 'resume', fixes: ['fix-1259', 'fix-1274'], needs: [] },
];
const { block, blocksRun, partial } = blockRunner(BLOCKS);

let s = null;
const watchdogMs = partial ? 240000 : 420000;
setTimeout(() => {
  console.error(`[verify] WATCHDOG: run exceeded ${watchdogMs / 1000} s${partial ? ' (--only)' : ''}`);
  if (s !== null) killTree(s.child);
  stopDaemon();
  killStubs();
  setTimeout(() => process.exit(3), 500);
}, watchdogMs);
step(`watchdog armed at ${watchdogMs / 1000} s${partial ? ' (--only)' : ''}`);

const home = process.env['EMERALD_HOME'];
const here = path.dirname(fileURLToPath(import.meta.url));
// The stand-in's folder, emptied each run so its transcripts and key logs
// are this run's; the user folder the daemon reads as its home; and the
// folder every session starts in.
const stub = path.join(home, 'sleep-stub');
const userHome = path.join(home, 'sleep-user');
const work = path.join(home, 'sleep-work');
fs.rmSync(stub, { recursive: true, force: true });
fs.mkdirSync(stub, { recursive: true });
// AppData under the stub home, since PowerShell 5.1 on a USERPROFILE
// without it writes its module cache into the working folder (the
// gotcha of fixes 1091 to 1114).
fs.mkdirSync(path.join(userHome, 'AppData', 'Local'), { recursive: true });
fs.mkdirSync(path.join(userHome, 'AppData', 'Roaming'), { recursive: true });
fs.mkdirSync(work, { recursive: true });
// M9 fix 1264: clips of the sleep's looks for the design boards, in
// verify:tour's shape; nothing asserts on them.
const clipsDir = path.join(os.tmpdir(), 'emerald-verify', 'sleep-clips');
fs.rmSync(clipsDir, { recursive: true, force: true });
fs.mkdirSync(clipsDir, { recursive: true });
fs.copyFileSync(path.join(here, 'sleep-claude.mjs'), path.join(stub, 'sleep-claude.mjs'));
fs.writeFileSync(path.join(stub, 'claude.cmd'), '@node "%~dp0\\sleep-claude.mjs" %*\r\n');
const pathKey = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
const dirs = (process.env[pathKey] ?? '').split(';').filter((d) => d !== '' && !fs.existsSync(path.join(d, 'claude.exe')));
const env = {
  EMERALD_SPAWN_PATH: 'inherit',
  [pathKey]: [stub, ...dirs].join(';'),
  USERPROFILE: userHome,
  HOME: userHome,
  EMERALD_SLEEP_AFTER_MS: '3000',
  EMERALD_SLEEP_KEEP_AWAKE: '1',
  EMERALD_SLEEP_CHECK_MS: '500',
  EMERALD_WAKE_TIMEOUT_MS: '4000',
};
const AGE = 3000;
const TICK = 500;

// Every stand-in this run started, by its folder on the command line; the
// daemon's tree kill takes the live ones, this takes any left behind.
function killStubs() {
  const like = `*${stub}*sleep-claude.mjs*`;
  spawnSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "name = 'node.exe'" | Where-Object { $_.CommandLine -like '${like.replace(/'/g, "''")}' } | ForEach-Object { taskkill /pid $_.ProcessId /t /f | Out-Null }`], { stdio: 'ignore', windowsHide: true });
}

const logFile = path.join(home, 'logs', 'emmerd.log');
// The written lines alone: the empty string after the last newline would
// make a count taken as a mark skip the next line written.
const logLines = () => (fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8').split(/\r?\n/).filter((l) => l !== '') : []);
// The JSON detail of a log line, or null.
const detailOf = (line) => {
  const at = line.indexOf(' {');
  if (at === -1) return null;
  try {
    return JSON.parse(line.slice(at + 1));
  } catch {
    return null;
  }
};
const linesFor = (msg, id) => logLines().filter((l) => l.includes(` ${msg} {`) && detailOf(l)?.id === id);
const transitions = (id) => linesFor('session state', id).map((l) => detailOf(l)).map((d) => `${d.from} -> ${d.to}`);

const list = async () => (await zreq(s, 'session.list', {})).sessions;
const info = async (id) => (await list()).find((x) => x.id === id);
const stateOf = async (id) => (await info(id))?.state;
async function until(read, ms, what) {
  const deadline = Date.now() + ms;
  for (;;) {
    const v = await read();
    if (v) return v;
    if (Date.now() > deadline) throw new Error(`timed out after ${ms} ms waiting for ${what}`);
    await sleep(100);
  }
}

// The daemon's hook port and token, off the home's daemon.json.
const daemonFile = () => JSON.parse(fs.readFileSync(path.join(home, 'daemon.json'), 'utf8'));
async function postHook(sessionId, payload) {
  const d = daemonFile();
  const claudeId = (await info(sessionId))?.claudeSessionId;
  const res = await fetch(`http://127.0.0.1:${d.hookPort}/hook`, {
    method: 'POST',
    headers: { 'X-Emerald-Token': d.hookToken, 'X-Emerald-Session': sessionId },
    body: JSON.stringify({ session_id: claudeId, cwd: work, ...payload }),
  });
  expect(res.status === 204, `the sink answered 204 for ${payload.hook_event_name}, got ${res.status}`);
}

const spawnClaude = async () => (await zreq(s, 'session.spawn', { kind: 'claude', cwd: work, cols: 100, rows: 30 })).session.id;
const send = (sessionId, data) => s.evalJs(`window.emerald.send({ type: 'pty.input', sessionId: ${JSON.stringify(sessionId)}, data: ${JSON.stringify(data)} })`);
const screen = async (sessionId) => (await zreq(s, 'pty.screen', { sessionId })).rows;
const emmer = (...args) => spawnSync(process.execPath, [path.join(repoRoot, 'packages', 'cli', 'dist', 'main.js'), ...args], { encoding: 'utf8', env: { ...process.env }, windowsHide: true, timeout: 30000 });

// The front tab holds the sessions given, one pane each, and nothing else
// is on any pane: a single layout tab, its panes split in a row.
async function setFront(ids) {
  const { layout } = await zreq(s, 'layout.get', {});
  const tab = layout.tabs.find((t) => t.id === layout.currentTabId);
  const panes = (ids.length === 0 ? [null] : ids).map((id, i) => ({ kind: 'pane', id: `sleep-pane-${Date.now()}-${i}`, sessionId: id, view: null }));
  let root = panes[panes.length - 1];
  for (let i = panes.length - 2; i >= 0; i--) root = { kind: 'split', id: `sleep-split-${Date.now()}-${i}`, direction: 'row', ratio: 1 / (panes.length - i), first: panes[i], second: root };
  const next = { tabs: [{ ...tab, root, focusedPaneId: panes[0].id }], currentTabId: tab.id, revision: layout.revision };
  await zreq(s, 'layout.set', { layout: next });
  return panes.map((p) => p.id);
}

// Two layout tabs: the front one holding `front` (or one empty pane), and
// one behind it holding `behind`, whose panes are mounted but not in front,
// so no pane effect wakes what is on them. Answers the behind tab's pane ids.
async function setTabs(front, behind) {
  const { layout } = await zreq(s, 'layout.get', {});
  const tab = layout.tabs.find((t) => t.id === layout.currentTabId);
  const stamp = Date.now();
  const tree = (ids, tag) => {
    const panes = (ids.length === 0 ? [null] : ids).map((id, i) => ({ kind: 'pane', id: `sleep-${tag}-${stamp}-${i}`, sessionId: id, view: null }));
    let root = panes[panes.length - 1];
    for (let i = panes.length - 2; i >= 0; i--) root = { kind: 'split', id: `sleep-${tag}-split-${stamp}-${i}`, direction: 'row', ratio: 1 / (panes.length - i), first: panes[i], second: root };
    return { root, focusedPaneId: panes[0].id, ids: panes.map((p) => p.id) };
  };
  const f = tree(front, 'front');
  const b = tree(behind, 'behind');
  const next = {
    tabs: [
      { ...tab, root: f.root, focusedPaneId: f.focusedPaneId },
      { id: `sleep-tab-${stamp}`, name: 'behind', root: b.root, focusedPaneId: b.focusedPaneId },
    ],
    currentTabId: tab.id,
    revision: layout.revision,
  };
  await zreq(s, 'layout.set', { layout: next });
  return b.ids;
}

// The id of a pane showing the session, on any tab.
async function paneOf(sessionId) {
  const { layout } = await zreq(s, 'layout.get', {});
  const found = [];
  const walk = (n) => (n.kind === 'pane' ? n.sessionId === sessionId && found.push(n.id) : (walk(n.first), walk(n.second)));
  for (const t of layout.tabs) walk(t.root);
  return found[0] ?? null;
}

// Waits until emmer wait says the gate has put the session to sleep.
function waitAsleep(sessionId, what) {
  const res = emmer('wait', sessionId, '--for', 'asleep', '--timeout', '15000');
  expect(res.status === 0, `${what} asleep by the gate, got exit ${res.status}: ${res.stdout} ${res.stderr}`);
}

// The `session state` transitions of a session after a log line count, so a
// block reads only its own moves.
const transitionsSince = (id, from) => logLines().slice(from).filter((l) => l.includes(' session state {') && detailOf(l)?.id === id).map((l) => detailOf(l)).map((d) => `${d.from} -> ${d.to}`);

// Clicks a row on an empty focused pane, so the click shows it in place
// with no chooser.
async function clickRow(sessionId) {
  await s.evalJs(`document.querySelector('.sidebar-row[data-session-id=${JSON.stringify(sessionId)}]').click()`);
}

// A file dropped at the centre of the element a selector names, as the OS
// drops one: a hidden file input holds it, then dragenter, dragover and
// drop at elementFromPoint (verify:chat's dropOn, fix 721's recipe).
const dropOn = async (file, selector) => {
  await s.evalJs(
    `(() => { let i = document.getElementById('verify-drop'); if (i === null) { i = document.createElement('input'); i.type = 'file'; i.id = 'verify-drop'; i.style.display = 'none'; document.body.appendChild(i); } })()`,
  );
  const input = await s.send('Runtime.evaluate', { expression: `document.getElementById('verify-drop')` });
  await s.send('DOM.setFileInputFiles', { files: [file], objectId: input.result.objectId });
  const at = await s.evalJs(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`);
  for (const type of ['dragenter', 'dragover', 'drop']) {
    await s.evalJs(
      `(() => { const dt = new DataTransfer(); dt.items.add(document.getElementById('verify-drop').files[0]); const el = document.elementFromPoint(${at.x}, ${at.y}) ?? document.body; el.dispatchEvent(new DragEvent(${JSON.stringify(type)}, { dataTransfer: dt, clientX: ${at.x}, clientY: ${at.y}, bubbles: true, cancelable: true, relatedTarget: null })); })()`,
    );
  }
};

// One element's frame at scale 2 into the clips folder, as the tour takes its clips.
const clip = async (name, selector) => {
  const file = await s.screenshotOf(path.join(clipsDir, `${name}.png`), selector);
  if (file === null) {
    step(`clip ${name}: no ${selector} on screen, skipped`);
    return;
  }
  const png = fs.readFileSync(file);
  step(`clip ${name}: ${png.readUInt32BE(16)}x${png.readUInt32BE(20)} px at scale 2 -> ${file}`);
};

// The sessions the sleep block starts, by letter, read by the blocks after it.
const ids = {};

try {
  s = await launch(freshPort(), { freshState: true, env });
  await until(() => fs.existsSync(path.join(home, 'daemon.json')), 20000, 'daemon.json');
  await until(() => logLines().some((l) => l.includes('sleep knobs set')), 10000, 'the daemon reading the sleep knobs');
  step('the window is up on the stand-in claude with the sleep knobs set');

  // M9 fix 1254: one session asleep by count, and five kept awake each for
  // its own reason: shown, a question, typed text, an agent out, a timer.
  await block('sleep', async () => {
    for (const k of ['A', 'B', 'C', 'D', 'E', 'F']) ids[k] = await spawnClaude();
    const all = Object.values(ids);
    // All six on the front tab while each is put in its state, so none
    // sleeps before it is ready.
    await setFront(all);
    await until(async () => (await list()).filter((x) => all.includes(x.id) && x.state === 'idle').length === 6, 20000, 'six stand-ins at idle');
    await postHook(ids.C, { hook_event_name: 'PermissionRequest', tool_name: 'Bash', tool_input: { command: 'ls' } });
    await postHook(ids.D, { hook_event_name: 'Stop', last_assistant_message: 'd', background_tasks: [], session_crons: [] });
    await send(ids.D, 'abc');
    await until(async () => (await screen(ids.D)).some((r) => r.includes('❯ abc')), 5000, "D's box reading abc");
    await postHook(ids.E, { hook_event_name: 'Stop', last_assistant_message: 'e', background_tasks: [], session_crons: [] });
    await postHook(ids.E, { hook_event_name: 'SubagentStart', agent_id: 'e-agent', agent_type: 'Explore' });
    await postHook(ids.F, { hook_event_name: 'Stop', last_assistant_message: 'f', background_tasks: [], session_crons: [{ id: 'f-loop' }] });
    expect((await stateOf(ids.C)) === 'needs-input', `C at needs-input, got ${await stateOf(ids.C)}`);
    expect((await info(ids.E)).team.some((m) => m.outcome === 'running'), 'E has a member out');
    expect((await info(ids.F)).timers === 1, `F has one timer, got ${(await info(ids.F)).timers}`);
    // B alone stays on the front pane; A finishes off every pane, so no
    // focused pane acks it and its result is one nobody has looked at.
    await setFront([ids.B]);
    await postHook(ids.A, { hook_event_name: 'Stop', last_assistant_message: 'a', background_tasks: [], session_crons: [] });
    await until(async () => (await stateOf(ids.A)) === 'done', 3000, 'A at done');
    const doneAt = Date.now();
    await until(async () => (await stateOf(ids.A)) === 'asleep', AGE + 2 * TICK + 2000, 'A asleep by itself');
    step(`A asleep ${Date.now() - doneAt} ms after its Stop`);
    const asleepLines = linesFor('session asleep', ids.A).map(detailOf);
    expect(asleepLines.length === 1, `one session asleep line for A, got ${asleepLines.length}`);
    expect(asleepLines[0].by === 'count' && typeof asleepLines[0].alive === 'number' && typeof asleepLines[0].freeMb === 'number', `A slept by count with its evidence, got ${JSON.stringify(asleepLines[0])}`);
    await until(() => linesFor('slept session process ended', ids.A).length === 1, 10000, "A's process ending");
    // The daemon writes sessions.json up to a quarter second after a change.
    const savedA = () => {
      try {
        return JSON.parse(fs.readFileSync(path.join(home, 'sessions.json'), 'utf8')).sessions.find((p) => p.id === ids.A);
      } catch {
        return undefined;
      }
    };
    const saved = await until(() => (savedA()?.sleep ? savedA() : null), 3000, 'sessions.json holding A asleep').catch(() => savedA());
    expect(saved?.sleep?.by === 'count' && saved.exitedAt === null, `sessions.json holds A asleep by count, got ${JSON.stringify(saved?.sleep)} exitedAt ${saved?.exitedAt}`);
    // Joined, since six panes in a row make each pty a few columns wide and the line wraps.
    expect((saved.lastScreen?.rows ?? []).join('').includes('sleep-claude'), `A's kept frame holds the stand-in's line, got ${JSON.stringify(saved.lastScreen?.rows)}`);
    const killedNotes = await s.evalJs(`[...document.querySelectorAll('.term-host')].filter((h) => { const t = h.emeraldTerm; if (!t) return false; const b = t.buffer.active; for (let i = 0; i < b.length; i++) if ((b.getLine(i)?.translateToString(true) ?? '').includes('killed from emerald')) return true; return false; }).length`);
    expect(killedNotes === 0, `no terminal draws a killed note, got ${killedNotes}`);
    await s.waitFor(`!!document.querySelector('.sidebar-row[data-session-id=${JSON.stringify(ids.A)}][data-attention]')`, "A's row still wanting its look", 5000);
    step('fix 1254: A, done off every pane and untouched past the age, slept by count, its process gone with no exit announced, its record, sleep and frame on disk, its row still wanting');

    // Three more ages: none of the five sleeps.
    await sleep(3 * AGE);
    for (const k of ['B', 'C', 'D', 'E', 'F']) {
      expect((await stateOf(ids[k])) !== 'asleep', `${k} stays awake, got ${await stateOf(ids[k])}`);
      expect(linesFor('session asleep', ids[k]).length === 0, `no session asleep line for ${k}`);
    }
    expect(linesFor('sleep refused', ids.D).some((l) => detailOf(l).reason === 'its input is not empty or a dialog is up'), "D was refused at its screen, its box holding abc");
    step('fix 1254: B shown, C asking, D with text in its box, E with an agent out and F with a timer all stay awake');

    const ls = emmer('ls');
    expect(ls.status === 0 && ls.stdout.split(/\r?\n/).some((l) => l.includes(ids.A.slice(0, 8)) && /\basleep\b/.test(l)), `emmer ls lists A asleep, got ${ls.stdout} ${ls.stderr}`);
    await postHook(ids.A, { hook_event_name: 'SessionEnd', reason: 'other' });
    await sleep(300);
    expect((await stateOf(ids.A)) === 'asleep', `a SessionEnd posted to A changes nothing, got ${await stateOf(ids.A)}`);
    step('fix 1254: emmer ls lists A asleep, and a late SessionEnd moves nothing');
  });

  // M9 fix 1255: a row click wakes A under its own id; emmer prompt wakes
  // B and delivers; a wake with no SessionStart and one whose resume is
  // refused both end exited with their reasons.
  await block('wake', async () => {
    // An empty focused pane, so the click shows A in place with no chooser.
    await setFront([]);
    let mark = logLines().length;
    await clickRow(ids.A);
    await until(() => linesFor('session woke', ids.A).length === 1, 15000, 'A woke');
    await until(async () => (await stateOf(ids.A)) === 'idle', 5000, 'A at idle once the click looked at it');
    const movesA = transitionsSince(ids.A, mark);
    expect(movesA[0] === 'asleep -> waking', `A went asleep -> waking first, got ${movesA.join(', ')}`);
    const claudeA = (await info(ids.A)).claudeSessionId;
    const resumedA = fs.readFileSync(path.join(stub, 'sleep-claude.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((l) => l.argv.includes('--resume'));
    expect(resumedA.some((l) => l.id === claudeA), `the stand-in was resumed under A's own id ${claudeA}, got ${JSON.stringify(resumedA.map((l) => l.argv))}`);
    await until(async () => (await screen(ids.A)).join('').includes(`${claudeA} resume`), 5000, "A's pane drawing the resumed stand-in");
    const paneA = await paneOf(ids.A);
    await s.waitFor(`!document.querySelector('[data-pane-id=${JSON.stringify(paneA)}] .term-wrap')?.hasAttribute('data-kept')`, "A's pane live, not kept", 5000);
    await s.waitFor(`!document.querySelector('.sidebar-row[data-session-id=${JSON.stringify(ids.A)}]')?.hasAttribute('data-attention')`, "A's row no longer wanting", 5000);
    step('fix 1255: a row click woke A by claude --resume under its own id, asleep -> waking -> idle, its pane live and its row no longer wanting');

    // B came off the front with the click; the gate sleeps it (A, on the
    // front pane, is the newest touched), then emmer prompt wakes it.
    waitAsleep(ids.B, 'B');
    mark = logLines().length;
    const prompted = emmer('prompt', ids.B, 'hello', '--timeout', '20000');
    expect(prompted.status === 0 && prompted.stdout.includes('echo: hello'), `emmer prompt B exits 0 printing the reply, got ${prompted.status}: ${prompted.stdout} ${prompted.stderr}`);
    const movesB = transitionsSince(ids.B, mark);
    const wokeAt = movesB.indexOf('waking -> idle');
    const workedAt = movesB.findIndex((m) => m.endsWith('-> working'));
    expect(movesB[0] === 'asleep -> waking' && wokeAt !== -1 && workedAt > wokeAt, `B woke before its turn, got ${movesB.join(', ')}`);
    step('fix 1255: emmer prompt woke B and delivered the prompt after the wake');

    // A wake that never says SessionStart: D (its box cleared) slept by the
    // gate, then shown in front; the keys typed while it wakes go nowhere.
    fs.writeFileSync(path.join(stub, 'hang-resume'), '');
    await send(ids.D, '\x1b');
    await until(async () => !(await screen(ids.D)).join('').includes('abc'), 5000, "D's box cleared");
    waitAsleep(ids.D, 'D');
    mark = logLines().length;
    const [paneD] = await setFront([ids.D]);
    await until(async () => (await stateOf(ids.D)) === 'waking', 5000, 'D waking once in front');
    // M9 fix 1264: the waking row and pane, while the hung wake holds D there.
    const rowD = `.sidebar-row[data-session-id=${JSON.stringify(ids.D)}]`;
    await s.waitFor(`!!document.querySelector(${JSON.stringify(`${rowD} .sidebar-row-state.state-waking`)})`, "D's row reading waking", 3000).catch(() => step("clip waking-row: D's row drew no waking badge inside 3 s, clipped as it is"));
    await clip('waking-row', rowD);
    await clip('waking-pane', `[data-pane-id=${JSON.stringify(paneD)}]`);
    await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(paneD)}] .term-host textarea')?.focus()`);
    for (const ch of 'xyz') {
      await s.type(ch);
      await sleep(100);
    }
    await until(async () => (await stateOf(ids.D)) === 'exited', 4000 + 2000 + 2000, 'D exited once the wake timed out');
    const failedD = (await info(ids.D)).sleep?.failed;
    expect(failedD === 'no SessionStart within 4 s', `D's wake failed for want of a SessionStart, got ${failedD}`);
    const claudeD = (await info(ids.D)).claudeSessionId ?? (await info(ids.D)).conversation?.id;
    const keysD = fs.existsSync(path.join(stub, `keys-${claudeD}.log`)) ? fs.readFileSync(path.join(stub, `keys-${claudeD}.log`), 'utf8') : '';
    expect(!/[xyz]/.test(keysD), `no key typed while D woke reached it, got ${JSON.stringify(keysD)}`);
    expect(transitionsSince(ids.D, mark).join(', ') === 'asleep -> waking, waking -> exited', `D went asleep -> waking -> exited, got ${transitionsSince(ids.D, mark).join(', ')}`);
    fs.rmSync(path.join(stub, 'hang-resume'), { force: true });
    step('fix 1255: a wake with no SessionStart ended exited with its reason, and keys typed while it woke went nowhere');

    // A refused resume: E, its agent back, slept by the gate, then emmer
    // send wakes it and says why it did not.
    fs.writeFileSync(path.join(stub, 'fail-resume'), '');
    await postHook(ids.E, { hook_event_name: 'SubagentStop', agent_id: 'e-agent', agent_type: 'Explore' });
    // C in front, touched every tick, so E is not the newest touched.
    await setFront([ids.C]);
    waitAsleep(ids.E, 'E');
    const sent = emmer('send', ids.E, 'hi');
    expect(sent.status === 1 && sent.stderr.includes('did not wake: the process exited with code 1 while waking'), `emmer send E exits 1 with the reason, got ${sent.status}: ${sent.stdout} ${sent.stderr}`);
    expect((await stateOf(ids.E)) === 'exited', `E exited, got ${await stateOf(ids.E)}`);
    fs.rmSync(path.join(stub, 'fail-resume'), { force: true });
    step('fix 1255: emmer send on a sleeper whose resume is refused exits 1 with the reason, the row exited');
    // M9 fix 1263: a file dropped on a shown sleeper's pane wakes it and is
    // typed once it is up. A in front, then slept by hand, which holds on
    // screen until the next touch; a drop is not one by itself.
    const [paneA2] = await setFront([ids.A]);
    await until(async () => ['idle', 'done'].includes(await stateOf(ids.A)), 15000, 'A up in front');
    await zreq(s, 'session.sleep', { sessionId: ids.A });
    await until(async () => (await stateOf(ids.A)) === 'asleep', 5000, 'A asleep by hand in front');
    await s.waitFor(`document.querySelector('[data-pane-id=${JSON.stringify(paneA2)}] .term-wrap')?.hasAttribute('data-kept')`, "A's shown pane on its kept frame", 10000);
    const claudeA2 = (await info(ids.A)).claudeSessionId;
    const keysA2 = path.join(stub, `keys-${claudeA2}.log`);
    const keysBefore = fs.existsSync(keysA2) ? fs.readFileSync(keysA2, 'utf8').length : 0;
    const dropped = path.join(work, 'dropped-1263.txt');
    fs.writeFileSync(dropped, 'fix 1263\n');
    mark = logLines().length;
    await dropOn(dropped, `[data-pane-id=${JSON.stringify(paneA2)}] .term-host`);
    await until(() => fs.existsSync(keysA2) && fs.readFileSync(keysA2, 'utf8').slice(keysBefore).includes(dropped), 15000, "the dropped path in A's keys after its wake");
    const movesA2 = transitionsSince(ids.A, mark);
    expect(movesA2[0] === 'asleep -> waking' && movesA2.includes('waking -> idle'), `A woke for the drop, got ${movesA2.join(', ')}`);
    // Its box cleared, so look's hand sleep and restart's gate sleep are not
    // refused at its screen. The empty row is read, not the path gone: the
    // row shows only the head of a long path, so a read for its tail passes
    // with the path still there.
    const boxEmptyA = async () => (await screen(ids.A)).some((r) => r.trim() === '❯');
    await send(ids.A, '\x1b');
    await until(boxEmptyA, 5000, "A's box cleared");
    step("fix 1263: a file dropped on a shown sleeper's pane woke it and typed the path once it was up");
    // M9 fix 1278: what a person gives a shown sleeper. A on paneA2 throughout.
    const P2 = `[data-pane-id=${JSON.stringify(paneA2)}]`;
    const inA = (rest) => `document.querySelector(${JSON.stringify(`${P2} ${rest}`)})`;
    const keysText = () => (fs.existsSync(keysA2) ? fs.readFileSync(keysA2, 'utf8') : '');
    const sleepA = async () => {
      await zreq(s, 'session.sleep', { sessionId: ids.A });
      await until(async () => (await stateOf(ids.A)) === 'asleep', 5000, 'A asleep by hand in front');
      await s.waitFor(`document.querySelector(${JSON.stringify(`${P2} .term-wrap`)})?.hasAttribute('data-kept')`, "A's shown pane on its kept frame", 10000);
    };
    const emptyA = async (word) => {
      await until(async () => (await stateOf(ids.A)) === 'idle', 5000, 'A at idle after its wake');
      await send(ids.A, '\x1b');
      await until(boxEmptyA, 5000, `A's box cleared of ${word}`);
    };
    const flipTo = async (face) => {
      await s.evalJs(`${inA('.pane-face-toggle')}.click()`);
      await s.waitFor(`(document.querySelector(${JSON.stringify(P2)})?.dataset.face ?? 'terminal') === ${JSON.stringify(face)}`, `A's pane on its ${face} face`, 5000);
    };

    // An image dropped on the chat box: the wake, the path, then one chip.
    // Its box is empty from the wait above; a flip with text left in it would
    // carry the text.
    await flipTo('chat');
    await s.waitFor(`!!${inA('.chat-box')}`, 'the chat box on the stand-in', 5000);
    await sleepA();
    const image1278 = path.join(work, 'image-1278.png');
    fs.writeFileSync(image1278, 'fix 1278');
    let keysAt = keysText().length;
    mark = logLines().length;
    await dropOn(image1278, `${P2} .chat-box`);
    await until(() => keysText().slice(keysAt).includes(image1278), 15000, "the image's path in A's keys after its wake");
    expect(transitionsSince(ids.A, mark)[0] === 'asleep -> waking', `A woke for the attach, got ${transitionsSince(ids.A, mark).join(', ')}`);
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(`${P2} .chat-image-chip`)}).length === 1`, 'one chip for the path typed', 5000);
    step("fix 1278: an image dropped on a shown sleeper's chat box woke it, typed its path once it was up and drew one chip");
    await emptyA('image-1278');

    // The box's unsent text over a flip to the terminal and back: kept, and
    // the flip wakes nothing.
    await sleepA();
    await s.evalJs(`${inA('.chat-box')}.focus()`);
    await s.type('kept 1278');
    await s.waitFor(`${inA('.chat-box')}.value === 'kept 1278'`, 'the text in the box', 3000);
    keysAt = keysText().length;
    await flipTo('terminal');
    await sleep(500);
    expect((await stateOf(ids.A)) === 'asleep', `a face flip wakes nothing, got ${await stateOf(ids.A)}`);
    await flipTo('chat');
    await s.waitFor(`${inA('.chat-box')}?.value === 'kept 1278'`, 'the text back in the box', 5000);
    expect((await stateOf(ids.A)) === 'asleep' && keysText().length === keysAt, `A asleep still with no new key, got ${await stateOf(ids.A)} and ${JSON.stringify(keysText().slice(keysAt))}`);
    await s.evalJs(`(() => { const b = ${inA('.chat-box')}; b.focus(); b.select(); })()`);
    await s.key('Delete', 'Delete', 46);
    await s.waitFor(`${inA('.chat-box')}.value === ''`, 'the box emptied', 3000);
    await flipTo('terminal');
    step("fix 1278: a sleeper's unsent chat text is kept over a flip to the terminal and back, which wakes nothing");

    // Ctrl+V, then the browser's paste event, which is what Ctrl+Shift+V
    // raises (CDP's key raises none). Both read the window's held clipboard.
    for (const [how, word] of [['Ctrl+V', 'pasted-1278-a'], ['Ctrl+Shift+V', 'pasted-1278-b']]) {
      if ((await stateOf(ids.A)) !== 'asleep') await sleepA();
      await s.evalJs(`window.emerald.clipboard.write(${JSON.stringify(word)})`);
      await s.evalJs(`${inA('.term-host textarea')}.focus()`);
      keysAt = keysText().length;
      mark = logLines().length;
      if (how === 'Ctrl+V') await s.key('v', 'KeyV', 86, 2);
      else await s.evalJs(`void ${inA('.term-host textarea')}.dispatchEvent(new ClipboardEvent('paste', { clipboardData: new DataTransfer(), bubbles: true, cancelable: true }))`);
      await until(() => keysText().slice(keysAt).includes(`\x1b[200~${word}\x1b[201~`), 15000, `${how}'s text in A's keys after its wake`);
      expect(keysText().slice(keysAt).split(word).length === 2, `${how} pasted once, got ${JSON.stringify(keysText().slice(keysAt))}`);
      expect(transitionsSince(ids.A, mark)[0] === 'asleep -> waking', `A woke for ${how}, got ${transitionsSince(ids.A, mark).join(', ')}`);
      await emptyA(word);
    }
    step("fix 1278: Ctrl+V and Ctrl+Shift+V into a shown sleeper's terminal woke it and pasted once it was up");

    // M9 fix 1279: the pane already has the focus, so nothing but a press in
    // it, or its row, wakes it; a key says so.
    await sleepA();
    await s.evalJs(`${inA('.term-host textarea')}.focus()`);
    keysAt = keysText().length;
    await s.key('x', 'KeyX', 88);
    await s.waitFor(`${inA('[data-asleep-note]')}?.textContent === 'asleep: click to wake'`, 'the asleep notice on a key', 3000);
    await sleep(500);
    expect((await stateOf(ids.A)) === 'asleep' && keysText().length === keysAt, `a key wakes nothing and reaches nothing, got ${await stateOf(ids.A)} and ${JSON.stringify(keysText().slice(keysAt))}`);
    await s.waitFor(`!${inA('[data-asleep-note]')}`, 'the notice gone after its four seconds', 7000);
    mark = logLines().length;
    const at1279 = await s.evalJs(`(() => { const r = ${inA('.term-host')}.getBoundingClientRect(); return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }; })()`);
    await s.click(at1279.x, at1279.y);
    await until(async () => (await stateOf(ids.A)) === 'idle', 15000, 'A at idle after a press in its focused pane');
    expect(transitionsSince(ids.A, mark)[0] === 'asleep -> waking', `A woke for the press, got ${transitionsSince(ids.A, mark).join(', ')}`);
    expect(keysText().slice(keysAt).includes('x') === false, `the refused key was not replayed, got ${JSON.stringify(keysText().slice(keysAt))}`);
    step('fix 1279: a key into a focused sleeper says asleep: click to wake and wakes nothing, and a press in the pane wakes it');
  });

  // M9 fix 1256: the asleep row's crescent, badge and detail, its pane's
  // kept frame dimmed on a tab behind, the row menu's Sleep before Kill,
  // and emmer explain on a sleeper.
  await block('look', async () => {
    // G, a done session on the front tab beside C, for the menu's Sleep.
    ids.G = await spawnClaude();
    const [paneA] = await setTabs([ids.C, ids.G], [ids.A]);
    await until(async () => (await stateOf(ids.G)) === 'idle', 20000, 'G at idle');
    await postHook(ids.G, { hook_event_name: 'Stop', last_assistant_message: 'g', background_tasks: [], session_crons: [] });
    await until(async () => (await stateOf(ids.G)) === 'done', 3000, 'G at done');
    if ((await stateOf(ids.A)) !== 'asleep') await zreq(s, 'session.sleep', { sessionId: ids.A });
    expect((await stateOf(ids.A)) === 'asleep', `A asleep, got ${await stateOf(ids.A)}`);
    const rowA = `.sidebar-row[data-session-id=${JSON.stringify(ids.A)}]`;
    await s.waitFor(`!!document.querySelector(${JSON.stringify(`${rowA} .session-mark[data-tone="asleep"] [data-glyph="moon"]`)})`, "the crescent on A's row", 5000);
    const badge = await s.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(`${rowA} .sidebar-row-state.state-asleep`)}); return b === null ? null : { text: b.textContent, title: b.title }; })()`);
    expect(badge !== null && /^asleep \d+[sm]/.test(badge.text) && badge.title.startsWith('Asleep for '), `A's badge reads asleep with its age and the detail, got ${JSON.stringify(badge)}`);
    await s.waitFor(`document.querySelector('[data-pane-id=${JSON.stringify(paneA)}] .term-wrap')?.hasAttribute('data-kept')`, "A's pane behind holding the kept frame dimmed", 10000);
    await s.waitFor(`!!document.querySelector('[data-pane-id=${JSON.stringify(paneA)}] .pane-state[data-state="asleep"]')`, "A's pane title saying asleep", 5000);
    step("fix 1256: A's row draws the crescent and asleep with its age, the detail in its title, and its pane behind keeps the dimmed frame and says asleep");
    await clip('asleep-row', rowA);

    // The row menu: Sleep directly before Kill.
    const menuOf = async (id) => {
      await s.evalJs(`document.querySelector('.sidebar-row[data-session-id=${JSON.stringify(id)}] .sidebar-row-menu').click()`);
      await s.waitFor(`document.querySelector('.row-menu')?.dataset.sessionId === ${JSON.stringify(id)}`, `the row menu for ${id.slice(0, 8)}`, 5000);
      return s.evalJs(`[...document.querySelectorAll('.row-menu button')].map((b) => ({ label: b.textContent, disabled: b.disabled, title: b.title }))`);
    };
    const closeMenu = () => s.evalJs(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    let items = await menuOf(ids.C);
    const labels = items.map((i) => i.label);
    expect(labels.indexOf('Sleep') !== -1 && labels.indexOf('Sleep') + 1 === labels.indexOf('Kill'), `Sleep directly before Kill, got ${labels.join(' | ')}`);
    const sleepC = items.find((i) => i.label === 'Sleep');
    expect(sleepC.disabled && sleepC.title === 'Only a session at done or idle sleeps; this one is needs input: permission', `Sleep disabled on C with its reason, got ${JSON.stringify(sleepC)}`);
    await closeMenu();
    await s.waitFor(`!document.querySelector('.row-menu')`, 'the menu closed', 5000);
    items = await menuOf(ids.G);
    const sleepG = items.find((i) => i.label === 'Sleep');
    expect(!sleepG.disabled && sleepG.title.startsWith('End ') && sleepG.title.endsWith('(emmer sleep)'), `Sleep enabled on G with its title, got ${JSON.stringify(sleepG)}`);
    await clip('sleep-menu', '.row-menu');
    await s.evalJs(`[...document.querySelectorAll('.row-menu button')].find((b) => b.textContent === 'Sleep').click()`);
    await until(async () => (await stateOf(ids.G)) === 'asleep', 10000, 'G asleep by the menu');
    expect((await info(ids.G)).sleep?.by === 'hand', 'G slept by hand');
    const paneG = await paneOf(ids.G);
    await s.waitFor(`document.querySelector('[data-pane-id=${JSON.stringify(paneG)}] .term-wrap')?.hasAttribute('data-kept')`, "G's shown pane dimmed on its kept frame", 10000);
    await clip('asleep-pane', `[data-pane-id=${JSON.stringify(paneG)}]`);
    step('fix 1256: the row menu has Sleep directly before Kill, disabled with its reason on a session asking, and on a done one it sleeps it by hand though it is shown');

    const explained = emmer('explain', ids.A);
    expect(explained.status === 0 && /asleep since \d\d:\d\d:\d\d, /.test(explained.stdout), `emmer explain A says when it slept, got ${explained.stdout} ${explained.stderr}`);
    step('fix 1256: emmer explain on a sleeper says when and why it slept');
  });

  // M9 fixes 1254 and 1255: a sleeper outlives its daemon, comes back
  // asleep with its kept frame on its pane, and a click wakes it on the
  // new daemon.
  await block('restart', async () => {
    // C (asking, never sleeps) in front keeps the newest touched; A behind.
    const [paneA] = await setTabs([ids.C], [ids.A]);
    if ((await stateOf(ids.A)) !== 'asleep') waitAsleep(ids.A, 'A');
    const first = daemonRecord(home);
    killDaemonIfSame(first, { tree: false });
    await s.waitFor(`!!document.querySelector('.banner')`, 'the disconnected banner', 10000);
    await s.waitFor(`!document.querySelector('.banner')`, 'the window back on a new daemon', 30000);
    expect(daemonRecord(home)?.pid !== first.pid, 'a new daemon was started');
    await until(async () => (await stateOf(ids.A)) === 'asleep', 10000, 'A listed asleep on the new daemon');
    expect(logLines().some((l) => l.includes('sessions restored asleep')), 'the new daemon said it restored a sleeper');
    const kept = await zreq(s, 'pty.screen', { sessionId: ids.A });
    expect(kept.kept === true && kept.rows.join('').includes('sleep-claude'), `pty.screen answers A's kept frame, got ${JSON.stringify(kept).slice(0, 300)}`);
    await s.waitFor(`document.querySelector('[data-pane-id=${JSON.stringify(paneA)}] .term-wrap')?.hasAttribute('data-kept')`, "A's pane dimmed on the kept frame", 10000);
    step('fix 1254: after a daemon restart A lists asleep, its kept frame answered and its pane dimmed');
    await setFront([]);
    const before = linesFor('session woke', ids.A).length;
    await clickRow(ids.A);
    await until(() => linesFor('session woke', ids.A).length === before + 1, 15000, 'A woke on the new daemon');
    const now = await stateOf(ids.A);
    expect(now === 'idle' || now === 'done', `A up after the wake, got ${now}`);
    const explained = emmer('explain', ids.A);
    expect(explained.status === 0 && /woke at \d\d:\d\d:\d\d after /.test(explained.stdout), `emmer explain A says when it woke, got ${explained.stdout}`);
    step('fix 1255: a click woke A on the new daemon, and emmer explain says when');
  });

  // M9 fix 1259: the update click's stop and the new build's launch, stood
  // in for by a window close, emmer daemon stop and a launch beside a marker
  // naming this build. The sessions live at the stop resume and are sent
  // nothing, the exited one stays exited, the sleeper asleep; the launch
  // after that, with no marker, resumes nothing.
  // M9 fix 1274: the one cut off mid-turn comes back reading cut off and
  // the one done and unread comes back done, both pulsing with no chime.
  await block('resume', async () => {
    const mainLog = path.join(home, 'logs', 'main.log');
    const mainLines = () => fs.readFileSync(mainLog, 'utf8').split(/\r?\n/).filter((l) => l !== '');
    const marker = path.join(home, 'installing.json');
    const version = JSON.parse(fs.readFileSync(path.join(repoRoot, 'packages', 'app', 'package.json'), 'utf8')).version;
    const restartAll = async () => {
      const child = s.child;
      const exited = new Promise((r) => (child.exitCode !== null ? r() : child.once('exit', r)));
      const quitFrom = mainLines().length;
      // The reply never comes back once the window is gone.
      s.send('Runtime.evaluate', { expression: 'window.close()' }).catch(() => {});
      s.close();
      await Promise.race([exited, sleep(10000)]);
      if (child.exitCode === null) {
        // Chromium's own shutdown can outlast this after the app's last
        // event (fix 671, verify:persist's known miss), which is not what
        // this block reads. The window alone is ended, never its tree: the
        // daemon is its child and must take a stop of its own.
        expect(mainLines().slice(quitFrom).some((l) => l.includes(' quit, exit code ')), 'the window quit on its close');
        step('note: electron still shutting down 10 s after its quit line; ended by hand');
        child.kill();
        await Promise.race([exited, sleep(5000)]);
      }
      const stopped = emmer('daemon', 'stop');
      expect(stopped.status === 0, `emmer daemon stop exits 0, got ${stopped.status}: ${stopped.stdout} ${stopped.stderr}`);
      await until(() => daemonRecord(home) === null, 10000, 'the stopped daemon taking its daemon.json');
      // With the script's env: the new daemon's resume runs claude, which
      // must be the stand-in.
      s = await launch(freshPort(), { env });
      await until(() => daemonRecord(home) !== null, 30000, 'the new daemon.json');
    };

    for (const x of await list()) if (x.state !== 'exited') await zreq(s, 'session.kill', { sessionId: x.id });
    await until(async () => (await list()).every((x) => x.state === 'exited'), 10000, 'every earlier session exited');

    const [L, D, X, Z] = [await spawnClaude(), await spawnClaude(), await spawnClaude(), await spawnClaude()];
    // All four in front until they are ready, so the gate sleeps none.
    await setFront([L, D, X, Z]);
    await until(async () => (await list()).filter((x) => [L, D, X, Z].includes(x.id) && x.state === 'idle').length === 4, 20000, 'L, D, X and Z at idle');
    await zreq(s, 'session.kill', { sessionId: X });
    await until(async () => (await stateOf(X)) === 'exited', 10000, 'X exited');
    // D on a shown pane too, or the gate would sleep it inside three seconds.
    await setTabs([L, D], [Z]);
    await postHook(D, { hook_event_name: 'Stop', last_assistant_message: 'd', background_tasks: [], session_crons: [] });
    await until(async () => (await stateOf(D)) === 'done', 3000, 'D at done');
    if ((await stateOf(Z)) !== 'asleep') await zreq(s, 'session.sleep', { sessionId: Z });
    await until(async () => (await stateOf(Z)) === 'asleep', 10000, 'Z asleep');
    await postHook(L, { hook_event_name: 'UserPromptSubmit', prompt: 'still going' });
    await until(async () => (await stateOf(L)) === 'working', 3000, 'L mid-turn');

    const keysL = path.join(stub, `keys-${(await info(L)).claudeSessionId}.log`);
    const readKeys = () => (fs.existsSync(keysL) ? fs.readFileSync(keysL, 'utf8') : '');
    const keysFrom = readKeys().length;
    let from = logLines().length;
    let mainFrom = mainLines().length;
    const at = new Date().toISOString();
    fs.writeFileSync(marker, JSON.stringify({ version, at }) + '\n');
    await restartAll();

    await until(() => logLines().slice(from).some((l) => l.includes('resumed the sessions live at the last stop')), 15000, 'the new daemon saying what it resumed');
    let daemonSince = logLines().slice(from);
    let mainSince = mainLines().slice(mainFrom);
    const startsOf = (lines) => lines.filter((l) => l.includes(' starting emmerd: '));
    expect(!fs.existsSync(marker), 'the launch removed installing.json');
    expect(mainSince.some((l) => l.endsWith(` installing.json (${version} at ${at}) is spent: removed`)), `main.log says the marker is spent, got ${mainSince.filter((l) => l.includes('installing.json')).join(' | ') || '(no marker line)'}`);
    expect(mainSince.some((l) => l.endsWith(' resume after the update: emmerd starts with --resume-stopped')), 'main.log says emmerd starts with --resume-stopped');
    expect(startsOf(mainSince).some((l) => l.includes(' --resume-stopped (try ')), `the starting line carries --resume-stopped, got ${startsOf(mainSince).join(' | ')}`);
    expect(daemonSince.some((l) => l.endsWith(' resumed the sessions live at the last stop {"count":2}')), `two sessions resumed, got ${daemonSince.filter((l) => l.includes('resumed the sessions')).join(' | ')}`);
    const resumed = daemonSince.filter((l) => l.includes(' session resumed {')).map((l) => detailOf(l)?.id);
    expect(resumed.length === 2 && resumed.includes(L) && resumed.includes(D), `session resumed for L ${L} and D ${D} alone, got ${resumed.join(', ')}`);
    await until(async () => (await stateOf(L)) === 'done', 15000, 'L at done, its stand-in up');
    await until(async () => (await stateOf(D)) === 'done', 15000, 'D at done, its stand-in up');
    // Long enough for an Enter or a prompt sent by mistake to show.
    await sleep(2000);
    expect(!transitionsSince(L, from).some((t) => t.endsWith('-> working')), `L started no turn, got ${transitionsSince(L, from).join(', ')}`);
    const newKeys = readKeys().slice(keysFrom);
    expect(!newKeys.includes('\r'), `no Enter reached L, got ${JSON.stringify(newKeys)}`);
    expect((await stateOf(X)) === 'exited' && (await stateOf(Z)) === 'asleep', `X exited and Z asleep, got ${await stateOf(X)} and ${await stateOf(Z)}`);
    daemonSince = logLines().slice(from);
    expect(daemonSince.some((l) => l.includes(' sessions restored asleep')), 'the new daemon restored a sleeper');
    const touched = daemonSince.filter((l) => /session (resumed|woke|waking) \{/.test(l) && [X, Z].includes(detailOf(l)?.id));
    expect(touched.length === 0, `nothing resumed or woke X or Z, got ${touched.join(' | ')}`);
    step('fix 1259: after a stop with the marker naming this build, the live L and D resumed and the mid-turn L was sent nothing, the exited X stayed exited, the asleep Z stayed asleep');

    // M9 fix 1274: the marks, then how the window and the CLI say them.
    const markOf = async (id) => JSON.stringify((await info(id)).cutOff ?? null);
    expect((await markOf(L)) === '{"was":"working","tasks":0}', `L's mark says working, got ${await markOf(L)}`);
    expect((await markOf(D)) === '{"was":"done","tasks":0}', `D's mark says done, got ${await markOf(D)}`);
    const rowOf = (id) => `.sidebar-row[data-session-id=${JSON.stringify(id)}]`;
    const badgeOf = (id) =>
      s.evalJs(`(() => { const r = document.querySelector(${JSON.stringify(rowOf(id))}); const b = r?.querySelector('.sidebar-row-state.state-done'); return { attention: r?.dataset.attention ?? null, hushed: r?.hasAttribute('data-hushed') ?? false, text: b?.textContent ?? null, title: b?.title ?? null }; })()`);
    const cutL = await badgeOf(L);
    expect(cutL.attention === 'done' && cutL.hushed && cutL.text === 'cut off' && cutL.title?.includes('while Claude was mid-turn'), `L's row pulses hushed and reads cut off with its detail, got ${JSON.stringify(cutL)}`);
    const doneD = await badgeOf(D);
    expect(doneD.attention === 'done' && doneD.hushed && doneD.text === 'done', `D's row pulses hushed and reads done, got ${JSON.stringify(doneD)}`);
    const paneL = await paneOf(L);
    await s.waitFor(`!!document.querySelector('[data-pane-id=${JSON.stringify(paneL)}] .wait-overlay[data-word="cut off"]')`, "the counter over L's pane saying cut off", 5000);
    await clip('cut-off-row', rowOf(L));
    await clip('cut-off-pane', `[data-pane-id=${JSON.stringify(paneL)}]`);
    const listed = emmer('ls');
    const lineL = listed.stdout.split(/\r?\n/).find((l) => l.includes(L.slice(0, 8))) ?? '';
    expect(lineL.includes('cut off'), `emmer ls says cut off on L's line, got ${JSON.stringify(lineL)} ${listed.stderr}`);
    const explainedL = emmer('explain', L);
    expect(explainedL.stdout.includes('emmerd restarted while Claude was mid-turn.'), `emmer explain L says what the stop ended, got ${explainedL.stdout} ${explainedL.stderr}`);
    const waited = emmer('wait', L, '--for', 'done', '--timeout', '1000');
    expect(waited.status === 2, `emmer wait L --for done times out, got exit ${waited.status}: ${waited.stdout} ${waited.stderr}`);
    await zreq(s, 'session.ack', { sessionId: L });
    await until(async () => (await stateOf(L)) === 'idle', 3000, 'L at idle after a look');
    expect((await markOf(L)) === 'null', `the look took L's mark, got ${await markOf(L)}`);
    await s.waitFor(`document.querySelector(${JSON.stringify(`${rowOf(L)} .sidebar-row-state`)})?.textContent === 'idle'`, "L's badge at idle", 5000);
    await postHook(D, { hook_event_name: 'UserPromptSubmit', prompt: 'on' });
    await postHook(D, { hook_event_name: 'Stop', last_assistant_message: 'd2', background_tasks: [], session_crons: [] });
    await until(async () => (await stateOf(D)) === 'done' && (await info(D)).lastReply === 'd2', 3000, "D at done on a turn of its own");
    expect((await markOf(D)) === 'null', `D's next prompt took its mark, got ${await markOf(D)}`);
    await s.waitFor(`document.querySelector(${JSON.stringify(`${rowOf(D)} .sidebar-row-state`)})?.textContent === 'done'`, "D's badge at done", 5000);
    step('fix 1274: the session cut off mid-turn came back reading cut off, pulsing and hushed, a look put it at idle, and the unread done one came back done');

    from = logLines().length;
    mainFrom = mainLines().length;
    await restartAll();
    await until(async () => (await list()).some((x) => x.id === L), 10000, 'the sessions listed by the next daemon');
    await sleep(2000);
    daemonSince = logLines().slice(from);
    mainSince = mainLines().slice(mainFrom);
    expect(startsOf(mainSince).length > 0 && !startsOf(mainSince).some((l) => l.includes('--resume-stopped')), `the next start has no --resume-stopped, got ${startsOf(mainSince).join(' | ')}`);
    expect(!mainSince.some((l) => l.includes('resume after the update')), 'no resume after the update at the next launch');
    expect(!daemonSince.some((l) => l.includes('resumed the sessions live at the last stop') || l.includes(' session resumed {')), `the next daemon resumed nothing, got ${daemonSince.filter((l) => l.includes('resumed')).join(' | ')}`);
    expect((await stateOf(L)) === 'exited' && (await stateOf(D)) === 'exited' && (await stateOf(X)) === 'exited' && (await stateOf(Z)) === 'asleep', `L, D and X exited and Z asleep, got ${await stateOf(L)}, ${await stateOf(D)}, ${await stateOf(X)}, ${await stateOf(Z)}`);
    step('fix 1259: the next launch resumed nothing');
  });

  step(blocksRun());
  step('PASS');
} catch (err) {
  console.error('[verify] FAIL', err);
  if (s !== null) {
    await s.screenshot('m9-sleep-fail.png').catch(() => {});
    console.error(s.logs.join(''));
  }
  process.exitCode = 1;
} finally {
  if (s !== null) {
    s.close();
    killTree(s.child);
  }
  stopDaemon();
  killStubs();
  setTimeout(() => process.exit(process.exitCode ?? 0), 500);
}
