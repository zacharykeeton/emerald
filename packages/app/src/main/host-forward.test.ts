import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import net from 'node:net';
import type { ChildProcess, SpawnOptions } from 'node:child_process';
import type { RemoteHost } from '@emerald/shared';
import { FORWARD_PORT_TRIES, FORWARD_UP_MS, firstLocalPort, forwardArgs, HostForwards, pickLocalPort, portFree } from './host-forward.ts';

// A child as far as the forwards read one: stderr, an exit, a kill
// (host-client.test.ts's shape, with no stdin or stdout, which ssh -N
// is given none of).
class FakeChild extends EventEmitter {
  stderr = new PassThrough();
  pid = 4243;
  exitCode: number | null = null;
  killed = false;
  readonly args: readonly string[];
  constructor(args: readonly string[]) {
    super();
    this.args = args;
  }
  kill(): boolean {
    this.killed = true;
    this.exit(null);
    return true;
  }
  exit(code: number | null): void {
    if (this.exitCode !== null) return;
    this.exitCode = code ?? 1;
    setImmediate(() => this.emit('exit', code, null));
  }
}

const configHost: RemoteHost = { name: 'stub', source: 'config' } as RemoteHost;
const addedHost: RemoteHost = { name: 'box', source: 'added', destination: 'me@10.0.0.9' } as RemoteHost;

// A rig: every spawn recorded, the ports taken and the ports that answer a
// connect set per test, the clock a counter of the sleeps asked for.
function rig(opts: { taken?: Set<number>; onSpawn?: (child: FakeChild, local: number) => void } = {}) {
  const children: FakeChild[] = [];
  const lines: string[] = [];
  const taken = opts.taken ?? new Set<number>();
  const answering = new Set<number>();
  let slept = 0;
  const localOf = (args: readonly string[]): number => Number(args[args.indexOf('-L') + 1]!.split(':')[1]);
  const forwards = new HostForwards({
    runner: 'node',
    log: (l) => lines.push(l),
    env: {},
    spawn: ((_exe: string, args: readonly string[], _o: SpawnOptions) => {
      const child = new FakeChild(args);
      children.push(child);
      opts.onSpawn?.(child, localOf(args));
      return child as unknown as ChildProcess;
    }) as never,
    isFree: async (p) => !taken.has(p),
    connects: async (p) => answering.has(p),
    sleep: async (ms) => {
      slept += ms;
      await new Promise((r) => setImmediate(r));
    },
  });
  return { forwards, children, lines, taken, answering, localOf, slept: () => slept };
}

test('firstLocalPort: a privileged port moves up by 10000, any other starts at its own number (M9 fix 1257)', () => {
  assert.equal(firstLocalPort(5173), 5173);
  assert.equal(firstLocalPort(80), 10080);
  assert.equal(firstLocalPort(443), 10443);
  assert.equal(firstLocalPort(1024), 1024);
});

test('pickLocalPort: the first free port from the first up, skipping our own and never past 65535 (M9 fix 1257)', async () => {
  const none = new Set<number>();
  assert.equal(await pickLocalPort(5173, async () => true, none), 5173);
  assert.equal(await pickLocalPort(5173, async (p) => p !== 5173, none), 5174);
  assert.equal(await pickLocalPort(5173, async () => true, new Set([5173])), 5174);
  const asked: number[] = [];
  assert.equal(
    await pickLocalPort(65534, async (p) => {
      asked.push(p);
      return false;
    }, none),
    null,
  );
  assert.deepEqual(asked, [65534, 65535], 'never 65536');
  let count = 0;
  assert.equal(
    await pickLocalPort(5173, async () => {
      count++;
      return false;
    }, none),
    null,
  );
  assert.equal(count, FORWARD_PORT_TRIES);
});

function listen(host: string): Promise<net.Server> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer((s) => s.destroy());
    srv.once('error', reject);
    srv.listen({ host, port: 0, exclusive: true }, () => resolve(srv));
  });
}

