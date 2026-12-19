import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { BROWSER_ARG_CHARS, BROWSER_ELEMENT_REF, BROWSER_OPENER, BROWSER_FILTER_CHARS, BROWSER_FILTER_REF, BROWSER_TIMEOUT_MAX_MS, BROWSER_TIMEOUT_MIN_MS, BROWSER_VERBS, DAEMON_FEATURE_LEVEL, HOSTS_LEVEL, Limits, activityTotals, browserUrl, pagePoint, isBrowserAnswer, PROTOCOL_VERSION, SESSION_PHASES, SHELL_IDS, isHostFolder, isSessionColor, isSessionPhase, isShellId, isUpdateState, shellIdsFor, updateText } from '@emerald/shared';
import type { BrowserAnswer, BrowserFilter, BrowserVerb, ClientMessage, ConflictReport, FolderLabel, HostAsk, HostRecord, KeptScreen, Layout, ModRow, Reply, Request, RequestType, Requests, ServerMessage, SessionInfo, SessionPhase, UpdateState, UsageLimit } from '@emerald/shared';
import type { ActivityLog } from './activity.ts';
import type { PresenceKind, UsageEdge } from '@emerald/shared';
import type { UnhostedSessions } from './unhosted.ts';
import { RequestError } from './errors.ts';
import { JsonLinesDecoder, encodeJsonLine } from '@emerald/shared/jsonlines';
import type { LayoutStore } from './layout-store.ts';
import type { ModLine, ModPoll } from './mod-poll.ts';
import type { Logger } from './log.ts';
import type { OutputSink } from './pty-session.ts';
import { PromptsStore } from './prompts-store.ts';
import { FoldersStore } from './folders-store.ts';
import { FormerStore } from './former-store.ts';
import { HostsStore } from './hosts-store.ts';
import type { ConflictWatch } from './conflicts.ts';
import type { KeepAwakeHolder } from './keep-awake-holder.ts';
import { SessionError, SessionManager, type LoadTick, type SpawnRequest } from './session-manager.ts';
import { HELLO_WAIT_MS } from './spawn-path.ts';
import { emeraldHomeOf } from '@emerald/shared/pipe-name';
import { timingSafeEqual } from 'node:crypto';

export interface PipeServerOptions {
  pipePath: string;
  daemonVersion: string;
  // When this daemon's process started, in epoch ms (M9 fix 494), for the
  // hello's daemonStartedAt; a server without one (the tests) answers the
  // same expression at the time of the hello.
  startedAt?: number;
  // The home this daemon serves, resolved, for the hello's home (M9 fix
  // 495); a server without one (the tests) answers EMERALD_HOME's or the
  // default's.
  home?: string;
  // What hello reports; defaults to the shared constant. Overridden by
  // EMERALD_DAEMON_FEATURE_LEVEL (see main.ts) so a script can stand an
  // "old" daemon up and drive the renderer's banner.
  featureLevel?: number;
  // The update feed the daemon serves (M9 fix 240), read at each hello
  // since it comes up after the pipe; a server without one (tests, a
  // box with no feed folder) answers null.
  feed?: () => { dir: string; port: number } | null;
  // The working spans behind activity.spans (M54); a server without one
  // (tests) answers an empty list.
  activity?: ActivityLog;
  // The conversations emerald did not start (M9 fix 233), whose tracks the
  // activity answer reads beside the records'; a server without one
  // (tests) has none.
  unhosted?: UnhostedSessions;
  log: Logger;
  // The saved prompts (M56). A test that never asks for them gets one
  // that lives in memory only.
  prompts?: PromptsStore;
  // The folder labels (M9 fix 194), the same way.
  folders?: FoldersStore;
  // A folder's former folders (M9 fix 1191), the same way.
  former?: FormerStore;
  // The remote hosts record (M9 fix 1080), the same way.
  hosts?: HostsStore;
  // The conflict forecast (M9 fix 320); a server without one (tests)
  // answers the empty report and pushes nothing.
  conflicts?: ConflictWatch;
  // Keep awake with no window open (M9 fix 1262); a server without one
  // (tests) takes awake.set and holds nothing.
  keepAwake?: Pick<KeepAwakeHolder, 'set' | 'detach'>;
  // What daemon.stop does once the screens are kept (M9 fix 159): the
  // daemon's shutdown, scheduled after the reply has gone out. A server
  // without one (tests) keeps the screens and stays up.
  onStop?: () => void;
  // The registry's variables for a session the pipe starts (M9 fix 996,
  // fix 971 its PATH alone), read at each spawn and resume and at an app's
  // hello for the shells; a server without one (the tests) starts every
  // session on the daemon's environment.
  spawnEnv?: () => Promise<Record<string, string> | null>;
  // A presence edge (M9 fix 245): `away` when the last connection that
  // said hello as the app closes, `back` when the next one says hello,
  // and whichever the app posts through presence.away and presence.back
  // (the lock screen, sleep, the idle clock). The daemon's own close
  // fires none, since the app is still there and reconnects.
  onPresence?: (kind: PresenceKind, at: number) => void;
  // A usage edge (M9 fix 285): the app posts that a usage window reached
  // 100 percent or dropped under, through usage.capped and usage.freed.
  onUsage?: (edge: UsageEdge, at: number) => void;
  // How long a file.open that waits waits for the window's answer
  // (M9 fix 375); the tests shorten it.
  fileOpenAckMs?: number;
  // How long past a browser.run's own budget the daemon holds the reply
  // (M9 fix 672); the tests shorten it.
  browserRunSlackMs?: number;
  // How long a request naming a host waits for the window (M9 fix 1167); the tests shorten it.
  hostRelayWaitMs?: number;
  // The hook sink's memory of Test events (M9 fix 606); a server without
  // one (the tests) answers false.
  hookTestArrived?: (testId: string) => boolean;
  // Whether the sink has had a post from this session's emerald mod (M9
  // fix 776), so a send can wait for its channel; a server without one
  // (the tests) never waits.
  modSeen?: (sessionId: string) => boolean;
  // The emerald mod's prompt channel (M9 fix 1125), shared with the hook
  // sink; a server without one never has a channel up (the tests that
  // need one pass their own).
  modPoll?: ModPoll;
  // How long a send waits for that channel; defaults to
  // MOD_CHANNEL_WAIT_MS, the tests shorten it.
  modChannelWaitMs?: number;
  // How long a send waits for the mod's word on its submit; defaults to
  // MOD_SUBMIT_ACK_MS, the tests shorten it.
  modSubmitAckMs?: number;
  // How much unread a client may hold before it is dropped (M9 fix 497);
  // defaults to Limits.clientDropBytes, the tests shorten it.
  dropUnreadBytes?: number;
  // The pipe token (M9 fix 612), daemon.json's pipeToken: every hello must
  // carry it, and nothing but a hello is served before one that did. A
  // server without one (the tests) takes every hello and every request as
  // before the fix.
  token?: string;
}

type Topic = 'sessions' | 'layout' | 'activity' | 'rate' | 'app';

// What a connection needs from the server beyond its own state: the
// presence edges (M9 fix 245) and the update relay (M9 fix 271).
interface ServerHooks {
  onAppHello: () => void;
  onPresence: (kind: PresenceKind) => void;
  onUsage: (edge: UsageEdge) => void;
  // The last updater state the app reported, and the report itself.
  updateState: () => UpdateState | null;
  onUpdateReport: (state: UpdateState) => void;
  // How many connections are on the app topic; the count a click reaches.
  appTopicCount: () => number;
  // Push update.requested to every connection on the app topic.
  requestUpdate: () => number;
  // Push file.open.requested to every connection on the app topic (M9
  // fix 341); with a scheme (M9 fix 375) the reply waits for the
  // window's file.open.done, or the deadline. M9 fix 582: so does every
  // open when each window on the topic said level 58 at hello.
  requestFileOpen: (req: FileOpenAsk) => Promise<FileOpenAnswer>;
  // The window's answer to a push that carried an openId (M9 fix 375).
  fileOpenDone: (openId: number, answer: Omit<FileOpenAnswer, 'apps'>) => void;
  // Push browser.requested to the windows at level 63 (M9 fix 672) and
  // hold the reply for the first browser.done, or the deadline.
  requestBrowserRun: (req: BrowserRunAsk) => Promise<BrowserRunAnswer>;
  browserRunDone: (runId: number, answer: BrowserAnswer) => void;
  // Push host.requested to one window at level 83 (M9 fix 1167) and hold
  // the reply for its host.done, or the deadline.
  requestHostRelay: (host: string, ask: HostAsk) => Promise<{ session: SessionInfo } | { sessions: SessionInfo[] } | Record<string, never>>;
  hostRelayDone: (relayId: number, answer: HostRelayAnswer) => void;
  // A session.submit, handed to the session's mod over its poll (M9 fix
  // 741, the poll since M9 fix 1125).
  submitToMod: (req: Requests['session.submit']['req']) => Promise<Requests['session.submit']['res']>;
  // An ask for the session's context breakdown on its mod channel (M9 fix 1036).
  askContext: (sessionId: string, detail: 'summary' | 'full') => Promise<{ asked: boolean; mod: boolean }>;
}

type FileOpenAsk = Requests['file.open']['req'];
type FileOpenAnswer = Requests['file.open']['res'];
type BrowserRunAsk = Requests['browser.run']['req'];
type BrowserRunAnswer = Requests['browser.run']['res'];
type HostRelayAnswer = Omit<Requests['host.done']['req'], 'relayId'>;
// A reply held for a window's answer (M9 fix 1184): the windows the push
// went to, what an answer does, and what happens when the last of those
// windows closes with none.
type WindowWait<A> = { windows: Set<ClientConnection>; answer: (answer: A) => void; gone: () => void };

// How long a file.open that waits waits for the window's answer
// before replying with the count alone (M9 fix 375): a window that
// never answers (an older build, a renderer mid-reload) must not hold
// the CLI. The renderer answers within a frame on a quiet box.
export const FILE_OPEN_ACK_MS = 3000;

// How long past a browser.run's own budget the daemon holds the reply
// (M9 fix 672), so the window's own timeout answer arrives first.
export const BROWSER_RUN_SLACK_MS = 5000;

// The first app level whose hello says its level (M9 fix 582). Every
// window from level 55 answers an open that carries an id, but only one
// that says its level can be told from one that stays silent.
export const FILE_OPEN_ANSWER_LEVEL = 58;

