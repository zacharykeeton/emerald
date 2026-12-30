import { app, BrowserWindow, ClipboardItem, Menu, clipboard, dialog, ipcMain, nativeImage, nativeTheme, powerMonitor, powerSaveBlocker, protocol, screen, session, shell, webContents } from 'electron';
import type { WebContents } from 'electron';
import { BROWSER_PARTITION, FIRST_WINDOW_ID, frontWindow, HOSTS_LEVEL, hostNameOf, isLocalPageUrl, LOCAL_PAGE_SCHEME, mailtoHandedOver, mergeRemoteHosts, paneShowingIn, sshConfigHosts, windowHolding, windowsOf } from '@emerald/shared';
import type { HostRecord, RemoteHost, SessionInfo } from '@emerald/shared';
import { HostClient } from './host-client.ts';
import { HostForwards, isForwardTarget } from './host-forward.ts';
import { cancelSetup, pruneOldKits, restartsUnasked, setupHost, setupRunning, spawnRunner } from './host-setup.ts';
import type { ConnectRefusal } from './host-setup.ts';
import { assembleKit, kitRoot, kitSources, stageEntries, stageId } from './remote-kit.ts';
import type { KitArch, KitOs } from './remote-kit.ts';
import { Readable } from 'node:stream';
import { answerLocalPage, LOCAL_PAGE_HEADERS, localRequestAllowed, localRootIn } from './local-page.ts';
import type { Layout } from '@emerald/shared';
import { PtyBroker } from './pty-broker.ts';
import { WindowSets, backgroundSpot, cascadeBounds, newWindowAnswer, planWindows } from './window-plan.ts';
import { attachRefusal, chromeUserAgent, forceGuestPreferences, guestNavigationAllowed, signInBounds, signInPopup } from './browser-guard.ts';
import { GuestKeys } from './guest-keys.ts';
import type { GuestChord, GuestVerdict } from './guest-keys.ts';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ClientMessage, RequestType, Requests, ServerMessage, UsageEdge } from '@emerald/shared';
import type { AttentionRequest, ChimeMode, DaemonCrash, FileStamp, GitChangesOptions, HooksInstallResult, HooksStatus, HooksTestResult, MoveMode, NotifyRequest, RendererPush, SearchMode, TailMark, TextFormat, UsageAsk, UsageWindow, UserConfig, WhatsNewRead } from '../preload/api.ts';
import { runCliJson } from './cli.ts';
import { HooksInstallGate, HooksWatch, isHookTestOutcome, parseHooksStatus } from './hooks-watch.ts';
import { FolderWatchers, LIST_CAP, listFolder, openExternal, openFolder, openPath, readFile, readTail, revealPath, statPath } from './files.ts';
import { realPath } from './real-path.ts';
import { SearchRuns, searchContents, searchNames } from './search-files.ts';
import { CopyRuns, copyPaceMs, createFile, makeFolder, heldTrash, moveEntries, renameEntry, trashEntry, writeFileText } from './file-write.ts';
import { folderIcon, folderIconForget } from './folder-icon.ts';
import { GitLogWatcher, gitChanges, gitGraph, gitInit, gitLog, gitProjectCounts, gitReview, gitRevert, gitShow, gitStatus } from './git-status.ts';
import type { Runner } from './node-runner.ts';
import { createNotifier } from './notify.ts';
import type { NotifyOutcome } from './notify.ts';
import { rendererLogLine } from './renderer-log.ts';
import { awayAfterMs, IDLE_POLL_MS, PresenceTracker } from './presence.ts';
import { createAppTaskbar } from './taskbar.ts';
import { wireWindowDrag } from './window-drag.ts';
import { fileDragOut } from './file-drag-out.ts';
import { encodeRequestError } from './request-error.ts';
import { createUseRecord } from './use-record.ts';
import { holderCommand, wireKeepAwake } from './keep-awake.ts';
import { applySkin, applyTheme, chromeOf, currentSkin, initSkin, TITLE_BAR_HEIGHT } from './skin.ts';
import { applyThemePick, attachNativeTheme, currentTheme, fileNativeTheme, initTheme, themeUpdated } from './theme.ts';
import type { ThemeState } from './theme.ts';
import { menuHead, titleBarOptions } from './mac-window.ts';
import { askPathLink } from './path-link.ts';

// os.userInfo() throws for a uid with no passwd entry.
function userShellOrNull(): string | null {
  try {
    return os.userInfo().shell;
  } catch {
    return null;
  }
}
import { PipeClient } from './pipe-client.ts';
import { listSchemes, windowsTerminalSettingsFiles } from './schemes.ts';
import { HistoryWatcher, readAgentsRunning, readTranscriptCost, readTurns, readUsage, repoRoot, scanHistory, searchConversations } from './history.ts';
import { readContextHistory } from './context-history.ts';
import { claudeHome } from './claude-home.ts';
import { readSkills } from './skills.ts';
import { overridePlaces, readSkillOverrides, undoSkillOverrides, writeSkillOverrides } from './skill-overrides.ts';
import type { SkillOverrideEdit } from '../preload/api.ts';
import { savePastedPng } from './paste-file.ts';
import { startLoopDelayLog } from './loop-delay.ts';
import { rotateLogAtStart } from './log-rotate.ts';
import { setGitRunnerLog } from './git-runner.ts';
import { fetchUsage } from './usage.ts';
import { CANVAS_COPY_IMAGE, declaredImageSize, imageMime } from './copy-image-read.ts';
import { READ_CAP, readCapped } from './read-cap.ts';
import { cappedEdges, cappedNow, usageByKey } from './usage-edges.ts';
import { autoUpdater } from 'electron-updater';
import { createUpdater, releasePageUrl, updateFeedSpec } from './updater.ts';
import { installLastResort } from './last-resort.ts';
import { postGapPoster, postInstallPoster } from './install-poster.ts';
import { gapNotice, gapState, readMarker, resumesStopped, writeMarker } from './install-gap.ts';
import type { InstallMarker } from './install-gap.ts';
import { wireUpdateRelay } from './update-relay.ts';
import { openExtraOf, reloadHolding, wireFileOpenRelay } from './file-open-relay.ts';
import type { OpenRequest } from './file-open-relay.ts';
import { launchArgument, launchLabel } from './launch-argument.ts';
import type { LaunchKind } from './launch-argument.ts';
import { wireBrowserDriver } from './browser-driver.ts';
import { wireCliHostRelay } from './cli-host-relay.ts';
import { wireDesignMode } from './design-wire.ts';
import { SWEEP_HELD_LINE, sweepGiveUpLine, sweepHeld, sweepLine, sweepPending, updaterCacheDir } from './updater-cache.ts';
import { pruneShots } from './shot-prune.ts';
import { inspectPort } from './inspect.ts';
import { pipePathOf, emeraldHomeOf } from '@emerald/shared/pipe-name';
import type { UpdateState } from '../renderer/src/update-model.ts';
import { USAGE_FLOOR_MS } from '../renderer/src/usage-model.ts';
import { WINDOWS_LEVEL } from '../renderer/src/daemon-model.ts';
import type { DaemonInfo } from './pipe-client.ts';
import { claudeConfigDir } from '@emerald/shared/claude-home';
import { claudeThemePaths, readClaudeTheme } from './claude-theme.ts';
import type { ClaudeThemeRead } from '../preload/api.ts';
import { guestMenuOf, guestMenuSteps, windowSpellOf } from './guest-menu.ts';
import type { GuestMenu, GuestMenuAct } from '../preload/api.ts';

// Where emmerd's main.js lives. In development this file is bundled to
// packages/app/out/main/index.js, so the daemon's build sits three levels up
// (app.getAppPath() is not used because it points at the script directory
// when Electron is launched by file path). Installed, scripts/stage.mjs put
// the daemon under Electron's resources directory next to app.asar.
// EMERALD_DAEMON_MAIN overrides both, the same as for the CLI.
function resolveDaemonMain(): string {
  const override = process.env['EMERALD_DAEMON_MAIN'];
  if (override !== undefined) return override;
  if (app.isPackaged) return path.join(process.resourcesPath, 'daemon', 'dist', 'main.js');
  return path.resolve(__dirname, '..', '..', '..', 'daemon', 'dist', 'main.js');
}

// The CLI sits next to the daemon in both layouts.
function resolveCliMain(): string {
  const override = process.env['EMERALD_CLI_MAIN'];
  if (override !== undefined) return override;
  if (app.isPackaged) return path.join(process.resourcesPath, 'cli', 'dist', 'main.js');
  return path.resolve(__dirname, '..', '..', '..', 'cli', 'dist', 'main.js');
}

// The shipped colour schemes (M9 fix 225) sit beside the daemon and the
// CLI in the installed tree (scripts/stage.mjs copies the folder), and in
// a checkout under packages/app/resources.
function resolveSchemesDir(): string {
  if (app.isPackaged) return path.join(process.resourcesPath, 'schemes');
  return path.resolve(__dirname, '..', '..', 'resources', 'schemes');
}

// The release notes the What's New tab shows (M9 fix 227). Installed,
// scripts/stage.mjs put the file under resources/ next to the daemon; in
// development it is the checkout's docs/WHATS-NEW.md, four levels up
// from packages/app/out/main.
function resolveWhatsNew(): string {
  if (app.isPackaged) return path.join(process.resourcesPath, 'WHATS-NEW.md');
  return path.resolve(__dirname, '..', '..', '..', '..', 'docs', 'WHATS-NEW.md');
}

// The app's own version (M9 fix 234, the app menu's What's new hint;
// M9 fix 239's scheme, 0.1.<first fix id of the batch it came from>):
// app.getVersion() reads the packaged build's package.json, but in
// development Electron is launched by file path and answers its own
// version (44.3.0), so the checkout's packages/app/package.json is read
// instead, two levels up from packages/app/out/main.
function appVersion(): string {
  if (app.isPackaged) return app.getVersion();
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', '..', 'package.json'), 'utf8')) as { version?: string };
    if (typeof pkg.version === 'string') return pkg.version;
  } catch {
    // Fall through to Electron's answer.
  }
  return app.getVersion();
}

// The main process's log goes to stdout, which the verify scripts read,
// and since M9 fix 99 to <EMERALD_HOME>/logs/main.log beside the daemon's
// emmerd.log, since the installed exe's stdout goes nowhere and the one
// line that said why the usage strip was unavailable was lost with it.
// Appended per line, moved aside to main.1.log past 8 MB at a start (M9
// fix 559), and a write that fails never takes the app down. The rotation
// runs before the first line, so the whole start lands in the new file.
const mainLogPath = path.join(emeraldHomeOf(process.env), 'logs', 'main.log');
const mainLogRotated = rotateLogAtStart(mainLogPath);
let mainLogDir = false;
const log = (msg: string) => {
  console.log(`[emerald] ${msg}`);
  try {
    if (!mainLogDir) {
      fs.mkdirSync(path.dirname(mainLogPath), { recursive: true });
      mainLogDir = true;
    }
    fs.appendFileSync(mainLogPath, `${new Date().toISOString()} ${msg}\n`);
  } catch {
    // A read-only home or a full disk; stdout still has the line.
  }
};
if (mainLogRotated !== null) log(`main.log rotated, ${mainLogRotated} bytes moved to main.1.log`);
// An uncaught throw from here on is logged and the window carries on, with
// a corner note naming the log (M9 fix 1071). The channel is the corner's
// line, Design Mode's first; sendAll is a function declaration, in scope.
installLastResort(process, log, (text) => sendAll('emerald:design-note', text));
const runner: Runner = app.isPackaged ? 'self' : 'node';
startLoopDelayLog(log);
setGitRunnerLog(log);
// The pipe is named as the daemon and the CLI name it (M9 fix 495):
// EMERALD_PIPE when set, else per user and per home, so a window on a
// private home alone starts and meets a daemon of its own.
const client = new PipeClient({
  daemonMain: resolveDaemonMain(),
  runner,
  log,
  pipePath: pipePathOf(),
  home: path.resolve(emeraldHomeOf(process.env)),
});
const cli = { cliMain: resolveCliMain(), runner, log };

// The windows (M9 fix 866). The layout names them (fix 865) and main
// opens and closes them to match: `windows` by layout window id; the
// window made at ready is `startup`, with no id until the first layout
// arrives and binds it to the layout's first window. Every window shares
// the one pipe connection above.
const windows = new Map<string, BrowserWindow>();
let startup: BrowserWindow | null = null;
let startupId: string | null = null;
let startupWaits: ((id: string) => void)[] = [];
let lastLayout: Layout | null = null;
let lastFocused: BrowserWindow | null = null;
// Set at before-quit and a window's session-end: a window closing then
// keeps its record for the next start.
let quitting = false;
// The windows reconcile closed itself, whose close sends no window.close.
const closedByLayout = new WeakSet<BrowserWindow>();
// Each window's background spot index, the startup window's 0.
const spotIndex = new Map<BrowserWindow, number>();
// The pages listening for the file open relay, by webContents id.
const listening = new Set<number>();
const broker = new PtyBroker();
const folderSets = new WindowSets();
const gitSets = new WindowSets();
const historyOn = new Set<number>();

const live = (w: BrowserWindow | null | undefined): w is BrowserWindow => w !== null && w !== undefined && !w.isDestroyed();

function allWindows(): BrowserWindow[] {
  const out = new Set<BrowserWindow>(windows.values());
  if (startup !== null) out.add(startup);
  return [...out].filter(live);
}

function isWindowContents(contents: WebContents): boolean {
  return allWindows().some((w) => w.webContents === contents);
}

function windowIdOf(contents: WebContents): string | null {
  for (const [id, w] of windows) if (live(w) && w.webContents === contents) return id;
  return null;
}

function windowsKept(): boolean {
  return (client.daemonInfo?.featureLevel ?? 0) >= WINDOWS_LEVEL;
}

// The window in front: the one holding the layout's current tab, else
// the one focused last, else the startup window, else any.
function frontBrowserWindow(): BrowserWindow | null {
  if (lastLayout !== null) {
    const w = windows.get(frontWindow(lastLayout).id);
    if (live(w)) return w;
  }
  if (live(lastFocused)) return lastFocused;
  if (live(startup)) return startup;
  return allWindows()[0] ?? null;
}

// The window whose tab holds a pane showing a session, null when no live
// window's does (M9 fix 1230, split out of windowForSession).
function windowShowing(sessionId: string): BrowserWindow | null {
  if (lastLayout === null) return null;
  const at = paneShowingIn(lastLayout, sessionId);
  const lw = at === null ? null : windowHolding(lastLayout, at.tab.id);
  const w = lw === null ? undefined : windows.get(lw.id);
  return live(w) ? w : null;
}

// The window showing a session, else the one in front.
function windowForSession(sessionId: string): BrowserWindow | null {
  return windowShowing(sessionId) ?? frontBrowserWindow();
}

function pushToRenderer(msg: RendererPush): void {
  for (const w of allWindows()) w.webContents.send('emerald:message', msg);
}

// Every window, for the pushes that are not the daemon's.
function sendAll(channel: string, ...args: unknown[]): void {
  for (const w of allWindows()) w.webContents.send(channel, ...args);
}

