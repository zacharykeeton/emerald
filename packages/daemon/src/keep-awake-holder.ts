// Keep awake's half once the window has closed (M9 fix 1262). An open window
// holds the computer itself (the app's main process, fix 1242); the daemon
// outlives it and cannot hold on its own, since powerSaveBlocker is an
// Electron main process's. So it starts a helper that can: the app's own exe
// with no window on Windows, caffeinate on a Mac. It runs while no window is
// attached, the setting is not Off and a session works, so the computer is
// never held twice.
//
// A window is attached when its connection has sent awake.set, which also
// carries the setting and the command that starts the helper. A host's
// daemon is never sent one, so it never holds.
import { spawn as nodeSpawn } from 'node:child_process';
import type { SpawnOptions } from 'node:child_process';
import path from 'node:path';
import { KEEP_AWAKE_SET_WORDS, sessionWorks } from '@emerald/shared';
import type { KeepAwakeMode, SessionInfo } from '@emerald/shared';
import type { Logger } from './log.ts';

// How long a helper let go of has to leave before it is killed.
export const HOLDER_STOP_GRACE_MS = 5000;

export interface HolderCommand {
  exe: string;
  args: string[];
}

// The slice of ChildProcess used here, so a test hands in an emitter.
export interface HolderChild {
  readonly pid?: number | undefined;
  readonly connected: boolean;
  disconnect(): void;
  kill(): unknown;
  on(event: 'message', listener: (msg: unknown) => void): unknown;
  on(event: 'exit', listener: (code: number | null) => void): unknown;
  on(event: 'error', listener: (err: Error) => void): unknown;
}

export type HolderSpawn = (command: string, args: string[], options: SpawnOptions) => HolderChild;

export interface KeepAwakeHolderOptions {
  log: Logger;
  platform: NodeJS.Platform;
  home: string;
  daemonPid: number;
  lingerMs: number;
  spawn?: HolderSpawn;
}

// The daemon may itself be Electron run as Node, and the helper must not be.
function holderEnv(): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toUpperCase() !== 'ELECTRON_RUN_AS_NODE'));
}

export class KeepAwakeHolder {
  private readonly opts: KeepAwakeHolderOptions;
  private readonly spawn: HolderSpawn;
  private readonly windows = new Set<object>();
  private readonly works = new Set<string>();
  // null until a window has said one, so a daemon nobody told holds nothing.
  private mode: KeepAwakeMode | null = null;
  private command: HolderCommand | null = null;
  private child: HolderChild | null = null;
  private linger: ReturnType<typeof setTimeout> | null = null;
  // A helper that failed or left unasked is not started again until the want
  // has gone and come back, so a broken one is never started in a loop.
  private gaveUp = false;
  private saidNoHolder = false;

  constructor(opts: KeepAwakeHolderOptions) {
    this.opts = opts;
    this.spawn = opts.spawn ?? ((command, args, options) => nodeSpawn(command, args, options));
  }

  set(window: object, mode: KeepAwakeMode, command: HolderCommand): void {
    if (mode !== this.mode) this.opts.log.info(`keep awake: a window says ${KEEP_AWAKE_SET_WORDS[mode]}`);
    this.mode = mode;
    this.command = command;
    this.windows.add(window);
    this.apply();
  }

  detach(window: object): void {
    if (this.windows.delete(window)) this.apply();
  }

  sessionChanged(info: SessionInfo): void {
    const works = sessionWorks(info);
    if (works === this.works.has(info.id)) return;
    if (works) this.works.add(info.id);
    else this.works.delete(info.id);
    this.apply();
  }

  sessionRemoved(id: string): void {
    if (this.works.delete(id)) this.apply();
  }

  stopNow(why: string): void {
    this.clearLinger();
    const child = this.child;
    if (child === null) return;
    this.child = null;
    this.opts.log.info(`keep awake: holder stopped (pid ${child.pid}), ${why}`);
    if (!child.connected) {
      child.kill();
      return;
    }
    // The helper quits on the disconnect; the kill is for one that hangs.
    const grace = setTimeout(() => child.kill(), HOLDER_STOP_GRACE_MS);
    grace.unref?.();
    child.on('exit', () => clearTimeout(grace));
    child.disconnect();
  }

  // With no window open Always holds only while something works: the label
  // says "while Emerald is open".
  private wanted(): boolean {
    return this.windows.size === 0 && this.mode !== null && this.mode !== 'off' && this.works.size > 0;
  }

  private apply(): void {
    if (this.wanted()) {
      this.clearLinger();
      if (this.child === null && !this.gaveUp) this.start();
      return;
    }
    this.gaveUp = false;
    if (this.child === null) return;
    if (this.windows.size > 0) {
      this.stopNow('a window attached');
      return;
    }
    if (this.linger !== null) return;
    this.linger = setTimeout(() => this.stopNow(`nothing worked for ${this.opts.lingerMs / 1000} s`), this.opts.lingerMs);
    this.linger.unref?.();
  }

  private clearLinger(): void {
    if (this.linger !== null) clearTimeout(this.linger);
    this.linger = null;
  }

  private start(): void {
    const { log } = this.opts;
    const startedAt = performance.now();
    let child: HolderChild | null;
    try {
      child = this.spawnHolder();
    } catch (err) {
      this.fail(err);
      return;
    }
    if (child === null) {
      if (!this.saidNoHolder) log.info(`keep awake: no holder on ${this.opts.platform}`);
      this.saidNoHolder = true;
      return;
    }
    this.child = child;
    const pid = child.pid;
    child.on('error', (err) => {
      if (this.child !== child) return;
      this.child = null;
      this.clearLinger();
      this.fail(err);
    });
    child.on('message', (msg) => {
      const said = msg as { held?: unknown; started?: unknown; error?: unknown } | null;
      if (typeof said?.error === 'string') log.warn(`keep awake: holder failed: ${said.error}`);
      else if (typeof said?.held === 'number') log.info(`keep awake: holder held (pid ${pid}, isStarted ${said.started === true}) in ${Math.round(performance.now() - startedAt)} ms`);
    });
    child.on('exit', (code) => {
      if (this.child !== child) return;
      this.child = null;
      this.clearLinger();
      this.gaveUp = this.wanted();
      log.warn(`keep awake: holder exited (pid ${pid}, code ${code})`);
    });
    // A spawn that failed has no pid and says so through 'error'.
    if (pid !== undefined) log.info(`keep awake: holder started (pid ${pid}), ${this.works.size} working with no window`);
  }

  private fail(err: unknown): void {
    this.gaveUp = this.wanted();
    this.opts.log.warn(`keep awake: holder failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  // null where nothing can hold.
  private spawnHolder(): HolderChild | null {
    if (this.opts.platform === 'darwin') return this.spawn('caffeinate', ['-i', '-w', String(this.opts.daemonPid)], { stdio: 'ignore' });
    if (this.opts.platform !== 'win32' || this.command === null) return null;
    // Never `detached`: libuv puts every other child on Windows in a job
    // object that ends with this process, a hard kill included, which is the
    // whole of "the helper never outlives its daemon" (measured by a
    // taskkill /f without /t of the parent; keep-awake-holder.test.ts does
    // the same). The profile folder keeps it off the window's.
    return this.spawn(this.command.exe, [...this.command.args, '--user-data-dir=' + path.join(this.opts.home, 'keep-awake-holder')], {
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      windowsHide: true,
      env: holderEnv(),
    });
  }
}