// The first app level whose main process drives a browser pane's page
// (M9 fix 672); an older window never gets the push.
export const BROWSER_DRIVE_LEVEL = 63;
// The first app level whose driver takes drag and a snapshot's filter (M9 fixes 874 and 875); a drag or a filtered snapshot to an older window is counted as no driver, since a window at 63 to 71 would ignore the filter and print the whole page as if filtered.
export const BROWSER_DRAG_LEVEL = 72;
// The first app level whose driver takes drag from a point x,y (M9 fix 915); a drag from a point to an older window is counted as no driver, since a window at 72 or 73 would refuse 120,300 as a bad ref.
export const BROWSER_POINT_LEVEL = 74;
// The first app level whose driver takes click and hover at a point x,y (M9 fix 935); one from a point to an older window is counted as no driver, since a window at 63 to 74 would refuse 120,300 as a bad ref.
export const BROWSER_CLICK_POINT_LEVEL = 75;
// The first app level whose driver takes upload with a CSS selector in place of a ref (M9 fix 970); one to an older window is counted as no driver, since a window at 63 to 75 would refuse #file as a bad ref.
export const BROWSER_UPLOAD_SELECTOR_LEVEL = 76;
// The first app level whose driver answers ask (M9 fix 1235); an ask to an older window is counted as no driver, since a window at 63 to 86 would answer it as an unknown verb.
export const BROWSER_ASK_LEVEL = 87;
// The first app level whose main process runs a request naming a remote host (M9 fix 1167); an older window never gets the push.
export const HOST_RELAY_LEVEL = 83;
// How long a request naming a host waits for the window's host.done (M9 fix 1167): a first contact that copies the kit took 20.7 s on wfs-db.
export const HOST_RELAY_WAIT_MS = 60_000;
// The first app level whose main process answers a kill or a remove naming a remote host (M9 fix 1182); a window at 83 would read the ask as a spawn.
export const HOST_END_LEVEL = 84;

// The first app level whose store appends a sessions.load push (M9 fix
// 703); an older window gets each sampled session's record as
// session.changed.
export const LOAD_PUSH_LEVEL = 64;

// The first app level that takes usage.limits (M9 fix 739), the rate
// limits a hosted session's mod measured; an older window gets none.
export const LIMITS_PUSH_LEVEL = 65;

// The first app level that takes transcript.row (M9 fix 769), each row a
// hosted session's mod kept; an older window reads the transcript alone.
export const ROW_PUSH_LEVEL = 66;

// Grey, on its own line, like the renderer's own exit note.
const SCROLLBACK_LOST_NOTE = '\x1b[90m[scrollback lost: this session ended before emmerd restarted]\x1b[0m\r\n';

// A kept frame as terminal output (M9 fix 159): the rows from the top of
// a cleared screen, the cursor put back where it was. Plain text, since
// the emulator rendered the attributes away; the pane dims the whole.
function keptReplay(kept: KeptScreen): string {
  const rows = kept.rows.join('\r\n');
  return `\x1b[2J\x1b[H${rows}\x1b[${kept.cursor.y + 1};${kept.cursor.x + 1}H`;
}

// See the pty.input handler.
const echoTiming = process.env['EMERALD_LOOP_DELAY'] !== undefined && process.env['EMERALD_LOOP_DELAY'] !== '';

// The pipe, claimed before the daemon touches anything (M9 fix 454, M75's
// M1): a daemon that lost the race used to run its whole start first,
// rotating the live daemon's hook log and rewriting its sweep script
// before `listen` told it it had lost. A client that connects while the
// start runs is paused and held, in arrival order, until PipeServer.attach
// takes the server. Rejects with EADDRINUSE when another daemon owns the
// pipe, which is the single-instance check.
export interface ClaimedPipe {
  server: net.Server;
  held: net.Socket[];
}

// How long the stale-socket probe waits for a connect to answer (M9 fix
// 1015) before it leaves the file alone.
export const STALE_PROBE_MS = 1000;

// Off Windows the pipe is a Unix socket file, and a daemon killed hard
// (SIGKILL, a crash) leaves it behind: the next listen fails EADDRINUSE and a
// client's connect fails ECONNREFUSED (M9 fix 1015). A socket file whose
// connect is refused is a dead daemon's, so it is unlinked; one that
// answers, times out or fails any other way, or a path that is not a
// socket, is left, and the listen after this then fails EADDRINUSE as the
// single-instance check. The known limit: two daemons starting in the same
// instant on a stale file can both unlink and both listen. The app's
// autostart backoff and the CLI's one start make that rare, and no lock
// file is added for it.
export async function clearStaleSocket(pipePath: string, platform: NodeJS.Platform = process.platform): Promise<void> {
  if (platform === 'win32') return;
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(pipePath);
  } catch {
    return;
  }
  if (!stat.isSocket()) return;
  const refused = await new Promise<boolean>((resolve) => {
    const socket = net.createConnection(pipePath);
    const done = (answer: boolean) => {
      clearTimeout(timer);
      socket.removeAllListeners();
      socket.on('error', () => {});
      socket.destroy();
      resolve(answer);
    };
    const timer = setTimeout(() => done(false), STALE_PROBE_MS);
    socket.once('connect', () => done(false));
    socket.once('error', (err: NodeJS.ErrnoException) => done(err.code === 'ECONNREFUSED'));
  });
  if (!refused) return;
  try {
    fs.unlinkSync(pipePath);
  } catch {
    // Gone already, or not ours to remove: the listen says which.
  }
}

// The socket is the user's alone off Windows (M9 fix 1015); a named pipe's
// rights are Windows' own.
function restrictSocket(pipePath: string): void {
  if (process.platform !== 'win32') fs.chmodSync(pipePath, 0o600);
}

export async function claimPipe(pipePath: string): Promise<ClaimedPipe> {
  await clearStaleSocket(pipePath);
  return new Promise((resolve, reject) => {
    const held: net.Socket[] = [];
    const server = net.createServer((socket) => {
      socket.pause();
      held.push(socket);
      // A client that gives up while it waits must not throw from here.
      socket.on('error', () => {});
      socket.once('close', () => {
        const i = held.indexOf(socket);
        if (i !== -1) held.splice(i, 1);
      });
    });
    server.once('error', reject);
    server.listen(pipePath, () => {
      server.off('error', reject);
      restrictSocket(pipePath);
      resolve({ server, held });
    });
  });
}

// How long a send waits for a hosted Claude's mod to open its prompt
// channel (M9 fix 776): the channel opened about a second after the row
// first read idle in fix 741's run, so three seconds holds it with room.
export const MOD_CHANNEL_WAIT_MS = 3000;

// How long a send waits for the mod's word on a submit (M9 fix 781). The
// engine refuses a plugin's prompt with no turn while a person's Stop
// stands ("the session was stopped and nobody has sent input since", read
// on 2.1.301), and the mod posts what its submit answered, so the caller
// types such a prompt instead of losing it. A submit to an idle session
// answered in about 250 ms; with no word in this long the send counts as
// the mod's, since typing a prompt that did enter would send it twice.
export const MOD_SUBMIT_ACK_MS = 3000;

// One submit's wait for the mod's word (M9 fix 995): wake is null once the
// send has been answered, the entry kept for the final word.
interface SubmitWord {
  entered: boolean;
  drop: string | null;
  queued: boolean;
}
interface SubmitWait {
  sessionId: string;
  at: number;
  wake: ((word: SubmitWord) => void) | null;
}

function secondsSince(at: number): number {
  return Math.round((Date.now() - at) / 1000);
}

export class PipeServer {
  // Built by listen() (the tests) or handed over by attach() (the daemon,
  // M9 fix 454); null until one of them runs, so a daemon never builds a
  // server it does not listen on (M9 fix 553).
  private server: net.Server | null = null;
  private readonly clients = new Set<ClientConnection>();
  // The connections that said hello as the app (M9 fix 245); the edges
  // of this count are the presence lines.
  private appClients = 0;
  // The updater's state as the app last reported it (M9 fix 271); null
  // until a window has said, and kept once it has so `emmer update` can
  // read the last word after the window closed.
  private updateState: UpdateState | null = null;
  // The file.open replies held for a window's file.open.done (M9 fix
  // 375), by the openId the push carried.
  private openSeq = 0;
  private readonly openWaits = new Map<number, (answer: Omit<FileOpenAnswer, 'apps'>) => void>();
  // The browser.run replies held for a window's browser.done (M9 fix
  // 672), by the runId the push carried.
  private runSeq = 0;
  private readonly runWaits = new Map<number, WindowWait<BrowserAnswer>>();
  // The requests naming a host held for the window's host.done (M9 fix
  // 1167), by the relayId the push carried.
  private relaySeq = 0;
  private readonly relayWaits = new Map<number, WindowWait<HostRelayAnswer>>();
  // The sessions whose channel has been up once (M9 fix 776), so one whose
  // channel died goes straight to typed; emptied of a session on its exit,
  // so a resumed one waits again. And the sends waiting for a channel.
  private readonly modEverUp = new Set<string>();
  private readonly modWaits = new Map<string, Array<(up: boolean) => void>>();
  // The sends waiting for the mod's word on their submit (M9 fix 781), by
  // the submitId their mod.submit push carried. M9 fix 995: an entry
  // outlives its send's answer (wake null), so the mod's final word on a
  // prompt queued behind a turn is still logged when it comes.
  private readonly submitWaits = new Map<string, SubmitWait>();
  private nextSubmitId = 0;
  private closing = false;
  private readonly manager: SessionManager;
  private readonly layouts: LayoutStore;
  private readonly opts: PipeServerOptions;

  constructor(manager: SessionManager, layouts: LayoutStore, opts: PipeServerOptions) {
    this.manager = manager;
    this.layouts = layouts;
    this.opts = { ...opts, prompts: opts.prompts ?? new PromptsStore('', opts.log), folders: opts.folders ?? new FoldersStore('', opts.log), hosts: opts.hosts ?? new HostsStore('', opts.log), former: opts.former ?? new FormerStore('', opts.log) };
    // The hosts record after a change (M9 fix 1080), to app windows at
    // level 80 on the sessions topic; an older window has no use for it.
    this.opts.hosts?.on('changed', (hosts: HostRecord[]) => this.broadcastHosts(hosts));
    // A label set from one window reaches every other and the CLI (M9
    // fix 194), on the sessions topic since it is the sidebar's list.
    this.opts.folders?.on('changed', (folders: FolderLabel[]) => this.broadcast('sessions', { type: 'folders.changed', folders }));
    // The forecast after a poll moved it (M9 fix 320), on the sessions
    // topic since it is the sidebar's rows and the graph's lanes.
    this.opts.conflicts?.on('changed', (report: ConflictReport) => this.broadcast('sessions', { type: 'conflicts.changed', report }));
    manager.on('changed', (info: SessionInfo) => this.broadcast('sessions', { type: 'session.changed', session: info }));
    manager.on('load', (tick: LoadTick) => this.broadcastLoad(tick));
    manager.on('limits', (reading: { at: number; limits: UsageLimit[] }) => this.broadcastLimits(reading));
    manager.on('row', (row: { sessionId: string; at: number; uuid: string; row: ModRow; cut: boolean }) => this.broadcastRow(row));
    // The client that made the change hears it too, so a renderer can treat
    // the push as the single source of truth and ignore the reply body.
    layouts.on('changed', (layout: Layout) => this.broadcast('layout', { type: 'layout.changed', layout }));
    this.opts.modPoll?.watch((id) => this.modChannelUp(id), (id, dropped) => this.modChannelDown(id, dropped));
    manager.on('exit', (info: SessionInfo) => {
      for (const client of this.clients) client.onSessionExit(info);
      // An exit answers every send still waiting for a channel: typed.
      this.resolveModWaits(info.id, false);
      this.opts.modPoll?.end(info.id);
      this.modEverUp.delete(info.id);
    });
    // M9 fix 1254: a sleep does the mod half of an exit's work, and tells no
    // attached client the process died, so no pane draws a killed line.
    manager.on('asleep', (info: SessionInfo) => {
      this.resolveModWaits(info.id, false);
      this.opts.modPoll?.end(info.id);
      this.modEverUp.delete(info.id);
    });
    manager.on('activity', ({ id, at }: { id: string; at: number }) => this.broadcast('activity', { type: 'pty.activity', sessionId: id, at }));
    manager.on('rate', ({ id, samples, at }: { id: string; samples: number[]; at: number }) => this.broadcast('rate', { type: 'pty.rate', sessionId: id, samples, at }));
    manager.on('removed', (sessionId: string) => {
      for (const client of this.clients) client.onSessionRemoved(sessionId);
      // Panes are emptied before the session disappears from the list, so
      // no renderer ever draws a pane on a session it cannot look up.
      layouts.clearSession(sessionId);
      this.broadcast('sessions', { type: 'session.removed', sessionId });
    });
  }