// The layout's windows made real: the startup window bound, a window
// opened for each record with none, a window closed whose record went.
// A process without the single-instance lock binds alone (planWindows).
function reconcile(layout: Layout | null): void {
  if (layout === null || quitting || allWindows().length === 0) return;
  const openIds = [...windows.entries()].filter(([, w]) => live(w)).map(([id]) => id);
  const plan = planWindows(windowsOf(layout).map((w) => w.id), openIds, live(startup) && startupId === null, holdsLock);
  if (plan.bind !== null && live(startup)) {
    startupId = plan.bind;
    windows.set(plan.bind, startup);
    log(`window bound to ${plan.bind}, the layout's first window`);
    for (const resolve of startupWaits) resolve(plan.bind);
    startupWaits = [];
  }
  for (const id of plan.open) createWindow(id, freeSpotIndex());
  for (const id of plan.close) {
    const w = windows.get(id);
    if (!live(w)) continue;
    closedByLayout.add(w);
    log(`window ${id} closed by the layout`);
    w.close();
  }
}

function freeSpotIndex(): number {
  const taken = new Set(allWindows().map((w) => spotIndex.get(w)));
  for (let i = 0; ; i++) if (!taken.has(i)) return i;
}

// A new window from New window or a second launch: the daemon opens it
// on the layout and the reply's layout opens it here.
// M9 fix 1226: before the first connect the level is unknown, not low, so
// the line says so; such a launch opens no window later either, since a
// launch in a window's first second is the same start asked twice.
async function openNewWindow(how: string): Promise<void> {
  const info = client.daemonInfo;
  // A connected daemon that names no level is an old one, read as level 0.
  const answer = newWindowAnswer(info === null ? null : (info.featureLevel ?? 0), WINDOWS_LEVEL);
  if (answer !== 'open') {
    log(answer === 'not-connected' ? `new window from ${how}: not connected to emmerd yet; the open window lifted instead` : `new window from ${how}: emmerd is below level ${WINDOWS_LEVEL}; the open window lifted instead`);
    liftWindow(frontBrowserWindow());
    return;
  }
  try {
    const { layout, windowId } = await client.request('window.open', {});
    log(`new window ${windowId} from ${how}`);
    lastLayout = layout;
    reconcile(layout);
  } catch (err) {
    log(`new window from ${how} failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// The menu's reloads act on the focused window of ours, else the front one.
function menuWindow(): BrowserWindow | null {
  const focused = BrowserWindow.getFocusedWindow();
  if (live(focused) && allWindows().includes(focused)) return focused;
  return frontBrowserWindow();
}

function liftWindow(w: BrowserWindow | null): void {
  if (!live(w) || process.env['EMERALD_WINDOW'] === 'background') return;
  if (w.isMinimized()) w.restore();
  w.show();
  w.focus();
}

client.on('message', (msg: ServerMessage) => {
  if (msg.type === 'layout.changed') {
    lastLayout = msg.layout;
    reconcile(msg.layout);
  }
  if (msg.type === 'pty.output') {
    // Decode base64 here so the renderer only ever handles bytes.
    const data = new Uint8Array(Buffer.from(msg.data, 'base64'));
    pushToRenderer(msg.replay ? { type: 'pty.output', sessionId: msg.sessionId, data, replay: true } : { type: 'pty.output', sessionId: msg.sessionId, data });
    return;
  }
  if (msg.type === 'reply') return;
  // The relay's own push (M9 fix 271) is handled below; the renderer has
  // no use for it.
  if (msg.type === 'update.requested') return;
  // The browser driver's (M9 fix 672); an eval or a fill can carry a
  // secret the renderer has no need to hold.
  if (msg.type === 'browser.requested') return;
  // The CLI's requests naming a host (M9 fix 1167), run by main alone.
  if (msg.type === 'host.requested') return;
  pushToRenderer(msg);
});
// The last crash the window heard (M9 fix 832), for a renderer that reloads
// before Not now; Not now clears it.
let lastCrash: DaemonCrash | null = null;
client.on('connected', (daemon: DaemonInfo) => pushToRenderer({ type: 'daemon.connected', daemon }));
// Main follows the layout itself (M9 fix 866), since its windows are the
// layout's; topics only add up on a connection, so the renderers' own
// subscribe is untouched.
client.on('connected', () => {
  void client
    .request('subscribe', { topics: ['layout'] })
    .then(() => client.request('layout.get', {}))
    .then(({ layout }) => {
      lastLayout = layout;
      reconcile(layout);
    })
    .catch((err: unknown) => log(`layout read for the windows failed: ${err instanceof Error ? err.message : String(err)}`));
});
ipcMain.handle('emerald:daemon-restart', (_e, resume: unknown) => client.restartDaemon(resume === true));
ipcMain.handle('emerald:daemon-info', () => client.daemonInfo);
// A reloaded renderer seeds its store with the hello main already holds (M9 fix 1013).
ipcMain.on('emerald:daemon-info-sync', (e) => { e.returnValue = client.daemonInfo ?? null; });
client.on('disconnected', () => {
  // A remote host's sessions are not this daemon's (M9 fix 1081); their
  // holders stay for the host's own reattach.
  broker.clear((id) => sessionHost(id) !== undefined);
  pushToRenderer({ type: 'daemon.disconnected' });
});
// The layout window a page shows (M9 fix 866): a window opened from a
// record knows it at once, the startup window once the first layout has
// bound it. A daemon that never answers leaves the first window's id
// after the requests' own deadline, so a page's sync is never held for good.
ipcMain.handle('emerald:window-id', (event): string | Promise<string> => {
  const id = windowIdOf(event.sender);
  if (id !== null) return id;
  return new Promise<string>((resolve) => {
    const timer = setTimeout(() => resolve(windowIdOf(event.sender) ?? FIRST_WINDOW_ID), READY_DEADLINE_MS);
    startupWaits.push((bound) => {
      clearTimeout(timer);
      resolve(bound);
    });
  });
});
client.on('daemon-crashed', (crash: DaemonCrash) => {
  lastCrash = crash;
  pushToRenderer({ type: 'daemon.crashed', crash });
});
ipcMain.handle('emerald:daemon-crash', () => lastCrash);
ipcMain.on('emerald:dismiss-crash', () => {
  lastCrash = null;
});

// Requests made before the first connection wait for it instead of failing;
// after a later disconnect they fail fast and the renderer resyncs on reconnect.
// The wait has a deadline (M9 fix 453, M75's L38): a daemon that never came
// up left every such request pending for good.
const READY_DEADLINE_MS = 10_000;
ipcMain.handle('emerald:request', async (event, type: RequestType, body: Requests[RequestType]['req'], host?: string | null) => {
  // A remote host's daemon (M9 fix 1081): named, or found by the body's
  // session id; the layout, the windows and this PC's records stay local.
  const remote = routeHost(type, body, host);
  if (remote !== undefined) return hostRequest(event.sender.id, remote, type, body);
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('emmerd did not come up')), READY_DEADLINE_MS);
  });
  try {
    await Promise.race([client.ready(), deadline]);
  } finally {
    clearTimeout(timer);
  }
  // The attach broker (M9 fix 866, pty-broker.ts): a detach goes to the
  // daemon only once no window holds the session, since one detach drops
  // the connection's only sink for every window.
  if (type === 'pty.attach' || type === 'pty.detach') {
    const sessionId = (body as { sessionId?: unknown }).sessionId;
    if (typeof sessionId === 'string') {
      if (type === 'pty.attach') broker.attach(sessionId, event.sender.id);
      else if (!broker.detach(sessionId, event.sender.id)) return {};
    }
  }
  // M9 fix 947: the code rides in the message, which is all an invoke's
  // rejection carries (request-error.ts).
  let reply: Requests[RequestType]['res'];
  try {
    reply = await client.request(type, body);
  } catch (err) {
    throw encodeRequestError(err);
  }
  // An unhosted list carries every host's kept sessions after this PC's
  // (M9 fix 1081), so a reloaded renderer's one sync sees the remote rows.
  if (type === 'session.list') {
    const withRemoved = (body as { removed?: boolean }).removed === true;
    const local = (reply as Requests['session.list']['res']).sessions;
    reply = { sessions: [...local, ...keptHostSessions(withRemoved)] };
  }
  // A page's own layout read binds the startup window as soon as main's
  // would (M9 fix 866), so the page's window id is never later than its
  // layout.
  if (type === 'layout.get' || type === 'layout.set') {
    const layout = (reply as { layout?: Layout }).layout;
    if (layout !== undefined && (lastLayout === null || layout.revision >= lastLayout.revision)) {
      lastLayout = layout;
      reconcile(layout);
    }
  }
  return reply;
});
ipcMain.on('emerald:send', (_event, msg: ClientMessage, host?: string | null) => {
  const remote = routeHost(msg.type as RequestType, msg as never, host);
  if (remote === undefined) client.send(msg);
  else hostClients.get(remote)?.send(msg);
});

// The remote hosts (M9 fix 1081, contract C3): one HostClient per host,
// each a child ssh running the host's `emmer relay`, made on the first
// request that names the host and kept until hostForget. Every session a
// host lists is kept here by id, stamped with the host's name, so a
// request is routed by its session id and an unhosted list carries them.
type HostChanged = Omit<Extract<RendererPush, { type: 'host.changed' }>, 'type'>;
const hostClients = new Map<string, HostClient>();
// M9 fix 1257: the ports a remote pane's loopback links forward here, each
// over a second ssh, ended with the host's connection and at quit.
const forwards = new HostForwards({ runner, log });
const hostMaking = new Map<string, Promise<HostClient>>();
const hostSessions = new Map<string, Map<string, SessionInfo>>();
const hostLast = new Map<string, HostChanged>();
// M9 fix 1165: the hosts whose daemon a Restart is stopping and starting
// again; their connecting and lost states are not pushed, so a restart the
// person asked for does not read as a lost line.
const hostRestarting = new Set<string>();
// M9 fix 1195: the daemons a connect restarted without the banner's ask, keyed as restartsUnasked keys them.
const hostRestartedUnasked = new Set<string>();
// What always goes to this PC's daemon, whatever host a request names.
const LOCAL_ONLY = /^(layout|window|folders|hosts|prompts|conflicts)\./;

function sessionHost(id: string): string | undefined {
  for (const [name, kept] of hostSessions) if (kept.has(id)) return name;
  return undefined;
}

// The host a request goes to, or undefined for this PC's daemon.
function routeHost(type: string, body: unknown, host: string | null | undefined): string | undefined {
  if (LOCAL_ONLY.test(type)) return undefined;
  if (typeof host === 'string' && host !== '') return host;
  const sessionId = typeof body === 'object' && body !== null ? (body as { sessionId?: unknown }).sessionId : undefined;
  return typeof sessionId === 'string' ? sessionHost(sessionId) : undefined;
}

function stampHost(name: string, info: SessionInfo): SessionInfo {
  return { ...info, host: name };
}

function keepHostSession(name: string, info: SessionInfo): SessionInfo {
  const stamped = stampHost(name, info);
  let kept = hostSessions.get(name);
  if (kept === undefined) {
    kept = new Map();
    hostSessions.set(name, kept);
  }
  kept.set(stamped.id, stamped);
  return stamped;
}

function keptHostSessions(withRemoved: boolean): SessionInfo[] {
  const out: SessionInfo[] = [];
  for (const kept of hostSessions.values()) {
    for (const s of kept.values()) if (withRemoved || s.removedAt === undefined || s.removedAt === null) out.push(s);
  }
  return out;
}

// ~/.ssh/config's hosts (EMERALD_SSH_CONFIG for a harness, which points it
// at a file of its own) then the record's, read on every call; the record
// only from a local daemon that keeps one.
async function remoteHosts(): Promise<RemoteHost[]> {
  const file = process.env['EMERALD_SSH_CONFIG'] ?? path.join(os.homedir(), '.ssh', 'config');
  let text = '';
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    // No config is no hosts.
  }
  let records: HostRecord[] = [];
  if ((client.daemonInfo?.featureLevel ?? 0) >= HOSTS_LEVEL) {
    try {
      records = (await client.request('hosts.list', {})).hosts;
    } catch (err) {
      log(`hosts.list failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return mergeRemoteHosts(sshConfigHosts(text), records);
}

function pushHostState(c: HostClient): void {
  if (c.state === 'idle') return;
  if (hostRestarting.has(c.name) && (c.state === 'connecting' || c.state === 'lost')) return;
  const body: HostChanged = { host: c.name, state: c.state, daemon: c.daemon, since: c.since, retryIn: c.retryIn, refusal: c.refusal };
  hostLast.set(c.name, body);
  pushToRenderer({ type: 'host.changed', ...body });
}

// What main relays from a host: a session's output, its state and its
// rows; everything window-wide is this PC's and dropped.
function onHostMessage(name: string, msg: ServerMessage): void {
  switch (msg.type) {
    case 'pty.output': {
      const data = new Uint8Array(Buffer.from(msg.data, 'base64'));
      pushToRenderer(msg.replay ? { type: 'pty.output', sessionId: msg.sessionId, data, replay: true } : { type: 'pty.output', sessionId: msg.sessionId, data });
      return;
    }
    case 'session.changed':
      pushToRenderer({ type: 'session.changed', session: keepHostSession(name, msg.session) });
      return;
    case 'session.removed':
      hostSessions.get(name)?.delete(msg.sessionId);
      pushToRenderer(msg);
      return;
    case 'pty.exit':
    case 'pty.activity':
    case 'pty.rate':
    case 'sessions.load':
    case 'transcript.row':
      pushToRenderer(msg);
      return;
    default:
      return;
  }
}

function hostClientFor(name: string): Promise<HostClient> {
  const have = hostClients.get(name);
  if (have !== undefined) return Promise.resolve(have);
  const making = hostMaking.get(name);
  if (making !== undefined) return making;
  const made = (async () => {
    const host = (await remoteHosts()).find((h) => h.name === name);
    if (host === undefined) throw new Error(`no host ${name}`);
    const c = new HostClient({ host, runner, log });
    c.on('message', (msg: ServerMessage) => onHostMessage(name, msg));
    c.on('connecting', () => pushHostState(c));
    c.on('lost', () => pushHostState(c));
    c.on('refused', () => pushHostState(c));
    // M9 fix 1257: a forward ends with the host's connection; a Restart drops quietly and keeps it, since the forward is sshd's, not the daemon's.
    c.on('disconnected', () => forwards.endHost(name, 'the connection dropped'));
    c.on('connected', (_daemon: DaemonInfo, sessions: SessionInfo[]) => {
      // The host's list, kept and pushed stamped; a reattach's sessions
      // reach the renderer this way, as the store asks nothing on up.
      const kept = new Map<string, SessionInfo>();
      hostSessions.set(name, kept);
      for (const s of sessions) {
        const stamped = keepHostSession(name, s);
        pushToRenderer({ type: 'session.changed', session: stamped });
      }
      pushHostState(c);
      // M9 fix 1084: the old kits go once the recorded kit's daemon answers.
      void pruneOldKits(c.record, _daemon, { run: remoteRunner, log });
      // M9 fix 1195: a daemon on an older kit with nothing live is restarted at once, off the event since the restart reconnects this client.
      if (restartsUnasked(c.record, _daemon, sessions, hostRestartedUnasked)) setImmediate(() => void restartIdleHost(c, _daemon));
      // Every pane on the host replays and resets as on a window reload.
      for (const id of broker.held()) {
        if (!kept.has(id)) continue;
        c.request('pty.attach', { sessionId: id }).catch((err: unknown) => log(`host ${name}: reattach of ${id} failed: ${err instanceof Error ? err.message : String(err)}`));
      }
    });
    hostClients.set(name, c);
    return c;
  })();
  hostMaking.set(name, made);
  return made.finally(() => hostMaking.delete(name));
}

async function hostRequest(contentsId: number, name: string, type: RequestType, body: Requests[RequestType]['req']): Promise<unknown> {
  let c: HostClient;
  try {
    c = await hostClientFor(name);
  } catch (err) {
    throw encodeRequestError(err);
  }
  if (type === 'pty.attach' || type === 'pty.detach') {
    const sessionId = (body as { sessionId?: unknown }).sessionId;
    if (typeof sessionId === 'string') {
      if (type === 'pty.attach') broker.attach(sessionId, contentsId);
      else if (!broker.detach(sessionId, contentsId)) return {};
    }
  }
  let reply: unknown;
  try {
    reply = await c.request(type, body);
  } catch (err) {
    throw encodeRequestError(err);
  }
  // Every SessionInfo from a host is stamped before the renderer sees it;
  // a spawn or a resume is kept, so its later requests route by its id.
  if (typeof reply === 'object' && reply !== null) {
    const r = reply as { session?: SessionInfo; sessions?: SessionInfo[] };
    if (r.session !== undefined && typeof r.session === 'object' && r.session !== null) {
      return { ...r, session: type === 'session.spawn' || type === 'session.resume' ? keepHostSession(name, r.session) : stampHost(name, r.session) };
    }
    if (Array.isArray(r.sessions)) return { ...r, sessions: r.sessions.map((s) => stampHost(name, s)) };
  }
  return reply;
}

// Makes the client from the merged record (read again, so facts a setup
// wrote are used) and contacts the host; resolves once up or refused.
// M9 fix 1084: a host whose record holds no kit of this app's version is
// set up first (the kit copied there, then the connect through its relay),
// and so is one whose plain connect is refused nokit.
async function hostConnect(name: string): Promise<void> {
  const c = await hostClientFor(name);
  const fresh = (await remoteHosts()).find((h) => h.name === name);
  if (fresh !== undefined) c.setHost(fresh);
  if (c.state === 'up') return;
  if (c.record.kitVersion !== appVersion()) {
    await setUpHost(c);
    return;
  }
  if (stageMoved(c.record)) {
    await restageHost(c);
    return;
  }
  await c.connect();
  if (c.state === 'refused' && c.refusal?.kind === 'nokit') await setUpHost(c);
}

// M9 fix 1166: in a build that is not packaged, whether the stage has moved
// since the host's kit was assembled (a rebuild and npm run stage at the
// same version). A record with no kitStage (set up before this fix, under a
// daemon before 83, or written by hand as verify:remote's stub is) is not
// compared, nor is a packaged build, whose stage never moves at one version.
function stageMoved(record: RemoteHost): boolean {
  if (app.isPackaged || record.kitStage === undefined) return false;
  try {
    return record.kitStage !== stageId(stageEntries(kitSources(kitRootHere())));
  } catch {
    // No stage to read: the setup's own refusal names it when one runs.
    return false;
  }
}

// M9 fix 1166: a moved stage's re-setup: the host's daemon stopped first
// (fix 1165's stopDaemon), since Windows' tar cannot replace the pty.node
// and conpty.dll a running daemon has loaded, then the setup, whose relay
// starts the new files' daemon. A separate function, so hostConnect's
// narrowing of c.state does not reach it.
async function restageHost(c: HostClient): Promise<void> {
  log(`host ${c.name}: the stage moved since its kit was copied, setting it up again`);
  await c.connect();
  if (c.state === 'up') await c.stopDaemon();
  if (c.state === 'idle' || (c.state === 'refused' && c.refusal?.kind === 'nokit')) await setUpHost(c);
}

// The remote kit (M9 fix 1083) and the setup that copies it (fix 1084):
// every ssh and scp through one runner, EMERALD_SSH and EMERALD_SCP naming
// the verify's stubs; the kit's sources found beside the daemon, or in
// packages/app/stage in a checkout, or under EMERALD_KIT_STAGE.
const remoteRunner = spawnRunner(runner);

// The stage-shaped tree the kit is assembled from (M9 fix 1083), shared by
// kitFor and fix 1166's compare.
function kitRootHere(): string {
  return kitRoot({ daemonMain: resolveDaemonMain(), checkoutStage: path.resolve(__dirname, '..', '..', 'stage'), env: process.env, packaged: app.isPackaged });
}

function kitFor(kitOs: KitOs, arch: KitArch) {
  const root = kitRootHere();
  return assembleKit({ os: kitOs, arch, appVersion: appVersion(), cacheRoot: path.join(app.getPath('userData'), 'remote-kits'), root, env: process.env, log });
}

// The setup's start: the client takes the record with the kit's versions
// before its connect, which would otherwise refuse nokit at once.
async function connectWithKit(c: HostClient, record: HostRecord): Promise<DaemonInfo> {
  c.setHost({ ...record, source: c.record.source });
  await c.connect();
  if (c.state === 'up' && c.daemon !== null) return c.daemon;
  const refusal = c.refusal;
  const err: ConnectRefusal = new Error(refusal?.line ?? `${c.name} did not answer`);
  if (refusal !== null) err.kind = refusal.kind;
  throw err;
}

async function setUpHost(c: HostClient): Promise<void> {
  const name = c.name;
  await setupHost(c.record, {
    run: remoteRunner,
    kit: kitFor,
    setRecord: async (r) => {
      await client.request('hosts.set', { host: r });
    },
    connect: (r) => connectWithKit(c, r),
    push: (p) => pushToRenderer({ type: 'host.setup', ...p }),
    // A probe's ssh exit 255 is the login's or the key's refusal: the row
    // shows A4's line or the login line rather than a failed setup.
    refused: (refusal) => {
      const body: HostChanged = { host: name, state: 'refused', daemon: null, since: Date.now(), retryIn: null, refusal };
      hostLast.set(name, body);
      pushToRenderer({ type: 'host.changed', ...body });
    },
    appVersion: appVersion(),
    now: () => Date.now(),
    log,
  });
}

async function hostForget(name: string): Promise<void> {
  const c = hostClients.get(name);
  const record = c?.record ?? (await remoteHosts()).find((h) => h.name === name);
  // M9 fix 1257: before the stop, so the log names why; a removed added host's forwards go too.
  forwards.endHost(name, 'the host was forgotten');
  c?.stop();
  c?.removeAllListeners();
  hostClients.delete(name);
  hostSessions.delete(name);
  hostLast.delete(name);
  // M9 fix 1097: the broker keeps the host's holders, so a pane still showing one of its sessions is attached again by the next contact's connected handler.
  // The renderer would otherwise keep the host's last state (up, say), and
  // the on row's pick would contact nothing; idle makes the next pick
  // connect afresh. Not kept in hostLast, so a reload starts with no entry.
  if (c !== undefined) pushToRenderer({ type: 'host.changed', host: name, state: 'idle', daemon: null, since: Date.now(), retryIn: null, refusal: null });
  if (record?.source === 'added') await client.request('hosts.remove', { name });
}

// M9 fix 1165: the banner's Restart for a host: its daemon stopped over its
// own line, then a connect at once (not the 2 s backoff), through which the
// relay starts the kit's own daemon; the old kit goes at that connect
// (pruneOldKits, once per daemon). The renderer keeps the host up
// throughout, so no lost band; a daemon that does not exit is met again
// and the row stays. resume (M9 fix 1275), the row's click alone, has the
// daemon that connect starts resume the sessions the stop ended. The word is
// set with no await after the stop, since a pane's request can start the
// connect first, and is cleared once the connect settles, well before a
// later drop's first retry.
async function hostRestart(name: string, resume: boolean): Promise<void> {
  const c = hostClients.get(name);
  if (c === undefined || c.state !== 'up' || c.daemon === null) throw new Error(`${name} is not up`);
  log(`host ${name}: restart asked, emmerd pid ${c.daemon.pid} runs ${c.daemon.version}`);
  hostRestarting.add(name);
  try {
    await c.stopDaemon();
    c.resumeStopped = resume;
    if (resume) log(`host ${name}: the next emmerd there starts with --resume-stopped`);
    await hostConnect(name);
  } finally {
    c.resumeStopped = false;
    hostRestarting.delete(name);
    pushHostState(c);
  }
}

// M9 fix 1195: the restart a connect asks for itself: after any setup in
// flight has written its record (else hostConnect would set the host up
// again), and only while this client is still up on that same daemon with
// no Restart under way. A failure leaves the banner's row and its Restart,
// as before this fix. It resumes nothing (M9 fix 1275): nothing was live
// there, and a session an earlier crash ended must not start because a
// window connected.
async function restartIdleHost(c: HostClient, daemon: DaemonInfo): Promise<void> {
  await setupRunning(c.name);
  if (hostClients.get(c.name) !== c || c.state !== 'up' || c.daemon?.pid !== daemon.pid || hostRestarting.has(c.name)) return;
  log(`host ${c.name}: emmerd pid ${daemon.pid} runs the ${daemon.version} kit with nothing running, restarting it`);
  try {
    await hostRestart(c.name, false);
  } catch (err) {
    log(`host ${c.name}: the restart of emmerd pid ${daemon.pid} failed: ${err instanceof Error ? err.message : String(err)}; its banner row stays`);
  }
}

async function hostAdd(destination: string): Promise<RemoteHost> {
  const dest = destination.trim();
  const name = hostNameOf(dest);
  if ((await remoteHosts()).some((h) => h.name === name)) throw new Error(`a host named ${name} is already listed`);
  await client.request('hosts.set', { host: { name, destination: dest, addedAt: Date.now() } });
  await hostConnect(name);
  const added = (await remoteHosts()).find((h) => h.name === name);
  if (added === undefined) throw new Error(`no host ${name}`);
  return added;
}

ipcMain.handle('emerald:remote-hosts', () => remoteHosts());
ipcMain.handle('emerald:host-states', () => [...hostLast.values()]);
ipcMain.handle('emerald:host-connect', (_e, name: string) => hostConnect(name));
ipcMain.on('emerald:host-try-now', (_e, name: string) => hostClients.get(name)?.tryNow());
ipcMain.handle('emerald:host-forget', (_e, name: string) => hostForget(name));
ipcMain.handle('emerald:host-add', (_e, destination: string) => hostAdd(destination));
ipcMain.handle('emerald:host-cancel-setup', (_e, name: string) => cancelSetup(name));
ipcMain.handle('emerald:host-restart', (_e, name: string) => hostRestart(name, true));
// M9 fix 1257: a remote pane's loopback link, forwarded to a local port; the refusals are the toast's reason word for word.
ipcMain.handle('emerald:host-forward', async (_e, name: string, target: string, port: number) => {
  if (!isForwardTarget(target) || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`bad forward ${target}:${port}`);
  const c = hostClients.get(name);
  if (c === undefined || c.state !== 'up') throw new Error(`${name} is not connected`);
  return { localPort: await forwards.open(c.record, target, port) };
});
// M9 fix 1285: the host chip's menu, its list and the stop on a row; neither needs the host up.
ipcMain.handle('emerald:host-forwards', (_e, name: string) => forwards.list(name));
ipcMain.handle('emerald:host-forward-stop', (_e, name: string, port: number) => forwards.stop(name, port));

// version: the app's own, from its package.json (M9 fix 234, the app
// menu's What's new hint), which the docs commit of every batch bumps.
ipcMain.handle('emerald:info', () => ({ homeDir: os.homedir(), config: readUserConfig(), chime: chimeMode(), usageFloorMs: usageFloorMs(), version: appVersion() }));

// The update check (M9 fix 239, updater.ts), its feed chosen in four
// steps by updateFeedSpec (fix 608): off under EMERALD_NO_UPDATE=1; a
// non-empty EMERALD_UPDATE_URL is the feed, which is how a verify script
// points a packed build at a stub feed, and a dev build with it set checks
// too (M9 fix 242, electron-updater's dev config forced) so verify:menus
// can read the hint on a port nothing serves, never downloading; off in a
// dev build otherwise (there is no installer to run); and a packaged build
// takes the local feed at 127.0.0.1:7420 when %LOCALAPPDATA%\emerald-feed
// exists (the developer's box), the GitHub releases repository otherwise.
// The relay (M9 fix 271, update-relay.ts): every state goes to the
// daemon as well, and a click from `emmer update` comes back as act().
const updateRelay = wireUpdateRelay(client, () => updater, log);
const updater = createUpdater({
  current: appVersion(),
  feed: updateFeedSpec(process.env, app.isPackaged, fs.existsSync),
  // Four hours, six checks a day. On the github spec each check is two or three plain github.com requests (the releases' atom feed and /releases/latest, GitHubProvider.js:43 and :158 to :162, which skips api.github.com on purpose), so the REST API's unauthenticated 60 an hour does not bind, and would not at this cadence if it did.
  intervalMs: 4 * 60 * 60 * 1000,
  firstDelayMs: 5000,
  log,
  push: (state: UpdateState) => {
    pushToRenderer({ type: 'update.state', state });
    updateRelay.report(state);
  },
  stopDaemon: () => client.stopDaemon(),
  markInstalling: (version, installer) => {
    fs.mkdirSync(path.dirname(installMarker), { recursive: true });
    writeMarker(installMarker, version, Date.now(), installer);
  },
  // The word from outside the install folder (M9 fix 323); held under a
  // harness window so a verify run pops no toast on the person.
  postPoster: (version) => postInstallPoster(emeraldHomeOf(process.env), version, log, { held: process.env['EMERALD_WINDOW'] === 'background' }),
  updater: () => {
    autoUpdater.forceDevUpdateConfig = !app.isPackaged;
    return autoUpdater;
  },
  // M9 fix 1025: a Mac build is ad-hoc signed and Squirrel.Mac updates only
  // a signed app, so it checks and its badge opens the release page.
  inApp: process.platform === 'win32',
  openRelease: (v) => void shell.openExternal(releasePageUrl(v)),
});
ipcMain.handle('emerald:update-state', () => updater.state());

// The file open relay (M9 fix 341, file-open-relay.ts): a path from
// `emmer open` over the daemon's app topic, or from a launch with a file
// (fix 342), sent to the renderer once it listens, the window lifted as
// for a notification's click.
const openRelay = wireFileOpenRelay(client, {
  // To the window in front (M9 fix 866), held while its page is not
  // listening yet.
  deliver: (req) => {
    const w = frontBrowserWindow();
    if (!live(w) || !listening.has(w.webContents.id)) return false;
    w.webContents.send('emerald:open-file', req.path, req.pane, openExtraOf(req));
    return true;
  },
  lift: () => liftWindow(frontBrowserWindow()),
}, log);
ipcMain.on('emerald:open-file-ready', (event) => {
  listening.add(event.sender.id);
  openRelay.ready();
});

// emmer new --host and emmer shell --host (M9 fix 1167, cli-host-relay.ts)
// and emmer ls --host (M9 fix 1168), emmer kill --host and emmer rm --host
// (M9 fix 1182): the daemon's host.requested run here, where the host
// clients live, and the session, the list or the line sent back as
// host.done.
wireCliHostRelay(client, {
  hosts: remoteHosts,
  connect: hostConnect,
  record: (name) => hostClients.get(name)?.record,
  // 0: no page asked; hostRequest reads the id for pty.attach and pty.detach alone.
  spawn: (name, body) => hostRequest(0, name, 'session.spawn', body) as Promise<{ session: SessionInfo }>,
  // hostRequest stamps each listed session with the host.
  list: (name, body) => hostRequest(0, name, 'session.list', body) as Promise<{ sessions: SessionInfo[] }>,
  kill: (name, body) => hostRequest(0, name, 'session.kill', body).then(() => undefined),
  remove: (name, body) => hostRequest(0, name, 'session.remove', body).then(() => undefined),
  log,
});

// emmer browser's driver (M9 fix 672, browser-driver.ts): a command from
// the daemon run on a browser pane's page through its debugger, the
// pane's driven mark pushed to the window as it runs.
const browserDriver = wireBrowserDriver(client, {
  log,
  home: path.resolve(emeraldHomeOf(process.env)),
  push: (paneId, state) => sendAll('emerald:browser-drive', paneId, state),
  isWindow: isWindowContents,
  zoomed: (paneId, level) => sendAll('emerald:browser-zoom', paneId, level),
});

// The install's marker (M9 fix 282, install-gap.ts): written at the
// badge's second click, read at the next launch. A packed build started
// while another version's install is young says so and quits with no
// window and no daemon, since the installer is about to replace this
// exe; the new build's own first launch, or a launch past three
// minutes, removes the marker and goes on. The dev build never installs.
// True when this launch is in the gap, having posted the word: the word
// goes through the install poster's worker (M9 fix 408), which outlives
// this process, so the caller quits at once rather than holding six
// seconds on a show event the installer never lets it see.
const installMarker = path.join(emeraldHomeOf(process.env), 'installing.json');
function spendInstallMarker(marker: InstallMarker): void {
  // M9 fix 1142: a marker whose installer is gone says so, the prefix
  // kept for install-check's and verify:install's reads.
  const gone = typeof marker.installer === 'string' && !fs.existsSync(marker.installer) ? `, its installer is gone (${marker.installer})` : '';
  log(`installing.json (${marker.version} at ${marker.at}) is spent: removed${gone}`);
  try {
    fs.rmSync(installMarker, { force: true });
  } catch (err) {
    log(`could not remove ${installMarker}: ${String(err)}`);
  }
}
function launchInGap(): boolean {
  const marker = readMarker(installMarker);
  if (marker === null) return false;
  // M9 fix 1259: the first launch after the update click. The daemon it
  // starts follows the click's stop, so it resumes the sessions that stop
  // ended. Before the guard below, so verify:sleep can stand in for an
  // install on an unpacked build; nothing but the click and that script
  // writes a marker.
  if (resumesStopped(marker, appVersion())) {
    spendInstallMarker(marker);
    log('resume after the update: emmerd starts with --resume-stopped');
    client.resumeStoppedAtNextStart();
    return false;
  }
  // The marker is the NSIS install's (M9 fix 1025): a Mac build never
  // installs itself.
  if (!app.isPackaged || process.platform !== 'win32') return false;
  const now = Date.now();
  if (gapState(marker, appVersion(), now) !== 'gap') {
    spendInstallMarker(marker);
    return false;
  }
  const notice = gapNotice(marker, now);
  log(`launched while ${marker.version} is installing (since ${marker.at}): ${notice.title}: ${notice.body}; quitting with no window`);
  postGapPoster(emeraldHomeOf(process.env), marker, now, log, { held: process.env['EMERALD_WINDOW'] === 'background' });
  return true;
}
ipcMain.handle('emerald:update-act', () => updater.act());

// The first launch of a new build (M9 fix 239) runs `emmer hooks install`,
// the step the install session ran by hand, so the hook script and the
// status line the daemon expects are the ones this build shipped.
// installed.json under the emerald home holds the version last launched;
// a home with no stamp yet (the first launch after a hand install, or a
// verify script's private home) gets the stamp and no install, since the
// install writes the person's Claude settings and a harness home must
// never reach those on its own.
// M9 fix 1179: the run is tracked, so the window's first hooks status read
// waits for it rather than reading what it is about to replace.
const hooksInstallGate = new HooksInstallGate();
function installHooksOnFirstLaunch(): void {
  if (!app.isPackaged) return;
  const stamp = path.join(emeraldHomeOf(process.env), 'installed.json');
  const version = appVersion();
  let last: string | null = null;
  try {
    last = String((JSON.parse(fs.readFileSync(stamp, 'utf8')) as { version?: unknown }).version ?? '');
  } catch {
    last = null;
  }
  const write = () => {
    try {
      fs.mkdirSync(path.dirname(stamp), { recursive: true });
      fs.writeFileSync(stamp, JSON.stringify({ version, at: new Date().toISOString() }) + '\n');
    } catch (err) {
      log(`could not write ${stamp}: ${String(err)}`);
    }
  };
  if (last === null || last === version) {
    if (last === null) write();
    return;
  }
  log(`first launch of ${version} after ${last}: running emmer hooks install`);
  hooksInstallGate.track(
    runCliJson(cli, ['hooks', 'install', '--json']).then(
      ({ code, json }) => {
        const r = json as Record<string, unknown>;
        log(`emmer hooks install exited ${code}${r['changed'] === true ? ', settings changed' : ''}`);
        if (code === 0) write();
      },
      (err: unknown) => log(`emmer hooks install failed: ${err instanceof Error ? err.message : String(err)}`),
    ),
  );
}

// The updater's pending sweep (M9 fix 371, moved and retried by fix
// 384). The installer this build came in on sits in the updater's
// pending folder until something removes it. It ran on the stamp's
// version change at app ready, where the installer that --force-run
// started the window from was still alive holding its own exe (EPERM at
// the install of fixes 352 to 371, the folder left half swept). Now it
// runs once the daemon has connected (the window idle, the installer
// gone by then) at every launch, since the gate reads the folder and a
// folder with nothing to sweep costs a readdir, and a removal that
// fails is tried once more five minutes on (EMERALD_SWEEP_RETRY_MS for a
// script). Each path logs its own line, so the install note can say
// which acted. Packed builds only: a dev build's LOCALAPPDATA is the
// person's own, and a harness window must never reach their cache.
//
// M9 fix 409: the one retry is the ceiling. A launch whose retry fails
// too gives up and says so, since a failed removal leaves the folder
// whole (updater-cache.ts's gate) and the next launch sweeps it; a third
// attempt would only be a longer timer on a window nobody is watching.
const SWEEP_RETRY_MS = 5 * 60 * 1000;
function sweepRetryMs(): number {
  const raw = process.env['EMERALD_SWEEP_RETRY_MS'];
  const ms = raw === undefined ? NaN : Number(raw);
  return Number.isFinite(ms) && ms >= 0 ? ms : SWEEP_RETRY_MS;
}
let sweepRan = false;
function sweepPendingAfterConnect(): void {
  // updaterCacheDir is NSIS's pending folder under %LOCALAPPDATA% (M9 fix
  // 1025): nothing to sweep off Windows.
  if (!app.isPackaged || sweepRan || process.platform !== 'win32') return;
  sweepRan = true;
  // M9 fix 1143: a private home sweeps only a cache inside it, so a script
  // that forgets a private LOCALAPPDATA never takes the person's download.
  if (sweepHeld(process.env, updaterCacheDir())) {
    log(SWEEP_HELD_LINE);
    return;
  }
  const version = appVersion();
  const first = sweepPending(updaterCacheDir(), version);
  if (first === null) return;
  log(sweepLine(first, 'at launch'));
  if (first.removed) return;
  const retryMs = sweepRetryMs();
  log(`updater cache: retrying the sweep in ${Math.round(retryMs / 1000)} s`);
  const timer = setTimeout(() => {
    const second = sweepPending(updaterCacheDir(), version);
    log(second === null ? 'updater cache: nothing left to sweep on the retry' : sweepLine(second, 'on the retry'));
    // M9 fix 409: the retry is the last attempt this launch makes, so a
    // second failure says which launch takes the folder instead.
    if (second !== null && !second.removed) log(sweepGiveUpLine(second.version));
  }, retryMs);
  timer.unref();
}
client.on('connected', sweepPendingAfterConnect);

// M9 fix 696: Design Mode's crops and emmer browser's screenshots older
// than 14 days go, once a launch. Unlike the updater sweep this runs in
// every build: the folders are the home's own and a harness's home is
// private, so the dev build prunes only what it wrote, and verify:design
// reads it. No timer and no retry; a file a failure left is the next
// launch's.
let shotsPruned = false;
function pruneShotsOnce(): void {
  if (shotsPruned) return;
  shotsPruned = true;
  void pruneShots(path.resolve(emeraldHomeOf(process.env)), Date.now(), log).catch((err: unknown) => log(`shots: prune failed: ${err instanceof Error ? err.message : String(err)}`));
}
client.on('connected', pruneShotsOnce);

// The release notes (M9 fix 227), read on every call so a dev build
// shows an edit on the next open. A missing file is empty text, not a
// rejection: the tab says the notes could not be read and the start
// opens nothing, since an empty text has no heading. EMERALD_WHATS_NEW=off
// is the harness's word that the tab must not open on its own.
ipcMain.handle('emerald:whats-new-read', (): WhatsNewRead => {
  const file = resolveWhatsNew();
  let text = '';
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    log(`could not read the release notes at ${file}: ${String(err)}`);
  }
  return { text, autoOpen: process.env['EMERALD_WHATS_NEW'] !== 'off' };
});

// The usage strip's floor between requests (M9 fix 100). The verify
// script presses the button seconds apart and sets it to zero; nothing
// else should.
function usageFloorMs(): number {
  const raw = process.env['EMERALD_USAGE_FLOOR_MS'];
  const ms = raw === undefined ? NaN : Number(raw);
  return Number.isFinite(ms) && ms >= 0 ? ms : USAGE_FLOOR_MS;
}

// The real chime belongs to the real home (M9 fix 47). A window on a
// private EMERALD_HOME is a verify script's or a click-through's, and its
// chimes were being taken for the user's own, so it is muted unless the
// run asks to hear one with EMERALD_CHIME, and then it gets the test chime.
function chimeMode(): ChimeMode {
  if (process.env['EMERALD_HOME'] === undefined) return 'real';
  return process.env['EMERALD_CHIME'] === undefined || process.env['EMERALD_CHIME'] === '' ? 'muted' : 'test';
}

// ~/.emerald/config.json, read on every info() call so a change shows up on
// the next renderer reload without restarting the app. Same EMERALD_HOME
// override as the daemon.
function readUserConfig(): UserConfig {
  const file = path.join(emeraldHomeOf(process.env), 'config.json');
  let raw: string;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') log(`could not read ${file}: ${String(err)}`);
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) throw new Error('not an object');
    const { prefixKey, promptHooks } = parsed as Record<string, unknown>;
    return {
      ...(typeof prefixKey === 'string' ? { prefixKey } : {}),
      ...(typeof promptHooks === 'boolean' ? { promptHooks } : {}),
    };
  } catch (err) {
    log(`${file} is unusable, using defaults: ${String(err)}`);
    return {};
  }
}

