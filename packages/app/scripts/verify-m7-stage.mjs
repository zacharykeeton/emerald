// M7 acceptance, part 1: the staged daemon and CLI are self-contained. Runs
// stage.mjs, copies the result to %TEMP%\emerald-verify\stage so Node's upward
// node_modules walk can never reach the repo, then drives bin\emmer.cmd (the
// shim falls back to node when there is no Emerald.exe above it) under a private
// EMERALD_HOME and EMERALD_PIPE: daemon start, a shell, send and read, kill, stop.
// Since M9 fix 884 it also reads bin/emmer, the Git Bash shim, for LF line endings and runs it by its bare name under Git Bash when the box has one.
// Logs to %TEMP%\emerald-verify\stage.log. Build first (npm run build).
// Run: npm run verify:stage -w @emerald/app
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { stage } from './stage.mjs';
import { daemonRecord, killDaemonIfSame } from './cdp.mjs';

const verifyDir = path.join(os.tmpdir(), 'emerald-verify');
const stageCopy = path.join(verifyDir, 'stage');
const home = path.join(verifyDir, 'stage-home');
const logFile = path.join(verifyDir, 'stage.log');
const shim = path.join(stageCopy, 'bin', 'emmer.cmd');
// M9 fix 1245: the staged daemon and its CLI shell run on node-pty's bundled
// ConPTY, forced, with no window attached, so the marker read below passes
// through the daemon's own answer to OpenConsole's DA1.
const env = { ...process.env, EMERALD_HOME: home, EMERALD_PIPE: '\\\\.\\pipe\\emmerd-verify-stage', EMERALD_CONPTY_DLL: '1' };
const t0 = Date.now();

fs.mkdirSync(verifyDir, { recursive: true });
fs.writeFileSync(logFile, '');

// M9 fix 796: 90 s, since cdp.mjs's connect now waits up to 40 s after the
// page-target poll's 20 s and the watchdog would fire before its message.
setTimeout(() => {
  log('WATCHDOG: run exceeded 90 s');
  stopDaemonHard();
  process.exit(3);
}, 90000);

function log(msg) {
  const line = `[verify +${((Date.now() - t0) / 1000).toFixed(2)}s] ${msg}`;
  console.log(line);
  fs.appendFileSync(logFile, line + '\n');
}

function expect(cond, what) {
  if (!cond) {
    log(`FAIL: ${what}`);
    stopDaemonHard();
    process.exit(1);
  }
  log(`ok: ${what}`);
}

function emerald(...args) {
  const r = spawnSync('cmd.exe', ['/d', '/c', shim, ...args], { env, encoding: 'utf8', windowsHide: true });
  const out = r.stdout ?? '';
  const err = r.stderr ?? '';
  fs.appendFileSync(logFile, `$ emerald ${args.join(' ')}\n${out}${err}[exit ${r.status}]\n`);
  return { code: r.status, out, err };
}

function emeraldJson(...args) {
  const r = emerald(...args);
  let json = null;
  try {
    json = JSON.parse(r.out);
  } catch {
    // Left null; the caller's expect names the command.
  }
  return { ...r, json };
}

function powershell(command) {
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], { encoding: 'utf8', windowsHide: true });
  return (r.stdout ?? '').trim();
}

// M9 fix 884: the Git Bash shim beside emmer.cmd. A bare `bash` from a
// process PowerShell started is WSL's (System32), so Git Bash is found the
// way Claude Code finds it: CLAUDE_CODE_GIT_BASH_PATH, then bin\bash.exe up
// to two folders above each git.exe on PATH, then Program Files.
function findGitBash() {
  const named = process.env.CLAUDE_CODE_GIT_BASH_PATH;
  if (named && fs.existsSync(named)) return named;
  const hits = (spawnSync('where.exe', ['git'], { encoding: 'utf8', windowsHide: true }).stdout ?? '').split(/\r?\n/).filter(Boolean);
  for (const git of hits) {
    for (let d = path.dirname(git), i = 0; i < 3; d = path.dirname(d), i++) {
      const bash = path.join(d, 'bin', 'bash.exe');
      if (fs.existsSync(bash)) return bash;
    }
  }
  const fallback = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Git', 'bin', 'bash.exe');
  return fs.existsSync(fallback) ? fallback : null;
}

function readDaemonInfo() {
  try {
    return JSON.parse(fs.readFileSync(path.join(home, 'daemon.json'), 'utf8'));
  } catch {
    return null;
  }
}

// M9 fix 1048: only while the pid is still the daemon daemon.json names.
function stopDaemonHard() {
  killDaemonIfSame(daemonRecord(home));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function until(what, fn, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const v = fn();
    if (v) return v;
    await sleep(100);
  }
  throw new Error(`timed out waiting for ${what}`);
}