  // Rejects with EADDRINUSE when another daemon already owns the pipe, which
  // is the single-instance check.
  async listen(): Promise<void> {
    await clearStaleSocket(this.opts.pipePath);
    const server = net.createServer((socket) => this.onConnection(socket));
    this.server = server;
    return new Promise((resolve, reject) => {
      const onError = (err: Error) => reject(err);
      server.once('error', onError);
      server.listen(this.opts.pipePath, () => {
        server.off('error', onError);
        restrictSocket(this.opts.pipePath);
        server.on('error', (err) => this.opts.log.error('pipe server error', err));
        resolve();
      });
    });
  }

  // Takes a pipe claimPipe already holds (M9 fix 454) in place of listen:
  // its connections from here on are this server's, and each one held
  // while the start ran is handed over, resumed, in arrival order.
  attach(claimed: ClaimedPipe): void {
    const { server, held } = claimed;
    this.server = server;
    server.removeAllListeners('connection');
    server.on('connection', (socket: net.Socket) => this.onConnection(socket));
    server.on('error', (err) => this.opts.log.error('pipe server error', err));
    for (const socket of held.splice(0)) {
      if (socket.destroyed) continue;
      this.onConnection(socket);
      socket.resume();
    }
  }

  close(): Promise<void> {
    this.closing = true;
    for (const client of this.clients) client.destroy();
    const server = this.server;
    if (server === null) return Promise.resolve();
    return new Promise((resolve) => server.close(() => resolve()));
  }

  // How many app windows are on the pipe, for daemon status and tests.
  get appClientCount(): number {
    return this.appClients;
  }

  // The hello of an app connection and its close (M9 fix 245): the
  // first app in is `back`, the last app out is `away`.
  private onAppHello(): void {
    this.appClients += 1;
    if (this.appClients === 1) this.presence('back');
  }

  private onAppClose(): void {
    this.appClients -= 1;
    if (this.appClients === 0 && !this.closing) this.presence('away');
  }

  private presence(kind: PresenceKind): void {
    if (this.opts.onPresence !== undefined) this.opts.onPresence(kind, Date.now());
  }

  private usage(edge: UsageEdge): void {
    if (this.opts.onUsage !== undefined) this.opts.onUsage(edge, Date.now());
  }

  get clientCount(): number {
    return this.clients.size;
  }

  // The sessions some open connection holds awake (M9 fix 1254): emmer
  // wait and emmer prompt send session.hold, released when they close.
  heldSessions(): Set<string> {
    const out = new Set<string>();
    for (const client of this.clients) for (const id of client.heldIds()) out.add(id);
    return out;
  }

  // The sessions attached by a connection that keeps no layout (M9 fix
  // 1254): on a remote host the window's panes live in this PC's layout,
  // so every session a window shows anywhere stays awake, the safe side.
  shownOutsideLayout(): Set<string> {
    const out = new Set<string>();
    for (const client of this.clients) for (const id of client.shownOutsideLayout()) out.add(id);
    return out;
  }

  private onConnection(socket: net.Socket): void {
    const client = new ClientConnection(socket, this.manager, this.layouts, this.opts, {
      onAppHello: () => this.onAppHello(),
      onPresence: (kind) => this.presence(kind),
      onUsage: (edge) => this.usage(edge),
      updateState: () => this.updateState,
      onUpdateReport: (state) => {
        // Logged on the phase's change alone, since a download reports
        // every percent.
        if (this.updateState?.phase !== state.phase) this.opts.log.info(`update: ${updateText(state)}`);
        this.updateState = state;
      },
      appTopicCount: () => this.subscribedCount('app'),
      requestUpdate: () => {
        this.opts.log.info('update: a click relayed to the app');
        this.broadcast('app', { type: 'update.requested' });
        return this.subscribedCount('app');
      },
      requestFileOpen: (req) => this.requestFileOpen(req),
      fileOpenDone: (openId, answer) => {
        const resolve = this.openWaits.get(openId);
        if (resolve === undefined) return;
        this.openWaits.delete(openId);
        resolve(answer);
      },
      requestBrowserRun: (req) => this.requestBrowserRun(req),
      browserRunDone: (runId, answer) => this.answerWait(this.runWaits, runId, answer),
      requestHostRelay: (host, ask) => this.requestHostRelay(host, ask),
      hostRelayDone: (relayId, answer) => this.answerWait(this.relayWaits, relayId, answer),
      submitToMod: (req) => this.submitToMod(req),
      askContext: (sessionId, detail) => this.askContext(sessionId, detail),
    });
    this.clients.add(client);
    socket.once('close', () => {
      this.windowClosed(client);
      this.clients.delete(client);
      this.opts.keepAwake?.detach(client);
      if (client.isApp) this.onAppClose();
    });
  }

  private subscribedCount(topic: Topic): number {
    let n = 0;
    for (const client of this.clients) if (client.subscribed(topic)) n += 1;
    return n;
  }

  // Whether every window on the app topic answers a plain open (M9 fix
  // 582): at least one is there and each said level 58 or more at hello.
  private appTopicAnswers(): boolean {
    let n = 0;
    for (const client of this.clients) {
      if (!client.subscribed('app')) continue;
      if (client.appLevel < FILE_OPEN_ANSWER_LEVEL) return false;
      n += 1;
    }
    return n > 0;
  }

  // The relay of a file.open (M9 fix 341): the push to every window on
  // the app topic and the count. With a scheme (M9 fix 375) the push
  // carries an openId and the reply waits for one window's
  // file.open.done, so the CLI can say whether the name was known; the
  // deadline answers with the count alone. M9 fix 582: when every window
  // on the topic said level 58 at hello, a plain open waits the same way
  // and the reply says whether the window answered.
  private requestFileOpen(req: FileOpenAsk): Promise<FileOpenAnswer> {
    const { path, pane, scheme, beside, url, browser, opener } = req;
    const apps = this.subscribedCount('app');
    const answering = this.appTopicAnswers();
    const words = [pane ? 'for a pane' : '', scheme === undefined ? '' : scheme === null ? 'clearing its scheme' : `with scheme ${scheme}`, beside === undefined ? '' : `beside ${beside}`, url ? 'as a page' : '', browser ? 'as a page from the disk' : '', opener === undefined ? '' : `for session ${opener.slice(0, 8)}`].filter((w) => w !== '');
    this.opts.log.info(`file.open: ${path} relayed to the app${words.length > 0 ? ' ' + words.join(', ') : ''}`);
    const extras = { ...(scheme === undefined ? {} : { scheme }), ...(beside === undefined ? {} : { beside }), ...(url === true ? { url: true } : {}), ...(browser === true ? { browser: true } : {}), ...(opener === undefined ? {} : { opener }) };
    if (apps === 0 || (scheme === undefined && beside === undefined && !answering)) {
      this.broadcast('app', { type: 'file.open.requested', path, pane, ...extras });
      return Promise.resolve({ apps });
    }
    const openId = ++this.openSeq;
    this.broadcast('app', { type: 'file.open.requested', path, pane, openId, ...extras });
    return new Promise<FileOpenAnswer>((resolve) => {
      const timer = setTimeout(() => {
        if (!this.openWaits.delete(openId)) return;
        this.opts.log.info(`file.open: no answer from the window for ${path} within ${FILE_OPEN_ACK_MS} ms`);
        resolve(answering ? { apps, answered: false } : { apps });
      }, this.opts.fileOpenAckMs ?? FILE_OPEN_ACK_MS);
      this.openWaits.set(openId, (answer) => {
        clearTimeout(timer);
        resolve({ apps, ...answer, ...(answering ? { answered: true } : {}) });
      });
    });
  }

  // The emerald mod's prompt channel (M9 fix 741), a long poll on the hook
  // sink since M9 fix 1125: the session's mod polled, so its channel is up.
  private modChannelUp(sessionId: string): void {
    this.modEverUp.add(sessionId);
    this.opts.log.info(`mod channel up for ${sessionId.slice(0, 8)}`);
    this.resolveModWaits(sessionId, true);
  }

  // The sends held for this session's channel, in the order they came.
  private resolveModWaits(sessionId: string, up: boolean): void {
    const waits = this.modWaits.get(sessionId);
    if (waits === undefined) return;
    this.modWaits.delete(sessionId);
    for (const wake of waits) wake(up);
  }

  // The session's mod stopped polling (its request closed, or no poll came
  // within the grace after an answer) or the session exited; dropped is
  // what was queued for it and never taken.
  private modChannelDown(sessionId: string, dropped: ModLine[]): void {
    const id8 = sessionId.slice(0, 8);
    this.opts.log.info(`mod channel down for ${id8}`);
    // M9 fix 1125: a submit the mod never took is the caller's to type,
    // where a line written to a dead connection was once taken as entered
    // at the ack bound.
    const woken = new Set<string>();
    for (const line of dropped) {
      if (!('text' in line) || line.submitId === undefined) continue;
      const wait = this.submitWaits.get(line.submitId);
      if (wait === undefined || wait.wake === null) continue;
      woken.add(line.submitId);
      wait.wake({ entered: false, drop: 'the mod channel closed before the mod took it', queued: false });
    }
    // M9 fix 995: the mod lives as long as the session, so a prompt still
    // queued in the mod when its channel goes never enters.
    for (const [submitId, kept] of this.submitWaits) {
      if (kept.sessionId !== sessionId || kept.wake !== null || woken.has(submitId)) continue;
      this.submitWaits.delete(submitId);
      this.opts.log.info(`mod submit for ${id8} never entered: the mod channel closed after ${secondsSince(kept.at)} s`);
    }
  }