// Hooks are read and written by the shipped CLI (see cli.ts). The CLI
// honours EMERALD_HOME and CLAUDE_SETTINGS from our environment, so a check
// against a private home never touches the real settings file.
// Since M9 fix 606 the main process also watches the settings file the
// status read, from the renderer's first ask on (which it makes only when
// promptHooks is not false), and pushes a fresh status on a change.
const hooksWatch = new HooksWatch(
  async () => parseHooksStatus((await runCliJson(cli, ['hooks', 'status', '--json'])).json),
  (status) => {
    sendAll('emerald:hooks-changed', status);
  },
  log,
);

ipcMain.handle('emerald:hooks-status', async (): Promise<HooksStatus> => {
  if (await hooksInstallGate.wait()) log("hooks status waited for the first launch's hooks install");
  const reply = parseHooksStatus((await runCliJson(cli, ['hooks', 'status', '--json'])).json);
  hooksWatch.follow(reply);
  return reply.status;
});

// One Test event through the installed hook (M9 fix 606); the CLI's exit
// code says complete-and-passed, so the answer is read off the JSON.
ipcMain.handle('emerald:hooks-test', async (): Promise<HooksTestResult> => {
  const { json } = await runCliJson(cli, ['hooks', 'status', '--test', '--json']);
  const t = (json as Record<string, unknown> | null)?.['test'];
  if (!isHookTestOutcome(t)) throw new Error('emmer hooks status --test gave no test result');
  return { result: t };
});

