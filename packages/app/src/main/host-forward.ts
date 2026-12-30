import { spawn as spawnChild } from 'node:child_process';
import type { ChildProcess } from 'node:child_process';
import net from 'node:net';
import type { RemoteHost } from '@emerald/shared';
import type { Runner } from './node-runner.ts';
import { sshCommand, sshTarget } from './host-client.ts';
import type { SpawnFn } from './host-client.ts';
import { lastLine } from './host-setup.ts';

// M9 fix 1257: a loopback link printed in a remote pane opens here through a
// forward of its port over a second ssh (`ssh -N -L`), one per host and
// remote port, made on the first Ctrl+click and kept until the host's
// connection drops, the host is forgotten, the app quits or it is stopped by
// hand from the host chip's menu (M9 fix 1285). The relay itself still opens
// no port; this is the one thing forwarded, and only on a click.

export type ForwardTarget = 'localhost' | '127.0.0.1' | '[::1]';

// Local ports tried, counting the first.
export const FORWARD_PORT_TRIES = 50;
// ssh starts in all for one forward when its bind race is lost each time.
export const FORWARD_BIND_RETRIES = 3;
// The same as HOST_HELLO_TIMEOUT_MS: ssh's ConnectTimeout of 10 s and room.
export const FORWARD_UP_MS = 15_000;
export const FORWARD_POLL_MS = 100;

// How long a loopback connect may take before it counts as nobody there;
// a refused one answers in a few ms.
const CONNECT_PROBE_MS = 1_000;
const STDERR_KEEP_CHARS = 8_192;

export function isForwardTarget(value: unknown): value is ForwardTarget {
  return value === 'localhost' || value === '127.0.0.1' || value === '[::1]';
}

// A privileged remote port moves up by 10000 here (80 to 10080), since
// binding under 1024 is the system's; any other starts at its own number.
export function firstLocalPort(remote: number): number {
  return remote >= 1024 ? remote : remote + 10000;
}

export function lastLocalPort(remote: number): number {
  return Math.min(firstLocalPort(remote) + FORWARD_PORT_TRIES - 1, 65535);
}

// The first free local port from firstLocalPort up, skipping the ports this
// app's own forwards hold, within FORWARD_PORT_TRIES and never past 65535.
export async function pickLocalPort(remote: number, isFree: (port: number) => Promise<boolean>, held: ReadonlySet<number>): Promise<number | null> {
  const last = lastLocalPort(remote);
  for (let port = firstLocalPort(remote); port <= last; port++) {
    if (held.has(port)) continue;
    if (await isFree(port)) return port;
  }
  return null;
}

// Whether anything answers a TCP connect on the address and port.
export function answers(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const sock = net.connect({ host, port });
    let done = false;
    const finish = (yes: boolean): void => {
      if (done) return;
      done = true;
      sock.destroy();
      resolve(yes);
    };
    sock.setTimeout(CONNECT_PROBE_MS, () => finish(false));
    sock.once('connect', () => finish(true));
    sock.once('error', () => finish(false));
  });
}

// A port is free when nothing answers on 127.0.0.1 or ::1 and an exclusive
// bind on 127.0.0.1 succeeds. The bind alone is not enough: on Windows it
// succeeds beside a server already on 0.0.0.0, :: or ::1 at the same port
// and then takes the 127.0.0.1 traffic from it, so a forward would shadow
// the person's own dev server.
export async function portFree(port: number): Promise<boolean> {
  if (await answers('127.0.0.1', port)) return false;
  if (await answers('::1', port)) return false;
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.listen({ host: '127.0.0.1', port, exclusive: true }, () => srv.close(() => resolve(true)));
  });
}

// ssh's argv for one forward: no remote command, so a cmd, PowerShell or sh
// host is the same and no kit is needed; ExitOnForwardFailure makes a lost
// bind an exit rather than a quiet ssh holding nothing.
export function forwardArgs(host: RemoteHost, target: ForwardTarget, local: number, remote: number): string[] {
  return ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', '-o', 'ExitOnForwardFailure=yes', '-o', 'ServerAliveInterval=15', '-N', '-L', `127.0.0.1:${local}:${target}:${remote}`, sshTarget(host)];
}

