// M9 fix 672: emmer browser's driver. The daemon pushes browser.requested
// to this main process; the command runs on the pane's guest through its
// webContents.debugger, attached from a pane's first command until it has
// had none for a minute, the person's click or key, or the page's end
// (M9 fix 876), and the answer
// goes back as browser.done. The page takes the window's keyboard for a
// key or a fill alone (emerald:browser-take-focus, typeInto below), and
// the renderer hands it back when the command ends; every other verb
// reaches the guest by CDP, and Emulation.setFocusEmulationEnabled makes
// the page act focused while the window's focus stays on the person's
// pane. The renderer says which guest belongs to which pane
// (emerald:browser-guest), since main never sees the pane tree.
import fs from 'node:fs';
import path from 'node:path';
import { BrowserWindow, ipcMain, webContents, type DownloadItem, type WebContents } from 'electron';
import { BROWSER_ASK_PICKS_S, BROWSER_ASK_WAIT_S, browserUrl, dragOffset, pagePoint, stepZoomLevel, zoomKeptAcross } from '@emerald/shared';
import type { BrowserAnswer, BrowserVerb, Requests, ServerMessage } from '@emerald/shared';
import { ASK_ANSWERS, BROWSER_ASK_MAX_MS, BROWSER_ASK_QUIET_MS, BROWSER_ASK_SHOWN_MS, BROWSER_DRAG_PAUSE_MS, BROWSER_DRAG_STEPS, BROWSER_MARK_LINGER_MS, BROWSER_WAIT_POLL_MS, EventLog, askStart, askWaitMs, centre, downloadName, dragPath, FILL_TARGET_FN, FILL_HELD_FN, fillHeld, fillPlan, fromElectron, holdIdleMs, keySpec, pageThrew, parseRef, parseRegion, pauseFor, personPress, pngSize, screenshotLine, screenshotName, shotScale, snapshotOf, waitExpression, type AxNode, type BrowserEvent, type FillTarget, type SnapshotFilter, type SnapshotRow } from './browser-drive-model.ts';

// The pane's driven mark, pushed to the window as emerald:browser-drive.
export type DriveState = { by: string; running: boolean; paused: boolean } | null;

export interface DriverClient {
  on(event: 'message', listener: (msg: ServerMessage) => void): unknown;
  request(type: 'browser.done', body: Requests['browser.done']['req']): Promise<unknown>;
}

export interface DriverOptions {
  log: (msg: string) => void;
  // The emerald home; screenshots go under it.
  home: string;
  push: (paneId: string, state: DriveState) => void;
  // Whether the contents is one of the app's windows, the only senders a
  // guest registration is taken from (one window before M9 fix 866).
  isWindow: (contents: WebContents) => boolean;
  // M9 fix 986: a page's own level after its Ctrl+wheel step, for the
  // window to keep on the pane's record across a quit.
  zoomed: (paneId: string, level: number) => void;
}

export interface BrowserDriver {
  // The guest showing a pane's page, for Design Mode (fix 674).
  guestFor(paneId: string): WebContents | null;
  // Whether the driver's own input is in flight on this guest, so the
  // window's click-to-focus (fix 670) leaves it alone.
  dispatching(contents: WebContents): boolean;
  // M9 fix 673: a window the page tried to open, for events.
  record(contents: WebContents, entry: BrowserEvent): void;
  // M9 fix 673: a download from a browser partition, saved to the home's
  // downloads folder with no dialog and kept for events.
  download(item: DownloadItem, contents: WebContents | undefined): void;
}

type Requested = Extract<ServerMessage, { type: 'browser.requested' }>;

// M9 fix 1235: an ask on a paused page, from its send to the window until
// its answer. One per pane: a second asker joins the waiters.
interface Asking {
  token: number;
  by: string;
  waitMs: number;
  until: number;
  started: number;
  // Whether the window drew the strip; the count runs from then.
  shown: boolean;
  waiters: Array<(answer: BrowserAnswer) => void>;
  first: NodeJS.Timeout | null;
  silence: NodeJS.Timeout | null;
  ceiling: NodeJS.Timeout | null;
  // The window hosting the page, kept from the start so a guest destroyed
  // mid-ask changes nothing; and the off for its blur and minimize.
  host: WebContents | null;
  off: (() => void) | null;
}

interface Pane {
  contents: WebContents | null;
  // Full navigations of the main frame since the guest registered.
  navigations: number;
  // The last snapshot's refs and rows, and the navigation count then.
  refs: Map<string, number> | null;
  rows: Map<string, SnapshotRow>;
  // M9 fix 875: the last snapshot's region refs (@r1), for --within alone.
  regions: Map<string, number>;
  refsAt: number;
  // Commands on one pane run one at a time.
  chain: Promise<void>;
  // Raised at each command's start, so the linger clears only its own mark.
  runs: number;
  // M9 fix 673: what the page did since the last events, from the guest's
  // registration; whether a command has driven it, whether the person's
  // click or key paused it, the driver's own dispatches in flight (the
  // person's input is told from them by this), and who drove it last.
  events: EventLog;
  driven: boolean;
  paused: boolean;
  synthetic: number;
  by: string;
  // M9 fix 876: the timer that lets go of the page once it has had no command for the hold, and whether a command is running now.
  hold: NodeJS.Timeout | null;
  busy: boolean;
  // M9 fix 966: the page's own zoom read as its window began to reload, for the fresh guest the reload makes for this pane; taken by that guest's first load.
  keptZoom: { url: string; level: number } | null;
  // M9 fix 1235: the ask counting on this pane, and until when a No keeps
  // the page with no strip (0 for no quiet).
  ask: Asking | null;
  quietUntil: number;
}

class Failed extends Error {}
const failed = (text: string): never => {
  throw new Failed(text);
};

