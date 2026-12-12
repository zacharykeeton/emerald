// Keep awake (M9 fix 1242): main holds the computer from its idle sleep
// while a session works, once for the app. The read of what works is
// main's own, off its one pipe connection to this PC's daemon, so two
// windows hold it once and a window opening or closing changes nothing;
// a remote host's sessions travel on other clients and never count. The
// display still turns off as it would ('prevent-app-suspension').
//
// Nothing here imports electron, so node --test loads it; index.ts hands
// in powerSaveBlocker, ipcMain and app.
import type { SessionInfo } from '@emerald/shared';
import type { KeepAwakeMode, KeepAwakeState } from '../preload/api.ts';

export const KEEP_AWAKE_LINGER_MS = 60_000;

// The linger, ms: EMERALD_KEEP_AWAKE_LINGER_MS when it is a positive
// number, so a verify step waits seconds rather than a minute.
export function keepAwakeLingerMs(env: NodeJS.ProcessEnv = process.env): number {
  const raw = env['EMERALD_KEEP_AWAKE_LINGER_MS'];
  const ms = raw === undefined ? NaN : Number(raw);
  return Number.isFinite(ms) && ms > 0 ? ms : KEEP_AWAKE_LINGER_MS;
}

// A session works when Claude is working or waiting on its background
// tasks, or a plain shell runs a command. A row with Claude bound is read
// by its Claude state alone, since its shell's command is `claude` for the
// whole of Claude's life. A session waiting on the person can wait
// through a sleep, so needs-input does not hold.
export function sessionWorks(s: SessionInfo): boolean {
  if (typeof s.removedAt === 'number') return false;
  if (s.state === 'exited') return false;
  if (s.state === 'working' || s.state === 'waiting') return true;
  return s.kind === 'shell' && s.claudeSessionId === null && s.command?.state === 'running';
}

// The slice of Electron's powerSaveBlocker used here.
export interface KeepAwakeBlocker {
  start(type: 'prevent-app-suspension'): number;
  stop(id: number): unknown;
  isStarted(id: number): boolean;
}

// The slice of PipeClient used here, so a test hands in an emitter.
export interface KeepAwakeClient {
  request(type: 'subscribe', body: { topics: Array<'sessions'> }): Promise<unknown>;
  request(type: 'session.list', body: Record<string, never>): Promise<{ sessions: SessionInfo[] }>;
  on(event: 'connected' | 'disconnected', listener: () => void): unknown;
  on(event: 'message', listener: (msg: { type: string; session?: SessionInfo; sessionId?: string }) => void): unknown;
}

export interface KeepAwake {
  state(): KeepAwakeState;
  setMode(mode: KeepAwakeMode): void;
}

const MODES: readonly KeepAwakeMode[] = ['off', 'working', 'always'];

const SET_WORDS: Record<KeepAwakeMode, string> = {
  off: 'off',
  working: 'while a session works',
  always: 'always while Emerald is open',
};

export function wireKeepAwake(
  client: KeepAwakeClient,
  electron: {
    blocker: KeepAwakeBlocker;
    ipc: { handle(channel: string, fn: (event: unknown, arg: unknown) => unknown): void };
    app: { on(event: 'will-quit', fn: () => void): unknown };
  },
  log: (msg: string) => void,
  lingerMs: number = keepAwakeLingerMs(),
): KeepAwake {
  const { blocker } = electron;
  const works = new Map<string, boolean>();
  // null until a window has told main, so nothing is held in a window's
  // first second for a person on Off.
  let mode: KeepAwakeMode | null = null;
  let held: number | null = null;
  let linger: ReturnType<typeof setTimeout> | null = null;

  const working = () => {
    let n = 0;
    for (const w of works.values()) if (w) n++;
    return n;
  };
  const clearLinger = () => {
    if (linger !== null) clearTimeout(linger);
    linger = null;
  };
  const hold = () => {
    if (held !== null) return;
    const id = blocker.start('prevent-app-suspension');
    held = id;
    const why = mode === 'always' ? 'always while Emerald is open' : `${working()} working`;
    log(`keep awake: held (blocker ${id}, isStarted ${blocker.isStarted(id)}), ${why}`);
  };
  const letGo = (why: string) => {
    clearLinger();
    if (held === null) return;
    const id = held;
    held = null;
    blocker.stop(id);
    log(`keep awake: let go (blocker ${id}, isStarted ${blocker.isStarted(id)}), ${why}`);
  };

  // cause: 'mode' acts at once; 'count' lets a working hold linger.
  const apply = (cause: 'mode' | 'count') => {
    if (mode === null) return;
    const want = mode === 'always' || (mode === 'working' && working() > 0);
    if (want) {
      clearLinger();
      hold();
      return;
    }
    if (held === null) {
      clearLinger();
      return;
    }
    if (mode === 'off') {
      letGo('set to off');
      return;
    }
    if (cause === 'mode') {
      letGo('set to while a session works with nothing working');
      return;
    }
    if (linger !== null) return;
    linger = setTimeout(() => {
      linger = null;
      if (mode === 'working' && working() === 0) letGo(`nothing worked for ${lingerMs / 1000} s`);
    }, lingerMs);
    // Like presence's poll, the linger never keeps the process up by itself.
    linger.unref?.();
  };

  const setMode = (next: KeepAwakeMode) => {
    // Two windows sending the same mode write one line and start nothing twice.
    if (next === mode) return;
    mode = next;
    log(`keep awake: set to ${SET_WORDS[next]}`);
    apply('mode');
  };

  const state = (): KeepAwakeState => ({
    mode,
    held: held !== null,
    started: held !== null && blocker.isStarted(held),
    working: working(),
  });

  client.on('connected', () => {
    client
      .request('subscribe', { topics: ['sessions'] })
      .then(() => client.request('session.list', {}))
      .then(({ sessions }) => {
        works.clear();
        for (const s of sessions) works.set(s.id, sessionWorks(s));
        apply('count');
      })
      .catch((err: unknown) => {
        log(`keep awake: session read failed: ${err instanceof Error ? err.message : String(err)}`);
        works.clear();
        apply('count');
      });
  });
  client.on('message', (msg) => {
    if (msg.type === 'session.changed' && msg.session !== undefined) {
      works.set(msg.session.id, sessionWorks(msg.session));
      apply('count');
    } else if (msg.type === 'session.removed' && msg.sessionId !== undefined) {
      works.delete(msg.sessionId);
      apply('count');
    }
  });
  // A daemon gone is nothing working; the reconnect's list refills the
  // map, and one back inside the linger keeps the same blocker.
  client.on('disconnected', () => {
    works.clear();
    apply('count');
  });

  electron.ipc.handle('emerald:keep-awake', (_event, arg) => {
    if (typeof arg === 'string' && (MODES as readonly string[]).includes(arg)) setMode(arg as KeepAwakeMode);
    return state();
  });
  electron.app.on('will-quit', () => letGo('the app is quitting'));

  return { state, setMode };
}
