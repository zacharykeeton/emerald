import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { allPanes, browserPartition, findPane, focusPane, guestNavigationAllowed, isLocalPageUrl, paneUrl, setPaneView } from '@emerald/shared';
import type { BrowserPaneView, BrowserViewport } from '@emerald/shared';
import { adoptFrames, allBrowserSlots, browserSlot, dropPageState, framePageState, frameRect, LIVE_RELOAD_MS, pageBox, paneOfWebContents, patchPageState, refusalLine, refusedFrame, refusedLink, rememberLocalRoot, setFrameElement, setPaneFrames, subscribeSlots, useFramePage, withPageUrl, withPageZoom, ZOOM_WRITE_MS, zoomToKeep } from './browser-layer.ts';
import type { WebviewLike } from './browser-layer.ts';
import { browserZoomKept } from './daemon-model.ts';
import { localPageFolders, normalizePath } from './files-model.ts';
import { answerAsk, useBrowserAsk, wireDrivenPage } from './browser-drive-store.ts';
import type { ShownAsk } from './browser-drive-store.ts';
import { editTab, getState, useStore } from './store.ts';
import { getUiState, useUi } from './ui.ts';
import { paneDropLight } from './drop-zone-model.ts';
import { Menu } from './Menu.tsx';
import { guestMenuRows } from './guest-menu-model.ts';
import { giveBackTo, nextHolder } from './ask-strip-model.ts';
import type { GuestMenu } from '../../preload/api.ts';

type NavigateEvent = Event & { url: string; isMainFrame?: boolean };
type TitleEvent = Event & { title: string };
type FailEvent = Event & { errorCode: number; errorDescription: string; validatedURL: string; isMainFrame: boolean };
type ConsoleEvent = Event & { level: number | string; message: string };

const LOCAL_RESOURCE = 'Not allowed to load local resource: ';

const warn = (what: string) => (err: unknown) => console.warn(`[emerald] ${what} failed`, err);

