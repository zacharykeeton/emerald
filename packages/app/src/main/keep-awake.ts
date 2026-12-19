// Keep awake (M9 fix 1242): main holds the computer from its idle sleep
// while a session works, once for the app. The read of what works is
// main's own, off its one pipe connection to this PC's daemon, so two
// windows hold it once and a window opening or closing changes nothing;
// a remote host's sessions travel on other clients and never count. The
// display still turns off as it would ('prevent-app-suspension').
//
// With the last window closed the daemon's helper holds instead (M9 fix
// 1262): main tells the daemon the setting and how to start the app's exe as
// that helper, and its own hold goes at will-quit.
//
// Nothing here imports electron, so node --test loads it; index.ts hands
// in powerSaveBlocker, ipcMain and app.
import path from 'node:path';
import { KEEP_AWAKE_LEVEL, KEEP_AWAKE_LINGER_MS, KEEP_AWAKE_SET_WORDS, keepAwakeLingerMs as sharedLingerMs, sessionWorks } from '@emerald/shared';
import type { SessionInfo } from '@emerald/shared';
import type { KeepAwakeMode, KeepAwakeState } from '../preload/api.ts';
import { KEEP_AWAKE_HOLDER_FLAG } from './holder-flag.ts';

// What works, the linger and the words are shared with the daemon's half (M9 fix 1262).
export { KEEP_AWAKE_LINGER_MS, sessionWorks };

export function keepAwakeLingerMs(env: NodeJS.ProcessEnv = process.env): number {
  return sharedLingerMs(env);
}

// What starts the app's exe as the daemon's windowless holder: a packaged
// exe finds its own entry, a dev or harness electron is handed boot.js.
export interface HolderCommand {
  exe: string;
  args: string[];
}

export function holderCommand(execPath: string, packaged: boolean, dir: string): HolderCommand {
  return { exe: execPath, args: packaged ? [KEEP_AWAKE_HOLDER_FLAG] : [path.join(dir, 'boot.js'), KEEP_AWAKE_HOLDER_FLAG] };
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
  request(type: 'awake.set', body: { mode: KeepAwakeMode; holder: HolderCommand }): Promise<unknown>;
  on(event: 'connected' | 'disconnected', listener: () => void): unknown;
  on(event: 'message', listener: (msg: { type: string; session?: SessionInfo; sessionId?: string }) => void): unknown;
}

export interface KeepAwake {
  state(): KeepAwakeState;
  setMode(mode: KeepAwakeMode): void;
}

const MODES: readonly KeepAwakeMode[] = ['off', 'working', 'always'];

export function wireKeepAwake(
  client: KeepAwakeClient,
  electron: {
    blocker: KeepAwakeBlocker;
    ipc: { handle(channel: string, fn: (event: unknown, arg: unknown) => unknown): void };
    app: { on(event: 'will-quit', fn: () => void): unknown };
  },
  log: (msg: string) => void,
  daemon: { level: () => number; holder: HolderCommand },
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

  // At a change and at each connect, so a daemon started under an open
  // window knows it too.
  const tellDaemon = () => {
    if (mode === null || daemon.level() < KEEP_AWAKE_LEVEL) return;
    client.request('awake.set', { mode, holder: daemon.holder }).catch((err: unknown) => {
      log(`keep awake: awake.set failed: ${err instanceof Error ? err.message : String(err)}`);
    });
  };

  const setMode = (next: KeepAwakeMode) => {
    // Two windows sending the same mode write one line and start nothing twice.
    if (next === mode) return;
    mode = next;
    log(`keep awake: set to ${KEEP_AWAKE_SET_WORDS[next]}`);
    apply('mode');
    tellDaemon();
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
        tellDaemon();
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