// The PATH link on a Mac (M9 fix 1026, path-link.ts): asked of the login
// shell once per launch whatever the windows, and a Copy or Not now in one
// window keeps it down in every later window of this launch; the next
// launch asks again.
let pathLinkAsk: Promise<string | null> | null = null;
let pathLinkDismissed = false;
ipcMain.handle('emerald:path-link', async (): Promise<string | null> => {
  if (pathLinkDismissed) return null;
  pathLinkAsk ??= askPathLink({ platform: process.platform, packaged: app.isPackaged, resourcesPath: process.resourcesPath, env: process.env, userShell: userShellOrNull(), log });
  const c = await pathLinkAsk;
  return pathLinkDismissed ? null : c;
});
ipcMain.on('emerald:path-link-dismiss', () => {
  pathLinkDismissed = true;
});

// Claude Code's own theme (M9 fix 1035, claude-theme.ts), read fresh on
// every ask since a /theme pick in a session lands in its settings file;
// logged only when the answer changes, since every window focus asks.
let lastClaudeTheme = '';
ipcMain.handle('emerald:claude-theme', async (): Promise<ClaudeThemeRead> => {
  const configDir = claudeConfigDir();
  const r = await readClaudeTheme({ ...claudeThemePaths(process.env, os.homedir(), configDir), themes: path.join(configDir, 'themes') });
  const line = `claude theme ${r.theme || '(unreadable)'} from ${r.source}: ${r.kind}`;
  if (line !== lastClaudeTheme) {
    lastClaudeTheme = line;
    log(line);
  }
  return r;
});

ipcMain.handle('emerald:hooks-install', async (): Promise<HooksInstallResult> => {
  const { code, json } = await runCliJson(cli, ['hooks', 'install', '--json']);
  if (code !== 0) throw new Error(`emmer hooks install exited ${code}`);
  const r = json as Record<string, unknown>;
  return { changed: r['changed'] === true, settings: String(r['settings'] ?? '') };
});

// The folder chooser is modal to our window so it cannot get lost behind it.
// EMERALD_PICK_FOLDER is a harness flag like EMERALD_PICK_FILE below (M9 fix
// 547): a verify script cannot drive a native dialog, so under it the
// answer is that folder and no dialog is shown.
ipcMain.handle('emerald:pick-folder', async (event, defaultPath: string | null) => {
  const picked = process.env['EMERALD_PICK_FOLDER'];
  if (picked !== undefined && picked !== '') return picked;
  const opts = { properties: ['openDirectory' as const], ...(defaultPath !== null ? { defaultPath } : {}) };
  const owner = BrowserWindow.fromWebContents(event.sender);
  const result = owner === null ? await dialog.showOpenDialog(opts) : await dialog.showOpenDialog(owner, opts);
  return result.canceled ? null : (result.filePaths[0] ?? null);
});
// The file chooser behind Open a file (M9 fix 341), modal the same way.
// EMERALD_PICK_FILE is a harness flag, as EMERALD_WHATS_NEW is: a verify
// script cannot drive a native dialog, so under it the answer is that
// path and no dialog is shown.
ipcMain.handle('emerald:pick-file', async (event, defaultPath: string | null) => {
  const picked = process.env['EMERALD_PICK_FILE'];
  if (picked !== undefined && picked !== '') return picked;
  const opts = {
    properties: ['openFile' as const],
    ...(defaultPath !== null ? { defaultPath } : {}),
  };
  const owner = BrowserWindow.fromWebContents(event.sender);
  const result = owner === null ? await dialog.showOpenDialog(opts) : await dialog.showOpenDialog(owner, opts);
  return result.canceled ? null : (result.filePaths[0] ?? null);
});