// The window-level browser layer (M9 fix 669): every browser pane's page,
// across every layout tab, laid over the slot its pane keeps
// (BrowserView's `.browser-body`). Rendered once as the last child of
// `.panes-view`, so a file tab hides it with the rest and it can never
// paint over a file tab. A frame is never a `.pane` and carries no
// `data-pane-id`, since the drag hit tests and every verify script read
// those as panes.
export function BrowserLayer() {
  const { layout } = useStore('layout');
  const { zoomedPaneId, tabs, pickerPaneId, sessionDrag, collapsedPanes } = useUi();
  const hostRef = useRef<HTMLDivElement>(null);
  const framesRef = useRef<Map<string, string>>(new Map());
  const urlsRef = useRef<Map<string, string>>(new Map());
  const orderRef = useRef<string[]>([]);
  const counterRef = useRef(0);
  const pickerRef = useRef(pickerPaneId);
  pickerRef.current = pickerPaneId;

  const panes =
    layout === null
      ? []
      : allPanes(layout).flatMap((p) => (p.view?.kind === 'browser' && p.view.url !== '' ? [{ id: p.id, url: p.view.url, profile: p.view.profile, root: p.view.root, zoom: p.view.zoom, viewport: p.view.viewport }] : []));
  // M9 fix 896: each page from the disk's folder, for Back onto it once
  // its record has linked out to the web and dropped the root.
  if (layout !== null) for (const p of allPanes(layout)) if (p.view?.kind === 'browser') rememberLocalRoot(p.view);
  // Computed in render and kept in refs: adoptFrames on its own result
  // with the same panes changes nothing, so a second render is a no-op.
  const frames = adoptFrames(framesRef.current, panes, urlsRef.current, () => `f${++counterRef.current}`);
  framesRef.current = frames;
  urlsRef.current = new Map(panes.map((p) => [p.id, p.url]));
  // The frames in the order they were first made, never the tree's: React
  // then only appends or removes a frame and never re-inserts one, and a
  // <webview> taken out of the document and put back is a new guest
  // (its disconnectedCallback detaches the guest), so a re-sort on a
  // split would load every page again.
  const live = new Set(frames.values());
  orderRef.current = orderRef.current.filter((f) => live.has(f));
  for (const f of frames.values()) if (!orderRef.current.includes(f)) orderRef.current.push(f);
  const paneOf = new Map([...frames].map(([paneId, frameId]) => [frameId, paneId]));
  const urlOf = new Map(panes.map((p) => [p.id, p.url]));
  const profileOf = new Map(panes.map((p) => [p.id, p.profile]));
  const rootOf = new Map(panes.map((p) => [p.id, p.root]));
  const zoomOf = new Map(panes.map((p) => [p.id, p.zoom]));
  // M9 fix 1206: each page's held size, read by place and by the frame's data-held.
  const viewportOf = new Map(panes.map((p) => [p.id, p.viewport]));
  const frameKey = [...frames].map(([p, f]) => `${p}=${f}`).join(',');

  useLayoutEffect(() => {
    setPaneFrames(framesRef.current);
  }, [frameKey]);

  // Each frame over its slot, inset off the pane's ring, or hidden while
  // the slot is not on show (another layout tab, the zoom's hidden half)
  // or the picker sits over the pane. Read synchronously, never on an
  // animation frame, which an off-screen or covered window may not run.
  const place = () => {
    const host = hostRef.current;
    if (host === null) return;
    const hostBox = host.getBoundingClientRect();
    for (const el of Array.from(host.children) as HTMLElement[]) {
      const paneId = el.dataset['browserPane'];
      const slot = paneId === undefined ? null : browserSlot(paneId);
      const show = slot !== null && slot.isConnected && slot.checkVisibility() && pickerRef.current !== paneId;
      if (el.hidden !== !show) el.hidden = !show;
      if (!show) continue;
      const r = frameRect(slot.getBoundingClientRect(), hostBox);
      el.style.left = `${r.left}px`;
      el.style.top = `${r.top}px`;
      el.style.width = `${r.width}px`;
      el.style.height = `${r.height}px`;
      // M9 fix 1206: the host inside the frame's scroll box, the frame's
      // whole box at Fit, else the held size centred at the top. A
      // scrollbar the held size brings takes room off the box, so the box
      // is read once more after the first write and the page placed again
      // in what is left; both passes are synchronous, never on a frame.
      const scroll = el.firstElementChild as HTMLElement | null;
      const page = scroll?.firstElementChild as HTMLElement | null | undefined;
      if (scroll === null || page === null || page === undefined) continue;
      const viewport = viewportOf.get(paneId!);
      const box = pageBox(viewport, { width: r.width, height: r.height });
      if (box === null) {
        for (const side of ['left', 'top', 'width', 'height', 'right', 'bottom'] as const) if (page.style[side] !== '') page.style[side] = '';
        if (scroll.scrollLeft !== 0) scroll.scrollLeft = 0;
        if (scroll.scrollTop !== 0) scroll.scrollTop = 0;
        continue;
      }
      const write = (b: { left: number; top: number; width: number; height: number }) => {
        page.style.right = 'auto';
        page.style.bottom = 'auto';
        page.style.left = `${b.left}px`;
        page.style.top = `${b.top}px`;
        page.style.width = `${b.width}px`;
        page.style.height = `${b.height}px`;
      };
      write(box);
      const room = { width: scroll.clientWidth, height: scroll.clientHeight };
      if (room.width !== r.width || room.height !== r.height) write(pageBox(viewport, room)!);
    }
  };
  const placeRef = useRef(place);
  placeRef.current = place;
  const placeNow = useRef(() => placeRef.current()).current;

  useLayoutEffect(() => {
    placeRef.current();
    // M9 fix 1220: a collapse hides the slot as a zoom does, so it places again on the toggle.
  }, [layout, zoomedPaneId, tabs.active, pickerPaneId, frameKey, collapsedPanes]);

  useEffect(() => {
    const host = hostRef.current?.parentElement ?? null;
    const ro = new ResizeObserver(() => placeRef.current());
    const watch = () => {
      ro.disconnect();
      if (host !== null) ro.observe(host);
      for (const slot of allBrowserSlots()) ro.observe(slot);
      placeRef.current();
    };
    watch();
    const unsub = subscribeSlots(watch);
    return () => {
      unsub();
      ro.disconnect();
    };
  }, []);

  // M9 fix 670: a click into a page focuses its pane, as a press on any
  // other pane does, so a chord pressed next acts on that pane. The
  // page's press never reaches the window; main hears it on the guest.
  // M9 fix 1178: a right-click in a page opens the window's own menu at
  // the press. Electron gives a guest's x and y in the window's own
  // coordinates already, at any page zoom (read at 100 and 150 percent:
  // adding the page's box put the menu off by exactly that box's corner).
  // The right press itself reaches main's input-event before Chromium
  // asks for the menu, so the close below never closes the menu it opens.
  const [guestMenu, setGuestMenu] = useState<{ paneId: string; menu: GuestMenu; seq: number } | null>(null);
  const menuSeq = useRef(0);
  useEffect(
    () =>
      window.emerald.keys.onGuestMenu((menu) => {
        const paneId = paneOfWebContents(menu.webContentsId);
        if (paneId === null) return;
        // Design Mode on that pane: a right-click opens nothing new.
        if (getUiState().designPaneId === paneId) return;
        if (guestMenuRows(menu).length === 0) return;
        setGuestMenu({ paneId, menu, seq: ++menuSeq.current });
      }),
    [],
  );

  useEffect(
    () =>
      window.emerald.keys.onGuestInput(({ webContentsId, kind }) => {
        // M9 fix 1178: a later press or key in any page closes its menu,
        // since neither reaches the window, where the menu listens.
        setGuestMenu(null);
        if (kind !== 'mouse') return;
        const paneId = paneOfWebContents(webContentsId);
        if (paneId === null) return;
        void editTab((t) => (t.focusedPaneId === paneId ? t : focusPane(t, paneId)), paneId).catch(warn('focus'));
      }),
    [],
  );

  return (
    <div className="browser-layer" ref={hostRef}>
      {orderRef.current.map((frameId) => {
        const paneId = paneOf.get(frameId)!;
        // M9 fix 1162: the zone and the words a drop here would take.
        const drop = paneDropLight(sessionDrag, paneId, false);
        return <Frame key={frameId} frameId={frameId} paneId={paneId} url={urlOf.get(paneId) ?? ''} root={rootOf.get(paneId)} profile={profileOf.get(paneId)} zoom={zoomOf.get(paneId)} viewport={viewportOf.get(paneId)} dropZone={drop?.zone ?? null} dropWord={drop?.word ?? null} placeNow={placeNow} />;
      })}
      {guestMenu !== null && (
        <Menu
          key={guestMenu.seq}
          x={guestMenu.menu.x}
          y={guestMenu.menu.y}
          className="browser-guest-menu"
          data={{ pane: guestMenu.paneId }}
          items={guestMenuRows(guestMenu.menu).map((row) => ({
            label: row.label,
            disabled: row.disabled,
            separator: row.separator,
            id: `${row.act}:${row.word ?? row.label}`,
            onClick: () => {
              setGuestMenu(null);
              void window.emerald.keys.guestMenuAct(guestMenu.menu.webContentsId, row.act, row.word).catch(warn('the page menu'));
            },
          }))}
          onClose={() => setGuestMenu(null)}
        />
      )}
    </div>
  );
}

