// M9 fixes 1254 and 1255: the sleep and the wake on a live pty. A
// claude.cmd shim first on PATH runs a small node script that draws
// Claude's empty prompt box and stays up; the hooks are applied by the
// test, since no sink runs. The user's own claude.exe is kept out of reach:
// the home is pointed at the temp folder (findClaude looks in
// ~/.local/bin first) and every PATH folder holding a claude.exe dropped.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { mkTemp, removeTemps } from '@emerald/shared/test-temp';
import { KILLED_EXIT_CODE } from '@emerald/shared';
import { silentLogger } from './log.ts';
import { SessionManager } from './session-manager.ts';
import type { SessionManagerOptions } from './session-manager.ts';
import { SessionStore } from './session-store.ts';

test.after(removeTemps);

const windowsOnly = { skip: process.platform !== 'win32' };

// The stand-in. It logs its argv and pid, fails a resume when fail-resume
// is beside it, and otherwise draws a rule, the prompt and a rule.
const SHIM = String.raw`
const fs = require('node:fs');
const path = require('node:path');
const dir = __dirname;
const argv = process.argv.slice(2);
fs.appendFileSync(path.join(dir, 'argv.log'), JSON.stringify({ pid: process.pid, argv, at: Date.now() }) + '\n');
const resume = argv.includes('--resume');
if (resume && fs.existsSync(path.join(dir, 'fail-resume'))) {
  process.stdout.write('No conversation found with session ID\r\n');
  setTimeout(() => process.exit(1), 50);
} else {
  const rule = '\u2500'.repeat(40);
  process.stdout.write('\x1b[2J\x1b[H' + 'shim ' + (resume ? 'resume' : 'startup') + '\r\n' + rule + '\r\n\u276f \r\n' + rule + '\r\n');
  setInterval(() => {}, 1000);
}
`;

interface Rig {
  dir: string;
  transcript: string;
  conversation: string;
  manager: SessionManager;
  store: SessionStore;
  restore: () => void;
}

function rig(sleep: SessionManagerOptions['sleep'] = {}): Rig {
  const dir = mkTemp('emerald-sleep-');
  fs.writeFileSync(path.join(dir, 'shim.cjs'), SHIM);
  fs.writeFileSync(path.join(dir, 'claude.cmd'), '@node "%~dp0\\shim.cjs" %*\r\n');
  const conversation = randomUUID();
  const transcript = path.join(dir, `${conversation}.jsonl`);
  fs.writeFileSync(transcript, '{"type":"user"}\n');
  const pathKey = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
  const saved = { path: process.env[pathKey], profile: process.env['USERPROFILE'] };
  const dirs = (saved.path ?? '').split(';').filter((d) => d !== '' && !fs.existsSync(path.join(d, 'claude.exe')));
  process.env[pathKey] = [dir, ...dirs].join(';');
  process.env['USERPROFILE'] = dir;
  // PowerShell 5.1 on a USERPROFILE without AppData writes its module
  // cache into the working folder (the gotcha of fixes 1091 to 1114).
  fs.mkdirSync(path.join(dir, 'AppData', 'Local'), { recursive: true });
  const store = new SessionStore(path.join(dir, 'sessions.json'), silentLogger);
  const manager = new SessionManager(silentLogger, { staleCheckIntervalMs: 0, store, sleep: { checkMs: 0, afterMs: 0, keepAwake: 0, freeMem: () => 64 * 1024 ** 3, ...sleep } });
  const restore = () => {
    manager.killAll();
    manager.close();
    process.env[pathKey] = saved.path;
    if (saved.profile === undefined) delete process.env['USERPROFILE'];
    else process.env['USERPROFILE'] = saved.profile;
  };
  return { dir, transcript, conversation, manager, store, restore };
}

