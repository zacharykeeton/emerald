import { decodeRequestError } from '../main/request-error.ts';
import { fanOut } from '../main/ipc-fan-out.ts';
import { contextBridge, ipcRenderer, webFrame, webUtils } from 'electron';
import type { IpcRendererEvent } from 'electron';
import type { BrowserAsk, BrowserDriveState, FilesProgress, FireAndForget, GuestKey, GuestMenu, HooksStatus, OpenExtra, RendererPush, EmeraldApi, ThemeState, WindowDragTarget, WindowSpell } from './api.ts';
import type { NotifyAction } from './api.ts';

// M9 fix 1137: one listener per channel, fanned out, so Node's count stays at one; ipc-fan-out.ts warns at 50 handlers instead.
const filesChanged = fanOut<[string, { renamed: boolean } | undefined]>('emerald:files-changed');
ipcRenderer.on('emerald:files-changed', (_event: IpcRendererEvent, dir: string, info?: { renamed: boolean }) => filesChanged.emit(dir, info));
const rendererPush = fanOut<[RendererPush]>('emerald:message');
ipcRenderer.on('emerald:message', (_event: IpcRendererEvent, msg: RendererPush) => rendererPush.emit(msg));

const api: EmeraldApi = {
  // M9 fix 900: the window's zoom, VS Code's Ctrl+= and Ctrl+-.
  zoom: { set: (level) => webFrame.setZoomLevel(level), level: () => webFrame.getZoomLevel(), factor: () => webFrame.getZoomFactor() },
  // emmer browser (M9 fixes 672 and 673): main checks the guest is this
  // window's webview before it takes the registration.
  browser: {
    guest: (paneId, webContentsId) => ipcRenderer.send('emerald:browser-guest', paneId, webContentsId),
    onDrive: (handler) => {
      const listener = (_e: IpcRendererEvent, paneId: string, state: BrowserDriveState) => handler(paneId, state);
      ipcRenderer.on('emerald:browser-drive', listener);
      return () => ipcRenderer.off('emerald:browser-drive', listener);
    },
    resume: (paneId) => ipcRenderer.send('emerald:browser-resume', paneId),
    onTakeFocus: (handler) => {
      const listener = (_e: IpcRendererEvent, paneId: string, token: number) => handler(paneId, token);
      ipcRenderer.on('emerald:browser-take-focus', listener);
      return () => ipcRenderer.off('emerald:browser-take-focus', listener);
    },
    tookFocus: (token, ok) => ipcRenderer.send('emerald:browser-took-focus', token, ok),
    // M9 fix 1235: the ask on a paused page, drawn as a strip and answered.
    onAsk: (handler) => {
      const listener = (_e: IpcRendererEvent, paneId: string, ask: BrowserAsk | null) => handler(paneId, ask);
      ipcRenderer.on('emerald:browser-ask', listener);
      return () => ipcRenderer.off('emerald:browser-ask', listener);
    },
    asked: (token, answer) => ipcRenderer.send('emerald:browser-asked', token, answer),
    // M9 fix 1236: the ask's wait as set on the app menu, told to main.
    askWait: (seconds) => ipcRenderer.send('emerald:browser-ask-wait', seconds),
    onZoom: (handler) => {
      const listener = (_e: IpcRendererEvent, paneId: string, level: number) => handler(paneId, level);
      ipcRenderer.on('emerald:browser-zoom', listener);
      return () => ipcRenderer.off('emerald:browser-zoom', listener);
    },
  },
  keys: {
    configure: (chords, prefix) => ipcRenderer.send('emerald:keys-configure', chords, prefix),
    armed: (on) => ipcRenderer.send('emerald:keys-armed', on),
    onGuestKey: (handler) => {
      const listener = (_e: IpcRendererEvent, key: GuestKey) => handler(key);
      ipcRenderer.on('emerald:guest-key', listener);
      return () => ipcRenderer.off('emerald:guest-key', listener);
    },
    onGuestInput: (handler) => {
      const listener = (_e: IpcRendererEvent, hit: { webContentsId: number; kind: 'mouse' | 'key' }) => handler(hit);
      ipcRenderer.on('emerald:guest-input', listener);
      return () => ipcRenderer.off('emerald:guest-input', listener);
    },
    onGuestRefused: (handler) => {
      const listener = (_e: IpcRendererEvent, refused: { webContentsId: number; url: string; frame?: true }) => handler(refused);
      ipcRenderer.on('emerald:guest-refused', listener);
      return () => ipcRenderer.off('emerald:guest-refused', listener);
    },
    onGuestMenu: (handler) => {
      const listener = (_e: IpcRendererEvent, menu: GuestMenu) => handler(menu);
      ipcRenderer.on('emerald:guest-menu', listener);
      return () => ipcRenderer.off('emerald:guest-menu', listener);
    },
    guestMenuAct: (webContentsId, act, word) => ipcRenderer.invoke('emerald:guest-menu-act', webContentsId, act, word),
  },
  files: {
    list: (dir, keep) => ipcRenderer.invoke('emerald:files-list', dir, keep),
    read: (path) => ipcRenderer.invoke('emerald:files-read', path),
    readTail: (path, from) => ipcRenderer.invoke('emerald:files-read-tail', path, from),
    write: (path, text, format, stamp) => ipcRenderer.invoke('emerald:files-write', path, text, format, stamp),
    mkdir: (path) => ipcRenderer.invoke('emerald:files-mkdir', path),
    create: (path) => ipcRenderer.invoke('emerald:files-create', path),
    rename: (from, to) => ipcRenderer.invoke('emerald:files-rename', from, to),
    trash: (path) => ipcRenderer.invoke('emerald:files-trash', path),
    move: (paths, dir, mode, replace) => ipcRenderer.invoke('emerald:files-move', paths, dir, mode, replace),
    search: (root, needle, mode) => ipcRenderer.invoke('emerald:files-search', root, needle, mode),
    stopSearch: () => ipcRenderer.invoke('emerald:files-search-stop'),
    watch: (dirs) => ipcRenderer.invoke('emerald:files-watch', dirs),
    onChanged: (handler) => filesChanged.add(handler),
    onProgress: (handler) => {
      const listener = (_event: IpcRendererEvent, p: FilesProgress) => handler(p);
      ipcRenderer.on('emerald:files-progress', listener);
      return () => ipcRenderer.off('emerald:files-progress', listener);
    },
    cancel: (dir) => ipcRenderer.invoke('emerald:files-cancel', dir),
    open: (path) => ipcRenderer.invoke('emerald:files-open', path),
    reveal: (path) => ipcRenderer.invoke('emerald:files-reveal', path),
    openFolder: (path) => ipcRenderer.invoke('emerald:files-open-folder', path),
    pathFor: (file) => webUtils.getPathForFile(file),
    stat: (path) => ipcRenderer.invoke('emerald:files-stat', path),
    real: (path) => ipcRenderer.invoke('emerald:files-real', path),
    openExternal: (url) => ipcRenderer.invoke('emerald:files-open-external', url),
    gitStatus: (dir) => ipcRenderer.invoke('emerald:files-git-status', dir),
    gitChanges: (dir, opts) => ipcRenderer.invoke('emerald:files-git-changes', dir, opts),
    gitLog: (dir) => ipcRenderer.invoke('emerald:files-git-log', dir),
    gitGraph: (dir, options) => ipcRenderer.invoke('emerald:files-git-graph', dir, options ?? {}),
    gitWatch: (dirs) => ipcRenderer.invoke('emerald:git-watch', dirs),
    gitInit: (dir) => ipcRenderer.invoke('emerald:git-init', dir),
    folderIcon: (dir) => ipcRenderer.invoke('emerald:folder-icon', dir),
    gitReview: (dir, base) => ipcRenderer.invoke('emerald:files-git-review', dir, base),
    gitShow: (dir, hash, rel) => ipcRenderer.invoke('emerald:files-git-show', dir, hash, rel),
    gitRevert: (dir, rel) => ipcRenderer.invoke('emerald:files-git-revert', dir, rel),
    gitProjectCounts: (dir, since) => ipcRenderer.invoke('emerald:files-git-project-counts', dir, since ?? null),
    onOpen: (handler) => {
      const listener = (_event: IpcRendererEvent, path: string, pane: boolean, extra?: OpenExtra) => handler(path, pane, extra ?? {});
      ipcRenderer.on('emerald:open-file', listener);
      // The main process holds a path that arrived before this (a launch
      // with a file) until the renderer says it is listening.
      ipcRenderer.send('emerald:open-file-ready');
      return () => ipcRenderer.off('emerald:open-file', listener);
    },
  },
  usage: {
    get: (ask) => ipcRenderer.invoke('emerald:usage-get', ask),
  },
  schemes: {
    list: () => ipcRenderer.invoke('emerald:schemes-list'),
  },
  notify: {
    post: (req) => ipcRenderer.send('emerald:notify', req),
    attention: (req) => ipcRenderer.send('emerald:attention', req),
    onClicked: (handler) => {
      const listener = (_event: IpcRendererEvent, sessionId: string) => handler(sessionId);
      ipcRenderer.on('emerald:notify-clicked', listener);
      return () => ipcRenderer.off('emerald:notify-clicked', listener);
    },
    // M9 fix 1199: a permission toast's Allow once or Deny, and the answer
    // the renderer would not send, which main turns into a body click.
    onAction: (handler) => {
      const listener = (_event: IpcRendererEvent, action: NotifyAction) => handler(action);
      ipcRenderer.on('emerald:notify-action', listener);
      return () => ipcRenderer.off('emerald:notify-action', listener);
    },
    dropped: (sessionId) => ipcRenderer.send('emerald:notify-dropped', sessionId),
    showInWindow: (sessionId) => ipcRenderer.send('emerald:show-in-window', sessionId),
  },
  // The usage record (M9 fix 676): a line to main, which checks and writes it.
  useRecord: {
    write: (line) => ipcRenderer.send('emerald:use-record', line),
  },
  // M9 fix 1242: the keep-awake setting to main, which holds it once for the app; null only reads.
  keepAwake: {
    set: (mode) => ipcRenderer.invoke('emerald:keep-awake', mode),
    state: () => ipcRenderer.invoke('emerald:keep-awake', null),
  },
  history: {
    scan: () => ipcRenderer.invoke('emerald:history-scan'),
    turns: (path) => ipcRenderer.invoke('emerald:history-turns', path),
    usage: (conversation, known) => ipcRenderer.invoke('emerald:history-usage', conversation, known),
    cost: (path) => ipcRenderer.invoke('emerald:history-cost', path),
    agentsRunning: (conversation) => ipcRenderer.invoke('emerald:history-agents', conversation),
    project: (dir) => ipcRenderer.invoke('emerald:history-project', dir),
    context: (transcript) => ipcRenderer.invoke('emerald:history-context', transcript),
    search: (text, seq) => ipcRenderer.invoke('emerald:history-search', text, seq),
    onSearchProgress: (handler) => {
      const listener = (_e: unknown, p: Parameters<typeof handler>[0]) => handler(p);
      ipcRenderer.on('emerald:history-search-progress', listener);
      return () => ipcRenderer.off('emerald:history-search-progress', listener);
    },
    watch: (on) => ipcRenderer.invoke('emerald:history-watch', on),
    onChanged: (handler) => {
      const listener = () => handler();
      ipcRenderer.on('emerald:history-changed', listener);
      return () => ipcRenderer.off('emerald:history-changed', listener);
    },
  },
  clipboard: {
    read: () => ipcRenderer.invoke('emerald:clipboard-read'),
    write: (text) => ipcRenderer.invoke('emerald:clipboard-write', text),
    writeImage: (dataUrl) => ipcRenderer.invoke('emerald:clipboard-write-image', dataUrl),
    writeImageFile: (file) => ipcRenderer.invoke('emerald:clipboard-write-image-file', file),
    imageData: (file) => ipcRenderer.invoke('emerald:clipboard-image-data', file),
    image: (keyRoute) => ipcRenderer.invoke('emerald:clipboard-image', keyRoute),
  },
  // Design Mode (M9 fix 674): main checks the pane's guest is this
  // window's webview before it runs the picker in it.
  design: {
    start: (paneId) => ipcRenderer.invoke('emerald:design-start', paneId),
    cancel: (paneId) => ipcRenderer.send('emerald:design-cancel', paneId),
    onNote: (handler) => {
      const listener = (_e: IpcRendererEvent, text: string) => handler(text);
      ipcRenderer.on('emerald:design-note', listener);
      return () => ipcRenderer.off('emerald:design-note', listener);
    },
  },
  whatsNew: {
    read: () => ipcRenderer.invoke('emerald:whats-new-read'),
  },
  update: {
    state: () => ipcRenderer.invoke('emerald:update-state'),
    act: () => ipcRenderer.invoke('emerald:update-act'),
  },
  info: () => ipcRenderer.invoke('emerald:info'),
  platform: process.platform,
  setSkin: (skin) => ipcRenderer.send('emerald:skin-set', skin),
  mainSkin: () => ipcRenderer.sendSync('emerald:skin-get'),
  // M9 fix 1032: the theme pick, main's answer and its word on each change.
  setThemePick: (pick) => ipcRenderer.send('emerald:theme-set', pick),
  mainTheme: () => ipcRenderer.sendSync('emerald:theme-get'),
  onThemeChanged: (handler) => {
    const listener = (_event: IpcRendererEvent, state: ThemeState) => handler(state);
    ipcRenderer.on('emerald:theme-changed', listener);
    return () => ipcRenderer.off('emerald:theme-changed', listener);
  },
  pickFolder: (defaultPath) => ipcRenderer.invoke('emerald:pick-folder', defaultPath),
  pickFile: (defaultPath) => ipcRenderer.invoke('emerald:pick-file', defaultPath),
  skills: (folder) => ipcRenderer.invoke('emerald:skills-list', folder),
  skillOverrides: {
    read: (folder) => ipcRenderer.invoke('emerald:skill-overrides-read', folder),
    write: (folder, scope, edits) => ipcRenderer.invoke('emerald:skill-overrides-write', folder, scope, edits),
    undo: (id) => ipcRenderer.invoke('emerald:skill-overrides-undo', id),
  },
  hooksStatus: () => ipcRenderer.invoke('emerald:hooks-status'),
  hooksInstall: () => ipcRenderer.invoke('emerald:hooks-install'),
  pathLink: () => ipcRenderer.invoke('emerald:path-link'),
  dismissPathLink: () => ipcRenderer.send('emerald:path-link-dismiss'),
  claudeTheme: () => ipcRenderer.invoke('emerald:claude-theme'),
  hooksTest: () => ipcRenderer.invoke('emerald:hooks-test'),
  onHooksChanged: (handler) => {
    const listener = (_e: IpcRendererEvent, s: HooksStatus) => handler(s);
    ipcRenderer.on('emerald:hooks-changed', listener);
    return () => ipcRenderer.off('emerald:hooks-changed', listener);
  },
  restartDaemon: (opts) => ipcRenderer.invoke('emerald:daemon-restart', opts?.resume === true),
  daemonInfo: () => ipcRenderer.invoke('emerald:daemon-info'),
  daemonInfoNow: () => ipcRenderer.sendSync('emerald:daemon-info-sync'),
  windowId: () => ipcRenderer.invoke('emerald:window-id'),
  // M9 fix 927: a drag carried across windows.
  windowDrag: {
    move: (drag, x, y) => ipcRenderer.send('emerald:window-drag-move', drag, x, y),
    back: () => ipcRenderer.send('emerald:window-drag-back'),
    end: (x, y) => ipcRenderer.invoke('emerald:window-drag-end', x, y),
    onTarget: (handler) => {
      const listener = (_e: IpcRendererEvent, msg: WindowDragTarget) => handler(msg);
      ipcRenderer.on('emerald:window-drag-target', listener);
      return () => ipcRenderer.off('emerald:window-drag-target', listener);
    },
    open: (tabId, x, y) => ipcRenderer.invoke('emerald:window-drag-open', tabId, x, y),
    landed: (paneId) => ipcRenderer.send('emerald:window-drag-landed', paneId),
    // M9 fix 1122: main handed the drag to the OS.
    onHandedOut: (handler) => {
      const listener = () => handler();
      ipcRenderer.on('emerald:file-drag-out', listener);
      return () => ipcRenderer.off('emerald:file-drag-out', listener);
    },
  },
  // M9 fix 1193: the window's own spelling under a right-click in a field.
  spell: {
    onWindowSpell: (handler) => {
      const listener = (_e: IpcRendererEvent, spell: WindowSpell) => handler(spell);
      ipcRenderer.on('emerald:window-spell', listener);
      return () => ipcRenderer.off('emerald:window-spell', listener);
    },
    addWord: (word) => ipcRenderer.invoke('emerald:spell-add-word', word),
  },
  daemonCrash: () => ipcRenderer.invoke('emerald:daemon-crash'),
  dismissCrash: () => ipcRenderer.send('emerald:dismiss-crash'),
  request: (type, body, host) =>
    ipcRenderer.invoke('emerald:request', type, body, host ?? null).catch((err: unknown) => {
      throw decodeRequestError(err);
    }),
  send: (msg: FireAndForget, host) => ipcRenderer.send('emerald:send', msg, host ?? null),
  // The remote hosts (M9 fix 1081).
  remoteHosts: () => ipcRenderer.invoke('emerald:remote-hosts'),
  hostStates: () => ipcRenderer.invoke('emerald:host-states'),
  hostConnect: (name) => ipcRenderer.invoke('emerald:host-connect', name),
  hostTryNow: (name) => ipcRenderer.send('emerald:host-try-now', name),
  hostForget: (name) => ipcRenderer.invoke('emerald:host-forget', name),
  hostAdd: (destination) => ipcRenderer.invoke('emerald:host-add', destination),
  hostCancelSetup: (name) => ipcRenderer.invoke('emerald:host-cancel-setup', name),
  hostRestart: (name) => ipcRenderer.invoke('emerald:host-restart', name),
  hostForward: (name, target, port) => ipcRenderer.invoke('emerald:host-forward', name, target, port),
  hostForwards: (name) => ipcRenderer.invoke('emerald:host-forwards', name),
  hostForwardStop: (name, port) => ipcRenderer.invoke('emerald:host-forward-stop', name, port),
  on: (handler) => rendererPush.add(handler),
};

contextBridge.exposeInMainWorld('emerald', api);