  // Whether a session's mod is polling, held for when it is not yet: a
  // hosted Claude whose mod has posted but has not polled (the first
  // second after it went idle) is waited on up to MOD_CHANNEL_WAIT_MS (M9
  // fix 776); one whose poll was up and went, or whose mod never posted
  // (--safe-mode), answers false at once. The submit and the context ask
  // (M9 fix 1036) both wait here; the log lines are the submit's of fix 776.
  private async modChannelUpFor(sessionId: string): Promise<boolean> {
    const id8 = sessionId.slice(0, 8);
    if (this.opts.modPoll?.isUp(sessionId) === true) return true;
    if (this.modEverUp.has(sessionId) || this.opts.modSeen?.(sessionId) !== true) return false;
    const waitMs = this.opts.modChannelWaitMs ?? MOD_CHANNEL_WAIT_MS;
    this.opts.log.info(`mod channel awaited for ${id8}`);
    const up = await new Promise<boolean>((resolve) => {
      const wake = (u: boolean): void => {
        clearTimeout(timer);
        resolve(u);
      };
      const timer = setTimeout(() => {
        const waits = this.modWaits.get(sessionId);
        const i = waits?.indexOf(wake) ?? -1;
        if (waits !== undefined && i !== -1) waits.splice(i, 1);
        if (waits !== undefined && waits.length === 0) this.modWaits.delete(sessionId);
        resolve(false);
      }, waitMs);
      const waits = this.modWaits.get(sessionId) ?? [];
      waits.push(wake);
      this.modWaits.set(sessionId, waits);
    });
    if (!up) this.opts.log.info(`mod channel not up for ${id8} after ${waitMs} ms: typed`);
    return up;
  }

  // An ask for a Claude session's context breakdown (M9 fix 1036): pushed
  // on its mod channel, which answers with a Context post; mod says whether
  // its mod has posted at all, so a caller tells a Claude typed into a
  // shell (mod, no channel) from one with no mod.
  private async askContext(sessionId: string, detail: 'summary' | 'full'): Promise<Requests['session.context']['res']> {
    const id8 = sessionId.slice(0, 8);
    const mod = this.opts.modSeen?.(sessionId) === true;
    const up = await this.modChannelUpFor(sessionId);
    if (!up || this.opts.modPoll?.push(sessionId, { context: detail }) !== true) {
      this.opts.log.info(`mod context for ${id8}: no channel`);
      return { asked: false, mod };
    }
    this.opts.log.info(`mod context for ${id8}: ${detail}`);
    return { asked: true, mod };
  }

  // No text is logged, as browser.run logs no argument.
  private async submitToMod(req: Requests['session.submit']['req']): Promise<Requests['session.submit']['res']> {
    const id8 = req.sessionId.slice(0, 8);
    if (!(await this.modChannelUpFor(req.sessionId))) return { via: 'typed' };
    // M9 fix 781: the mod posts what its submit answered (ModSubmit on the
    // hook sink, modSubmitAnswered below); a prompt the engine did not
    // enter is the caller's to type.
    this.nextSubmitId += 1;
    const submitId = `${id8}-${this.nextSubmitId}`;
    const ackMs = this.opts.modSubmitAckMs ?? MOD_SUBMIT_ACK_MS;
    // The entry stays past the send's answer (wake null) until the final
    // word or the channel's close, so a prompt queued behind a turn is
    // logged when it enters (M9 fix 995).
    const entry: SubmitWait = { sessionId: req.sessionId, at: Date.now(), wake: null };
    const word = new Promise<SubmitWord | null>((resolve) => {
      const timer = setTimeout(() => {
        entry.wake = null;
        resolve(null);
      }, ackMs);
      entry.wake = (w) => {
        clearTimeout(timer);
        entry.wake = null;
        resolve(w);
      };
    });
    this.submitWaits.set(submitId, entry);
    if (this.opts.modPoll?.push(req.sessionId, { text: req.text, submitId }) !== true) {
      this.submitWaits.delete(submitId);
      return { via: 'typed' };
    }
    this.opts.log.info(`mod submit for ${id8}: ${req.text.length} characters`);
    const got = await word;
    if (got === null) {
      let working = false;
      try {
        working = this.manager.get(req.sessionId).info.state === 'working';
      } catch {
        // Gone meanwhile; the line says taken as entered.
      }
      this.opts.log.info(`mod submit for ${id8}: no word from the mod in ${ackMs} ms, ${working ? 'queued behind the turn' : 'taken as entered'}`);
      // M9 fix 1001: said on the reply, so a caller that read the row idle
      // says the text waits rather than that it went in.
      return working ? { via: 'mod', queued: true } : { via: 'mod' };
    }
    if (got.queued) {
      this.opts.log.info(`mod submit for ${id8}: queued behind the turn, by the mod's word`);
      return { via: 'mod', queued: true };
    }
    this.submitWaits.delete(submitId);
    if (!got.entered) {
      this.opts.log.info(`mod submit for ${id8} not entered (${got.drop ?? 'no reason'}): typed`);
      return { via: 'typed' };
    }
    return { via: 'mod' };
  }

  // The mod's word on one submit (M9 fix 781), from the hook sink's
  // ModSubmit post; a word for another session's submit is ignored. M9
  // fix 995: a queued word answers the send at once and keeps the entry;
  // a final word on a kept entry, its send long answered, is logged and
  // nothing is typed, since the sender has gone.
  modSubmitAnswered(sessionId: string, submitId: string, entered: boolean, drop: string | null, queued = false): void {
    const held = this.submitWaits.get(submitId);
    if (held === undefined || held.sessionId !== sessionId) return;
    if (held.wake !== null) {
      held.wake({ entered, drop, queued });
      return;
    }
    if (queued) return;
    this.submitWaits.delete(submitId);
    const id8 = sessionId.slice(0, 8);
    const s = secondsSince(held.at);
    if (entered) this.opts.log.info(`mod submit for ${id8} entered after ${s} s`);
    else this.opts.log.info(`mod submit for ${id8} not entered after ${s} s (${drop ?? 'no reason'}): nothing typed`);
  }

  // The relay of a browser.run (M9 fix 672), shaped as the file relay:
  // the push to each window on the app topic that said level 63, never
  // to an older one, and the reply held for the first browser.done or
  // the verb's budget and the slack. No argument is logged, since an
  // eval or a fill can carry a secret.
  private requestBrowserRun(req: BrowserRunAsk): Promise<BrowserRunAnswer> {
    const { paneId, verb, args, by, timeoutMs, filter } = req;
    const apps = this.subscribedCount('app');
    if (apps === 0) return Promise.resolve({ apps: 0 });
    const pointed = (verb === 'drag' || verb === 'click' || verb === 'hover') && pagePoint(args[0] ?? '') !== null;
    const selected = verb === 'upload' && !BROWSER_ELEMENT_REF.test(args[0] ?? '');
    const need = verb === 'ask' ? BROWSER_ASK_LEVEL : selected ? BROWSER_UPLOAD_SELECTOR_LEVEL : pointed ? (verb === 'drag' ? BROWSER_POINT_LEVEL : BROWSER_CLICK_POINT_LEVEL) : verb === 'drag' || filter !== undefined ? BROWSER_DRAG_LEVEL : BROWSER_DRIVE_LEVEL;
    const drivers = [...this.clients].filter((c) => c.subscribed('app') && c.appLevel >= need);
    const short = paneId.slice(0, 8);
    if (drivers.length === 0) {
      this.opts.log.info(`browser: no window at level ${need} to drive pane ${short}`);
      return Promise.resolve({ apps, drivers: 0 });
    }
    const runId = ++this.runSeq;
    this.opts.log.info(`browser: ${verb} on pane ${short} for ${by} relayed to the app`);
    for (const client of drivers) client.send({ type: 'browser.requested', runId, paneId, verb, args, by, timeoutMs, ...(filter === undefined ? {} : { filter }) });
    const wait = timeoutMs + (this.opts.browserRunSlackMs ?? BROWSER_RUN_SLACK_MS);
    return new Promise<BrowserRunAnswer>((resolve) => {
      const timer = setTimeout(() => {
        if (!this.runWaits.delete(runId)) return;
        this.opts.log.info(`browser: no answer from the window for ${verb} within ${wait} ms`);
        resolve({ apps, drivers: drivers.length, answered: false });
      }, wait);
      // Every driver got the push, so the run is settled only when the last
      // of them closes (M9 fix 1184).
      this.holdForWindows(
        this.runWaits,
        runId,
        drivers,
        (answer) => {
          clearTimeout(timer);
          resolve({ apps, drivers: drivers.length, answered: true, answer });
        },
        () => {
          clearTimeout(timer);
          this.opts.log.info(`browser: the window closed before it answered ${verb}`);
          resolve({ apps, drivers: drivers.length, answered: false, closed: true });
        },
      );
    });
  }

  // The waits on a window's answer (M9 fix 1184): a browser run held for
  // every driver it went to, a host ask for its one window. A wait is
  // deleted before its answer or gone runs, so the timer that finds it
  // missing does nothing, and a late or unknown id is dropped.
  private holdForWindows<A>(waits: Map<number, WindowWait<A>>, id: number, windows: Iterable<ClientConnection>, answer: (answer: A) => void, gone: () => void): void {
    waits.set(id, { windows: new Set(windows), answer, gone });
  }

  private answerWait<A>(waits: Map<number, WindowWait<A>>, id: number, answer: A): void {
    const wait = waits.get(id);
    if (wait === undefined) return;
    waits.delete(id);
    wait.answer(answer);
  }

  // A window's socket closed (M9 fix 1184): every wait it was part of loses
  // it, and one left with no window is settled at once rather than at its
  // timeout, since nobody is left to answer it.
  private windowClosed(client: ClientConnection): void {
    for (const waits of [this.runWaits, this.relayWaits] as Map<number, WindowWait<unknown>>[]) {
      for (const [id, wait] of [...waits]) {
        if (!wait.windows.delete(client) || wait.windows.size > 0) continue;
        waits.delete(id);
        wait.gone();
      }
    }
  }