// The stderr OpenSSH writes when the local listen fails, under
// ExitOnForwardFailure: a port taken between the pick and ssh's bind.
function lostBindRace(stderr: string): boolean {
  return /cannot listen to port|Address already in use/.test(stderr);
}

export interface HostForwardsOptions {
  runner: Runner;
  log: (msg: string) => void;
  env?: NodeJS.ProcessEnv;
  // For the unit: a fake child, port checks and a fake clock.
  spawn?: SpawnFn;
  isFree?: (port: number) => Promise<boolean>;
  connects?: (port: number) => Promise<boolean>;
  sleep?: (ms: number) => Promise<void>;
}

type Live = { host: string; remote: number; child: ChildProcess; local: number; target: ForwardTarget };
type Starting = { host: string; child: ChildProcess; ended: string | null };

function liveKey(host: string, remote: number): string {
  return `${host}\u0000${remote}`;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class HostForwards {
  private readonly live = new Map<string, Live>();
  private readonly pending = new Map<string, Promise<number>>();
  private readonly starting = new Set<Starting>();
  // Every start runs on this one chain, across all hosts, so two starts
  // never pick the same local port.
  private chain: Promise<unknown> = Promise.resolve();
  private readonly isFree: (port: number) => Promise<boolean>;
  private readonly connects: (port: number) => Promise<boolean>;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly opts: HostForwardsOptions;

  constructor(opts: HostForwardsOptions) {
    this.opts = opts;
    this.isFree = opts.isFree ?? portFree;
    this.connects = opts.connects ?? ((port) => answers('127.0.0.1', port));
    this.sleep = opts.sleep ?? defaultSleep;
  }

  // The local port a host's remote port is forwarded on: an existing
  // forward's at once, a start in progress shared, else a new one.
  open(host: RemoteHost, target: ForwardTarget, remote: number): Promise<number> {
    const key = liveKey(host.name, remote);
    const have = this.live.get(key);
    if (have !== undefined) return Promise.resolve(have.local);
    const pending = this.pending.get(key);
    if (pending !== undefined) return pending;
    const made = this.chain.then(() => this.start(key, host, target, remote));
    this.chain = made.catch(() => undefined);
    this.pending.set(key, made);
    const clear = (): void => {
      if (this.pending.get(key) === made) this.pending.delete(key);
    };
    made.then(clear, clear);
    return made;
  }

  // The local ports this app's forwards hold, for the pick.
  private held(): Set<number> {
    return new Set([...this.live.values()].map((f) => f.local));
  }

  private async start(key: string, host: RemoteHost, target: ForwardTarget, remote: number): Promise<number> {
    const name = host.name;
    const lost = new Set<number>();
    for (let tries = 1; ; tries++) {
      const skip = this.held();
      for (const p of lost) skip.add(p);
      const local = await pickLocalPort(remote, this.isFree, skip);
      if (local === null) throw new Error(`no free port on this PC from ${firstLocalPort(remote)} to ${lastLocalPort(remote)}`);
      const outcome = await this.once(host, target, local, remote);
      if (outcome.kind === 'up') {
        const f: Live = { host: name, remote, child: outcome.child, local, target };
        this.live.set(key, f);
        outcome.child.once('exit', (code) => {
          // Only one that ended by itself is still in the map; endLive takes
          // its own out before the kill.
          if (this.live.get(key) !== f) return;
          this.live.delete(key);
          this.opts.log(`host ${name}: forward ${local} exited ${code}`);
        });
        return local;
      }
      if (outcome.kind === 'race' && tries < FORWARD_BIND_RETRIES) {
        lost.add(local);
        continue;
      }
      throw new Error(outcome.line);
    }
  }

  // One ssh for one local port: up once a connect to the port answers,
  // nothing having answered there when it was picked (ssh's listener
  // accepts before any remote channel opens).
  private async once(host: RemoteHost, target: ForwardTarget, local: number, remote: number): Promise<{ kind: 'up'; child: ChildProcess } | { kind: 'race' | 'refused'; line: string }> {
    const name = host.name;
    const env = this.opts.env ?? process.env;
    const cmd = sshCommand(env['EMERALD_SSH'], this.opts.runner);
    const spawn = this.opts.spawn ?? spawnChild;
    const refused = (why: string): string => `${name} refused the forward of port ${remote}: ${why}`;
    let child: ChildProcess;
    try {
      child = spawn(cmd.exe, [...cmd.prefix, ...forwardArgs(host, target, local, remote)], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'], env: cmd.env });
    } catch (err) {
      return { kind: 'refused', line: refused((err as Error).message) };
    }
    const rec: Starting = { host: name, child, ended: null };
    this.starting.add(rec);
    let stderr = '';
    let partial = '';
    child.stderr?.setEncoding('utf8');
    child.stderr?.on('data', (d: string) => {
      stderr = (stderr + d).slice(-STDERR_KEEP_CHARS);
      partial += d;
      const lines = partial.split('\n');
      partial = lines.pop() ?? '';
      for (const l of lines) {
        const t = l.replace(/\r$/, '').trim();
        if (t !== '') this.opts.log(`host ${name}: forward ${local}: ${t}`);
      }
    });
    // Set by the child's callbacks, so held in an object the loop reads afresh.
    const seen: { exit: { code: number | null; error: Error | null } | null } = { exit: null };
    child.once('error', (err) => {
      seen.exit ??= { code: null, error: err };
    });
    child.once('exit', (code) => {
      seen.exit ??= { code, error: null };
    });
    const began = Date.now();
    try {
      for (let waited = 0; ; waited += FORWARD_POLL_MS) {
        if (seen.exit === null && (await this.connects(local))) {
          // A connect that raced ssh's own exit is not the forward.
          if (seen.exit === null) {
            this.opts.log(`host ${name}: forward 127.0.0.1:${local} to ${target}:${remote} up in ${Date.now() - began} ms`);
            return { kind: 'up', child };
          }
        }
        const ended = seen.exit;
        if (ended !== null) {
          if (rec.ended !== null) return { kind: 'refused', line: refused(`the forward ended (${rec.ended})`) };
          if (ended.error !== null) return { kind: 'refused', line: refused(ended.error.message) };
          const line = lastLine(stderr);
          if (lostBindRace(stderr)) return { kind: 'race', line: refused(line) };
          return { kind: 'refused', line: refused(line !== '' ? line : `ssh exit ${ended.code}`) };
        }
        if (waited >= FORWARD_UP_MS) {
          child.kill();
          return { kind: 'refused', line: `${name} set up no forward of port ${remote} in ${FORWARD_UP_MS / 1000} s` };
        }
        await this.sleep(FORWARD_POLL_MS);
      }
    } finally {
      this.starting.delete(rec);
    }
  }

  // One host's forwards that are up, by remote port (M9 fix 1285); one
  // still starting is not among them.
  list(host: string): Array<{ remote: number; local: number }> {
    return [...this.live.values()]
      .filter((f) => f.host === host)
      .map((f) => ({ remote: f.remote, local: f.local }))
      .sort((a, b) => a.remote - b.remote);
  }

  // Ends one forward by hand (M9 fix 1285); false when there is none.
  stop(host: string, remote: number): boolean {
    const key = liveKey(host, remote);
    const f = this.live.get(key);
    if (f === undefined) return false;
    this.endLive(key, f, 'stopped by hand');
    return true;
  }

  // Out of the map before the kill, or the exit handler would log it as one
  // that ended by itself.
  private endLive(key: string, f: Live, why: string): void {
    this.live.delete(key);
    this.opts.log(`host ${f.host}: forward ${f.local} ended (${why})`);
    // TerminateProcess, synchronous, so it holds at quit; ssh -N has no
    // children of its own, and a ProxyJump child ends with its pipes.
    f.child.kill();
  }

  // Ends every forward of one host, a start in progress included.
  endHost(name: string, why: string): void {
    for (const [key, f] of [...this.live]) {
      if (f.host === name) this.endLive(key, f, why);
    }
    for (const s of this.starting) {
      if (s.host !== name || s.ended !== null) continue;
      s.ended = why;
      s.child.kill();
    }
  }

  endAll(why: string): void {
    const names = new Set([...[...this.live.values()].map((f) => f.host), ...[...this.starting].map((s) => s.host)]);
    for (const name of names) this.endHost(name, why);
  }
}