async function main() {
  const staged = stage();
  log(`staged ${staged}`);
  fs.rmSync(stageCopy, { recursive: true, force: true });
  fs.cpSync(staged, stageCopy, { recursive: true });
  fs.rmSync(home, { recursive: true, force: true });
  fs.mkdirSync(home, { recursive: true });
  log(`copied to ${stageCopy}`);
  expect(!fs.existsSync(path.join(verifyDir, 'node_modules')), 'no node_modules above the copy that could hide a missing dependency');
  // M9 fix 225: the terminal's shipped colour schemes ride along, where
  // the installed app's resolveSchemesDir reads them.
  const schemes = fs.existsSync(path.join(stageCopy, 'schemes')) ? fs.readdirSync(path.join(stageCopy, 'schemes')).filter((f) => f.endsWith('.json')) : [];
  expect(schemes.length === 8 && schemes.includes('emerald.json') && schemes.includes('emerald-gem.json') && schemes.includes('emerald-gem-light.json') && schemes.includes('emerald-light.json') && schemes.includes('solarized-dark.json'), `the eight colour schemes are staged under schemes/ (${schemes.join(', ')})`);

  // M9 fix 602: the stage ships only what runs; no test helper or pipe client
  // in the staged daemon or shared, and every module there built from a
  // source that still exists.
  const packagesDir = path.resolve(import.meta.dirname, '..', '..');
  const stagedJs = (pkg, dir) => fs.readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => ({ pkg, f }));
  const stagedModules = [...stagedJs('daemon', path.join(stageCopy, 'daemon', 'dist')), ...stagedJs('shared', path.join(stageCopy, 'node_modules', '@emerald', 'shared', 'dist'))];
  const testOnly = stagedModules.filter(({ f }) => f === 'test-temp.js' || f === 'client.js').map(({ pkg, f }) => `${pkg}/${f}`);
  expect(testOnly.length === 0, `no test-temp.js or client.js in the staged daemon or shared (${testOnly.join(', ') || 'none'})`);
  const orphans = stagedModules.filter(({ pkg, f }) => !fs.existsSync(path.join(packagesDir, pkg, 'src', f.replace(/\.js$/, '.ts')))).map(({ pkg, f }) => `${pkg}/${f}`);
  expect(orphans.length === 0, `every staged daemon and shared module has its source (${stagedModules.length} modules, ${orphans.join(', ') || 'no orphans'})`);

  // M9 fix 726: the emerald mod rides along beside the CLI, its test left
  // out, and Claude Code accepts it as staged.
  const stagedMod = path.join(stageCopy, 'cli', 'mod');
  const modFiles = ['.claude-plugin/plugin.json', 'hooks/hooks.json', 'hooks/register.js'];
  expect(modFiles.every((f) => fs.existsSync(path.join(stagedMod, f))) && !fs.existsSync(path.join(stagedMod, 'hooks', 'register.test.tsx')), 'the emerald mod is staged under cli/mod, its test left out');

  // M9 fix 1083: the remote kit's pins ride in the stage's root, from the lockfile.
  const pinsPath = path.join(stageCopy, 'kit-pins.json');
  const pins = fs.existsSync(pinsPath) ? JSON.parse(fs.readFileSync(pinsPath, 'utf8')) : {};
  const lock = JSON.parse(fs.readFileSync(path.resolve(packagesDir, '..', 'package-lock.json'), 'utf8')).packages['node_modules/node-pty'];
  expect(pins.nodePty?.version === lock.version && pins.nodePty?.integrity === lock.integrity, "kit-pins.json carries node-pty's version and integrity from package-lock.json (fix 1083)");
  expect(['windowsConoutConnection.js', 'worker/conoutSocketWorker.js'].every((f) => fs.readFileSync(path.join(stageCopy, 'node_modules', 'node-pty', 'lib', f), 'utf8').includes('emerald fix 1156')), "the staged node-pty carries fix 1156's shared conout worker");
  expect(fs.readFileSync(path.join(stageCopy, 'node_modules', 'node-pty', 'lib', 'windowsPtyAgent.js'), 'utf8').includes('emerald fix 1276'), "the staged node-pty carries fix 1276's pty agent");
  if (spawnSync('claude --version', { shell: true, windowsHide: true, timeout: 60_000 }).status !== 0) {
    log("claude is not on PATH; the staged mod's validate was not run");
  } else {
    const v = spawnSync(`claude plugin validate --strict "${stagedMod}"`, { shell: true, windowsHide: true, timeout: 60_000, encoding: 'utf8' });
    expect(v.status === 0, `the staged mod validates under claude plugin validate --strict${v.status === 0 ? '' : ` (${v.stdout}${v.stderr})`}`);
  }

  let r = emerald('--version');
  expect(r.code === 0 && /^\d+\.\d+\.\d+$/.test(r.out.trim()), `emmer --version prints a version through the shim (${r.out.trim()})`);

  // M9 fix 884: bin/emmer is staged, LF, and Git Bash runs it by its bare name.
  const version = r.out.trim();
  const shPath = path.join(stageCopy, 'bin', 'emmer');
  const shText = fs.existsSync(shPath) ? fs.readFileSync(shPath, 'utf8') : '';
  expect(shText.startsWith('#!/bin/sh\n') && !shText.includes('\r'), 'bin/emmer, the Git Bash shim, is staged with LF line endings');
  const gitBash = findGitBash();
  if (gitBash === null) {
    log('Git Bash is not on this box; bin/emmer was checked by its bytes alone');
  } else {
    const pathKey = Object.keys(env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
    const b = spawnSync(gitBash, ['-c', 'command -v emmer && emmer --version'], { env: { ...env, [pathKey]: `${path.join(stageCopy, 'bin')};${env[pathKey] ?? ''}` }, encoding: 'utf8', windowsHide: true, timeout: 30_000 });
    fs.appendFileSync(logFile, `$ bash -c 'command -v emmer && emmer --version' (${gitBash})\n${b.stdout ?? ''}${b.stderr ?? ''}[exit ${b.status}]\n`);
    const [found = '', said = ''] = (b.stdout ?? '').trim().split(/\r?\n/);
    expect(b.status === 0 && found.toLowerCase().endsWith('/emerald-verify/stage/bin/emmer') && said.trim() === version, `Git Bash runs bin/emmer by its bare name (${found}, ${said.trim()})`);
  }

  r = emerald('daemon', 'start');
  expect(r.code === 0 && /^started emmerd/.test(r.out), `daemon start through the shim: ${r.out.trim()}`);
  const conptyLine = /conpty: .*$/m.exec(fs.readFileSync(path.join(home, 'logs', 'emmerd.log'), 'utf8'))?.[0] ?? '(no conpty line)';
  expect(/conpty: bundled/.test(conptyLine) && conptyLine.includes('"forced":true'), `emmerd.log says the bundled ConPTY, forced (fix 1245): ${conptyLine.trim()}`);
  // M9 fix 1079: the relay ships with the CLI's dist; a stage that dropped
  // the module fails here.
  r = emerald('help');
  expect(/^  relay +/m.test(r.out), 'help through the staged shim lists relay (M9 fix 1079)');
  const info = readDaemonInfo();
  expect(info !== null && info.pipe === env.EMERALD_PIPE, 'daemon.json in the private home names the private pipe');
  // Both sides through realpath, since os.tmpdir() may be a short 8.3 path.
  const modLine = /claude mod: (.+?)\s*$/m.exec(fs.readFileSync(path.join(home, 'logs', 'emmerd.log'), 'utf8'))?.[1] ?? '';
  const realOrNone = (p) => (fs.existsSync(p) ? fs.realpathSync.native(p).toLowerCase() : `(no such folder: ${p})`);
  expect(modLine !== '' && realOrNone(modLine) === realOrNone(path.join(stageCopy, 'cli', 'mod')), `the staged daemon resolves the staged mod (claude mod: ${modLine})`);

  const cmdline = powershell(`(Get-CimInstance Win32_Process -Filter "ProcessId = ${info.pid}").CommandLine`);
  expect(cmdline.toLowerCase().includes(path.join(stageCopy, 'daemon', 'dist', 'main.js').toLowerCase()), `daemon runs the staged main.js (${cmdline})`);

  const shell = emeraldJson('shell', os.tmpdir(), '--json');
  expect(shell.code === 0 && shell.json?.session?.kind === 'shell', 'emmer shell starts a shell in the staged daemon');
  const id = shell.json.session.id;
  // node-pty loads its .node files as DLLs on the first spawn, so the process
  // module list now says which copy answered: it must be the staged one, not
  // the repo's. %TEMP% comes back in short 8.3 form, so compare real paths.
  const modules = powershell(`(Get-Process -Id ${info.pid}).Modules | ForEach-Object { $_.FileName }`);
  const ptyModule = modules.split(/\r?\n/).find((m) => m.toLowerCase().endsWith('conpty.node'));
  const realStage = fs.realpathSync.native(stageCopy).toLowerCase();
  const realModule = ptyModule === undefined ? '' : fs.realpathSync.native(ptyModule).toLowerCase();
  expect(realModule.startsWith(realStage), `conpty.node loaded from the staged copy (${realModule})`);
  // M9 fix 1245: the bundled ConPTY's DLL is loaded from the stage too, and
  // its OpenConsole.exe runs from there while the shell lives.
  const dllModule = modules.split(/\r?\n/).find((m) => m.toLowerCase().endsWith('\\conpty\\conpty.dll'));
  const realDll = dllModule === undefined ? '' : fs.realpathSync.native(dllModule).toLowerCase();
  expect(realDll.startsWith(realStage), `conpty.dll loaded from the staged copy (fix 1245) (${realDll || 'not loaded'})`);
  const stagedConsoles = () =>
    powershell(`Get-CimInstance Win32_Process -Filter "name = 'OpenConsole.exe'" | ForEach-Object { $_.ExecutablePath }`)
      .split(/\r?\n/)
      .map((p) => p.trim())
      .filter((p) => p !== '' && fs.existsSync(p) && fs.realpathSync.native(p).toLowerCase().startsWith(realStage));
  const consoles = stagedConsoles();
  expect(consoles.length > 0, `OpenConsole.exe runs from the staged copy (${consoles.join(', ') || 'none'})`);
  await sleep(1500);
  r = emerald('send', id, 'echo stage-marker-$(1+1)', '--enter');
  expect(r.code === 0, 'send with --enter');
  await until('marker in read', () => emerald('read', id, '--lines', '40').out.includes('stage-marker-2'));
  expect(true, 'read shows the shell output through the staged node-pty');
  // The screen read goes through the staged @xterm/headless, which the
  // stage left out from M17 until the M29 install; the daemon would not
  // have started at all without it, but this says the render works too.
  r = emerald('read', id, '--screen');
  expect(r.code === 0 && r.out.includes('stage-marker-2'), `read --screen renders through the staged headless xterm (${r.out.trim().slice(0, 80)})`);

  r = emerald('kill', id);
  expect(r.code === 0, 'kill');
  await until('session exited', () => emeraldJson('ls', '--json').json?.sessions?.[0]?.state === 'exited');
  expect(true, 'ls shows it exited');
  let left = stagedConsoles();
  for (const deadline = Date.now() + 10_000; left.length > 0 && Date.now() < deadline; left = stagedConsoles()) await sleep(250);
  expect(left.length === 0, `no OpenConsole.exe left after the kill (fix 1245) (${left.join(', ') || 'none'})`);

  // M9 fix 916: the staged daemon runs git through shared's worker, found by
  // shared's exports map from stage/node_modules. A reftable folder's branch
  // is read only through the worker (git-branch.ts), so a staged daemon that
  // cannot find it leaves the branch null. The first shell's exited record
  // is still listed, so the new one is found by its id.
  const reftable = path.join(verifyDir, 'stage-reftable');
  fs.rmSync(reftable, { recursive: true, force: true });
  const init = spawnSync('git', ['init', '-q', '--ref-format=reftable', '-b', 'stage-reftable', reftable], { encoding: 'utf8', windowsHide: true });
  expect(init.status === 0, `git init a reftable repository (${(init.stderr ?? '').trim() || 'ok'})`);
  const rt = emeraldJson('shell', reftable, '--json');
  expect(rt.code === 0 && rt.json?.session?.kind === 'shell', 'emmer shell starts a shell in the reftable folder');
  const rtId = rt.json.session.id;
  let branch = null;
  await until(
    'the reftable branch',
    () => {
      branch = emeraldJson('ls', '--json').json?.sessions?.find((s) => s.id === rtId)?.branch ?? null;
      return branch === 'stage-reftable';
    },
    15000,
  ).catch(() => {});
  expect(branch === 'stage-reftable', `the staged daemon reads a reftable repository's branch through shared's git worker (${branch})`);
  const daemonLog = fs.readFileSync(path.join(home, 'logs', 'emmerd.log'), 'utf8');
  expect(!daemonLog.includes('git worker ended') && !daemonLog.includes('git worker has no file'), 'no git worker failure in emmerd.log');
  r = emerald('kill', rtId);
  expect(r.code === 0, 'kill the reftable shell');
  await until('the reftable shell exited', () => emeraldJson('ls', '--json').json?.sessions?.find((s) => s.id === rtId)?.state === 'exited');
  expect(true, 'ls shows the reftable shell exited');

  r = emerald('daemon', 'stop');
  expect(r.code === 0 && /^stopped emmerd/.test(r.out), `daemon stop: ${r.out.trim()}`);
  expect(readDaemonInfo() === null, 'daemon.json removed');
  log('PASS');
  process.exit(0);
}

main().catch((err) => {
  log(`ERROR: ${err.stack ?? err}`);
  stopDaemonHard();
  process.exit(1);
});