  // The relay of a request naming a remote host (M9 fix 1167): the daemon
  // holds no line to a host, the window's main process does, so the ask
  // goes to one window on the app topic at level 83, never two, since two
  // would each start the session, and the reply waits for its host.done.
  private requestHostRelay(host: string, ask: HostAsk): Promise<{ session: SessionInfo } | { sessions: SessionInfo[] } | Record<string, never>> {
    const apps = this.subscribedCount('app');
    // M9 fix 1182: a kill or a remove needs a window that reads them as such.
    const ends = ask.type === 'session.kill' || ask.type === 'session.remove';
    const need = ends ? HOST_END_LEVEL : HOST_RELAY_LEVEL;
    const target = [...this.clients].find((c) => c.isApp && c.subscribed('app') && c.appLevel >= need);
    if (apps === 0) {
      this.opts.log.info(`host: ${ask.type} on ${host} with no window open`);
      return Promise.reject(new SessionError('no-window', 'no window answered; open the Emerald app, which holds the line to every host'));
    }
    if (target === undefined) {
      this.opts.log.info(`host: no window at level ${need} for ${ask.type} on ${host}`);
      return Promise.reject(new SessionError('no-window', `no window answered; the open window is older than level ${need}`));
    }
    const relayId = ++this.relaySeq;
    this.opts.log.info(`host: ${ask.type} on ${host} relayed to the app`);
    target.send({ type: 'host.requested', relayId, host, ask });
    const ms = this.opts.hostRelayWaitMs ?? HOST_RELAY_WAIT_MS;
    // What a reply that never came says the ask may still do on the host,
    // for the timer and a closed window alike. A list started nothing, so it
    // has no tail (M9 fix 1168).
    const tail =
      ask.type === 'session.spawn'
        ? `; the session may still start on ${host}`
        : ask.type === 'session.kill'
          ? `; the session may still end on ${host}`
          : ask.type === 'session.remove'
            ? `; the session may still be forgotten on ${host}`
            : '';
    return new Promise<{ session: SessionInfo } | { sessions: SessionInfo[] } | Record<string, never>>((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!this.relayWaits.delete(relayId)) return;
        this.opts.log.info(`host: no answer from the window for ${ask.type} on ${host} within ${ms} ms`);
        reject(new SessionError('no-answer', `no window answered within ${Math.ceil(ms / 1000)} s${tail}`));
      }, ms);
      this.holdForWindows(
        this.relayWaits,
        relayId,
        [target],
        (answer) => {
          clearTimeout(timer);
          if (answer.error !== undefined) reject(new SessionError('host', answer.error));
          else if (ask.type === 'session.list') {
            if (answer.sessions !== undefined) resolve({ sessions: answer.sessions });
            else reject(new SessionError('host', `the window's answer for ${host} held no sessions`));
          } else if (ends) {
            // M9 fix 1182: a kill or a remove answers done.
            if (answer.done === true) resolve({});
            else reject(new SessionError('host', `the window's answer for ${host} held no done`));
          } else if (answer.session !== undefined) resolve({ session: answer.session });
          else reject(new SessionError('host', `the window's answer for ${host} held no session`));
        },
        // M9 fix 1184: the window quit mid-ask, so nobody will answer.
        () => {
          clearTimeout(timer);
          this.opts.log.info(`host: the window closed before it answered ${ask.type} on ${host}`);
          reject(new SessionError('no-answer', `the window closed before it answered${tail}`));
        },
      );
    });
  }

  private broadcast(topic: Topic, msg: ServerMessage): void {
    for (const client of this.clients) {
      if (client.subscribed(topic)) client.send(msg);
    }
  }

  // A load tick (M9 fix 703): one sessions.load to a window at
  // LOAD_PUSH_LEVEL, each sampled record to an older window as before, and
  // nothing to a CLI, whose wait and prompt read only the state, which a
  // load tick never moves.
  private broadcastLimits(reading: { at: number; limits: UsageLimit[] }): void {
    const push: ServerMessage = { type: 'usage.limits', at: reading.at, limits: reading.limits };
    for (const client of this.clients) {
      if (client.isApp && client.subscribed('app') && client.appLevel >= LIMITS_PUSH_LEVEL) client.send(push);
    }
  }

  private broadcastHosts(hosts: HostRecord[]): void {
    const push: ServerMessage = { type: 'hosts.changed', hosts };
    for (const client of this.clients) {
      if (client.isApp && client.subscribed('sessions') && client.appLevel >= HOSTS_LEVEL) client.send(push);
    }
  }

  private broadcastRow(given: { sessionId: string; at: number; uuid: string; row: ModRow; cut: boolean }): void {
    const push: ServerMessage = { type: 'transcript.row', sessionId: given.sessionId, at: given.at, uuid: given.uuid, row: given.row, ...(given.cut ? { cut: true as const } : {}) };
    for (const client of this.clients) {
      if (client.isApp && client.subscribed('sessions') && client.appLevel >= ROW_PUSH_LEVEL) client.send(push);
    }
  }

  private broadcastLoad(tick: LoadTick): void {
    const push: ServerMessage = { type: 'sessions.load', at: tick.at, samples: tick.samples };
    for (const client of this.clients) {
      if (!client.isApp || !client.subscribed('sessions')) continue;
      if (client.appLevel >= LOAD_PUSH_LEVEL) client.send(push);
      else for (const session of tick.sessions) client.send({ type: 'session.changed', session });
    }
  }
}

// A connection's id, for the log's drop line (M9 fix 497).
let nextClientId = 1;

class ClientConnection {
  readonly id = nextClientId++;
  private readonly socket: net.Socket;
  private readonly manager: SessionManager;
  private readonly layouts: LayoutStore;
  private readonly prompts: PromptsStore;
  private readonly folders: FoldersStore;
  private readonly hosts: HostsStore;
  private readonly opts: PipeServerOptions;
  private readonly decoder = new JsonLinesDecoder();
  private readonly topics = new Set<Topic>();
  // Sessions this client is attached to, with the sink registered on each.
  private readonly attachments = new Map<string, OutputSink>();
  // Sessions this connection holds awake until it closes (M9 fix 1254).
  private readonly holds = new Set<string>();
  // Sessions this client paused because its socket buffer filled up.
  private readonly paused = new Set<string>();
  private closed = false;
  // Set once the connection is dropped for not reading, so it is said once.
  private dropping = false;
  // When a pty.input or pty.resize into a session last warned, by session
  // id ('' when the message named none) (M9 fix 499): typing into a pane
  // whose session the daemon no longer holds was one log line, a sync
  // disk write, per keystroke.
  private readonly warnedAt = new Map<string, number>();
  // Said hello as the app (M9 fix 245); one hello counts, however many.
  isApp = false;
  // The level the app said at hello (M9 fix 582), 0 for an app older
  // than the fix or a CLI.
  appLevel = 0;
  private readonly hooks: ServerHooks;
  // Said hello with the pipe token (M9 fix 612); true from the start on a
  // server with no token.
  private authed: boolean;
  // Refused and closing (M9 fix 612): the rest of what it sent is ignored.
  private refused = false;

  constructor(socket: net.Socket, manager: SessionManager, layouts: LayoutStore, opts: PipeServerOptions, hooks: ServerHooks) {
    this.socket = socket;
    this.manager = manager;
    this.layouts = layouts;
    this.hooks = hooks;
    // The server put one on the options for every connection to share.
    this.prompts = opts.prompts ?? new PromptsStore('', opts.log);
    this.folders = opts.folders ?? new FoldersStore('', opts.log);
    this.hosts = opts.hosts ?? new HostsStore('', opts.log);
    this.opts = opts;
    this.authed = opts.token === undefined;
    socket.on('data', (chunk: Buffer) => this.onData(chunk));
    socket.on('error', (err) => opts.log.warn('client socket error', err));
    socket.once('close', () => this.onClose());
    socket.on('drain', () => this.resumePaused());
  }

  subscribed(topic: Topic): boolean {
    return this.topics.has(topic);
  }

  send(msg: ServerMessage): void {
    if (this.closed) return;
    this.write(encodeJsonLine(msg));
  }

  // Every write to the socket goes through here, replies, pushes and a
  // pty's output alike, so a client that has stopped reading is dropped
  // once its unread passes the mark (M9 fix 497) rather than growing the
  // daemon's heap without bound. onClose detaches and forgets it.
  private write(line: string): void {
    this.socket.write(line);
    const unread = this.socket.writableLength;
    if (this.dropping || unread <= (this.opts.dropUnreadBytes ?? Limits.clientDropBytes)) return;
    this.dropping = true;
    this.opts.log.warn(`dropping client ${this.id}: ${Math.round(unread / 1048576)} MB unread`);
    this.socket.destroy();
  }

  destroy(): void {
    this.socket.destroy();
  }

  onSessionExit(info: SessionInfo): void {
    if (!this.attachments.has(info.id)) return;
    this.send({ type: 'pty.exit', sessionId: info.id, exitCode: info.exitCode ?? -1 });
  }

  // The record is already gone, so there is no PTY to detach from; just
  // forget the attachment so a later detach does not look it up.
  onSessionRemoved(sessionId: string): void {
    this.attachments.delete(sessionId);
    this.paused.delete(sessionId);
  }

  private onData(chunk: Buffer): void {
    let messages: unknown[];
    try {
      messages = this.decoder.push(chunk);
    } catch (err) {
      // Malformed framing means we no longer know where messages begin. Drop the client.
      this.opts.log.warn('dropping client: bad framing', err);
      this.socket.destroy();
      return;
    }
    for (const msg of messages) this.dispatch(msg);
  }

  // A hot-path failure, said at most once a minute per session.
  private warnOnce(msg: object, text: string, err: unknown): void {
    const id = (msg as Record<string, unknown>)['sessionId'];
    const key = typeof id === 'string' ? id : '';
    const now = Date.now();
    const last = this.warnedAt.get(key);
    if (last !== undefined && now - last < 60_000) return;
    this.warnedAt.set(key, now);
    this.opts.log.warn(text, err);
  }

  private dispatch(raw: unknown): void {
    if (!isObject(raw) || typeof raw['type'] !== 'string') {
      this.opts.log.warn('ignoring message without a type', raw);
      return;
    }
    const msg = raw as ClientMessage;
    if (this.refused) return;
    if (!this.gate(msg)) return;

    // Hot path, no reply. Errors are logged rather than reported. A restored
    // session has no PTY, and typing into it is as harmless as typing into
    // an exited one, so that is silently dropped too.
    if (msg.type === 'pty.input') {
      try {
        const sessionId = expectString(msg, 'sessionId');
        const rec = this.manager.get(sessionId);
        // M9 fix 1254: keys into a sleeper, or one still waking, go nowhere
        // and never wake it: a window's terminal answers queries it parses
        // off the kept frame's replay, and a terminal's own answer is not
        // a person's touch. The wake is a request of its own.
        if (rec.info.state === 'asleep' || rec.info.state === 'waking') {
          this.warnOnce(msg, 'input into an asleep or waking session dropped', { sessionId, state: rec.info.state });
          return;
        }
        this.manager.touch(sessionId);
        const pty = rec.pty;
        // Under EMERALD_LOOP_DELAY (M9 fix 226) the time from this write to
        // the session's next byte out is logged too: conpty and the shell's
        // own echo, the one leg of a keystroke's trip the loop delay
        // lines cannot see. The session id is on the line so the bench
        // reads the typed shell's leg alone (M9 fix 238): a keyless input
        // into a pane, the focus report after a layout change, once stood
        // as a 12.7 s echo on a round's row.
        if (pty !== null && pty !== undefined && echoTiming) {
          const t0 = performance.now();
          pty.once('data', () => this.opts.log.info('echo', { ms: Math.round((performance.now() - t0) * 10) / 10, sessionId }));
        }
        pty?.write(expectString(msg, 'data'));
      } catch (err) {
        this.warnOnce(msg, 'pty.input failed', err);
      }
      return;
    }
    if (msg.type === 'pty.resize') {
      try {
        // Through the manager, which keeps the size for a wake (M9 fix 1255).
        this.manager.resize(expectString(msg, 'sessionId'), expectNumber(msg, 'cols'), expectNumber(msg, 'rows'));
      } catch (err) {
        this.warnOnce(msg, 'pty.resize failed', err);
      }
      return;
    }

    if (typeof msg.id !== 'number') {
      this.opts.log.warn('ignoring request without a numeric id', raw);
      return;
    }
    const fail = (err: unknown): Reply => {
      const code = err instanceof RequestError ? err.code : 'internal';
      const message = err instanceof Error ? err.message : String(err);
      if (code === 'internal') this.opts.log.error(`request ${msg.type} failed`, err);
      return { type: 'reply', id: msg.id, ok: false, error: { code, message } };
    };
    let result: Requests[RequestType]['res'] | Promise<Requests[RequestType]['res']>;
    try {
      result = this.handle(msg);
    } catch (err) {
      this.send(fail(err));
      return;
    }
    // Most requests answer at once; pty.screen waits on the emulator, and
    // its reply goes out when it is ready while other messages keep flowing.
    if (result instanceof Promise) {
      result.then((r) => this.send({ type: 'reply', id: msg.id, ok: true, result: r }), (err) => this.send(fail(err)));
      return;
    }
    this.send({ type: 'reply', id: msg.id, ok: true, result });
  }