// The files rail's file service (files.ts). The watchers push on their
// own channel rather than through the daemon's, since the daemon never
// hears about them.
const watchers = new FolderWatchers((dir, renamed) => {
  // A folder heading's icon read from here or below is read again on its
  // next appearance (folder-icon.ts).
  folderIconForget(dir);
  sendAll('emerald:files-changed', dir, { renamed });
});
// EMERALD_LIST_CAP is read once, at start (M9 fix 436), for the verify step
// that cuts a folder of six; a value that is not a positive whole number
// leaves the default.
const listCap = (() => {
  const raw = process.env['EMERALD_LIST_CAP'];
  return raw !== undefined && /^[1-9]\d*$/.test(raw) ? Number(raw) : LIST_CAP;
})();
ipcMain.handle('emerald:files-list', (_event, dir: string, keep?: string) => listFolder(dir, keep, listCap));
ipcMain.handle('emerald:files-read', (_event, p: string) => readFile(p));
ipcMain.handle('emerald:files-read-tail', (_event, p: string, from: TailMark | null) => readTail(p, from));
ipcMain.handle('emerald:files-write', (_event, p: string, text: string, format: TextFormat, stamp: FileStamp) => writeFileText(p, text, format, stamp));
ipcMain.handle('emerald:files-mkdir', (_event, p: string) => makeFolder(p));
ipcMain.handle('emerald:files-create', (_event, p: string) => createFile(p));
ipcMain.handle('emerald:files-rename', (_event, from: string, to: string) => renameEntry(from, to));
// M9 fix 644: held on revealPath's rule, so a harness window's Delete
// moves the entry into <EMERALD_HOME>/trash and not the recycle bin.
const trashHeld = process.env['EMERALD_OPEN_LOG'] !== undefined || process.env['EMERALD_HOME'] !== undefined;
const trasher = trashHeld
  ? heldTrash(path.resolve(emeraldHomeOf(process.env)), log, process.env['EMERALD_OPEN_LOG'])
  : (target: string) => shell.trashItem(target);
ipcMain.handle('emerald:files-trash', (_event, p: string) => trashEntry(p, trasher, log));
// M9 fix 953: a drop from Explorer on the Files rail, the replaced entries
// through the same trasher as Delete, and a copy's progress pushed back to
// the window that dropped (M9 fix 1008). Each run is stoppable by the
// corner note's Cancel through copyRuns (M9 fix 1124).
const copyRuns = new CopyRuns();
ipcMain.handle('emerald:files-move', (event, paths: unknown, dir: string, mode: MoveMode, replace: unknown) => {
  const owner = event.sender.id;
  const signal = copyRuns.begin(owner, dir);
  return moveEntries(
    Array.isArray(paths) ? paths.filter((p): p is string => typeof p === 'string') : [],
    dir,
    mode === 'move' || mode === 'copy' ? mode : 'auto',
    Array.isArray(replace) ? replace.filter((p): p is string => typeof p === 'string') : null,
    {
      trash: trasher,
      log,
      pace: copyPaceMs(process.env['EMERALD_COPY_PACE_MS']),
      signal,
      progress: (p) => {
        if (!event.sender.isDestroyed()) event.sender.send('emerald:files-progress', { dir, ...p });
      },
    },
  ).finally(() => copyRuns.end(owner, dir, signal));
});
// M9 fix 1124: the corner note's Cancel, for this window's copies into dir.
ipcMain.handle('emerald:files-cancel', (event, dir: string) => {
  const n = copyRuns.cancel(event.sender.id, dir);
  log(`files-cancel into ${dir}: ${n} running`);
});
// One running search per window (M9 fix 519): a newer search aborts the
// one before it, and the rail's stop aborts whatever is running, so a
// walk the rail no longer wants ends at its next folder or file.
const searchRuns = new SearchRuns();
ipcMain.handle('emerald:files-search', (event, root: string, needle: string, mode: SearchMode) => {
  const signal = searchRuns.begin(event.sender.id);
  return (mode === 'contents' ? searchContents : searchNames)(root, needle, signal).finally(() => searchRuns.end(event.sender.id, signal));
});
ipcMain.handle('emerald:files-search-stop', (event) => searchRuns.stop(event.sender.id));
// Each window's folders, the watchers following the union (M9 fix 866).
ipcMain.handle('emerald:files-watch', (event, dirs: string[]) => watchers.set(folderSets.set(event.sender.id, Array.isArray(dirs) ? dirs : [])));
ipcMain.handle('emerald:files-open', (_event, p: string) => openPath(p));
ipcMain.handle('emerald:files-reveal', (_event, p: string) => revealPath(p, log));
ipcMain.handle('emerald:files-open-folder', (_event, p: string) => openFolder(p, log));
ipcMain.handle('emerald:files-stat', (_event, p: string) => statPath(p));
ipcMain.handle('emerald:files-real', (_event, p: string) => realPath(p));
ipcMain.handle('emerald:files-open-external', (_event, url: string) => openExternal(url, log));
ipcMain.handle('emerald:files-git-status', (_event, dir: string) => gitStatus(dir));
ipcMain.handle('emerald:files-git-changes', (_event, dir: string, opts?: GitChangesOptions) => gitChanges(dir, undefined, opts?.countOnly === true ? { countOnly: true } : {}));
ipcMain.handle('emerald:files-git-log', (_event, dir: string) => gitLog(dir));
ipcMain.handle('emerald:files-git-graph', (_event, dir: string, options: unknown) => gitGraph(dir, { remotes: typeof options === 'object' && options !== null && (options as { remotes?: unknown }).remotes === true }));
ipcMain.handle('emerald:files-git-review', (_event, dir: string, base: string) => gitReview(dir, base));
ipcMain.handle('emerald:files-git-show', (_event, dir: string, hash: string, rel: string) => gitShow(dir, hash, rel));
// Revert a file's changes (M9 fix 310), from the rail's row menu.
ipcMain.handle('emerald:files-git-revert', (_event, dir: string, rel: string) => gitRevert(dir, rel));
ipcMain.handle('emerald:files-git-project-counts', (_event, dir: string, since: unknown) => gitProjectCounts(dir, typeof since === 'number' && Number.isFinite(since) ? since : null));
// The Commits tab's watch on the repository's logs (M49): a commit pushes
// the root as a change, which the rail's git poll refetches on. The log
// line is the watch's only trace (M9 fix 531), one per commit per root.
const gitLogWatcher = new GitLogWatcher((root) => {
  log(`files-changed push for ${root}`);
  sendAll('emerald:files-changed', root);
});
ipcMain.handle('emerald:git-watch', (event, dirs: string[]) => gitLogWatcher.set(gitSets.set(event.sender.id, Array.isArray(dirs) ? dirs : [])));
// Initialise a repository (M9 fix 255): git init in the folder, then the
// log watch takes the new repository and the folder is pushed as a
// change so the rail's git poll reads it at once.
ipcMain.handle('emerald:git-init', async (_event, dir: string) => {
  const result = await gitInit(dir);
  if (result.root !== null) {
    log(`git init in ${dir}: repository at ${result.root}`);
    gitLogWatcher.refresh();
    sendAll('emerald:files-changed', result.root);
  } else log(`git init in ${dir} failed: ${result.error}`);
  return result;
});
ipcMain.handle('emerald:folder-icon', (_event, dir: string) => folderIcon(dir));

// The terminal's colour schemes (schemes.ts, M9 fix 225): the shipped
// ones and the person's Windows Terminal ones, read on every call.
ipcMain.handle('emerald:schemes-list', async () => listSchemes({ shippedDir: resolveSchemesDir(), settingsFiles: await windowsTerminalSettingsFiles(process.env['LOCALAPPDATA']) }, log, currentSkin(), currentTheme().theme));

// The account's Claude usage for the sidebar footer (usage.ts). Read on
// every call; the renderer decides how often to ask. Each reading is
// held against the last for the capped edges (M9 fix 285, usage-edges.ts),
// posted to the daemon as usage.capped and usage.freed so the activity
// view can draw the stretches nobody could continue; a daemon before
// level 50 has no such request, so the post is skipped, and a post that
// fails is one log line, since the next crossing posts again. A failed
// reading is not a reading and the last one stands.
const CAPPED_LEVEL = 50;
let lastUsage: Map<string, UsageWindow> | null = null;
function postUsageEdges(edges: readonly UsageEdge[]): void {
  const level = client.daemonInfo?.featureLevel ?? 0;
  if (level < CAPPED_LEVEL) return;
  for (const edge of edges) {
    const req = edge.kind === 'capped' ? client.request('usage.capped', { window: edge.window, resetsAt: edge.resetsAt }) : client.request('usage.freed', { window: edge.window });
    req.catch((err: unknown) => log(`usage.${edge.kind} failed: ${String(err)}`));
  }
}
ipcMain.handle('emerald:usage-get', async (_event, ask: UsageAsk) => {
  const result = await fetchUsage(log, ask);
  if ('windows' in result) {
    postUsageEdges(cappedEdges(lastUsage, result.windows));
    lastUsage = usageByKey(result.windows);
  }
  return result;
});

// A system notification for a session that wants someone (notify.ts). The
// click comes back to the renderer, which shows the session.
// The focus asked of every window, and a click raising the window that
// shows the session (M9 fix 866).
const notifier = createNotifier(
  { focused: () => allWindows().some((w) => w.isFocused()), forSession: windowForSession, lift: liftWindow },
  (sessionId) => windowForSession(sessionId)?.webContents.send('emerald:notify-clicked', sessionId),
  log,
);
ipcMain.on('emerald:notify', (_event, req: NotifyRequest) => notifier.post(req));
// M9 fix 1230: a sidebar row whose session is on a pane of another window
// raises that window, by the notifier's raise, and its page shows the
// session; a harness window is left where it is and the line says so.
ipcMain.on('emerald:show-in-window', (_event, sessionId: unknown) => {
  if (typeof sessionId !== 'string') return;
  const w = windowShowing(sessionId);
  if (w === null) {
    log(`show in window: session ${sessionId} is on no window's pane; nothing raised`);
    return;
  }
  const wid = windowIdOf(w.webContents) ?? 'unbound';
  log(process.env['EMERALD_WINDOW'] === 'background' ? `show in window ${wid}: left where it is under EMERALD_WINDOW=background, for session ${sessionId}` : `show in window ${wid}: raised for session ${sessionId}`);
  notifier.show(sessionId);
});
// The usage record (M9 fix 676), written only while the renderer's switch is on.
const useRecord = createUseRecord(path.join(emeraldHomeOf(process.env), 'logs', 'usage.jsonl'), log);
ipcMain.on('emerald:use-record', (_event, line: unknown) => useRecord.write(line));

// The taskbar button flashes and wears the count while sessions want
// someone (taskbar.ts, M9 fix 104); the renderer sends its attention set
// on every change.
// One signal for the app since M9 fix 1229, not one per window (fix 866):
// every page reports its counts, the badge is the largest count over the
// windows, with one pulse and one glint, and the same frame is painted on
// every window's button, so a combined button no longer flips between two.
const taskbar = createAppTaskbar(log, () => frontBrowserWindow()?.webContents.id ?? null);
ipcMain.on('emerald:attention', (event, req: AttentionRequest) => taskbar.set(event.sender.id, req));

// The skin (M9 fix 569): main keeps the one the renderer last sent, in
// skin.json beside the logs, so the next window opens in it, and repaints
// what the renderer cannot: the window ground, the caption buttons'
// overlay and the taskbar badge.
initSkin(path.join(emeraldHomeOf(process.env), 'skin.json'), log);
// Every window's ground and overlay (M9 fix 866); every other window's
// page follows the flip through the storage event on emerald.skin (M9 fix
// 925, skin.ts).
ipcMain.on('emerald:skin-set', (_event, skin: unknown) => {
  for (const w of allWindows()) applySkin(w, skin);
});
// M9 fix 628: the renderer asks once, on a profile with no skin stored, so
// the page takes the skin main painted the first frame in.
ipcMain.on('emerald:skin-get', (event) => {
  event.returnValue = currentSkin();
});

// The theme (M9 fix 1032): main keeps the pick in theme.json, resolves
// Follow Windows through nativeTheme (attached in whenReady), repaints
// every window's chrome and tells every page. A pick always repaints and
// tells, so another window's menu label moves with the pick even when the
// theme does not.
initTheme(path.join(emeraldHomeOf(process.env), 'theme.json'), log);
const themeChanged = (state: ThemeState) => {
  for (const w of allWindows()) applyTheme(w);
  sendAll('emerald:theme-changed', state);
};
ipcMain.on('emerald:theme-set', (_event, pick: unknown) => themeChanged(applyThemePick(pick)));
ipcMain.on('emerald:theme-get', (event) => {
  event.returnValue = currentTheme();
});

// The History panel's scan of Claude Code's transcripts (history.ts). The
// watcher follows history.jsonl only while the panel is showing.
const historyWatcher = new HistoryWatcher(() => {
  sendAll('emerald:history-changed');
}, log);
ipcMain.handle('emerald:history-scan', () => scanHistory(log));
ipcMain.handle('emerald:history-turns', (_event, file: string) => readTurns(file, log));
ipcMain.handle('emerald:history-usage', (_event, conversation: string, known: string | null) => readUsage(conversation, known, log));
ipcMain.handle('emerald:history-cost', (_event, file: string) => readTranscriptCost(file, log));
ipcMain.handle('emerald:history-agents', (_event, conversation: string) => readAgentsRunning(conversation, log));
ipcMain.handle('emerald:history-project', (_event, dir: string) => repoRoot(dir));
// The Context tab's skill and MCP history over every transcript (M9 fix 1039).
ipcMain.handle('emerald:history-context', (_event, transcript: string | null) => readContextHistory(typeof transcript === 'string' ? transcript : null, log));
// M9 fix 1243: the search inside the conversations, one pass per window, its progress sent back tagged with the renderer's seq.
ipcMain.handle('emerald:history-search', (event, text: string, seq: number) =>
  searchConversations(
    event.sender.id,
    typeof text === 'string' ? text : '',
    (p) => {
      if (!event.sender.isDestroyed()) event.sender.send('emerald:history-search-progress', { seq, ...p });
    },
    log,
  ),
);
// On while any window's History panel shows (M9 fix 866).
ipcMain.handle('emerald:history-watch', (event, on: boolean) => {
  if (on) historyOn.add(event.sender.id);
  else historyOn.delete(event.sender.id);
  historyWatcher.set(historyOn.size > 0);
});
// The chat box's `/` menu (M9 fix 719): the skills Claude Code would
// take in the session's folder, read off disk.
ipcMain.handle('emerald:skills-list', (_event, folder: string | null) => readSkills(claudeHome(), folder));
// The Context tab's listing switch (M9 fixes 1041 and 1042): Claude Code's
// skillOverrides over its four scopes, and the two scopes emerald writes.
// The places are read on every call, so a harness's CLAUDE_CONFIG_DIR is
// the user scope and never the person's own.
ipcMain.handle('emerald:skill-overrides-read', (_event, folder: string) => readSkillOverrides(folder, overridePlaces()));
ipcMain.handle('emerald:skill-overrides-write', (_event, folder: string, scope: 'local' | 'user', edits: SkillOverrideEdit[]) => writeSkillOverrides(folder, scope, edits, overridePlaces()));
ipcMain.handle('emerald:skill-overrides-undo', (_event, id: number) => undoSkillOverrides(id, overridePlaces()));