export function wireBrowserDriver(client: DriverClient, opts: DriverOptions): BrowserDriver {
  const panes = new Map<string, Pane>();
  const holdMs = holdIdleMs(process.env['EMERALD_BROWSER_HOLD_MS']);
  const paneOf = (id: string): Pane => {
    let p = panes.get(id);
    if (p === undefined) {
      p = { contents: null, navigations: 0, refs: null, rows: new Map(), regions: new Map(), refsAt: 0, chain: Promise.resolve(), runs: 0, events: new EventLog(), driven: false, paused: false, synthetic: 0, by: 'emmer', hold: null, busy: false, keptZoom: null, ask: null, quietUntil: 0 };
      panes.set(id, p);
    }
    return p;
  };
  const paneHolding = (contents: WebContents): [string, Pane] | null => {
    for (const entry of panes) if (entry[1].contents === contents) return entry;
    return null;
  };
  // M9 fix 876: lets go of a held page, its debugger detached and the
  // page's focus its own again. The pane's id is looked up afresh, since a
  // move (fix 669) gives a pane a new one. A held page shows its focus
  // ring and caret as a focused one does, so the pane's driven mark stays
  // up while it is held and goes here, unless a pause keeps its own.
  const idOf = (p: Pane): string => {
    for (const [k, v] of panes) if (v === p) return k;
    return '';
  };
  const release = (p: Pane, why: string): void => {
    if (p.hold !== null) clearTimeout(p.hold);
    p.hold = null;
    const c = p.contents;
    if (c === null || c.isDestroyed() || !c.debugger.isAttached()) return;
    try {
      c.debugger.detach();
    } catch {
      // Gone with the guest, or detached by the page's own close.
    }
    const id = idOf(p);
    if (!p.paused && id !== '') opts.push(id, null);
    opts.log(`browser: pane ${id.slice(0, 8)} released (${why})`);
  };
  // Listeners go on a guest once, whichever pane holds it now.
  const wired = new WeakSet<WebContents>();
  // M9 fix 966: the windows whose reload is heard, once each; a reload keeps the window's web contents, so one listener lasts.
  const hostsHeard = new WeakSet<WebContents>();
  // The guests whose first Electron console error main.log has (M9 fix 857).
  const electronNoted = new WeakSet<WebContents>();

  const register = (paneId: string, contents: WebContents) => {
    // A guest is one pane's: a frame handed to a new pane id (a move,
    // fix 669) takes its state along, the old id left with none.
    const before = paneHolding(contents);
    if (before !== null && before[0] === paneId) return;
    let p: Pane;
    if (before !== null) {
      panes.delete(before[0]);
      p = before[1];
      panes.set(paneId, p);
    } else {
      p = paneOf(paneId);
      if (p.contents !== null && p.contents !== contents) release(p, 'a new page');
      p.contents = contents;
      p.navigations = 0;
      p.refs = null;
      p.events = new EventLog();
      p.driven = false;
      p.paused = false;
    }
    if (wired.has(contents)) return;
    wired.add(contents);
    const holder = () => paneHolding(contents);
    // M9 fix 876: a held page's debugger detached from outside (the
    // devtools, the page's crash) ends the hold; a detach of the driver's
    // own, or one during a command, finds no hold and does nothing.
    contents.debugger.on('detach', (_e, reason) => {
      const h = holder();
      if (h === null || h[1].hold === null) return;
      clearTimeout(h[1].hold);
      h[1].hold = null;
      if (!h[1].paused) opts.push(h[0], null);
      opts.log(`browser: pane ${h[0].slice(0, 8)} released (detached: ${reason})`);
    });
    contents.on('did-navigate', () => {
      const h = holder();
      if (h !== null) h[1].navigations += 1;
    });
    // M9 fix 899: Ctrl+wheel over the page is its page zoom, in the window's
    // steps (shared zoom.ts, fix 900); Electron only reports the wheel.
    // Electron 44 emits zoom-changed twice for one wheel on a guest, under a
    // millisecond apart with one listener (read on a scratch driver), so an
    // echo within 8 ms is dropped. It fires only for a wheel with ticks, as
    // a mouse sends; a CDP mouseWheel carries none and zooms nothing.
    let lastZoomAt = -Infinity;
    contents.on('zoom-changed', (_e, direction) => {
      const now = performance.now();
      if (now - lastZoomAt < 8) return;
      lastZoomAt = now;
      contents.setZoomLevel(stepZoomLevel(Math.round(contents.getZoomLevel()), direction === 'in' ? 1 : -1));
      // M9 fix 986: the window keeps the stepped level on the pane's record.
      const h = holder();
      if (h !== null) opts.zoomed(h[0], contents.getZoomLevel());
    });
    // M9 fix 931: a reload or a link within the site keeps the page's own
    // zoom; Chromium puts a guest back at the window's level on each load.
    // The level is read as the navigation starts, not kept from the wheel,
    // so a Reset page zoom from the pane menu (the renderer's, on the tag)
    // holds across the next reload with no word to main.
    let zoomBefore: { url: string; level: number } | null = null;
    contents.on('did-start-navigation', (details) => {
      if (!details.isMainFrame || details.isSameDocument) return;
      zoomBefore = { url: contents.getURL(), level: contents.getZoomLevel() };
    });
    contents.on('did-navigate', (_e, url) => {
      // M9 fix 966: the level kept across the window's reload comes first.
      const h = holder();
      const kept = h?.[1].keptZoom ?? null;
      if (h !== null) h[1].keptZoom = null;
      const before = kept ?? zoomBefore;
      zoomBefore = null;
      if (before === null || !zoomKeptAcross(before.url, url)) return;
      if (contents.getZoomLevel() !== before.level) contents.setZoomLevel(before.level);
    });
    // M9 fix 966: a reload of the window makes a new guest for every
    // browser pane, at the window's level, under the same pane ids, so
    // the level each page has as the window starts to reload is kept on
    // its pane for the guest that comes next. Heard on the window's own
    // navigation, not the menu's reload, so Ctrl+R, View > Reload and a
    // CDP Page.reload all keep it.
    const host = contents.hostWebContents;
    if (host !== null && host !== undefined && !hostsHeard.has(host)) {
      hostsHeard.add(host);
      host.on('did-start-navigation', (details) => {
        if (!details.isMainFrame || details.isSameDocument) return;
        for (const [id, p] of panes) {
          const c = p.contents;
          if (c === null || c.isDestroyed() || c.hostWebContents !== host) continue;
          try {
            p.keptZoom = { url: c.getURL(), level: c.getZoomLevel() };
            opts.log(`browser: pane ${id.slice(0, 8)} keeps zoom ${p.keptZoom.level} across the window's reload`);
          } catch (err) {
            opts.log(`browser: pane ${id.slice(0, 8)} zoom not read at the window's reload: ${err instanceof Error ? err.message : String(err)}`);
          }
        }
      });
    }
    contents.on('console-message', (e) => {
      if (e.level !== 'error') return;
      if (fromElectron(e.sourceId)) {
        if (!electronNoted.has(contents)) {
          electronNoted.add(contents);
          opts.log(`browser: guest ${contents.id} logged Electron's own console error, left out of events: ${e.message} (${e.sourceId}:${e.lineNumber})`);
        }
        return;
      }
      holder()?.[1].events.add({ at: Date.now(), kind: 'console', text: e.message, source: e.sourceId, line: e.lineNumber });
    });
    // The takeover (M9 fix 673): the person's press in a driven page.
    const takeover = (input: Parameters<typeof pauseFor>[1]) => {
      const h = holder();
      if (h === null) return;
      const [id, pane] = h;
      // M9 fix 1235: the person's own press in a page whose ask is counting
      // restarts the count, since they are still at it.
      if (pane.paused && pane.ask !== null && pane.synthetic === 0) {
        const press = personPress(input);
        if (press !== null) restartAsk(id, pane, press);
        return;
      }
      const kind = pauseFor(pane, input);
      if (kind === null) return;
      pane.paused = true;
      // A pause during a command is let go at that command's end (run), so
      // its sends in flight are not cut.
      if (!pane.busy) release(pane, 'paused');
      opts.push(id, { by: pane.by, running: false, paused: true });
      opts.log(`browser: pane ${id.slice(0, 8)} paused by the person's ${kind}`);
    };
    contents.on('before-mouse-event', (_e, m) => takeover({ kind: 'mouse', type: m.type }));
    contents.on('before-input-event', (_e, input) => takeover({ kind: 'key', type: input.type, key: input.key }));
    // A keyDown with no text reaches no before-input-event (verify-m9-
    // browser.mjs's (j3) measured it), so the key is heard here too; a
    // second hearing of one press finds the pane paused already.
    contents.on('input-event', (_e, input) => {
      if (input.type !== 'keyDown' && input.type !== 'rawKeyDown') return;
      takeover({ kind: 'key', type: input.type, key: (input as { keyCode?: string }).keyCode ?? '' });
    });
    contents.once('destroyed', () => {
      const h = holder();
      if (h === null) return;
      if (h[1].hold !== null) clearTimeout(h[1].hold);
      h[1].hold = null;
      h[1].contents = null;
    });
    // M9 fix 966: a guest told to main only at its dom-ready (fix 693)
    // has had its first did-navigate already, so the kept level is put
    // back here too; whatever its first load leaves is dropped once that
    // load is over, so a later link reads the page's live level.
    const kept = p.keptZoom;
    if (kept !== null && zoomKeptAcross(kept.url, contents.getURL())) {
      if (contents.getZoomLevel() !== kept.level) contents.setZoomLevel(kept.level);
      if (!contents.isLoading()) p.keptZoom = null;
      else
        contents.once('did-stop-loading', () => {
          const h = holder();
          if (h !== null) h[1].keptZoom = null;
        });
    }
  };

  // tail is everything after "resumed" in the log line (M9 fix 1235: the
  // ask's handovers read ", the person had left the pane"). A Resume ends
  // a No's quiet, and one during an ask ends the ask with duringAsk.
  const resume = (paneId: string, tail: string, duringAsk?: BrowserAnswer): boolean => {
    const p = panes.get(paneId);
    if (p === undefined) return false;
    p.quietUntil = 0;
    if (p.ask !== null && duringAsk !== undefined) endAsk(paneId, p, duringAsk);
    if (!p.paused) return false;
    p.paused = false;
    const mine = ++p.runs;
    opts.push(paneId, { by: p.by, running: false, paused: false });
    setTimeout(() => {
      if (p.runs === mine && !p.paused) opts.push(paneId, null);
    }, BROWSER_MARK_LINGER_MS);
    opts.log(`browser: pane ${paneId.slice(0, 8)} resumed${tail}`);
    return true;
  };

  ipcMain.on('emerald:browser-resume', (event, paneId: unknown) => {
    if (typeof paneId !== 'string' || !opts.isWindow(event.sender)) return;
    resume(paneId, ' by the Resume button', ASK_ANSWERS.resumeButton);
  });

  // M9 fix 1235: the ask on a paused page. The window draws a strip across
  // the top of the page while the person is still at the pane, and their
  // Yes, their No, the wait running out or their leaving answers it. Main
  // cannot see the pane tree, so whether the pane is the focused one of the
  // tab on show is the window's to say; whether the window is in front and
  // not minimized is main's own read. Under EMERALD_WINDOW=background the
  // window never holds the OS's focus, so the window reads document.hasFocus()
  // in place of isFocused(), which the harness's focus emulation answers.
  const background = process.env['EMERALD_WINDOW'] === 'background';
  let askWaitS = BROWSER_ASK_WAIT_S;
  let askSeq = 0;
  // M9 fix 1236: the ask's wait as set on the app menu, sent by each window
  // at its start and on each pick; a window starting at the default logs nothing.
  ipcMain.on('emerald:browser-ask-wait', (event, seconds: unknown) => {
    if (!opts.isWindow(event.sender) || typeof seconds !== 'number' || !BROWSER_ASK_PICKS_S.includes(seconds)) return;
    if (seconds === askWaitS) return;
    askWaitS = seconds;
    opts.log(`browser: the ask waits ${seconds} s`);
  });
  const windowOf = (host: WebContents | null): BrowserWindow | null => {
    if (host === null || host.isDestroyed()) return null;
    return BrowserWindow.fromWebContents(host);
  };
  const hostOf = (p: Pane): WebContents | null => {
    const c = p.contents;
    if (c === null || c.isDestroyed()) return null;
    return c.hostWebContents ?? null;
  };
  const sendAsk = (host: WebContents | null, paneId: string, ask: { token: number; by: string; until: number; readFocus: boolean } | null): void => {
    if (host === null || host.isDestroyed()) return;
    host.send('emerald:browser-ask', paneId, ask);
  };
  // Ends the ask: its timers and listeners gone, the strip taken down, every
  // asker answered.
  function endAsk(paneId: string, p: Pane, answer: BrowserAnswer): void {
    const a = p.ask;
    if (a === null) return;
    p.ask = null;
    for (const t of [a.first, a.silence, a.ceiling]) if (t !== null) clearTimeout(t);
    a.off?.();
    sendAsk(a.host, paneId, null);
    for (const w of a.waiters) w(answer);
  }
  const short8 = (id: string) => id.slice(0, 8);
  // The ask's own handovers: its answer first, so the resume finds no ask.
  const handOver = (paneId: string, p: Pane, tail: string, answer: BrowserAnswer): void => {
    endAsk(paneId, p, answer);
    resume(paneId, tail);
  };
  const handOverLeft = (paneId: string, p: Pane): void => handOver(paneId, p, ', the person had left the pane', ASK_ANSWERS.left);
  const keep = (paneId: string, p: Pane, line: string): void => {
    opts.log(`browser: pane ${short8(paneId)} ${line}`);
    p.quietUntil = Date.now() + BROWSER_ASK_QUIET_MS;
    endAsk(paneId, p, ASK_ANSWERS.kept);
  };
  const armSilence = (paneId: string, p: Pane, a: Asking): void => {
    if (a.silence !== null) clearTimeout(a.silence);
    a.silence = setTimeout(() => {
      if (p.ask !== a) return;
      handOver(paneId, p, ' by no answer', ASK_ANSWERS.silence(Math.round(a.waitMs / 1000)));
    }, Math.max(0, a.until - Date.now()));
  };
  // The strip is up: the count runs, the ask's whole life is capped, and
  // (unless under the harness) a blur or a minimize of the window hands over.
  const countFrom = (paneId: string, p: Pane, a: Asking): void => {
    a.shown = true;
    if (a.first !== null) clearTimeout(a.first);
    a.first = null;
    opts.log(`browser: pane ${short8(paneId)} asked for ${a.by}, waiting ${Math.round(a.waitMs / 1000)} s`);
    armSilence(paneId, p, a);
    a.ceiling = setTimeout(() => {
      if (p.ask === a) keep(paneId, p, 'kept, the person still in the page at the ask\'s end');
    }, Math.max(0, a.started + BROWSER_ASK_MAX_MS - Date.now()));
    const win = windowOf(a.host);
    if (background || win === null) return;
    const onMinimize = () => {
      if (p.ask === a) handOverLeft(paneId, p);
    };
    // A blur is read again a tick later, so a focus change inside the
    // window reported as a blur, if one ever is, costs nothing.
    const onBlur = () => {
      setTimeout(() => {
        if (p.ask === a && (win.isDestroyed() || !win.isFocused())) handOverLeft(paneId, p);
      }, 0);
    };
    win.on('minimize', onMinimize);
    win.on('blur', onBlur);
    a.off = () => {
      if (win.isDestroyed()) return;
      win.off('minimize', onMinimize);
      win.off('blur', onBlur);
    };
  };
  function restartAsk(paneId: string, p: Pane, press: 'click' | 'key'): void {
    const a = p.ask;
    if (a === null || !a.shown) return;
    a.until = Date.now() + a.waitMs;
    armSilence(paneId, p, a);
    sendAsk(a.host, paneId, { token: a.token, by: a.by, until: a.until, readFocus: background });
    opts.log(`browser: pane ${short8(paneId)} ask restarted by the person's ${press}`);
  }

  const askOn = async (req: Requested): Promise<BrowserAnswer> => {
    const paneId = req.paneId;
    const p = paneOf(paneId);
    const existing = p.ask;
    if (existing !== null) return new Promise<BrowserAnswer>((resolve) => existing.waiters.push(resolve));
    const host = hostOf(p);
    const win = windowOf(host);
    const windowHere = win !== null && !win.isMinimized() && (background || win.isFocused());
    switch (askStart({ paused: p.paused, now: Date.now(), quietUntil: p.quietUntil, windowHere })) {
      case 'not-paused':
        return ASK_ANSWERS.notPaused;
      case 'quiet':
        opts.log(`browser: pane ${short8(paneId)} kept, asked again within a minute of a No`);
        return ASK_ANSWERS.kept;
      case 'left':
        p.by = req.by;
        resume(paneId, ', the person had left the pane');
        return ASK_ANSWERS.left;
      case 'ask':
        break;
    }
    // The mark after the handover names the asker.
    p.by = req.by;
    const waitMs = askWaitMs(req.args[0], askWaitS);
    const started = Date.now();
    const a: Asking = { token: ++askSeq, by: req.by, waitMs, until: started + waitMs, started, shown: false, waiters: [], first: null, silence: null, ceiling: null, host, off: null };
    p.ask = a;
    const answered = new Promise<BrowserAnswer>((resolve) => a.waiters.push(resolve));
    // No word from the window in time is the same as its 'left'.
    a.first = setTimeout(() => {
      if (p.ask === a && !a.shown) handOverLeft(paneId, p);
    }, BROWSER_ASK_SHOWN_MS);
    sendAsk(host, paneId, { token: a.token, by: a.by, until: a.until, readFocus: background });
    return answered;
  };

  ipcMain.on('emerald:browser-asked', (event, token: unknown, answer: unknown) => {
    if (!opts.isWindow(event.sender) || typeof token !== 'number') return;
    if (answer !== 'shown' && answer !== 'yes' && answer !== 'no' && answer !== 'left') return;
    for (const [paneId, p] of panes) {
      const a = p.ask;
      if (a === null || a.token !== token) continue;
      if (answer === 'shown') {
        if (!a.shown) countFrom(paneId, p, a);
      } else if (answer === 'yes') handOver(paneId, p, ' by the ask', ASK_ANSWERS.yes);
      else if (answer === 'no') keep(paneId, p, 'kept by the person');
      else handOverLeft(paneId, p);
      return;
    }
  });

  ipcMain.on('emerald:browser-guest', (event, paneId: unknown, id: unknown) => {
    const guest = typeof id === 'number' ? webContents.fromId(id) : undefined;
    if (typeof paneId !== 'string' || !opts.isWindow(event.sender) || guest === undefined || guest.getType() !== 'webview' || guest.hostWebContents !== event.sender) {
      opts.log(`browser: guest refused for pane ${String(paneId).slice(0, 8)}`);
      return;
    }
    register(paneId, guest);
  });

  client.on('message', (msg) => {
    if (msg.type !== 'browser.requested') return;
    const p = paneOf(msg.paneId);
    const done = (answer: BrowserAnswer) => client.request('browser.done', { runId: msg.runId, answer }).then(() => undefined, (err: unknown) => opts.log(`browser: done for run ${msg.runId} failed: ${err instanceof Error ? err.message : String(err)}`));
    const threw = (err: unknown) => opts.log(`browser: run ${msg.runId} threw: ${err instanceof Error ? err.message : String(err)}`);
    // M9 fix 1235: an ask is answered outside the chain, so a counting ask
    // holds no events or resume behind it.
    if (msg.verb === 'ask') {
      const started = Date.now();
      opts.log(`browser: ask on pane ${msg.paneId.slice(0, 8)} for ${msg.by}`);
      askOn(msg).then((answer) => {
        opts.log(`browser: ask on pane ${msg.paneId.slice(0, 8)} answered ${answer.ok ? 'ok' : answer.reason} in ${Date.now() - started} ms`);
        return done(answer);
      }, threw);
      return;
    }
    p.chain = p.chain.then(() => run(p, msg)).then(done, threw);
  });

  async function run(p: Pane, req: Requested): Promise<BrowserAnswer> {
    const short = req.paneId.slice(0, 8);
    // M9 fix 673: reading the page's past is not driving it, so events is
    // answered while paused, and resume is what ends the pause.
    if (req.verb === 'events') {
      const { lines, entries } = p.events.read();
      return { ok: true, text: lines.length === 0 ? 'nothing since the last read' : lines.join('\n'), data: entries };
    }
    if (req.verb === 'resume') {
      return { ok: true, text: resume(req.paneId, ' by emmer browser resume', ASK_ANSWERS.resumeCli) ? 'resumed' : 'was not paused' };
    }
    // M9 fix 1236: the window's wait rides along, for the CLI's asked line.
    if (p.paused) return { ok: false, reason: 'paused', text: 'paused by the person; emmer browser resume or the Resume button on the pane', data: { wait: askWaitS } };
    const contents = p.contents;
    if (contents === null || contents.isDestroyed()) {
      return { ok: false, reason: 'failed', text: `pane ${short} has no page yet (its address is empty, or it is still loading)` };
    }
    if (p.hold !== null) clearTimeout(p.hold);
    p.hold = null;
    const started = Date.now();
    const mine = ++p.runs;
    p.driven = true;
    p.by = req.by;
    opts.log(`browser: ${req.verb} on pane ${short} for ${req.by}`);
    opts.push(req.paneId, { by: req.by, running: true, paused: false });
    let answer: BrowserAnswer;
    let attached = false;
    p.busy = true;
    try {
      // M9 fix 876: the debugger stays attached between commands, the page
      // acting focused, so a menu a click opened is open for the next
      // command; release lets go of it.
      try {
        if (!contents.debugger.isAttached()) contents.debugger.attach('1.3');
        attached = true;
      } catch (err) {
        failed(`could not drive the page: ${err instanceof Error ? err.message : String(err)}`);
      }
      // The driver's own input is counted while in flight (M9 fix 673): the
      // browser process handles the event before the call answers, so the
      // guest's before-* listeners run inside the count and pause nothing.
      const send = async (method: string, params: object = {}) => {
        const own = method.startsWith('Input.');
        if (own) p.synthetic += 1;
        try {
          return (await contents.debugger.sendCommand(method, params)) as Record<string, unknown>;
        } finally {
          if (own) p.synthetic -= 1;
        }
      };
      await send('DOM.enable');
      await send('Accessibility.enable');
      await send('DOM.getDocument', { depth: 0 });
      await send('Emulation.setFocusEmulationEnabled', { enabled: true });
      answer = await withBudget(req, verb(p, contents, send, req));
    } catch (err) {
      answer = err instanceof Failed ? { ok: false, reason: 'failed', text: err.message } : { ok: false, reason: 'failed', text: `the page did not take ${req.verb}: ${err instanceof Error ? err.message : String(err)}` };
    } finally {
      p.busy = false;
    }
    if (attached) {
      if (!answer.ok && answer.reason === 'timeout') {
        // A verb that may still be running past its budget; its late
        // failure on the detach is nobody's (withBudget).
        release(p, 'timeout');
      } else if (p.paused) {
        release(p, 'paused');
      } else if (!contents.isDestroyed() && contents.debugger.isAttached()) {
        // Focus emulation is all that is held: the accessibility tree
        // costs the page until it is turned off again.
        for (const method of ['Accessibility.disable', 'DOM.disable']) {
          try {
            await contents.debugger.sendCommand(method);
          } catch {
            // A page gone meanwhile has nothing to turn off.
          }
        }
        p.hold = setTimeout(() => release(p, `idle ${Math.round(holdMs / 1000)} s`), holdMs);
      }
    }
    opts.log(`browser: ${req.verb} on pane ${short} answered ${answer.ok ? 'ok' : answer.reason} in ${Date.now() - started} ms`);
    // A pause raised while the command ran keeps its mark; a held page keeps
    // it until release takes it down.
    if (!p.paused) {
      opts.push(req.paneId, { by: req.by, running: false, paused: false });
      if (p.hold === null) setTimeout(() => {
        if (p.runs === mine && !p.paused) opts.push(req.paneId, null);
      }, BROWSER_MARK_LINGER_MS);
    }
    return answer;
  }

  // The verb under its own budget; wait answers its own words just before.
  function withBudget(req: Requested, work: Promise<BrowserAnswer>): Promise<BrowserAnswer> {
    let timer: NodeJS.Timeout | undefined;
    const spent = new Promise<BrowserAnswer>((resolve) => {
      timer = setTimeout(() => resolve({ ok: false, reason: 'timeout', text: `${req.verb} did not finish within ${Math.round(req.timeoutMs / 1000)} s` }), req.timeoutMs + (req.verb === 'wait' ? 500 : 0));
    });
    // A verb still running past its budget fails on the detach; that late
    // rejection is nobody's.
    work.catch(() => undefined);
    return Promise.race([work, spent]).finally(() => clearTimeout(timer));
  }

  // A ref argument as a backendNodeId, or the words that say why not.
  function resolveRef(p: Pane, arg: string): { id: number; ref: string; row: SnapshotRow | undefined } {
    const ref = parseRef(arg);
    if (ref === null) failed(`${arg} is not a ref; emmer browser snapshot gives refs such as @e1`);
    if (p.refs === null) failed('no snapshot yet; emmer browser snapshot gives the refs');
    if (p.refsAt !== p.navigations) failed(`@${ref} is from before the page changed; take a new snapshot`);
    const id = p.refs!.get(ref!);
    if (id === undefined) failed(`no @${ref} in the last snapshot (${p.refs!.size === 0 ? 'it had none' : `it had @e1 to @e${p.refs!.size}`})`);
    return { id: id!, ref: ref!, row: p.rows.get(ref!) };
  }

  // M9 fix 875: --within's ref, a control's through resolveRef or a
  // region's checked the same way against the last snapshot's regions.
  function resolveWithin(p: Pane, arg: string): { id: number; ref: string } {
    const region = parseRegion(arg);
    if (region === null) {
      const { id, ref } = resolveRef(p, arg);
      return { id, ref };
    }
    if (p.refs === null) failed('no snapshot yet; emmer browser snapshot gives the refs');
    if (p.refsAt !== p.navigations) failed(`@${region} is from before the page changed; take a new snapshot`);
    const id = p.regions.get(region);
    if (id === undefined) failed(`no @${region} in the last snapshot (${p.regions.size === 0 ? 'it had none' : `it had @r1 to @r${p.regions.size}`})`);
    return { id: id!, ref: region };
  }

  // A key or typed text reaches a guest only while its page holds the
  // window's keyboard: a CDP key event on a guest is routed to the
  // window's focused widget, so with the focus on a shell it lands
  // nowhere in the page (measured in verify:browser-drive's first runs: a
  // fill fell back to the setter and Escape never arrived), and
  // contents.focus() does nothing for a guest. So the pane's page takes
  // the focus in the renderer for the command, which answers whether it
  // holds it, and the renderer's guard (browser-drive-store.ts) hands it
  // back to what held it as soon as the command ends. A page that could
  // not take it refuses the verb rather than type into whatever has the
  // keyboard.
  let focusSeq = 0;
  const focusWaits = new Map<number, (ok: boolean) => void>();
  ipcMain.on('emerald:browser-took-focus', (event, token: unknown, ok: unknown) => {
    if (!opts.isWindow(event.sender) || typeof token !== 'number') return;
    focusWaits.get(token)?.(ok === true);
    focusWaits.delete(token);
  });
  const typeInto = async (paneId: string, verbName: string): Promise<void> => {
    // The window hosting the pane's page (M9 fix 866), of however many.
    const guest = panes.get(paneId)?.contents ?? null;
    const host = guest === null || guest.isDestroyed() ? null : guest.hostWebContents;
    const main = host === null || host === undefined || host.isDestroyed() ? null : host;
    if (main === null) failed(`no window to give the page the keyboard for ${verbName}`);
    const token = ++focusSeq;
    const ok = await new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => {
        focusWaits.delete(token);
        resolve(false);
      }, 2000);
      focusWaits.set(token, (v) => {
        clearTimeout(timer);
        resolve(v);
      });
      main!.send('emerald:browser-take-focus', paneId, token);
    });
    if (!ok) failed(`the page could not take the keyboard for ${verbName} (is its layout tab in front?)`);
  };

  const described = (r:{ ref: string; row: SnapshotRow | undefined }) => `@${r.ref}${r.row === undefined ? '' : ` ${r.row.role} ${JSON.stringify(r.row.name)}`}`;

  async function boxCentre(send: (m: string, p?: object) => Promise<Record<string, unknown>>, r: { id: number; ref: string }): Promise<{ x: number; y: number }> {
    try {
      await send('DOM.scrollIntoViewIfNeeded', { backendNodeId: r.id });
      const box = await send('DOM.getBoxModel', { backendNodeId: r.id });
      return centre((box['model'] as { content: number[] }).content);
    } catch {
      return failed(`@${r.ref} has no box on the page (hidden, or gone)`);
    }
  }

  async function verb(p: Pane, contents: WebContents, send: (m: string, p?: object) => Promise<Record<string, unknown>>, req: Requested): Promise<BrowserAnswer> {
    const [a = '', b = ''] = req.args;
    const v: BrowserVerb = req.verb;
    switch (v) {
      case 'snapshot': {
        // M9 fix 875: a filter keeps the printed rows; the refs stored are
        // the whole page's, so a ref from a filtered list still clicks.
        const within = req.filter?.within === undefined ? undefined : resolveWithin(p, req.filter.within);
        const filter: SnapshotFilter = { ...(req.filter?.name === undefined ? {} : { name: req.filter.name }), ...(within === undefined ? {} : { within }) };
        const tree = await send('Accessibility.getFullAXTree', {});
        const snap = snapshotOf((tree['nodes'] as AxNode[]) ?? [], { title: contents.getTitle(), url: contents.getURL() }, filter);
        if (!snap.found) failed(`@${within!.ref} is not on the page now; take a new snapshot`);
        p.refs = snap.refs;
        p.regions = snap.regions;
        p.rows = new Map(snap.rows.map((r) => [r.ref, r]));
        p.refsAt = p.navigations;
        return { ok: true, text: snap.text, data: snap.shown };
      }
      case 'click':
      case 'hover': {
        // M9 fix 935: or at a point x,y on the page, unscrolled, as drag's
        // start since fix 915, for a canvas or a map with no rows.
        const point = pagePoint(a);
        const r = point === null ? resolveRef(p, a) : null;
        const { x, y } = point ?? (await boxCentre(send, r!));
        // A click is a press and a release with no move first. The press
        // moves the pointer itself: verify-m9-browser-drive.mjs's (h3)
        // reads a control shown on hover clicked and a never-hovered button
        // seeing pointerenter and :hover before its click. The seconds-long
        // acknowledgement of a move is the main window's (cdp.mjs's click);
        // a guest answers one in milliseconds (fix 692's hover line).
        if (v === 'hover') {
          await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none' });
          return { ok: true, text: r === null ? `hovering at ${a}` : `hovering over ${described(r)}` };
        }
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
        return { ok: true, text: r === null ? `clicked at ${a}` : `clicked ${described(r)}` };
      }
      case 'fill': {
        const r = resolveRef(p, a);
        const node = await send('DOM.resolveNode', { backendNodeId: r.id });
        const objectId = (node['object'] as { objectId: string }).objectId;
        // M9 fix 877: a select picks its option and a checkbox, a radio, a
        // file input or a multiple select is refused, before the page takes
        // the keyboard.
        const kind = await send('Runtime.callFunctionOn', { objectId, functionDeclaration: FILL_TARGET_FN, returnByValue: true });
        const target = ((kind['result'] as { value?: unknown } | undefined)?.value as FillTarget | undefined) ?? { kind: 'field' };
        const plan = fillPlan(target, b, `@${r.ref}`, described(r));
        if (plan.type === 'refuse') return failed(plan.text);
        if (plan.type === 'pick') {
          const picked = await send('Runtime.callFunctionOn', {
            objectId,
            functionDeclaration: "function (i) { this.selectedIndex = i; this.dispatchEvent(new Event('input', { bubbles: true })); this.dispatchEvent(new Event('change', { bubbles: true })); }",
            arguments: [{ value: plan.index }],
          });
          const threw = pageThrew(picked);
          if (threw !== null) failed(`the page refused the option for ${described(r)}: ${threw}`);
          return { ok: true, text: `selected ${described(r)} option ${JSON.stringify(plan.option)}` };
        }
        await typeInto(req.paneId, 'fill');
        await send('DOM.focus', { backendNodeId: r.id });
        await send('Runtime.callFunctionOn', { objectId, functionDeclaration: "function () { if (typeof this.select === 'function') this.select(); }" });
        await send('Input.insertText', { text: b });
        const read = await send('Runtime.callFunctionOn', { objectId, functionDeclaration: 'function () { return this.value; }', returnByValue: true });
        let direct = false;
        if ((read['result'] as { value?: unknown }).value !== b) {
          // A field that ignores typed text (a framework's controlled input
          // reset on the next render): the prototype's own setter and the
          // events a framework listens for. An element with no value setter
          // (a contenteditable) keeps what was typed, and a setter that
          // throws fails the fill (M9 fix 877); since fix 934 the field is
          // read back after it.
          const set = await send('Runtime.callFunctionOn', {
            objectId,
            functionDeclaration: "function (v) { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(this), 'value'); if (d === undefined || typeof d.set !== 'function') return false; d.set.call(this, v); this.dispatchEvent(new Event('input', { bubbles: true })); this.dispatchEvent(new Event('change', { bubbles: true })); return true; }",
            arguments: [{ value: b }],
            returnByValue: true,
          });
          const threw = pageThrew(set);
          if (threw !== null) failed(`the page refused the text for ${described(r)}: ${threw}`);
          direct = (set['result'] as { value?: unknown } | undefined)?.value === true;
          if (direct) {
            // M9 fix 934: the field read back, so a text its sanitization
            // dropped or a maxlength it passed is refused rather than
            // answered as filled.
            const back = await send('Runtime.callFunctionOn', { objectId, functionDeclaration: FILL_HELD_FN, returnByValue: true });
            const why = fillHeld(b, (back['result'] as { value?: unknown } | undefined)?.value);
            if (why !== null) failed(`the page refused the text for ${described(r)}: ${why}`);
          }
        }
        return { ok: true, text: `filled ${described(r)} with ${b.length} characters${direct ? ' (set directly)' : ''}` };
      }
      case 'key': {
        const spec = keySpec(a);
        if (spec === null) failed(`unknown key ${a}; a letter or digit, or one of Enter, Escape, Tab, Backspace, Delete, Space, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Home, End, PageUp, PageDown, with Ctrl+, Shift+ or Alt+ before it`);
        const { text, ...rest } = spec!;
        await typeInto(req.paneId, 'key');
        // A key with no text goes as the keyboard sends it on Windows, a
        // rawKeyDown (verify-m9-browser.mjs's (j3) measured a keyDown with
        // no text reaching no before-input-event); one with text as a
        // keyDown, which types it.
        await send('Input.dispatchKeyEvent', { type: text === undefined ? 'rawKeyDown' : 'keyDown', ...rest, ...(text === undefined ? {} : { text }) });
        await send('Input.dispatchKeyEvent', { type: 'keyUp', ...rest });
        return { ok: true, text: `pressed ${a}` };
      }
      case 'eval': {
        // userGesture, since without it Chromium marks a history entry the
        // page makes as skippable (GOTCHAS, fixes 645 to 665, item 9).
        const res = await send('Runtime.evaluate', { expression: a, returnByValue: true, awaitPromise: true, userGesture: true });
        const ex = res['exceptionDetails'] as { text?: string; exception?: { description?: string } } | undefined;
        if (ex !== undefined) failed(`the page threw: ${(ex.exception?.description ?? ex.text ?? '').split('\n')[0]}`);
        const value = (res['result'] as { value?: unknown }).value;
        const json = value === undefined ? undefined : JSON.stringify(value);
        return { ok: true, text: json ?? 'undefined', data: value };
      }
      case 'screenshot': {
        const image = await contents.capturePage();
        if (image.isEmpty()) failed('the page has no picture to take (is its layout tab in front?)');
        const dir = path.join(opts.home, 'screenshots');
        fs.mkdirSync(dir, { recursive: true });
        const file = path.join(dir, screenshotName(new Date()));
        const png = image.toPNG();
        fs.writeFileSync(file, png);
        // M9 fix 915: the page's size in CSS pixels, so a point read off the image converts to what a drag from a point takes.
        let css: { width: number; height: number } | null = null;
        try {
          const res = await send('Runtime.evaluate', { expression: '[innerWidth, innerHeight]', returnByValue: true });
          const value = (res['result'] as { value?: unknown }).value;
          if (Array.isArray(value) && value.length === 2 && typeof value[0] === 'number' && typeof value[1] === 'number' && value[0] > 0 && value[1] > 0) css = { width: value[0], height: value[1] };
        } catch {}
        const size = pngSize(png);
        const scale = css === null || size === null ? null : shotScale(size.width, css.width);
        return { ok: true, text: screenshotLine(file, css, scale), data: { path: file, ...(css === null || scale === null ? {} : { width: css.width, height: css.height, scale }) } };
      }
      case 'wait': {
        const started = Date.now();
        const deadline = started + req.timeoutMs;
        const ref = parseRef(a);
        const r = ref === null ? null : resolveRef(p, a);
        const what = r === null ? JSON.stringify(a) : `@${r.ref}`;
        for (;;) {
          let there = false;
          let where: unknown = null;
          if (r !== null) {
            there = await send('DOM.getBoxModel', { backendNodeId: r.id }).then(() => true, () => false);
          } else {
            const res = await send('Runtime.evaluate', { expression: waitExpression(a), returnByValue: true });
            where = (res['result'] as { value?: unknown }).value;
            there = where === 'text' || where === 'field' || where === 'label';
          }
          const took = Date.now() - started;
          if (there) {
            if (r !== null) return { ok: true, text: `${what} is on screen (after ${took} ms)` };
            const place = where === 'field' ? 'in a field on the page' : where === 'label' ? 'in a label on the page' : 'on the page';
            return { ok: true, text: `${what} is ${place} (after ${took} ms)` };
          }
          if (Date.now() + BROWSER_WAIT_POLL_MS > deadline) return { ok: false, reason: 'timeout', text: `gave up after ${Math.round(req.timeoutMs / 1000)} s waiting for ${what}` };
          await new Promise((resolve) => setTimeout(resolve, BROWSER_WAIT_POLL_MS));
        }
      }
      case 'navigate': {
        if (browserUrl(a) !== a) failed(`not a URL the browser pane opens: ${a}`);
        try {
          await contents.loadURL(a);
        } catch (err) {
          failed(`could not load ${a}: ${err instanceof Error ? err.message : String(err)}`);
        }
        return { ok: true, text: `on ${contents.getURL()}, titled ${JSON.stringify(contents.getTitle())}` };
      }
      case 'upload': {
        // M9 fix 970: a CSS selector in place of a ref (emmer browser upload --selector), for a hidden file input the snapshot does not list; the same setFileInputFiles, which Chromium takes as the person's own choice.
        if (parseRef(a) === null) {
          const found = await send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(a)})` });
          if (pageThrew(found) !== null) failed(`${a} is not a CSS selector`);
          const objectId = (found['result'] as { objectId?: string } | undefined)?.objectId;
          if (objectId === undefined) failed(`no element matches ${a}`);
          try {
            await send('DOM.setFileInputFiles', { files: [b], objectId: objectId! });
          } catch {
            failed(`${a} is not a file input`);
          } finally {
            await send('Runtime.releaseObject', { objectId: objectId! }).catch(() => {});
          }
          return { ok: true, text: `set ${a} to ${b}` };
        }
        const r = resolveRef(p, a);
        try {
          await send('DOM.setFileInputFiles', { files: [b], backendNodeId: r.id });
        } catch {
          failed(`@${r.ref} is not a file input`);
        }
        return { ok: true, text: `set @${r.ref} to ${b}` };
      }
      case 'drag': {
        // M9 fix 874: a press, a move in steps and a release, the shape a drag-and-drop library such as dnd-kit takes as a drag (it starts past a few pixels of move).
        // M9 fix 915: or from a point x,y on the page, for a canvas or a map with no rows.
        const point = pagePoint(a);
        const from = point === null ? resolveRef(p, a) : null;
        const offset = dragOffset(b);
        const onto = offset === null ? resolveRef(p, b) : null;
        const pause = () => new Promise((resolve) => setTimeout(resolve, BROWSER_DRAG_PAUSE_MS));
        const start = point ?? (await boxCentre(send, from!));
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: start.x, y: start.y, button: 'left', buttons: 1, clickCount: 1 });
        let at = start;
        try {
          await pause();
          // The end is read after the press, since scrolling the source
          // into view may have moved the target.
          const end = offset === null ? await boxCentre(send, onto!) : { x: start.x + offset.dx, y: start.y + offset.dy };
          for (const point of dragPath(start, end, BROWSER_DRAG_STEPS)) {
            await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y, button: 'left', buttons: 1 });
            at = point;
            await pause();
          }
        } finally {
          // The button is let go whatever went wrong, so a target with no
          // box leaves nothing held and its own words are the answer.
          try {
            await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at.x, y: at.y, button: 'left', buttons: 0, clickCount: 1 });
          } catch {}
        }
        const who = from === null ? `from ${a}` : described(from);
        return { ok: true, text: onto === null ? `dragged ${who} by ${b}` : `dragged ${who} onto ${described(onto)}` };
      }
      case 'events':
      case 'resume':
      case 'ask':
        // Answered before the chain or in run, before any attach.
        break;
    }
    return failed(`unknown verb ${String(v)}`);
  }

  return {
    guestFor: (paneId) => {
      const c = panes.get(paneId)?.contents ?? null;
      return c === null || c.isDestroyed() ? null : c;
    },
    dispatching: (contents) => (paneHolding(contents)?.[1].synthetic ?? 0) > 0,
    record: (contents, entry) => {
      paneHolding(contents)?.[1].events.add(entry);
    },
    download: (item, contents) => {
      // The path set at once is what keeps Chromium's save dialog away.
      const dir = path.join(opts.home, 'downloads');
      fs.mkdirSync(dir, { recursive: true });
      let taken: string[] = [];
      try {
        taken = fs.readdirSync(dir);
      } catch {
        // A folder just made reads empty.
      }
      const file = path.join(dir, downloadName(taken, item.getFilename()));
      item.setSavePath(file);
      item.once('done', (_e, state) => {
        const pane = contents === undefined ? null : paneHolding(contents);
        if (state === 'completed') {
          opts.log(`browser: download saved to ${file}`);
          pane?.[1].events.add({ at: Date.now(), kind: 'download', path: file });
        } else {
          opts.log(`browser: download ${state}: ${path.basename(file)}`);
          pane?.[1].events.add({ at: Date.now(), kind: 'download-failed', name: path.basename(file), state });
        }
      });
    },
  };
}