async function until<T>(read: () => T | null | undefined | false | Promise<T | null | undefined | false>, ms: number, what: string): Promise<T> {
  const deadline = Date.now() + ms;
  for (;;) {
    const v = await read();
    if (v) return v as T;
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

// A Claude session on the shim, its SessionStart and a Stop applied, the
// prompt box on its screen: a done row the gate may sleep.
async function doneSession(r: Rig, crons: unknown[] = []): Promise<string> {
  const { id } = r.manager.spawn({ kind: 'claude', cwd: r.dir, cols: 80, rows: 24 });
  const rec = r.manager.get(id);
  await until(async () => (await rec.pty!.screen()).rows.some((row) => row.trimStart().startsWith('❯')), 15_000, 'the shim prompt');
  r.manager.applyHook(id, { hook_event_name: 'SessionStart', session_id: r.conversation, cwd: r.dir, transcript_path: r.transcript, source: 'startup' }, Date.now());
  r.manager.applyHook(id, { hook_event_name: 'Stop', session_id: r.conversation, cwd: r.dir, session_crons: crons }, Date.now());
  assert.equal(rec.info.state, 'done');
  return id;
}

const none = (): ReadonlySet<string> => new Set();

test('checkSleep puts an untouched done Claude to sleep: its process ended, no exit announced, the record and frame on disk, and a late SessionEnd moves nothing (M9 fix 1254)', windowsOnly, async () => {
  const r = rig();
  try {
    const id = await doneSession(r);
    const rec = r.manager.get(id);
    let exits = 0;
    r.manager.on('exit', () => exits++);
    assert.equal(await r.manager.checkSleep(Date.now()), null, 'nothing sleeps by itself before the view is set');
    r.manager.setSleepView({ shown: none, held: none });
    assert.equal(await r.manager.checkSleep(Date.now()), id);
    assert.equal(rec.info.state, 'asleep');
    assert.equal(rec.info.sleep?.by, 'count');
    assert.equal(rec.info.sleep?.from, 'done');
    assert.equal(rec.pty, null);
    await until(() => rec.ending === null, 10_000, 'the slept process to end');
    // The process's own exit landed (ending settled), with no exit event.
    assert.equal(exits, 0, 'no exit event for a sleep');
    const saved = r.store.load().find((p) => p.id === id)!;
    assert.equal(saved.sleep?.by, 'count');
    assert.equal(saved.exitedAt, null);
    assert.ok(saved.lastScreen?.rows.some((row) => row.includes('shim startup')), 'the kept frame is on disk');
    r.manager.applyHook(id, { hook_event_name: 'SessionEnd', session_id: r.conversation, cwd: r.dir, reason: 'other' }, Date.now());
    assert.equal(rec.info.state, 'asleep', 'a late SessionEnd moves nothing');
    // A restart brings it back asleep, at the sleep's time.
    const restarted = new SessionManager(silentLogger, { staleCheckIntervalMs: 0, store: r.store, sleep: { checkMs: 0 } });
    restarted.restore();
    assert.equal(restarted.get(id).info.state, 'asleep');
    assert.equal(restarted.get(id).info.stateSince, rec.info.sleep!.at);
    assert.ok(restarted.get(id).kept?.rows.some((row) => row.includes('shim startup')));
    restarted.close();
    // A kill on a sleeper ends it as killed.
    r.manager.kill(id);
    assert.equal(rec.info.state, 'exited');
    assert.equal(rec.info.exitCode, KILLED_EXIT_CODE);
    assert.equal(exits, 1);
  } finally {
    r.restore();
  }
});

test('checkSleep leaves a held, a shown or a timer-holding session awake (M9 fix 1254)', windowsOnly, async () => {
  const r = rig();
  try {
    const id = await doneSession(r);
    const rec = r.manager.get(id);
    r.manager.setSleepView({ shown: none, held: () => new Set([id]) });
    assert.equal(await r.manager.checkSleep(Date.now()), null, 'held');
    r.manager.setSleepView({ shown: () => new Set([id]), held: none });
    assert.equal(await r.manager.checkSleep(Date.now()), null, 'shown');
    r.manager.setSleepView({ shown: none, held: none });
    r.manager.applyHook(id, { hook_event_name: 'Stop', session_id: r.conversation, cwd: r.dir, session_crons: [{ id: 'loop' }] }, Date.now());
    assert.equal(rec.info.timers, 1);
    assert.equal(await r.manager.checkSleep(Date.now()), null, 'a timer of its own');
    // The typed-into box is the gate's unit test (inputEmpty).
    r.manager.applyHook(id, { hook_event_name: 'Stop', session_id: r.conversation, cwd: r.dir, session_crons: [] }, Date.now());
    assert.equal(rec.info.state, 'done');
    assert.equal(await r.manager.checkSleep(Date.now()), id, 'and with none of them it sleeps');
  } finally {
    r.restore();
  }
});

test('sleep by hand skips the shown rule and the age, and keeps the hold and the gate words (M9 fix 1256)', windowsOnly, async () => {
  const r = rig({ afterMs: 4 * 3600_000 });
  try {
    const id = await doneSession(r);
    r.manager.setSleepView({ shown: () => new Set([id]), held: () => new Set([id]) });
    await assert.rejects(r.manager.sleep(id), /an emmer wait or emmer prompt is holding it/);
    r.manager.setSleepView({ shown: () => new Set([id]), held: none });
    const slept = await r.manager.sleep(id);
    assert.equal(slept.state, 'asleep');
    assert.equal(slept.sleep?.by, 'hand');
    await assert.rejects(r.manager.sleep(id), /only a session at done or idle sleeps, and this one is asleep/);
    const shell = r.manager.spawn({ kind: 'shell', cwd: r.dir, cols: 80, rows: 24 });
    await assert.rejects(r.manager.sleep(shell.id), /only a Claude session sleeps/);
  } finally {
    r.restore();
  }
});

const argvLog = (r: Rig): Array<{ pid: number; argv: string[] }> =>
  fs.existsSync(path.join(r.dir, 'argv.log')) ? fs.readFileSync(path.join(r.dir, 'argv.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : [];

// A done session put to sleep by the gate; its old process may still be closing.
async function asleepSession(r: Rig): Promise<string> {
  const id = await doneSession(r);
  r.manager.setSleepView({ shown: none, held: none });
  assert.equal(await r.manager.checkSleep(Date.now()), id);
  return id;
}

test('wake relaunches with --resume and the same id once the old process has ended, one process for two calls, waking until its SessionStart, then back at done (M9 fix 1255)', windowsOnly, async () => {
  const r = rig();
  try {
    const id = await asleepSession(r);
    const rec = r.manager.get(id);
    assert.notEqual(rec.ending, null, 'the slept process is still closing');
    const [a, b] = await Promise.all([r.manager.wake(id, undefined, undefined), r.manager.wake(id, undefined, undefined)]);
    assert.equal(rec.ending, null, 'the wake waited for the old process to end');
    assert.equal(a.state, 'waking');
    assert.equal(b.state, 'waking');
    // The shim writes its line once node is up; a moment more for a second.
    const resumes = await until(() => {
      const found = argvLog(r).filter((l) => l.argv.includes('--resume'));
      return found.length > 0 ? found : null;
    }, 15_000, 'the resumed shim');
    await new Promise((done) => setTimeout(done, 1500));
    assert.equal(argvLog(r).filter((l) => l.argv.includes('--resume')).length, 1, 'two calls started one process');
    assert.deepEqual(resumes[0]!.argv.slice(resumes[0]!.argv.indexOf('--resume'), resumes[0]!.argv.indexOf('--resume') + 2), ['--resume', r.conversation]);
    assert.deepEqual(rec.size, { cols: 80, rows: 24 }, 'no size given takes the pty last');
    // Hooks of the old process on a waking row move nothing.
    r.manager.applyHook(id, { hook_event_name: 'Stop', session_id: r.conversation, cwd: r.dir }, Date.now());
    assert.equal(rec.info.state, 'waking');
    r.manager.applyHook(id, { hook_event_name: 'SessionStart', session_id: r.conversation, cwd: r.dir, transcript_path: r.transcript, source: 'resume' }, Date.now());
    assert.equal(rec.info.state, 'done', 'it lands where it slept');
    assert.notEqual(rec.info.sleep?.wokeAt, null);
    assert.equal(rec.wakeTimer, null, 'the timer goes with the wake');
    // A wake of a session that is up is answered as it is.
    assert.equal((await r.manager.wake(id, 100, 30)).state, 'done');
    assert.equal(argvLog(r).filter((l) => l.argv.includes('--resume')).length, 1);
  } finally {
    r.restore();
  }
});

test('a failed wake goes to exited with its reason: the resume refused, no SessionStart in time, the transcript gone (M9 fix 1255)', windowsOnly, async () => {
  // Long enough for the refused resume's node to start and exit first.
  const r = rig({ wakeTimeoutMs: 4000 });
  try {
    let exits = 0;
    r.manager.on('exit', () => exits++);
    // claude --resume that finds no conversation.
    fs.writeFileSync(path.join(r.dir, 'fail-resume'), '');
    const refused = await asleepSession(r);
    await r.manager.wake(refused, 100, 30);
    await until(() => r.manager.get(refused).info.state === 'exited', 15_000, 'the refused wake to exit');
    assert.equal(r.manager.get(refused).info.sleep?.failed, 'the process exited with code 1 while waking');
    fs.rmSync(path.join(r.dir, 'fail-resume'));
    // A resume that never says SessionStart.
    const silent = await asleepSession(r);
    await r.manager.wake(silent, 100, 30);
    assert.equal(r.manager.get(silent).info.state, 'waking');
    await until(() => r.manager.get(silent).info.state === 'exited', 15_000, 'the silent wake to time out');
    assert.equal(r.manager.get(silent).info.sleep?.failed, 'no SessionStart within 4 s');
    // A transcript removed before the wake.
    const gone = await asleepSession(r);
    await until(() => r.manager.get(gone).ending === null, 10_000, 'the old process to end');
    fs.rmSync(r.transcript);
    const answered = await r.manager.wake(gone, 100, 30);
    assert.equal(answered.state, 'exited');
    assert.equal(answered.sleep?.failed, 'its transcript is gone');
    assert.equal(exits, 3, 'each failure is announced as an exit');
  } finally {
    r.restore();
  }
});