// The clipboard for Ctrl+V in a pane (M9 fix 92), Electron 44's async
// clipboard. Text wins; an image is reported only when there is no text,
// since a copied image often carries a text form too (a file name, HTML)
// and the pane pastes text. Read here rather than in the renderer:
// navigator.clipboard asks permission, and the sandboxed preload has no
// clipboard module.
//
// Under a private EMERALD_HOME (a verify script's or a click-through's
// window) the clipboard is the window's own, held here, and the box's is
// never read or written (M9 fix 493): since fix 441 a right-click on a
// terminal pastes, and every harness right-click that opened a pane menu
// was pasting the person's real clipboard into a harness PowerShell, which
// ran it and broke the step's own typing after it. The scripts that test
// copy and paste write and read through this same bridge, so they read
// what they wrote.
// The held clipboard keeps an image's bytes too (M9 fix 721), so the chat
// box's paste under a harness reads the image the script wrote.
const heldClipboard: { text: string; image: boolean; png: Buffer | null } | null = process.env['EMERALD_HOME'] === undefined ? null : { text: '', image: false, png: null };
ipcMain.handle('emerald:clipboard-read', async () => {
  // The held image's size (M9 fix 1111), so a script reads what a copy
  // wrote; the real clipboard's read never carries it.
  if (heldClipboard !== null) return heldClipboard.text !== '' ? { text: heldClipboard.text, image: false } : { text: null, image: heldClipboard.image, ...(heldClipboard.png !== null && heldClipboard.png.length > 0 ? { size: nativeImage.createFromBuffer(heldClipboard.png).getSize() } : {}) };
  const text = await clipboard.readText();
  if (text !== '') return { text, image: false };
  return { text: null, image: await clipboard.has('image/png') };
});
// The two writes, factored out so Design Mode's C and S (M9 fix 674),
// which main makes itself, are held under a private home the same way.
function writeClipboardText(text: string): void {
  if (heldClipboard !== null) {
    heldClipboard.text = text;
    heldClipboard.image = false;
    heldClipboard.png = null;
    return;
  }
  clipboard.writeText(text);
}
// M9 fix 1192: the menu's Paste reads here, held or the person's own.
async function readClipboardText(): Promise<string> {
  return heldClipboard !== null ? heldClipboard.text : await clipboard.readText();
}
// A page's last right-click by guest (M9 fix 1178): the selection and
// the menu sent, so a row acts once on the right-click it came from and
// a held clipboard gets the selection's text, which the guest's own copy
// would put on the person's clipboard instead.
const guestMenus = new Map<number, { selection: string; menu: GuestMenu }>();
// M9 fix 1209: when each browser page last heard a press or a key from the person, for the mailto gate (MAILTO_PRESS_MS).
const guestPressAt = new Map<number, number>();
// M9 fix 1193: each window's last misspelt word under a right-click, so Add to dictionary takes only the word the menu showed.
const windowSpells = new Map<number, string>();
ipcMain.handle('emerald:spell-add-word', (event, word: string) => {
  if (typeof word !== 'string' || word === '' || windowSpells.get(event.sender.id) !== word) return false;
  windowSpells.delete(event.sender.id);
  // Electron also writes the word to the OS custom dictionary, so a
  // harness holds it to the log rather than touch the person's own.
  if (process.env['EMERALD_HOME'] !== undefined) {
    log(`dictionary word held under a private EMERALD_HOME: ${word}`);
    return true;
  }
  return event.sender.session.addWordToSpellCheckerDictionary(word);
});
ipcMain.handle('emerald:guest-menu-act', async (event, webContentsId: number, act: GuestMenuAct, word?: string) => {
  const contents = webContents.fromId(webContentsId);
  if (contents === undefined || contents.isDestroyed() || contents.getType() !== 'webview' || contents.hostWebContents !== event.sender) return;
  const kept = guestMenus.get(webContentsId);
  if (kept === undefined) return;
  guestMenus.delete(webContentsId);
  // M9 fix 1192: the same steps on the held clipboard and the person's own;
  // the guest's cut(), copy() and paste() did nothing on a person's window.
  for (const step of guestMenuSteps(act, kept, word)) {
    switch (step.kind) {
      case 'write':
        writeClipboardText(step.text);
        break;
      case 'delete':
        contents.delete();
        break;
      case 'paste': {
        const text = await readClipboardText();
        if (text !== '') await contents.insertText(text);
        break;
      }
      case 'select-all':
        contents.selectAll();
        break;
      case 'spell':
        // The pick typed over the misspelt word when the right-click
        // selected it, as Blink's does on a misspelling: insertText
        // reaches the guest's field from the menu (the held Paste reads
        // it), where replaceMisspelling did nothing on the person's window.
        // With no such selection, today's call, so no text goes in at a
        // bare caret. verify:browser's (c1) reads it since fix 1210.
        if (kept.selection !== '' && kept.selection === kept.menu.misspelled) await contents.insertText(step.word);
        else contents.replaceMisspelling(step.word);
        break;
    }
  }
});
async function writeClipboardPng(png: Buffer): Promise<void> {
  if (heldClipboard !== null) {
    heldClipboard.text = '';
    heldClipboard.image = true;
    heldClipboard.png = png;
    return;
  }
  await clipboard.write([new ClipboardItem({ 'image/png': new Blob([png], { type: 'image/png' }) })]);
}
ipcMain.handle('emerald:clipboard-write', (_event, text: string) => writeClipboardText(text));
ipcMain.handle('emerald:clipboard-write-image', (_event, dataUrl: string) => writeClipboardPng(nativeImage.createFromDataURL(dataUrl).toPNG()));
// Copy image on a picture file (M9 fix 1007). Main reads the file itself:
// the renderer's <img> is on a file: URL, and createFromPath decodes it
// without a canvas. It decodes PNG, JPEG and ICO on Windows and returns an
// empty image for the rest; the empty check keeps the held clipboard from
// saying image: true over nothing, since writeClipboardPng sets it for any
// buffer.
ipcMain.handle('emerald:clipboard-write-image-file', async (_event, file: string) => {
  // Never a network path, for fix 478's reason (isImage refuses one too).
  if (/^[\\/]{2}/.test(file)) return false;
  const img = nativeImage.createFromPath(file);
  if (img.isEmpty()) {
    log(`copy image: nothing decoded from ${file}`);
    return false;
  }
  await writeClipboardPng(img.toPNG());
  return true;
});
// Copy image for the kinds main cannot decode, and the ICO it decodes at the
// wrong size (M9 fix 1111): the file as a data: URL the renderer draws on a
// canvas (a data: picture never taints it, and the page's CSP allows data:,
// not blob:), with the size the file itself declares.
ipcMain.handle('emerald:clipboard-image-data', async (_event, file: string) => {
  // Never a network path, for fix 478's reason; and only the canvas kinds,
  // so this is no general way to read a file's bytes.
  if (typeof file !== 'string' || /^[\\/]{2}/.test(file) || !path.isAbsolute(file) || !CANVAS_COPY_IMAGE.test(file)) return null;
  try {
    const st = await fs.promises.stat(file);
    const buf = st.isFile() ? await readCapped(file, st.size) : null;
    if (buf === null) {
      log(`copy image: ${file} is over ${READ_CAP / 1024 / 1024} MB or not a file`);
      return null;
    }
    return { dataUrl: `data:${imageMime(file)};base64,${buf.toString('base64')}`, size: declaredImageSize(file, buf) };
  } catch (err) {
    log(`copy image: could not read ${file}: ${String(err)}`);
    return null;
  }
});
// The chat box's image paste (M9 fix 721): the clipboard's PNG (the held
// one under a private home) as a thumbnail, and as a file Claude Code is
// handed by its path; with the key route asked for and the real clipboard
// in play the path is null and the renderer sends the key instead, so
// Claude Code reads the clipboard itself.
ipcMain.handle('emerald:clipboard-image', async (_event, keyRoute: boolean) => {
  let png: Buffer | null = null;
  if (heldClipboard !== null) png = heldClipboard.png;
  else {
    for (const item of await clipboard.read()) {
      if (!item.types.includes('image/png')) continue;
      const blob = (await item.getType('image/png')) as Blob;
      png = Buffer.from(await blob.arrayBuffer());
      break;
    }
  }
  if (png === null || png.length === 0) return null;
  const thumb = nativeImage.createFromBuffer(png).resize({ height: 48 }).toDataURL();
  if (keyRoute && heldClipboard === null) return { thumb, path: null };
  return { thumb, path: savePastedPng(path.join(os.tmpdir(), 'emerald-paste'), png, Date.now()) };
});

const RENDERER_LOG_LINES_PER_SECOND = 5;

// id: the layout window it shows, null for the startup window (bound to
// one once the first layout arrives); index: its background spot, the
// startup window's 0 (M9 fix 866).
function createWindow(id: string | null, index: number): void {
  // A verify script's window (cdp.mjs sets EMERALD_WINDOW=background) is
  // shown without taking focus and off the right edge of every display,
  // with no taskbar button, so a run beside the user's own emerald neither
  // covers it nor takes the keyboard from it (M9 fixes 48 and 49). The
  // scripts never depend on the window being seen: they drive the state
  // directly and read it back over CDP, and the page is told it has focus
  // by focus emulation.
  const background = process.env['EMERALD_WINDOW'] === 'background';
  // The frame's title bar is the app's own 26px row (M43, TitleBar.tsx);
  // Windows keeps drawing the caption buttons over its right end, in the
  // chrome colours, so Snap Layouts and the system menu still work. The
  // menu bar goes with the frame; the application menu below stays for
  // its accelerators. The minimum keeps the three columns and the buttons
  // from overlapping at a size nobody works at.
  // M9 fix 1032: the theme too, so a light window's ground and caption
  // buttons are right before the renderer speaks.
  const chrome = chromeOf(currentSkin(), currentTheme().theme);
  // A person's later window opens 32 px down and right of the one they
  // were in (M9 fix 866); no window keeps its size or place yet.
  // A window a drop outside every window opened sits where it was dropped
  // (M9 fix 928). A harness window never reads a drop's place, so it
  // always takes its background spot, never the work area of a display
  // somebody is looking at.
  const dropped = id === null || background ? null : windowDrag.placementFor(id);
  const anchor = id === null || background ? null : (live(lastFocused) ? lastFocused : frontBrowserWindow());
  const cascade = anchor === null ? null : cascadeBounds(anchor.getBounds(), screen.getDisplayMatching(anchor.getBounds()).workArea);
  const at = dropped ?? cascade;
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    ...(at === null ? {} : { x: at.x, y: at.y }),
    minWidth: 640,
    minHeight: 400,
    backgroundColor: chrome.bg,
    titleBarStyle: 'hidden',
    // M9 fix 1023: the overlay off darwin, the traffic lights' place on it.
    ...titleBarOptions(chrome),
    autoHideMenuBar: true,
    show: !background,
    skipTaskbar: background,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // M9 fix 659: the browser pane's <webview>, held to one partition
      // and stripped of node and a preload at its attach (browser-guard.ts).
      webviewTag: true,
    },
  });
  const contentsId = win.webContents.id;
  // M9 fix 1193: a right-click in one of the window's own fields sends its spelling to the page, for the chat box's menu; the box no longer cancels its contextmenu, which is what lets this fire.
  win.webContents.on('context-menu', (_e, params) => {
    if (!params.isEditable) return;
    const spell = windowSpellOf(params);
    if (spell.misspelled === '') windowSpells.delete(contentsId);
    else windowSpells.set(contentsId, spell.misspelled);
    win.webContents.send('emerald:window-spell', spell);
  });
  if (id === null) startup = win;
  else windows.set(id, win);
  spotIndex.set(win, index);
  const look = `the ${currentSkin()} skin, ${currentTheme().theme} theme`;
  log(id === null ? `window opens in ${look}` : `window ${id} opens in ${look}`);
  if (background) {
    // Past the primary display alone was in plain view on a machine with
    // a display to its right (fix 48), so the spot is past the union; a
    // later window sits a window's width further on (fix 866).
    const right = Math.max(...screen.getAllDisplays().map((d) => d.bounds.x + d.bounds.width));
    const spot = backgroundSpot(right, index);
    const w = win;
    // Windows moves the windows of a display that goes away back onto one
    // that is there, and a harness window was found over the user's own
    // ten minutes into a run that way; the spot is held for as long as the
    // window lives. The guard on the position is what stops the handler's
    // own setPosition from firing it again.
    w.on('move', () => {
      const [x, y] = w.getPosition();
      if (x !== spot[0] || y !== spot[1]) w.setPosition(spot[0], spot[1]);
    });
    w.setPosition(spot[0], spot[1]);
    w.showInactive();
    log(`background window${id === null ? '' : ` ${id}`} at ${spot[0]},${spot[1]}, past displays ending at ${right}`);
  }
  // The title row hides in full screen (TitleBar.tsx). Windows leaves the
  // caption buttons drawn and the overlay's visible flag true under both
  // the F11 kind and the Fullscreen API kind, so the page is told here;
  // a reload while full screen asks again on load.
  const w = win;
  let htmlFullscreen = false;
  const tellFullscreen = () => {
    if (!w.isDestroyed()) w.webContents.send('emerald:message', { type: 'window.fullscreen', on: w.isFullScreen() || htmlFullscreen } satisfies RendererPush);
  };
  w.on('enter-full-screen', tellFullscreen);
  w.on('leave-full-screen', tellFullscreen);
  w.on('enter-html-full-screen', () => { htmlFullscreen = true; tellFullscreen(); });
  w.on('leave-html-full-screen', () => { htmlFullscreen = false; tellFullscreen(); });
  w.webContents.on('did-finish-load', tellFullscreen);
  // M9 fix 527: a reload (a main-frame commit; never a navigation the
  // will-navigate guard below refused) or a crashed page holds `emerald
  // open` requests until the new page says it listens, rather than
  // sending them to a page whose listener is not installed yet.
  w.webContents.on('did-navigate', () => {
    listening.delete(contentsId);
    openRelay.loading();
  });
  w.webContents.on('render-process-gone', () => {
    listening.delete(contentsId);
    openRelay.loading();
  });
  // The window in front for the layout (M9 fix 866): a focus tells the
  // daemon, whose current tab follows.
  w.on('focus', () => {
    lastFocused = w;
    const wid = windowIdOf(w.webContents);
    if (wid !== null && windowsKept()) client.request('window.front', { windowId: wid }).catch((err: unknown) => log(`window.front for ${wid} failed: ${String(err)}`));
  });
  w.on('session-end', () => {
    quitting = true;
  });
  taskbar.add(contentsId, w);
  windowDrag.attach(w);
  // M9 fix 355: the renderer's warnings and errors reach main.log, so a
  // fallen-back terminal renderer or a failed IPC in the installed build
  // leaves a line somebody can read (its devtools console is nobody's).
  // Capped, since a page in a loop would otherwise fill the log: five
  // lines a second, then one line saying how many more went.
  let consoleSecond = 0;
  let consoleLines = 0;
  let consoleDropped = 0;
  const sayDropped = () => {
    if (consoleDropped > 0) log(`renderer: ${consoleDropped} more lines dropped this second`);
    consoleDropped = 0;
  };
  w.webContents.on('console-message', (details) => {
    if (details.level !== 'warning' && details.level !== 'error') return;
    const second = Math.floor(Date.now() / 1000);
    if (second !== consoleSecond) {
      sayDropped();
      consoleSecond = second;
      consoleLines = 0;
    }
    if (consoleLines >= RENDERER_LOG_LINES_PER_SECOND) {
      // The count is said a second on even when the burst was the last
      // thing the page wrote.
      if (consoleDropped === 0) setTimeout(sayDropped, 1000);
      consoleDropped++;
      return;
    }
    consoleLines++;
    log(rendererLogLine(details.level, details.message, details.sourceId, details.lineNumber));
  });
  win.on('closed', () => {
    windowSpells.delete(contentsId);
    // M9 fix 866: the window's own holds go with it; the layout loses
    // its record (and its tabs) only when the person closed it, another
    // window is still open and the app is not quitting.
    const wid = [...windows.entries()].find(([, x]) => x === w)?.[0] ?? null;
    if (wid !== null) windows.delete(wid);
    if (startup === w) startup = null;
    if (lastFocused === w) lastFocused = null;
    spotIndex.delete(w);
    listening.delete(contentsId);
    taskbar.remove(contentsId);
    for (const sessionId of broker.drop(contentsId)) client.request('pty.detach', { sessionId }).catch(() => {});
    if (allWindows().length === 0) {
      watchers.close();
      gitLogWatcher.close();
      historyWatcher.close();
      return;
    }
    watchers.set(folderSets.drop(contentsId));
    gitLogWatcher.set(gitSets.drop(contentsId));
    historyOn.delete(contentsId);
    historyWatcher.set(historyOn.size > 0);
    if (closedByLayout.has(w) || wid === null) return;
    if (quitting) {
      log(`window ${wid} closed with the app quitting: kept for the next start`);
      return;
    }
    if (!windowsKept()) return;
    const tabs = lastLayout === null ? 0 : (windowsOf(lastLayout).find((x) => x.id === wid)?.tabIds.length ?? 0);
    client.request('window.close', { windowId: wid }).then(
      () => log(`window ${wid} closed: its ${tabs} tabs closed, their sessions kept`),
      () => log(`window ${wid} closed while emmerd was away; its record stays`),
    );
  });
  // A file dropped where nothing handles the drop would navigate the window
  // to it, blanking the app. The renderer accepts a folder on a pane and
  // nothing else; every other navigation is refused here.
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  // No window of emerald's is ever opened for the page (M9 fix 477, the
  // ledger's H7): Monaco's Ctrl+click on a URL runs window.open, and so
  // did a middle-click on a markdown link, which put a remote page in an
  // Electron window. An http or https URL goes to the browser through the
  // same path as a link's (held to the log under a private EMERALD_HOME);
  // everything is denied a window. M9 fix 659: a browser pane's page gets
  // the same handler (denyWindows, below).
  denyWindows(win.webContents);
  const devUrl = process.env['ELECTRON_RENDERER_URL'];
  // A window opened from a record carries its id on its URL, which is how
  // its page and the harness tell it apart (M9 fix 866).
  if (devUrl !== undefined) {
    void win.loadURL(id === null ? devUrl : `${devUrl}?window=${encodeURIComponent(id)}`);
  } else {
    void win.loadFile(path.join(__dirname, '../renderer/index.html'), id === null ? {} : { query: { window: id } });
  }
}