interface FrameProps {
  frameId: string;
  paneId: string;
  // The pane's record URL.
  url: string;
  // M9 fix 898: the folder a page from the disk is served from, for its
  // live reload.
  root: string | undefined;
  // M9 fix 673: the page's own cookies and storage, read once at the
  // element's making, since a partition is fixed at the first attach.
  profile: string | undefined;
  // M9 fix 986: the page's own zoom kept on the record, put back at the
  // page's first dom-ready.
  zoom: number | undefined;
  // M9 fix 1206: the page's held size, marked on the frame as data-held;
  // the layer's place writes the box.
  viewport: BrowserViewport | undefined;
  dropZone: string | null;
  // M9 fix 1162: what a drop on the lit part does, drawn over the page.
  dropWord: string | null;
  // M9 fix 1250: the layer's place, run again when the ask's strip comes and goes, since only it re-reads the scroll box.
  placeNow: () => void;
}

// One page. The webview is made once, imperatively, on mount, so a
// record that changes under the page (its own navigation written back)
// never reloads it, as a React-managed src would. The main process holds
// the element to its partition and strips node and a preload from it
// (browser-guard.ts); a page's new window goes to the system browser.
function Frame({ frameId, paneId, url, root, profile, zoom, viewport, dropZone, dropWord, placeNow }: FrameProps) {
  const ask = useBrowserAsk(paneId);
  useLayoutEffect(() => {
    placeNow();
  }, [ask !== null, placeNow]);
  const hostRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<WebviewLike | null>(null);
  const profileRef = useRef(profile);
  // The latest pane and record, read by the page's listeners: a moved
  // pane's frame writes to the pane it belongs to now.
  const paneRef = useRef(paneId);
  paneRef.current = paneId;
  const urlRef = useRef(url);
  urlRef.current = url;
  const rootRef = useRef(root);
  rootRef.current = root;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const { error } = useFramePage(frameId);

  useEffect(() => {
    const hostEl = hostRef.current;
    if (hostEl === null) return undefined;
    const page = document.createElement('webview') as WebviewLike;
    page.className = 'browser-page';
    page.setAttribute('partition', browserPartition(profileRef.current));
    // Without it Chromium drops a window.open or a target=_blank before
    // the main process's handler sees it; that handler denies every
    // window and sends the URL to the system browser.
    page.setAttribute('allowpopups', '');
    page.setAttribute('src', urlRef.current);
    // Methods throw before dom-ready.
    const nav = () => {
      if (!framePageState(frameId).ready) return;
      patchPageState(frameId, { back: page.canGoBack(), forward: page.canGoForward() });
    };
    const navigated = (ev: Event) => {
      const e = ev as NavigateEvent;
      if (e.isMainFrame === false) return;
      patchPageState(frameId, { error: null, url: e.url });
      nav();
      // M9 fix 896: a link inside a page from the disk moves the record
      // too, the root kept by withPageUrl.
      if (e.url !== urlRef.current && paneUrl(e.url) === e.url) {
        const target = paneRef.current;
        void editTab((t) => setPaneView(t, target, withPageUrl(findPane(t, target)?.view, e.url)), target).catch(warn('browser url'));
      }
    };
    // M9 fix 986: the page's own level written to the pane's record once a
    // zoom step or a load has gone quiet, only when it changes the record
    // and only to a daemon that keeps the field.
    let restored = false;
    let zoomTimer: ReturnType<typeof setTimeout> | null = null;
    const writeZoom = () => {
      zoomTimer = null;
      if (!framePageState(frameId).ready || !browserZoomKept(getState().daemon)) return;
      let z: number | undefined;
      try {
        z = zoomToKeep(page.getZoomLevel(), window.emerald.zoom.level());
      } catch {
        return;
      }
      const target = paneRef.current;
      const layout = getState().layout;
      const view = layout === null ? undefined : allPanes(layout).find((p) => p.id === target)?.view;
      if (view?.kind !== 'browser' || view.zoom === z) return;
      void editTab(
        (t) => {
          const v = findPane(t, target)?.view;
          return v?.kind === 'browser' ? setPaneView(t, target, withPageZoom(v, z)) : t;
        },
        target,
      ).catch(warn('browser zoom'));
    };
    const scheduleZoomWrite = () => {
      if (zoomTimer !== null) clearTimeout(zoomTimer);
      zoomTimer = setTimeout(writeZoom, ZOOM_WRITE_MS);
    };
    const listeners: Array<[string, (ev: Event) => void]> = [
      [
        'dom-ready',
        () => {
          patchPageState(frameId, { ready: true });
          nav();
          // M9 fix 986: the record's zoom put back at the first dom-ready
          // alone, when the page still sits at the window's level (main's
          // keptZoom at a window reload has set it already otherwise).
          if (restored) return;
          restored = true;
          const kept = zoomRef.current;
          try {
            if (kept !== undefined && Math.round(page.getZoomLevel()) === Math.round(window.emerald.zoom.level())) page.setZoomLevel(kept);
          } catch (err) {
            warn('zoom restore')(err);
          }
        },
      ],
      // M9 fix 668: Chromium refuses a file: link from an http page inside
      // the page's own renderer, before main's guard or a failed load sees
      // it, and says so only on the console. The prefix is unambiguous; the
      // one-word and refused checks keep a page's own console.error from
      // writing free text on the line. The level is not read: its type
      // changed between Electron versions.
      [
        'console-message',
        (ev) => {
          const e = ev as ConsoleEvent;
          if (!e.message.startsWith(LOCAL_RESOURCE)) return;
          const refused = e.message.slice(LOCAL_RESOURCE.length).trim();
          if (/^\S+$/.test(refused) && !guestNavigationAllowed(refused)) patchPageState(frameId, { error: refusedLink(refused) });
        },
      ],
      ['did-navigate', navigated],
      ['did-navigate-in-page', navigated],
      // The history's own entry is not always committed by did-navigate,
      // so Back and Forward are read again once the load settles; and a
      // load across sites drops the page's zoom, which the record follows
      // (fix 986).
      [
        'did-stop-loading',
        () => {
          nav();
          scheduleZoomWrite();
        },
      ],
      ['page-title-updated', (ev) => patchPageState(frameId, { title: (ev as TitleEvent).title })],
      [
        'did-fail-load',
        (ev) => {
          const e = ev as FailEvent;
          // -3 is an aborted load: a new navigation started over it.
          if (!e.isMainFrame || e.errorCode === -3) return;
          patchPageState(frameId, { error: `Could not load ${e.validatedURL}: ${e.errorDescription}` });
        },
      ],
    ];
    for (const [name, fn] of listeners) page.addEventListener(name, fn);
    hostEl.appendChild(page);
    setFrameElement(frameId, page);
    pageRef.current = page;
    // emmer browser (M9 fix 672): the guest told to main on each attach,
    // and the focus guard while a command runs.
    const unwire = wireDrivenPage(page, () => paneRef.current);
    // M9 fix 967: main's guard is the one rule a link onto the disk meets, so its refusal is what the line says.
    const offRefused = window.emerald.keys.onGuestRefused(({ webContentsId, url, frame }) => {
      let mine = false;
      try {
        mine = page.getWebContentsId() === webContentsId;
      } catch {
        mine = false;
      }
      if (mine) patchPageState(frameId, { error: frame === true ? refusedFrame(url) : refusalLine(url) });
    });
    // M9 fix 986: main's word after a Ctrl+wheel step on this pane's page.
    const offZoom = window.emerald.browser.onZoom((zoomedPane) => {
      if (zoomedPane === paneRef.current) scheduleZoomWrite();
    });
    // The element goes with the frame, which goes only when its pane
    // closes or stops being a page.
    return () => {
      unwire();
      offRefused();
      offZoom();
      if (zoomTimer !== null) clearTimeout(zoomTimer);
      pageRef.current = null;
      page.remove();
      dropPageState(frameId);
    };
  }, [frameId]);

  // A move hands the frame to a new pane id (fix 669's adoptFrames); the
  // driver hears the new id for the same guest. Before the first attach
  // the id is not there yet, and did-attach or dom-ready registers it then.
  useEffect(() => {
    const page = pageRef.current;
    if (page === null) return;
    try {
      window.emerald.browser.guest(paneId, page.getWebContentsId());
    } catch {
      // Not attached yet.
    }
  }, [paneId]);

  // M9 fix 898: a page from the disk reloads when the Files rail's
  // watcher pushes one of its folders (FilesRail adds them to the watch
  // set). The renderer's call on its own webview, since only it knows
  // which pane shows which page; a page on a hidden layout tab reloads
  // too, so it is current when shown. A push with no info is the git
  // log's and changes no file of the page.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const off = window.emerald.files.onChanged((dir, info) => {
      if (info === undefined) return;
      const view: BrowserPaneView = { kind: 'browser', url: urlRef.current, ...(rootRef.current === undefined ? {} : { root: rootRef.current }) };
      const changed = normalizePath(dir).toLowerCase();
      if (!localPageFolders(view).some((f) => f.toLowerCase() === changed)) return;
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        const page = pageRef.current;
        if (page === null || !framePageState(frameId).ready) return;
        try {
          if (isLocalPageUrl(page.getURL())) page.reload();
        } catch {
          // Not attached yet.
        }
      }, LIVE_RELOAD_MS);
    });
    return () => {
      if (timer !== null) clearTimeout(timer);
      off();
    };
  }, [frameId]);

  return (
    <div className="browser-frame" data-browser-pane={paneId} data-frame-id={frameId} data-held={viewport === undefined ? undefined : ''} data-asking={ask === null ? undefined : ''}>
      {/* M9 fix 1206: the scroll box is drawn on every frame, held or not,
          never conditionally, since the webview inside the host must never
          be re-parented after its mount. */}
      <div className="browser-scroll">
        {/* The webview is appended here by hand; React keeps no children
            in this box, so it never reorders around the page. */}
        <div className="browser-host" ref={hostRef} />
      </div>
      {error !== null && <div className="browser-error">{error}</div>}
      {ask !== null && <AskStrip paneId={paneId} ask={ask} page={pageRef} />}
      {dropZone !== null && <div className="drop-overlay" data-drop-zone={dropZone} data-drop-word={dropWord ?? undefined} />}
    </div>
  );
}