  // The pipe token (M9 fix 612). Every hello is checked, a second one on an
  // authed connection included; anything else before a good hello is
  // refused. A refusal sends one error reply when the message has an id and
  // then ends the socket, so the reply is flushed before the pipe goes.
  private gate(msg: ClientMessage): boolean {
    const token = this.opts.token;
    if (token === undefined) return true;
    const id = (msg as { id?: unknown }).id;
    const refuse = (code: string, message: string, logLine: string): boolean => {
      this.opts.log.warn(logLine);
      this.refused = true;
      if (typeof id === 'number') this.send({ type: 'reply', id, ok: false, error: { code, message } });
      this.socket.end();
      return false;
    };
    if (msg.type === 'hello') {
      const given = (msg as { token?: unknown }).token;
      if (typeof given !== 'string' || given === '') {
        return refuse('token-required', 'hello without a token: this client predates the pipe token of M9 fix 612; use the emmer and the Emerald window of the same install as this emmerd', 'hello refused: no token');
      }
      const a = Buffer.from(given, 'utf8');
      const b = Buffer.from(token, 'utf8');
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return refuse('bad-token', "hello token does not match this emmerd's (M9 fix 612): the client read another daemon.json, from another home or an older daemon", 'hello refused: wrong token');
      }
      this.authed = true;
      return true;
    }
    if (this.authed) return true;
    return refuse('hello-first', 'say hello with the token from daemon.json first (M9 fix 612)', `dropping client: ${msg.type} before hello`);
  }

  // The registry's variables for a session this pipe starts (M9 fix 996,
  // fix 971 its PATH alone).
  private spawnEnv(): Promise<Record<string, string> | null> {
    return this.opts.spawnEnv?.() ?? Promise.resolve(null);
  }

  private handle(req: Request): Requests[RequestType]['res'] | Promise<Requests[RequestType]['res']> {
    switch (req.type) {
      case 'hello': {
        const version = expectNumber(req, 'protocolVersion');
        if (version !== PROTOCOL_VERSION) {
          throw new SessionError('protocol-mismatch', `daemon speaks protocol ${PROTOCOL_VERSION}, client sent ${version}`);
        }
        if (req.client === 'app') this.appLevel = req.featureLevel === undefined ? 0 : expectNumber(req, 'featureLevel');
        if (req.client === 'app' && !this.isApp) {
          this.isApp = true;
          this.hooks.onAppHello();
        }
        const reply = () => ({
          daemonPid: process.pid,
          daemonStartedAt: this.opts.startedAt ?? Math.round(Date.now() - process.uptime() * 1000),
          home: this.opts.home ?? path.resolve(emeraldHomeOf(process.env)),
          daemonVersion: this.opts.daemonVersion,
          featureLevel: this.opts.featureLevel ?? DAEMON_FEATURE_LEVEL,
          feed: this.opts.feed?.() ?? null,
          shells: this.manager.installedShells(),
          claude: this.manager.claudeInstalled(),
        });
        // An app's hello finds the shells again on the registry (M9 fix
        // 996), waiting at most HELLO_WAIT_MS for the read; a read that
        // lands later still refreshes them for the next spawn and hello.
        // A cli hello answers at once: emmer says hello on every command.
        const spawnEnv = this.opts.spawnEnv;
        if (req.client !== 'app' || spawnEnv === undefined) return reply();
        const manager = this.manager;
        return new Promise((resolve) => {
          const timer = setTimeout(() => resolve(reply()), HELLO_WAIT_MS);
          void spawnEnv().then((layer) => {
            if (layer !== null) manager.refreshShells(layer);
            clearTimeout(timer);
            resolve(reply());
          });
        });
      }
      case 'session.list': {
        if (req.host !== undefined) {
          // M9 fix 1168: a remote host's list, which only the window can fetch.
          const host = expectString(req, 'host');
          if (host.trim() === '') throw new SessionError('bad-request', 'host must name a host');
          return this.hooks.requestHostRelay(host, { type: 'session.list', body: req.removed === undefined ? {} : { removed: expectBoolean(req, 'removed') } });
        }
        return { sessions: this.manager.list({ removed: req.removed === undefined ? false : expectBoolean(req, 'removed') }) };
      }
      case 'session.spawn': {
        const kind = expectString(req, 'kind');
        if (kind !== 'claude' && kind !== 'shell') throw new SessionError('bad-request', `unknown session kind ${kind}`);
        if (req.host !== undefined) {
          // M9 fix 1167: a session on a remote host; only the window holds a line to it, so the request is carried there.
          const host = expectString(req, 'host');
          if (host.trim() === '') throw new SessionError('bad-request', 'host must name a host');
          if (req.shell !== undefined) {
            // The host's own daemon checks the ids its platform runs.
            if (!isShellId(req.shell)) throw new SessionError('bad-request', `unknown shell ${String(req.shell)}; one of ${SHELL_IDS.join(', ')}`);
            if (kind === 'claude') throw new SessionError('bad-request', 'shell is for kind shell, not claude');
          }
          const cwd = expectString(req, 'cwd');
          if (!isHostFolder(cwd)) throw new SessionError('bad-request', `cwd on a host is an absolute path or ~, got ${cwd}`);
          return this.hooks.requestHostRelay(host, {
            type: 'session.spawn',
            body: {
              kind,
              cwd,
              cols: expectNumber(req, 'cols'),
              rows: expectNumber(req, 'rows'),
              ...(req.name !== undefined ? { name: expectName(req) } : {}),
              ...(req.args !== undefined ? { args: expectStringArray(req, 'args') } : {}),
              ...(req.shell !== undefined ? { shell: req.shell } : {}),
            },
          });
        }
        // M9 fix 624: one of the hello's shells, for a plain shell alone.
        if (req.shell !== undefined) {
          // M9 fix 1018: the ids this platform runs, so a Mac takes zsh and
          // refuses pwsh, and Windows reads as before.
          if (!isShellId(req.shell) || !shellIdsFor(process.platform).includes(req.shell)) {
            throw new SessionError('bad-request', `unknown shell ${String(req.shell)}; one of ${shellIdsFor(process.platform).join(', ')}`);
          }
          if (kind === 'claude') throw new SessionError('bad-request', 'shell is for kind shell, not claude');
        }
        const spawnReq: SpawnRequest = {
          kind,
          cwd: expectString(req, 'cwd'),
          cols: expectNumber(req, 'cols'),
          rows: expectNumber(req, 'rows'),
          ...(req.name !== undefined ? { name: expectName(req) } : {}),
          ...(req.args !== undefined ? { args: expectStringArray(req, 'args') } : {}),
          ...(req.shell !== undefined ? { shell: req.shell } : {}),
        };
        // Every check above runs before the read, so a bad request is
        // refused without one (M9 fix 971).
        return this.spawnEnv().then((layer) => ({ session: this.manager.spawn(spawnReq, layer) }));
      }
      case 'session.kill': {
        const sessionId = expectString(req, 'sessionId');
        const remove = req.remove === undefined ? false : expectBoolean(req, 'remove');
        if (req.host !== undefined) {
          // M9 fix 1182: a session on a remote host; only the window holds a line to it.
          const host = expectString(req, 'host');
          if (host.trim() === '') throw new SessionError('bad-request', 'host must name a host');
          return this.hooks.requestHostRelay(host, { type: 'session.kill', body: remove ? { sessionId, remove } : { sessionId } }).then(() => ({}));
        }
        this.manager.kill(sessionId, remove);
        return {};
      }
      case 'session.resume': {
        const sessionId = expectString(req, 'sessionId');
        const cols = expectNumber(req, 'cols');
        const rows = expectNumber(req, 'rows');
        return this.spawnEnv().then((layer) => ({ session: this.manager.resume(sessionId, cols, rows, layer) }));
      }
      case 'session.wake': {
        // M9 fix 1255: any touch's wake; a session not asleep is answered
        // as it is.
        const sessionId = expectString(req, 'sessionId');
        const size = req as Record<string, unknown>;
        const cols = size['cols'] === undefined ? undefined : expectNumber(req, 'cols');
        const rows = size['rows'] === undefined ? undefined : expectNumber(req, 'rows');
        this.manager.touch(sessionId);
        return this.spawnEnv().then((layer) => this.manager.wake(sessionId, cols, rows, layer)).then((session) => ({ session }));
      }
      case 'session.sleep': {
        // M9 fix 1256: the hand form, refused with the gate's words.
        const sessionId = expectString(req, 'sessionId');
        return this.manager.sleep(sessionId).then((session) => ({ session }));
      }
      case 'session.remove': {
        const sessionId = expectString(req, 'sessionId');
        if (req.host !== undefined) {
          // M9 fix 1182: a session on a remote host; only the window holds a line to it.
          const host = expectString(req, 'host');
          if (host.trim() === '') throw new SessionError('bad-request', 'host must name a host');
          return this.hooks.requestHostRelay(host, { type: 'session.remove', body: { sessionId } }).then(() => ({}));
        }
        this.manager.remove(sessionId);
        return {};
      }
      case 'session.rename':
        this.manager.rename(expectString(req, 'sessionId'), expectName(req));
        return {};
      case 'session.set': {
        const fields: { comment?: string | null; phase?: SessionPhase | null; color?: string; scheme?: string | null; keepWhole?: boolean; muted?: boolean } = {};
        if (req.comment !== undefined) fields.comment = req.comment === null ? null : expectComment(req);
        if (req.color !== undefined) {
          // The shape the store keeps, so a stored colour and a set one agree.
          if (!isSessionColor(req.color)) throw new SessionError('bad-request', 'color must be a lower-case hex colour, #rrggbb');
          fields.color = req.color;
        }
        if (req.scheme !== undefined) {
          // A name, trimmed; the daemon keeps no list of schemes (the
          // renderer reads them off the box), so it checks the shape alone.
          const scheme = req.scheme === null ? '' : expectScheme(req);
          fields.scheme = scheme === '' ? null : scheme;
        }
        if (req.phase !== undefined) {
          if (req.phase !== null && !isSessionPhase(req.phase)) {
            throw new SessionError('bad-request', `phase must be one of ${SESSION_PHASES.join(', ')}`);
          }
          fields.phase = req.phase;
        }
        // The keep-whole mark (M9 fix 773).
        if (req.keepWhole !== undefined) {
          if (typeof req.keepWhole !== 'boolean') throw new SessionError('bad-request', 'keepWhole must be true or false');
          fields.keepWhole = req.keepWhole;
        }
        // The mute (M9 fix 1232).
        if (req.muted !== undefined) {
          if (typeof req.muted !== 'boolean') throw new SessionError('bad-request', 'muted must be true or false');
          fields.muted = req.muted;
        }
        this.manager.set(expectString(req, 'sessionId'), fields);
        return {};
      }
      case 'session.ack': {
        const sessionId = expectString(req, 'sessionId');
        this.manager.ack(sessionId);
        this.manager.touch(sessionId);
        return {};
      }
      case 'session.hold': {
        // M9 fix 1254: the session does not sleep while this connection
        // stays open (emmer wait, emmer prompt).
        const sessionId = expectString(req, 'sessionId');
        this.manager.get(sessionId);
        this.holds.add(sessionId);
        this.manager.touch(sessionId);
        return {};
      }
      case 'session.read': {
        const rec = this.manager.get(expectString(req, 'sessionId'));
        // Restored from sessions.json: no PTY, no scrollback, and a cursor
        // of 0 so a reader that starts here sees everything after a resume.
        if (rec.pty === null) return { data: '', next: 0, lastOutputAt: null };
        const read = req.since === undefined ? rec.pty.readSince(0) : rec.pty.readSince(expectNumber(req, 'since'));
        let data = read.data;
        if (req.maxBytes !== undefined) {
          const max = expectNumber(req, 'maxBytes');
          if (data.length > max) data = data.subarray(data.length - max);
        }
        return {
          data: data.toString('base64'),
          next: read.next,
          ...(read.oldest !== undefined && req.since !== undefined ? { oldest: read.oldest } : {}),
          lastOutputAt: rec.pty.lastOutputAt,
        };
      }
      case 'pty.screen': {
        const rec = this.manager.get(expectString(req, 'sessionId'));
        if (rec.pty === null) {
          // The frame kept at the exit or the stop (M9 fix 159), when there is one.
          if (rec.kept != null) return { rows: [...rec.kept.rows], cursor: { ...rec.kept.cursor }, seq: 0, kept: true };
          return { rows: [], cursor: { x: 0, y: 0 }, seq: 0 };
        }
        return rec.pty.screen();
      }
      case 'presence.away':
        this.hooks.onPresence('away');
        return {};
      case 'presence.back':
        this.hooks.onPresence('back');
        return {};
      case 'usage.capped':
        this.hooks.onUsage({ kind: 'capped', window: expectString(req, 'window'), resetsAt: expectNumber(req, 'resetsAt') });
        return {};
      case 'usage.freed':
        this.hooks.onUsage({ kind: 'freed', window: expectString(req, 'window') });
        return {};
      case 'awake.set': {
        const { mode, holder } = req as { mode?: unknown; holder?: { exe?: unknown; args?: unknown } | null };
        if (mode !== 'off' && mode !== 'working' && mode !== 'always') throw new SessionError('bad-request', 'mode must be off, working or always');
        const args = holder?.args;
        if (typeof holder?.exe !== 'string' || !Array.isArray(args) || !args.every((a): a is string => typeof a === 'string')) throw new SessionError('bad-request', 'holder must be { exe, args }, a string and strings');
        this.opts.keepAwake?.set(this, mode, { exe: holder.exe, args });
        return {};
      }
      case 'update.report': {
        const state = (req as { state?: unknown }).state;
        if (!isUpdateState(state)) throw new SessionError('bad-request', 'state must be an updater state');
        this.hooks.onUpdateReport(state);
        return {};
      }
      case 'update.state':
        return { state: this.hooks.updateState(), apps: this.hooks.appTopicCount() };
      case 'update.act':
        return { apps: this.hooks.requestUpdate() };
      case 'file.open': {
        const ask: FileOpenAsk = { path: expectString(req, 'path'), pane: expectBoolean(req, 'pane') };
        if (req.scheme !== undefined) {
          // The shape session.set takes (M9 fix 244): a name, trimmed, or
          // null; the window keeps the list.
          const scheme = req.scheme === null ? '' : expectScheme(req);
          ask.scheme = scheme === '' ? null : scheme;
        }
        // A session id (M9 fix 376); the window finds the pane, so the
        // daemon checks the shape alone.
        if (req.beside !== undefined) ask.beside = expectString(req, 'beside');
        // M9 fix 659: a page for the browser pane, held as browserUrl
        // writes it, so the window's layout validator takes it as sent.
        if (req.url !== undefined && expectBoolean(req, 'url')) {
          if (browserUrl(ask.path) !== ask.path) throw new SessionError('bad-request', 'url needs an http or https URL in path');
          if (ask.scheme !== undefined) throw new SessionError('bad-request', 'a url takes no scheme');
          ask.url = true;
        }
        // M9 fix 936: a page from the disk, the window picking its root;
        // an emerald-file: URL is refused by the url check above, since
        // only the window mints a root id.
        if (req.browser !== undefined && expectBoolean(req, 'browser')) {
          if (ask.url === true) throw new SessionError('bad-request', 'browser and url together');
          if (!path.isAbsolute(ask.path) || !/\.html?$/i.test(ask.path)) throw new SessionError('bad-request', 'browser needs an absolute .html or .htm path');
          if (ask.scheme !== undefined) throw new SessionError('bad-request', 'a browser page takes no scheme');
          ask.browser = true;
        }
        // M9 fix 988: the session that asked, kept on the browser view as
        // its openedBy; only beside a url or a page from the disk.
        if (req.opener !== undefined) {
          const opener = expectString(req, 'opener');
          if (!BROWSER_OPENER.test(opener)) throw new SessionError('bad-request', 'opener must be a session id');
          if (ask.url !== true && ask.browser !== true) throw new SessionError('bad-request', 'opener is for a url or a browser page');
          ask.opener = opener;
        }
        return this.hooks.requestFileOpen(ask);
      }
      case 'file.open.done': {
        const answer: Omit<FileOpenAnswer, 'apps'> = {};
        if (req.known !== undefined) answer.known = expectBoolean(req, 'known');
        if (req.besideFound !== undefined) answer.besideFound = expectBoolean(req, 'besideFound');
        // Which of the session's panes the window picked (M9 fix 404);
        // the daemon checks the shape alone, as it does for beside.
        if (req.besidePane !== undefined) answer.besidePane = expectString(req, 'besidePane');
        if (req.besideTab !== undefined) answer.besideTab = expectString(req, 'besideTab');
        this.hooks.fileOpenDone(expectNumber(req, 'openId'), answer);
        return {};
      }
      case 'browser.run': {
        // M9 fix 672: the daemon checks the shape; the window finds the
        // pane's page and runs the verb.
        const paneId = expectString(req, 'paneId');
        const verb = (req as Record<string, unknown>)['verb'];
        if (typeof verb !== 'string' || !(BROWSER_VERBS as readonly string[]).includes(verb)) {
          throw new SessionError('bad-request', `verb must be one of ${BROWSER_VERBS.join(', ')}`);
        }
        const args = (req as Record<string, unknown>)['args'];
        if (!Array.isArray(args) || args.length > 2 || !args.every((a) => typeof a === 'string' && a.length <= BROWSER_ARG_CHARS)) {
          throw new SessionError('bad-request', `args must be at most two strings of ${BROWSER_ARG_CHARS} characters or fewer`);
        }
        const by = (req as Record<string, unknown>)['by'];
        if (typeof by !== 'string' || by.length > 100) throw new SessionError('bad-request', 'by must be a name of 100 characters or fewer');
        const timeoutMs = (req as Record<string, unknown>)['timeoutMs'];
        if (typeof timeoutMs !== 'number' || !Number.isInteger(timeoutMs) || timeoutMs < BROWSER_TIMEOUT_MIN_MS || timeoutMs > BROWSER_TIMEOUT_MAX_MS) {
          throw new SessionError('bad-request', `timeoutMs must be a whole number from ${BROWSER_TIMEOUT_MIN_MS} to ${BROWSER_TIMEOUT_MAX_MS}`);
        }
        // M9 fix 875: a snapshot's filter, relayed only when it holds a field.
        const rawFilter = (req as Record<string, unknown>)['filter'];
        const filter: BrowserFilter = {};
        if (rawFilter !== undefined) {
          if (typeof rawFilter !== 'object' || rawFilter === null || Array.isArray(rawFilter) || !Object.keys(rawFilter).every((k) => k === 'name' || k === 'within')) {
            throw new SessionError('bad-request', 'filter must be { name?, within? }');
          }
          if (verb !== 'snapshot') throw new SessionError('bad-request', 'filter is for snapshot');
          const { name, within } = rawFilter as Record<string, unknown>;
          if (name !== undefined) {
            if (typeof name !== 'string' || name.length < 1 || name.length > BROWSER_FILTER_CHARS) throw new SessionError('bad-request', `filter.name must be a text of 1 to ${BROWSER_FILTER_CHARS} characters`);
            filter.name = name;
          }
          if (within !== undefined) {
            if (typeof within !== 'string' || !BROWSER_FILTER_REF.test(within)) throw new SessionError('bad-request', 'filter.within must be a ref such as @r1 or @e3');
            filter.within = within;
          }
        }
        const filtered = filter.name !== undefined || filter.within !== undefined;
        return this.hooks.requestBrowserRun({ paneId, verb: verb as BrowserVerb, args: args as string[], by, timeoutMs, ...(filtered ? { filter } : {}) });
      }
      case 'browser.done': {
        const runId = expectNumber(req, 'runId');
        const answer = (req as Record<string, unknown>)['answer'];
        if (!isBrowserAnswer(answer)) throw new SessionError('bad-request', 'answer must be { ok, text } with a reason when not ok');
        this.hooks.browserRunDone(runId, answer);
        return {};
      }
      case 'host.done': {
        // M9 fix 1167: the window's answer to a host.requested; the shape
        // of a session is checked alone, as for file.open.done.
        const relayId = expectNumber(req, 'relayId');
        const raw = req as Record<string, unknown>;
        const answer: HostRelayAnswer = {};
        if (raw['error'] !== undefined) answer.error = expectString(req, 'error');
        if (raw['session'] !== undefined) {
          const session = raw['session'];
          if (typeof session !== 'object' || session === null) throw new SessionError('bad-request', 'session must be a session');
          answer.session = session as SessionInfo;
        }
        // M9 fix 1168: a host's list.
        if (raw['sessions'] !== undefined) {
          if (!Array.isArray(raw['sessions'])) throw new SessionError('bad-request', 'sessions must be a list');
          answer.sessions = raw['sessions'] as SessionInfo[];
        }
        // M9 fix 1182: a kill's or a remove's answer.
        if (raw['done'] !== undefined) {
          if (raw['done'] !== true) throw new SessionError('bad-request', 'done must be true');
          answer.done = true;
        }
        const given = [answer.error, answer.session, answer.sessions, answer.done].filter((x) => x !== undefined).length;
        if (given !== 1) throw new SessionError('bad-request', 'host.done takes one of session, sessions, done or error');
        this.hooks.hostRelayDone(relayId, answer);
        return {};
      }
      case 'session.submit': {
        const sessionId = expectString(req, 'sessionId');
        const text = expectString(req, 'text');
        const state = this.manager.get(sessionId).info.state;
        // M9 fix 1254: a prompt to a sleeper wakes it first (sendNow and
        // emmer prompt do), so one sent straight here is refused.
        if (state === 'asleep' || state === 'waking') throw new SessionError('bad-request', `session ${sessionId} is ${state}; wake it first`);
        this.manager.touch(sessionId);
        return this.hooks.submitToMod({ sessionId, text });
      }
      case 'session.context': {
        // M9 fix 1036: the ask goes to the session's mod channel; the
        // breakdown comes back later as a session.changed.
        const sessionId = expectString(req, 'sessionId');
        this.manager.get(sessionId);
        const detail = req.detail;
        if (detail !== 'summary' && detail !== 'full') throw new SessionError('bad-request', 'detail must be summary or full');
        return this.hooks.askContext(sessionId, detail);
      }
      case 'hooks.test': {
        // Checked before the lookup, so a server with no sink still refuses a bad id.
        const testId = expectString(req, 'testId');
        return { arrived: this.opts.hookTestArrived?.(testId) ?? false };
      }
      case 'daemon.stop':
        return this.manager.keepScreens().then((kept) => {
          // The reply first, then the exit: the caller waits on the pipe
          // closing and would otherwise read the drop as a failure.
          if (this.opts.onStop !== undefined) setTimeout(this.opts.onStop, 50);
          return { kept };
        });
      case 'pty.attach': {
        const sessionId = expectString(req, 'sessionId');
        this.attach(sessionId);
        this.manager.touch(sessionId);
        return {};
      }
      case 'pty.detach':
        this.detach(expectString(req, 'sessionId'));
        return {};
      case 'subscribe': {
        for (const topic of expectStringArray(req, 'topics')) {
          if (topic !== 'sessions' && topic !== 'layout' && topic !== 'activity' && topic !== 'rate' && topic !== 'app') throw new SessionError('bad-request', `unknown topic ${topic}`);
          this.topics.add(topic);
        }
        return {};
      }
      case 'layout.get':
        return { layout: this.layouts.get() };
      case 'layout.set':
        return { layout: this.layouts.set(req.layout) };
      case 'window.open':
        return this.layouts.openWindow(req.tabId === undefined || req.tabId === null ? null : expectString(req, 'tabId'));
      case 'window.close':
        return { layout: this.layouts.closeWindow(expectString(req, 'windowId')) };
      case 'window.front':
        return { layout: this.layouts.setFront(expectString(req, 'windowId')) };
      case 'prompts.list':
        return { prompts: this.prompts.list() };
      case 'prompts.set':
        this.prompts.set(expectString(req, 'name'), req.text === null ? null : expectString(req, 'text'));
        return {};
      case 'folders.list':
        return { folders: this.folders.list() };
      case 'folders.set':
        this.folders.set(expectString(req, 'folder'), req.label === null ? null : expectString(req, 'label'));
        return {};
      // M9 fix 1191: a folder's former folders; no push, since the tab asks once a minute.
      case 'former.list':
        return { former: this.opts.former?.list() ?? [] };
      case 'former.set': {
        if (typeof req.on !== 'boolean') throw new SessionError('bad-request', 'on must be true or false');
        const store = this.opts.former;
        if (store === undefined) throw new SessionError('bad-request', 'this daemon keeps no former folders');
        return { changed: store.set(expectString(req, 'folder'), expectString(req, 'former'), req.on) };
      }
      case 'hosts.list':
        return { hosts: this.hosts.list() };
      case 'hosts.set':
        this.hosts.set(req.host);
        return {};
      case 'hosts.remove':
        this.hosts.remove(expectString(req, 'name'));
        return {};
      case 'conflicts.get':
        return this.opts.conflicts?.current() ?? { conflicts: [], base: {} };
      case 'activity.spans': {
        const from = expectNumber(req, 'from');
        const to = expectNumber(req, 'to');
        if (to < from) throw new SessionError('bad-request', 'to must not be before from');
        const activity = this.opts.activity;
        // M9 fix 217: only the request points opened since the caller's
        // last ask, and each track's open one; absent means every point.
        const since = (req as { requestsSince?: unknown }).requestsSince;
        const requestsSince = typeof since === 'number' && Number.isFinite(since) ? since : null;
        if (activity === undefined) return { sessions: [], capped: [], historyFrom: null };
        // The log loads in the background since M9 fix 517, so the answer
        // waits for it, and its clock is read once it is in.
        return activity.loaded.then(() => {
          const now = Date.now();
          // The capped bands (M9 fix 285) ride beside the rows.
          return { sessions: activity.spans(from, to, now, this.manager.list({ removed: true }), requestsSince, this.opts.unhosted?.list() ?? []), capped: activity.cappedSpans(from, to, now), historyFrom: activity.historyFrom };
        });
      }
      case 'activity.totals': {
        // M9 fix 836: one folder's whole-history totals, folded here so
        // the Statistics tab never ships every request point of a life.
        const folder = expectString(req, 'folder');
        if (folder === '') throw new SessionError('bad-request', 'folder must not be empty');
        const from = 'from' in req && req.from !== undefined ? expectNumber(req, 'from') : null;
        const to = 'to' in req && req.to !== undefined ? expectNumber(req, 'to') : null;
        if (from !== null && to !== null && to < from) throw new SessionError('bad-request', 'to must not be before from');
        const activity = this.opts.activity;
        if (activity === undefined) {
          const now = Date.now();
          return activityTotals([], folder, from ?? now, to ?? now, null);
        }
        return activity.loaded.then(() => activity.totals(folder, from, to, Date.now(), this.manager.list({ removed: true }), this.opts.unhosted?.list() ?? [], this.opts.former?.of(folder) ?? []));
      }
      // M9 fix 1094: asked by the empty pane on a pick, so the hello stays inside its 500 ms.
      case 'claude.auth':
        return this.spawnEnv().then((registry) => this.manager.claudeAuth(registry)).then((auth) => ({ auth }));
      default:
        throw new SessionError('bad-request', `unknown request type ${(req as { type: string }).type}`);
    }
  }

  private attach(sessionId: string): void {
    const rec = this.manager.get(sessionId);
    // Attaching twice means "start over with a fresh replay". The Electron
    // main process keeps one pipe connection across renderer reloads, and a
    // reloaded renderer needs the scrollback again.
    if (this.attachments.has(sessionId)) this.detach(sessionId);
    const pty = rec.pty;
    if (pty === null) {
      // Restored from sessions.json: the scrollback died with the previous
      // daemon. The frame kept at its exit or the stop (M9 fix 159) goes in
      // the replay slot when there is one, so the pane shows what the
      // session was doing; else say so, so the pane is not silently blank.
      // The exit is reported only if the previous daemon recorded one.
      const replay = rec.kept == null ? SCROLLBACK_LOST_NOTE : keptReplay(rec.kept);
      this.send({ type: 'pty.output', sessionId, data: Buffer.from(replay).toString('base64'), replay: true });
      if (rec.info.exitCode !== null) this.send({ type: 'pty.exit', sessionId, exitCode: rec.info.exitCode });
      return;
    }
    const sink: OutputSink = (chunk, replay) => {
      if (this.closed) return;
      const msg: ServerMessage = replay
        ? { type: 'pty.output', sessionId, data: chunk.toString('base64'), replay: true }
        : { type: 'pty.output', sessionId, data: chunk.toString('base64') };
      this.write(encodeJsonLine(msg));
      if (this.dropping) return;
      // A renderer that cannot keep up must slow the PTY down rather than grow
      // our memory without bound. Resumed on 'drain'.
      if (this.socket.writableLength > Limits.backpressureHighWaterBytes && !this.paused.has(sessionId)) {
        this.paused.add(sessionId);
        pty.pause();
      }
    };
    this.attachments.set(sessionId, sink);
    // The replay push goes out inside attach(), before the reply to pty.attach.
    pty.attach(sink);
    // A session that already exited still replays, and the client should learn it is dead.
    if (pty.exited) {
      this.send({ type: 'pty.exit', sessionId, exitCode: pty.exitCode ?? -1 });
    }
  }

  private detach(sessionId: string): void {
    const sink = this.attachments.get(sessionId);
    if (sink === undefined) return;
    this.attachments.delete(sessionId);
    this.manager.get(sessionId).pty?.detach(sink);
    this.resumeOne(sessionId);
  }

  private resumePaused(): void {
    for (const sessionId of [...this.paused]) this.resumeOne(sessionId);
  }

  private resumeOne(sessionId: string): void {
    if (!this.paused.delete(sessionId)) return;
    try {
      this.manager.get(sessionId).pty?.resume();
    } catch {
      // Session is gone; nothing to resume.
    }
  }

  // The sessions this connection holds awake (M9 fix 1254, session.hold).
  heldIds(): ReadonlySet<string> {
    return this.holds;
  }

  // The sessions this connection shows when it keeps no layout of its own
  // (M9 fix 1254): a remote host's daemon has no app layout, so a session a
  // window's host client attached counts as shown. Empty for a connection
  // that subscribed to the layout topic, whose panes the layout says.
  shownOutsideLayout(): Iterable<string> {
    return this.topics.has('layout') ? [] : this.attachments.keys();
  }

  private onClose(): void {
    this.closed = true;
    this.holds.clear();
    for (const sessionId of [...this.attachments.keys()]) {
      try {
        this.detach(sessionId);
      } catch {
        // Session may already be gone.
      }
    }
    this.resumePaused();
  }
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function expectString(obj: object, key: string): string {
  const v = (obj as Record<string, unknown>)[key];
  if (typeof v !== 'string') throw new SessionError('bad-request', `${key} must be a string`);
  return v;
}