// M9 fix 355: EMERALD_INSPECT_PORT puts the devtools server on a port so
// the installed window can be attached and profiled; inspect.ts says
// when the variable yields (the harness names a port on the command
// line). The switch must be appended before the app is ready.
const inspect = inspectPort(process.env, process.argv);
if (inspect.port !== null) {
  app.commandLine.appendSwitch('remote-debugging-port', String(inspect.port));
  log(`inspect port ${inspect.port} on 127.0.0.1`);
} else if (inspect.reason !== 'not asked') {
  log(`inspect port: ${inspect.reason}`);
}
// A launch with a file or a folder on its command line (M9 fixes 342 and
// 853): launch-argument.ts says how it is read and why a launch that does
// not get the lock hands its path over and quits.
const launch = launchArgument(process.argv, app.isPackaged, (p) => {
  try {
    return fs.statSync(p);
  } catch {
    return null;
  }
});
// M9 fix 866: a launch with no argument hands over as well, and the running process opens a new window for it. A harness window goes on without the lock as before: a relaunch right after a kill meets the killed window's lock for a moment (docs/GOTCHAS.md, fixes 258 to 273) and would otherwise quit with nothing open. `window` tells the holder whether this launch hands over for a new window, so a harness relaunch that meets a dying holder opens nothing in it.
const asksWindow = launch === null && process.env['EMERALD_WINDOW'] !== 'background';
let holdsLock = app.requestSingleInstanceLock({ path: launch?.path ?? null, kind: launch?.kind ?? null, window: asksWindow });
const handedOver = !holdsLock && (launch !== null || asksWindow);
log(`single-instance lock ${holdsLock ? 'held' : 'not held'}${launch === null ? '' : `, launched with ${launchLabel(launch)}`}`);
// The open a launch asks for: a file, or a folder to open a new tab on
// with a Claude or a shell (fix 853).
function launchOpen(p: string, kind: LaunchKind): OpenRequest {
  return { path: p, pane: false, launch: true, ...(kind === 'file' ? {} : { kind }) };
}
if (handedOver) {
  log(launch === null ? 'a new window handed to the running window; quitting' : `${launchLabel(launch)} handed to the running window; quitting`);
  app.quit();
} else {
  if (launch !== null) openRelay.open(launchOpen(launch.path, launch.kind));
  app.on('second-instance', (_event, _argv, _cwd, additionalData) => {
    const data = additionalData as { path?: unknown; kind?: unknown; retry?: unknown; window?: unknown } | undefined;
    // A window that went on without the lock asking again (below) is not
    // a launch, and opens nothing here.
    if (data?.retry === true) return;
    const p = data?.path;
    if (typeof p !== 'string') {
      // Only a launch that handed over asks for a window; a harness
      // window, or an older build's launch, goes on as a process of its own.
      if (data?.window !== true) return;
      log('a new window from a second launch');
      void openNewWindow('a second launch');
      return;
    }
    // A second launch from an older build sends { path } alone, a file.
    const kind: LaunchKind = data?.kind === 'claude' || data?.kind === 'shell' ? data.kind : 'file';
    log(`${launchLabel({ path: p, kind })} from a second launch`);
    openRelay.open(launchOpen(p, kind));
  });
  // A window that went on without the lock (another window holds it, or
  // a killed one's singleton had not gone yet) asks again for a while,
  // so that once the holder is gone this window takes the double-clicks.
  if (!holdsLock) {
    let tries = 0;
    const again = () => {
      if (holdsLock || tries >= 20) return;
      tries++;
      holdsLock = app.requestSingleInstanceLock({ path: null, retry: true });
      if (holdsLock) {
        log(`single-instance lock held on try ${tries + 1}`);
        // Now this process owns the layout's windows (M9 fix 866).
        reconcile(lastLayout);
      }
      // Said once at the last try (M9 fix 480, L40), so a later
      // double-click that opens a second main process has a line to
      // explain it.
      else if (tries >= 20) log(`single-instance lock still not held after ${tries + 1} tries; giving up`);
      else setTimeout(again, 1000);
    };
    setTimeout(again, 1000);
  }
}

// No window of emerald's for a page (M9 fix 477): an http or https URL
// goes to the browser (held to the log under a private EMERALD_HOME),
// anything else is refused, and no window opens either way.
// M9 fix 673: onAttempt hears every URL handed over, sent or refused, so
// emmer browser events can say a page tried to open a window.
// M9 fix 894: with signInParent, a popup to a sign-in host (browser-guard.ts) opens as a child of the window holding the page, in the page's session, with window.opener kept, so the host's hand-back reaches the page.
function denyWindows(contents: WebContents, onAttempt?: (url: string) => void, signInParent?: () => BrowserWindow | null): void {
  contents.setWindowOpenHandler(({ url }) => {
    onAttempt?.(url);
    if (signInParent !== undefined && signInPopup(url, signInTestPrefix)) {
      const parent = signInParent();
      if (live(parent) && allWindows().includes(parent)) {
        const prefs: Record<string, unknown> = {};
        forceGuestPreferences(prefs);
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            parent,
            ...signInBounds(parent.getBounds()),
            show: process.env['EMERALD_WINDOW'] !== 'background',
            autoHideMenuBar: true,
            minimizable: false,
            maximizable: false,
            fullscreenable: false,
            webPreferences: { ...prefs, session: contents.session },
          },
        };
      }
    }
    if (/^https?:/i.test(url) || mailtoHandedOver(url, guestPressAt.get(contents.id), Date.now())) void openExternal(url, log).catch((err: unknown) => log(`open ${url} failed: ${err instanceof Error ? err.message : String(err)}`));
    else log(`window.open refused: ${url}`);
    return { action: 'deny' };
  });
}

// M9 fix 894: a harness flag, as EMERALD_OPEN_LOG is: verify:browser's fixture is not a sign-in host, so under a private EMERALD_HOME this URL prefix counts as one.
const signInTestPrefix = process.env['EMERALD_HOME'] !== undefined ? (process.env['EMERALD_SIGNIN_TEST_PREFIX'] ?? null) : null;
// The sign-in windows' web contents (M9 fix 894), which web-contents-created lets follow links on the web as a guest does.
const signInWindows = new WeakSet<WebContents>();

// A sign-in window just opened from a page (M9 fix 894): a dialog with no
// menu and no key rules (the chords act on the window hosting a pane, and
// a window has no hostWebContents, so under them a key typed into the
// form would be swallowed); its own popups go to the system browser, and
// it closes with the page that opened it.
function wireSignInWindow(win: BrowserWindow, opener: WebContents, url: string): void {
  signInWindows.add(win.webContents);
  win.removeMenu();
  denyWindows(win.webContents);
  // It opened hidden, centred on a parent that is itself off screen, so a
  // harness run never puts it in front of the person.
  if (process.env['EMERALD_WINDOW'] === 'background') win.showInactive();
  log(`browser: sign-in window opened: ${win.webContents.getURL() || url}`);
  win.on('closed', () => log('browser: sign-in window closed'));
  opener.once('destroyed', () => {
    if (!win.isDestroyed()) win.close();
  });
}

// The app's chords while a page has the keyboard (M9 fix 670, guest-keys.ts).
// The renderer sends its chords and prefix at install and on each change
// of the prefix, and whether its prefix or cheat sheet is up.
const guestKeys = new GuestKeys();
ipcMain.on('emerald:keys-configure', (_event, chords: GuestChord[], prefix: GuestChord) => guestKeys.configure(chords, prefix));
ipcMain.on('emerald:keys-armed', (_event, on: boolean) => guestKeys.setArmed(on));

// Design Mode (M9 fix 674, design-wire.ts): the grab on a pane's guest,
// found as emmer browser's driver registered it, and its C, S and
// Escape caught ahead of the chords.
const designMode = wireDesignMode({
  log,
  home: path.resolve(emeraldHomeOf(process.env)),
  isWindow: isWindowContents,
  guestFor: (paneId) => browserDriver.guestFor(paneId),
  // To the window hosting the page (M9 fix 866).
  note: (text, guest) => {
    const host = guest.isDestroyed() ? null : guest.hostWebContents;
    if (host !== null && host !== undefined && !host.isDestroyed()) host.send('emerald:design-note', text);
  },
  writeText: writeClipboardText,
  writePng: writeClipboardPng,
});

// M9 fix 927: a pane's, a row's or a layout tab's drag carried from one
// window to another; fix 928: one dropped outside every window opens a
// window there, as openNewWindow opens one.
const windowDrag = wireWindowDrag({
  log,
  dragOut: (contents, files) => fileDragOut(contents, files, log),
  windows: allWindows,
  idOf: windowIdOf,
  lift: liftWindow,
  layout: () => lastLayout,
  kept: windowsKept,
  openTab: async (tabId) => {
    const { layout, windowId } = await client.request('window.open', { tabId });
    lastLayout = layout;
    reconcile(layout);
    return windowId;
  },
});

// The rules a key pressed in a page goes through, in order, the first
// answer winning: Design Mode's grab keys, then the chords.
type GuestInputRule = (contents: WebContents, input: Electron.Input) => GuestVerdict | null;
const guestInputRules: GuestInputRule[] = [designMode.guestRule, (_contents, input) => guestKeys.decide(input)];

function onGuestInput(contents: WebContents, e: Electron.Event, input: Electron.Input): void {
  let verdict: GuestVerdict = 'page';  for (const rule of guestInputRules) {
    const v = rule(contents, input);
    if (v !== null) {
      verdict = v;
      break;
    }
  }
  if (verdict === 'page') return;
  if (verdict === 'window' || verdict === 'window-and-page') {
    // The window hosting the page (M9 fix 866).
    const host = contents.hostWebContents;
    if (host !== null && host !== undefined && !host.isDestroyed()) {
      host.send('emerald:guest-key', { code: input.code, ctrlKey: input.control, shiftKey: input.shift, altKey: input.alt, metaKey: input.meta });
    }
  }
  if (verdict === 'window-and-page') return;
  e.preventDefault();
  // A reload pressed in a page reloads the page, never the whole window,
  // whether or not the menu's accelerator would have fired.
  if (verdict === 'reload') contents.reload();
  else if (verdict === 'reload-hard') contents.reloadIgnoringCache();
}