// M9 fix 1235: a session's ask to drive a page the person paused, across
// the top of the page. It never takes the keyboard: no autofocus, both
// buttons out of the tab order, and a press on either is prevented, so the
// focus stays where it was (the page, which the person was typing in). A
// press here is the host's, not the guest's, so it neither pauses,
// restarts the count nor focuses anything. A press in the host over a page
// that held the keyboard still takes the focus out of the page with the
// press prevented (verify:browser-drive's first run read the body focused
// after Let it drive): the browser moves the focus to the window's own
// frame, and that lands after the click's handlers, so a put-back in the
// handler alone is undone. The element that held it at the press gets it
// back then and twice after, each time only while nothing else holds it.
// M9 fix 1249: on the installed exe the page had lost the keyboard to the body before the press reached here, so the strip keeps the last element that held it while it was up (read at the mount, on each focusin, and on each press or key in this page, since a webview's focusin is not promised), and gives that back while nothing else holds it.
function AskStrip({ paneId, ask, page }: { paneId: string; ask: ShownAsk; page: { current: WebviewLike | null } }) {
  const kept = useRef<Element | null>(null);
  const notAHolder = (el: Element) => el === document.body || el.closest('.browser-ask') !== null;
  useEffect(() => {
    kept.current = nextHolder<Element>(null, document.activeElement, notAHolder);
    const onIn = (ev: FocusEvent) => {
      kept.current = nextHolder<Element>(kept.current, ev.target instanceof Element ? ev.target : null, notAHolder);
    };
    document.addEventListener('focusin', onIn, true);
    const off = window.emerald.keys.onGuestInput(({ webContentsId }) => {
      let mine = false;
      try {
        mine = page.current !== null && page.current.getWebContentsId() === webContentsId;
      } catch {
        mine = false;
      }
      if (mine) kept.current = page.current as unknown as Element;
    });
    return () => {
      document.removeEventListener('focusin', onIn, true);
      off();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const press = (ev: { preventDefault(): void }) => {
    ev.preventDefault();
    kept.current = nextHolder<Element>(kept.current, document.activeElement, notAHolder);
  };
  const pick = (answer: 'yes' | 'no') => {
    const before = kept.current;
    answerAsk(paneId, answer);
    const putBack = () => {
      const to = giveBackTo<Element>(before, document.activeElement, document.body);
      if (to instanceof HTMLElement) to.focus({ preventScroll: true });
    };
    putBack();
    setTimeout(putBack, 0);
    setTimeout(putBack, 150);
  };
  return (
    <div className="browser-ask" role="alert" data-token={ask.token}>
      <span className="browser-ask-text">{`${ask.by} wants to drive this page`}</span>
      <span className="browser-ask-count">{ask.count}</span>
      <button type="button" className="browser-ask-yes" tabIndex={-1} onMouseDown={press} onClick={() => pick('yes')}>
        Let it drive
      </button>
      <button type="button" className="browser-ask-no" tabIndex={-1} onMouseDown={press} onClick={() => pick('no')}>
        Keep it
      </button>
    </div>
  );
}