function close(srv: net.Server): Promise<void> {
  return new Promise((resolve) => srv.close(() => resolve()));
}

test('portFree: a port held on 127.0.0.1, or on ::1 alone, is not free; it is once closed (M9 fix 1257)', async () => {
  const v4 = await listen('127.0.0.1');
  const p4 = (v4.address() as net.AddressInfo).port;
  assert.equal(await portFree(p4), false);
  await close(v4);
  assert.equal(await portFree(p4), true);
  // The case a bare bind on 127.0.0.1 calls free.
  const v6 = await listen('::1');
  const p6 = (v6.address() as net.AddressInfo).port;
  assert.equal(await portFree(p6), false);
  await close(v6);
  assert.equal(await portFree(p6), true);
});

test('forwardArgs: a config host by its name, an added one by its destination (M9 fix 1257)', () => {
  assert.deepEqual(forwardArgs(configHost, 'localhost', 5174, 5173), ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', '-o', 'ExitOnForwardFailure=yes', '-o', 'ServerAliveInterval=15', '-N', '-L', '127.0.0.1:5174:localhost:5173', 'stub']);
  assert.deepEqual(forwardArgs(addedHost, '[::1]', 3000, 3000), ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', '-o', 'ExitOnForwardFailure=yes', '-o', 'ServerAliveInterval=15', '-N', '-L', '127.0.0.1:3000:[::1]:3000', 'me@10.0.0.9']);
});

test('open: up on the third poll resolves its port and logs it; a second open spawns nothing (M9 fix 1257)', async () => {
  let polls = 0;
  const r = rig();
  const forwards = new HostForwards({
    runner: 'node',
    log: (l) => r.lines.push(l),
    env: {},
    spawn: ((_e: string, args: readonly string[]) => {
      const c = new FakeChild(args);
      r.children.push(c);
      return c as unknown as ChildProcess;
    }) as never,
    isFree: async () => true,
    connects: async () => ++polls === 3,
    sleep: async () => undefined,
  });
  assert.equal(await forwards.open(configHost, 'localhost', 5173), 5173);
  assert.equal(polls, 3);
  assert.equal(r.children.length, 1);
  assert.deepEqual(r.children[0]!.args.slice(-3), ['-L', '127.0.0.1:5173:localhost:5173', 'stub']);
  assert.ok(r.lines.some((l) => /^host stub: forward 127\.0\.0\.1:5173 to localhost:5173 up in \d+ ms$/.test(l)), r.lines.join('\n'));
  assert.equal(await forwards.open(configHost, 'localhost', 5173), 5173);
  assert.equal(r.children.length, 1, 'a second click starts nothing');
  forwards.endAll('test');
});

test('open: two concurrent starts never pick the same port (M9 fix 1257)', async () => {
  const r = rig({ taken: new Set([5173]), onSpawn: (_c, local) => setImmediate(() => r.answering.add(local)) });
  const [a, b] = await Promise.all([r.forwards.open(configHost, 'localhost', 5173), r.forwards.open(configHost, 'localhost', 5174)]);
  assert.equal(a, 5174);
  assert.notEqual(b, a);
  assert.equal(b, 5175);
  r.forwards.endAll('test');
});

test('open: a lost bind race starts ssh again on the next port (M9 fix 1257)', async () => {
  const r = rig({
    onSpawn: (child, local) => {
      if (local === 5173) {
        setImmediate(() => {
          child.stderr.write('bind [127.0.0.1]:5173: Address already in use\r\n');
          child.stderr.write('channel_setup_fwd_listener_tcpip: cannot listen to port: 5173\r\n');
          setImmediate(() => child.exit(255));
        });
      } else setImmediate(() => r.answering.add(local));
    },
  });
  assert.equal(await r.forwards.open(configHost, 'localhost', 5173), 5174);
  assert.equal(r.children.length, 2);
  r.forwards.endAll('test');
});

test('open: any other ssh exit rejects with its last line (M9 fix 1257)', async () => {
  const r = rig({
    onSpawn: (child) => {
      setImmediate(() => {
        child.stderr.write('Permission denied (publickey).\r\n');
        setImmediate(() => child.exit(255));
      });
    },
  });
  await assert.rejects(r.forwards.open(configHost, 'localhost', 5173), { message: 'stub refused the forward of port 5173: Permission denied (publickey).' });
  assert.equal(r.children.length, 1);
});

test('open: no connect within 15 s kills the child and rejects (M9 fix 1257)', async () => {
  const r = rig();
  await assert.rejects(r.forwards.open(configHost, 'localhost', 5173), { message: 'stub set up no forward of port 5173 in 15 s' });
  assert.equal(r.children[0]!.killed, true);
  assert.ok(r.slept() >= FORWARD_UP_MS);
});

test("endHost ends one host's forwards, endAll every host's; a child that exits by itself leaves the map (M9 fix 1257)", async () => {
  const r = rig({ onSpawn: (_c, local) => setImmediate(() => r.answering.add(local)) });
  const other: RemoteHost = { name: 'b', source: 'config' } as RemoteHost;
  await r.forwards.open(configHost, 'localhost', 5173);
  await r.forwards.open(other, 'localhost', 6000);
  const [a, b] = r.children;
  r.forwards.endHost('stub', 'the connection dropped');
  assert.equal(a!.killed, true);
  assert.equal(b!.killed, false);
  assert.ok(r.lines.includes('host stub: forward 5173 ended (the connection dropped)'));
  r.forwards.endAll('the app quit');
  assert.equal(b!.killed, true);

  // One that ends by itself is dropped, so the next click starts afresh.
  await r.forwards.open(configHost, 'localhost', 7000);
  const c = r.children[2]!;
  c.exit(255);
  await new Promise((res) => setImmediate(res));
  await new Promise((res) => setImmediate(res));
  assert.ok(r.lines.includes('host stub: forward 7000 exited 255'), r.lines.join('\n'));
  await r.forwards.open(configHost, 'localhost', 7000);
  assert.equal(r.children.length, 4);
  r.forwards.endAll('test');
});

test("list is one host's forwards by remote port; stop ends one of them by hand (M9 fix 1285)", async () => {
  const r = rig({ onSpawn: (_c, local) => setImmediate(() => r.answering.add(local)) });
  const other: RemoteHost = { name: 'b', source: 'config' } as RemoteHost;
  assert.deepEqual(r.forwards.list('stub'), []);
  await r.forwards.open(configHost, 'localhost', 6000);
  await r.forwards.open(configHost, 'localhost', 5173);
  // The same remote port on a second host, so the two locals differ.
  assert.equal(await r.forwards.open(other, 'localhost', 5173), 5174);
  assert.deepEqual(r.forwards.list('stub'), [
    { remote: 5173, local: 5173 },
    { remote: 6000, local: 6000 },
  ]);
  assert.deepEqual(r.forwards.list('b'), [{ remote: 5173, local: 5174 }]);

  assert.equal(r.forwards.stop('stub', 5173), true);
  assert.deepEqual(r.children.map((c) => c.killed), [false, true, false], 'that child alone');
  assert.ok(r.lines.includes('host stub: forward 5173 ended (stopped by hand)'), r.lines.join('\n'));
  await new Promise((res) => setImmediate(res));
  await new Promise((res) => setImmediate(res));
  assert.ok(!r.lines.some((l) => l.includes('exited')), r.lines.join('\n'));
  assert.deepEqual(r.forwards.list('stub'), [{ remote: 6000, local: 6000 }]);
  assert.equal(r.forwards.stop('stub', 5173), false);

  assert.equal(await r.forwards.open(configHost, 'localhost', 5173), 5173);
  assert.equal(r.children.length, 4, 'a new open starts ssh again');
  r.forwards.endAll('test');
});