// Length bounds on the free text a client sets (M9 fix 511), checked
// before the manager's lookup. A name is one line, measured trimmed as
// the manager keeps it; a scheme is trimmed here and handed on so.
function expectName(req: object): string {
  const name = expectString(req, 'name');
  if (/[\r\n]/.test(name) || name.trim().length > Limits.nameMaxChars) throw new SessionError('bad-request', `name must be one line of at most ${Limits.nameMaxChars} characters`);
  return name;
}

function expectComment(req: object): string {
  const comment = expectString(req, 'comment');
  if (comment.trim().length > Limits.commentMaxChars) throw new SessionError('bad-request', `comment must be at most ${Limits.commentMaxChars} characters`);
  return comment;
}

function expectScheme(req: object): string {
  const scheme = expectString(req, 'scheme').trim();
  if (scheme.length > Limits.schemeMaxChars) throw new SessionError('bad-request', `scheme must be at most ${Limits.schemeMaxChars} characters`);
  return scheme;
}

function expectNumber(obj: object, key: string): number {
  const v = (obj as Record<string, unknown>)[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new SessionError('bad-request', `${key} must be a number`);
  return v;
}

function expectBoolean(obj: object, key: string): boolean {
  const v = (obj as Record<string, unknown>)[key];
  if (typeof v !== 'boolean') throw new SessionError('bad-request', `${key} must be a boolean`);
  return v;
}

function expectStringArray(obj: object, key: string): string[] {
  const v = (obj as Record<string, unknown>)[key];
  if (!Array.isArray(v) || !v.every((x) => typeof x === 'string')) {
    throw new SessionError('bad-request', `${key} must be an array of strings`);
  }
  return v as string[];
}