// Every web contents, not the main window's alone (M9 fix 477): none may
// navigate away from what the main process loaded into it, and none may
// attach a <webview>. The main window's own handlers are in createWindow.
// M9 fix 659 narrows the attach to the browser pane's: a <webview> on the
// main window under persist:emerald-browser alone, with node, a preload
// and a webview tag of its own stripped (forceGuestPreferences); a webview
// off the main window or on any other partition is still refused. A page
// in that webview follows its own links on the web, never to a file: or
// javascript: URL, and opens no window.
app.on('web-contents-created', (_event, contents) => {
  if (contents.getType() === 'webview') {
    denyWindows(
      contents,
      (url) => browserDriver.record(contents, { at: Date.now(), kind: 'window', url }),
      () => {
        const host = contents.hostWebContents;
        return host === null || host === undefined || host.isDestroyed() ? null : BrowserWindow.fromWebContents(host);
      },
    );
    // It fires only for an allowed popup, so only for a sign-in window.
    contents.on('did-create-window', (win, details) => wireSignInWindow(win, contents, details.url));
    contents.on('will-navigate', (e, url) => {
      if (guestNavigationAllowed(url, contents.getURL())) return;
      // M9 fix 896: a page's own history.back() raises will-navigate too, from the web page it leaves, so a page from the disk already in this guest's history (exactly that URL) is let back in.
      if (isLocalPageUrl(url) && contents.navigationHistory.getAllEntries().some((entry) => entry.url === url)) return;
      e.preventDefault();
      // M9 fix 1209: a mailto: link the person just pressed or typed into goes to the system's mail app with no error line; one a page's script opens alone falls through to the refusal, today's line.
      if (mailtoHandedOver(url, guestPressAt.get(contents.id), Date.now())) {
        void openExternal(url, log).catch((err: unknown) => log(`open ${url} failed: ${err instanceof Error ? err.message : String(err)}`));
        return;
      }
      log(`browser: navigation refused: ${url}`);
      // M9 fix 967: the pane's error line says it, from the one rule that refuses, since only main reads the guest's live history.
      const host = contents.hostWebContents;
      if (host !== null && host !== undefined && !host.isDestroyed()) host.send('emerald:guest-refused', { webContentsId: contents.id, url });
    });
    // M9 fix 896: a frame inside a page is held to the same rule for a page from the disk, so a web page cannot frame one into itself (the handler's frame-ancestors says the same). A subframe's web navigation stays the page's own business, as it was.
    contents.on('will-frame-navigate', (e) => {
      if (e.isMainFrame) return;
      const from = e.initiator?.url ?? contents.getURL();
      if (guestNavigationAllowed(e.url, from) || !isLocalPageUrl(e.url)) return;
      e.preventDefault();
      log(`browser: navigation refused: ${e.url}`);
      // M9 fix 987: the pane's error line says a frame was refused, rather than the page showing an empty frame alone.
      const host = contents.hostWebContents;
      if (host !== null && host !== undefined && !host.isDestroyed()) host.send('emerald:guest-refused', { webContentsId: contents.id, url: e.url, frame: true });
    });
    contents.on('before-input-event', (e, input) => onGuestInput(contents, e, input));
    // A press or a key in the page, for presence (the window's own
    // listeners never hear a page's input) and for the click that
    // focuses the page's pane. Mouse moves are left out.
    contents.on('input-event', (_e, input) => {
      const kind = input.type === 'mouseDown' ? 'mouse' : input.type === 'keyDown' || input.type === 'rawKeyDown' ? 'key' : null;
      if (kind === null) return;
      // emmer browser's own click or key (M9 fix 672) is not the person:
      // it must not focus the page's pane or count as presence, nor does it open the person's mail app (M9 fix 1209).
      if (browserDriver.dispatching(contents)) return;
      guestPressAt.set(contents.id, Date.now());
      const host = contents.hostWebContents;
      if (host === null || host === undefined || host.isDestroyed()) return;
      host.send('emerald:guest-input', { webContentsId: contents.id, kind });
    });
    // M9 fix 1178: a right-click in the page opens the window's own menu;
    // Electron draws none of its own, so before this it did nothing.
    contents.on('context-menu', (_e, params) => {
      if (browserDriver.dispatching(contents)) return;
      const host = contents.hostWebContents;
      if (host === null || host === undefined || host.isDestroyed()) return;
      const menu = guestMenuOf(contents.id, params, heldClipboard);
      guestMenus.set(contents.id, { selection: params.selectionText, menu });
      host.send('emerald:guest-menu', menu);
    });
    contents.once('destroyed', () => {
      guestMenus.delete(contents.id);
      guestPressAt.delete(contents.id);
    });
    return;
  }
  // A sign-in window (M9 fix 894) follows links on the web as a guest does; it is added to the set at did-create-window, before any navigation its page makes, and the set is read at each navigation.
  contents.on('will-navigate', (e, url) => {
    // M9 fix 896: from the page navigating, since the sign-in window shares the pane's session and so reaches the emerald-file: handler.
    if (signInWindows.has(contents) && guestNavigationAllowed(url, contents.getURL())) return;
    e.preventDefault();
    if (signInWindows.has(contents)) log(`browser: navigation refused: ${url}`);
  });
  contents.on('will-attach-webview', (e, webPreferences, params) => {
    const refusal = attachRefusal({ partition: params['partition'], src: params['src'], fromMain: isWindowContents(contents) });
    if (refusal !== null) {
      e.preventDefault();
      log(`webview refused: ${refusal}`);
      return;
    }
    forceGuestPreferences(webPreferences as unknown as Record<string, unknown>);
    // A profile's partition (M9 fix 673) is held to the same rules.
    ensureBrowserSession(params['partition']!);
  });
});

// The browser pane's partition (M9 fix 659) grants a page nothing but
// a sanitized clipboard write: no camera, microphone, location or
// notifications from a page beside the shells. M9 fix 673: each
// profile's partition the same, once each, and a download from any of
// them saved to the home's downloads folder with no dialog.
// M9 fix 895: and each sends Chrome's own user agent (browser-guard.ts).
const browserSessions = new Set<string>();
function ensureBrowserSession(partition: string): void {
  if (browserSessions.has(partition)) return;
  browserSessions.add(partition);
  const browserSession = session.fromPartition(partition);
  const agent = chromeUserAgent(browserSession.getUserAgent());
  browserSession.setUserAgent(agent);
  log(`browser: ${partition} sends ${agent}`);
  browserSession.setPermissionRequestHandler((_wc, permission, done) => {
    const ok = permission === 'clipboard-sanitized-write';
    if (!ok) log(`browser: permission ${permission} refused`);
    done(ok);
  });
  browserSession.setPermissionCheckHandler((_wc, permission) => permission === 'clipboard-sanitized-write');
  browserSession.on('will-download', (_e, item, wc) => browserDriver.download(item, wc));
  // M9 fix 896: every browser partition serves a page from the disk; the
  // app's own windows' default session never does.
  browserSession.protocol.handle(LOCAL_PAGE_SCHEME, (request) => serveLocalPage(request));
  // Chromium applies no Cross-Origin-Resource-Policy to a scheme handler's
  // answer and sends it no Sec-Fetch-Site (both read in fix 896's probe:
  // a web page's <img> of a local file loaded), so a subresource of a page
  // from the disk is held here to a frame of the same root id. A frame's
  // own navigation is the will-navigate and will-frame-navigate guards'.
  browserSession.webRequest.onBeforeRequest({ urls: [`${LOCAL_PAGE_SCHEME}://*/*`] }, (details, done) => {
    const allowed = localRequestAllowed(details.url, details.resourceType, details.frame?.url ?? '');
    if (!allowed) log(`browser: local page refused (another origin's ${details.resourceType}): ${details.url} from ${details.frame?.url ?? '(no frame)'}`);
    done({ cancel: !allowed });
  });
}

// M9 fix 896: the scheme a page from the disk is served on (local-page.ts). Standard, so a page's relative links and its own origin work and each root id is an origin of its own; secure, so it is a secure context as https is; fetch, so the page can read its own files; stream, for its video and audio. Not corsEnabled: a page of another origin cannot read it.
protocol.registerSchemesAsPrivileged([{ scheme: LOCAL_PAGE_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);

// Each root id main has served (M9 fix 896), so a page that linked out to the web comes Back to its folder after its record dropped the root; for the process's life.
const localRoots = new Map<string, string>();
function localRootOf(rootId: string): string | null {
  const root = localRootIn(lastLayout, rootId) ?? localRoots.get(rootId) ?? null;
  if (root !== null) localRoots.set(rootId, root);
  return root;
}

async function serveLocalPage(request: GlobalRequest): Promise<Response> {
  try {
    const a = await answerLocalPage(request.url, request.method, localRootOf);
    if (a.status === 200) {
      const body = request.method === 'HEAD' ? null : (Readable.toWeb(fs.createReadStream(a.file)) as ReadableStream);
      return new Response(body, { status: 200, headers: { ...LOCAL_PAGE_HEADERS, 'Content-Type': a.type } });
    }
    if (a.log) log(`browser: local page refused (${a.status} ${a.reason}): ${request.url}`);
    return new Response(a.body, { status: a.status, headers: { ...LOCAL_PAGE_HEADERS, 'Content-Type': a.type } });
  } catch (err) {
    log(`browser: local page failed: ${request.url}: ${err instanceof Error ? err.message : String(err)}`);
    return new Response('refused: could not read', { status: 500, headers: { ...LOCAL_PAGE_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

app.whenReady().then(() => {
  if (handedOver) return;
  ensureBrowserSession(BROWSER_PARTITION);
  // Electron's default menu binds Ctrl+0, Ctrl+= and Ctrl+- to page zoom
  // in the main process, before the renderer ever sees the keys; the
  // renderer uses them for the terminal text size instead. Reload, the
  // devtools and full screen keep their keys. The two reloads are items of
  // their own so the file open relay holds from the click (M9 fix 549).
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      // M9 fix 1023: on a Mac the app menu first, for Quit and Cmd+Q.
      ...menuHead(),
      { role: 'fileMenu' },
      { role: 'editMenu' },
      {
        label: 'View',
        submenu: [
          { label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => { const w = menuWindow(); if (w !== null) reloadHolding(w.webContents, openRelay, false); } },
          { label: 'Force Reload', accelerator: 'Shift+CmdOrCtrl+R', click: () => { const w = menuWindow(); if (w !== null) reloadHolding(w.webContents, openRelay, true); } },
          { role: 'toggleDevTools' },
          { type: 'separator' },
          { role: 'togglefullscreen' },
        ],
      },
      { role: 'windowMenu' },
    ]),
  );
  if (launchInGap()) {
    // M9 fix 408: the word is with a worker outside this process now, so
    // there is nothing to wait for; the installer is about to take this
    // exe anyway.
    app.quit();
    return;
  }
  client.start();
  // Registered here, after the handed-over and gap launches have quit, so
  // those write no will-quit line (M9 fix 657).
  app.on('will-quit', onWillQuit);
  // M9 fix 866: a window closing while the app quits keeps its record.
  // The line (M9 fix 1260) dates the quit at an update: the gap from the
  // updater's `installer spawned` to it is main's loop held after the spawn.
  app.on('before-quit', () => {
    log('before-quit');
    quitting = true;
  });
  // M9 fix 671: whether Electron got past the app's last event. A slow
  // exit with this line is Chromium's own shutdown after it; one without
  // it is something in before-quit or will-quit. Here and not beside
  // window-all-closed, so a handed-over or gap launch writes none.
  app.on('quit', (_event, exitCode) => log(`quit, exit code ${exitCode}`));
  // M9 fix 1032: the theme's OS half, before the first window so its first
  // frame is right. EMERALD_SYSTEM_THEME_FILE stands a text file in for
  // Windows' answer under a verify run, which must never flip the person's
  // own setting. 'updated' fires on a real flip and on every themeSource
  // set; the focus read catches a flip whose event went missing. Both are
  // idempotent (themeUpdated answers only when the resolved theme moved).
  const stub = process.env['EMERALD_SYSTEM_THEME_FILE'];
  const native = stub === undefined || stub === '' ? nativeTheme : fileNativeTheme(stub);
  const themeAtStart = attachNativeTheme(native);
  log(`theme pick ${themeAtStart.pick}: ${themeAtStart.theme} now${stub === undefined || stub === '' ? '' : ` (stubbed by ${stub})`}`);
  // M9 fix 1073: main's log says which path did the work, so a live flip
  // can be read back. Only a call that moved the theme logs, since focus
  // fires constantly and every pick fires updated; the first path to see a
  // flip logs it and the second finds nothing moved. The words say Windows
  // on a Mac too, as the menu's Follow Windows does.
  const followTheme = (by: 'updated' | 'focus') => {
    const next = themeUpdated();
    if (next === null) return;
    log(`theme followed Windows to ${next.theme} on ${by}`);
    themeChanged(next);
  };
  native.on('updated', () => followTheme('updated'));
  app.on('browser-window-focus', () => followTheme('focus'));
  createWindow(null, 0);
  // A layout that arrived before the window (it never does, the connect
  // being async) is applied now.
  reconcile(lastLayout);
  installHooksOnFirstLaunch();
  updater.start();
  watchPresence();
});

// Presence (M9 fix 245): the lock screen, sleep and the idle clock, posted
// to the daemon as presence.away and presence.back so the waiting the
// activity view counts is docked by the time nobody could have answered.
// The daemon writes the app window's own coming and going itself; this
// is for the box left on with the app open. A daemon before level 47
// has no such request, so the post is skipped, and a post that fails
// (the pipe dropped mid-edge) is one log line, since the next edge posts
// again on its own.
const PRESENCE_LEVEL = 47;
const presence = new PresenceTracker();
function postPresence(edge: 'away' | 'back' | null): void {
  if (edge === null) return;
  const level = client.daemonInfo?.featureLevel ?? 0;
  if (level < PRESENCE_LEVEL) return;
  client.request(edge === 'away' ? 'presence.away' : 'presence.back', {}).catch((err: unknown) => log(`presence.${edge} failed: ${String(err)}`));
}
function watchPresence(): void {
  const floorMs = awayAfterMs();
  if (floorMs === null) {
    log('presence watching off under a private EMERALD_HOME (set EMERALD_AWAY_AFTER_MS to turn it on)');
    return;
  }
  powerMonitor.on('lock-screen', () => postPresence(presence.set('locked', true)));
  powerMonitor.on('unlock-screen', () => postPresence(presence.set('locked', false)));
  powerMonitor.on('suspend', () => postPresence(presence.set('asleep', true)));
  powerMonitor.on('resume', () => postPresence(presence.set('asleep', false)));
  // Polled, since the idle time is a question and not an event; often
  // enough that a short floor set by a script trips within a few ticks.
  const pollMs = Math.min(IDLE_POLL_MS, Math.max(500, Math.floor(floorMs / 4)));
  const timer = setInterval(() => postPresence(presence.set('idle', powerMonitor.getSystemIdleTime() * 1000 >= floorMs)), pollMs);
  timer.unref();
  // A reconnect (the daemon restarted) meets a daemon that read the
  // window's hello as back; an absence still held is posted again.
  client.on('connected', () => {
    if (presence.away) postPresence('away');
  });
}
// A reconnect (M9 fix 285) posts the windows still capped again. A
// restarted daemon has already replayed its capped lines from the
// activity log at start, so the re-post is normally a no-op
// (`recordCapped` answers false to a band already open); it matters only
// when the log lost the line.
client.on('connected', () => postUsageEdges(cappedNow(lastUsage)));
// M9 fix 1242: the one keep-awake hold for the app (keep-awake.ts).
// This PC's daemon is told the setting and how to start the holder (M9 fix 1262); a host's never is.
wireKeepAwake(client, { blocker: powerSaveBlocker, ipc: ipcMain, app }, log, {
  level: () => client.daemonInfo?.featureLevel ?? 0,
  holder: holderCommand(process.execPath, app.isPackaged, __dirname),
});

// M9 fix 657: app.quit() (the updater's restart through quitAndInstall,
// the File menu's Exit) closes the windows and goes to will-quit with no
// window-all-closed, so the line below would never be written on those
// paths, which are where an exit hang costs most (the installer waits on
// the exe). The flag keeps a close through window-all-closed to its one line.
let windowsClosed = false;

app.on('window-all-closed', () => {
  // M9 fix 1257: a forward's ssh -N reads no stdin, so nothing else ends it.
  forwards.endAll('the app quit');
  windowsClosed = true;
  client.stop();
  // What is still alive in the main process at the quit, so a build that
  // stays running with no window (M9 fix 243 met one) names its holder
  // in the log rather than leaving it to be guessed.
  log(`window-all-closed; active resources: ${process.getActiveResourcesInfo().join(', ') || 'none'}`);
  app.quit();
});

// client.stop() is a no-op after the updater's stopDaemon (pipe-client.ts
// already set `stopped`; stop() only ends the socket again).
function onWillQuit(): void {
  // M9 fix 1257: the quit paths with no window-all-closed (the updater's, the File menu's Exit) end the forwards too.
  forwards.endAll('the app quit');
  if (windowsClosed) return;
  client.stop();
  log(`will-quit; active resources: ${process.getActiveResourcesInfo().join(', ') || 'none'}`);
}
