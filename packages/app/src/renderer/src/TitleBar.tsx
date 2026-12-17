import { useEffect, useRef, useState } from 'react';
import { appMenuItems } from './app-menu-model.ts';
import { windowsSupported } from './daemon-model.ts';
import { runAction } from './keys.ts';
import { recordUse } from './use-record.ts';
import { Menu } from './Menu.tsx';
import { useStore } from './store.ts';
import { useRunningShells } from './rates-store.ts';
import { titleCounts, titleSummary } from './title-bar-model.ts';
import { HeadingUnits } from './roster.tsx';
import { updateBadge } from './update-model.ts';
import { setSkin, useSkin } from './skin.ts';
import { setThemePick, useTheme } from './theme.ts';
import type { ThemePick } from './theme.ts';
import { setAskWait, useAskWait } from './browser-drive-store.ts';
import { setKeepAwake, setUsageRecord, useUi } from './ui.ts';
import type { KeepAwakeMode, KeepAwakeState } from '../../preload/api.ts';
import { TitleGem } from './title-gem.tsx';
import { titleGlint } from './title-gem-model.ts';
import type { UpdateState } from './update-model.ts';

// The 26px title row of the 5A mock (M43): the amber Z under Classic and
// the gem under Emerald (M9 fix 571), the name and a
// summary of what is running, in the frame's place. The whole row is a
// drag region, so it moves the window and a double-click maximises it,
// as a frame would; Windows draws the caption buttons over its right end
// (titleBarOverlay in the main process) and the row stops where they
// start (its width in style.css). In full screen the frame would be gone,
// so the row goes too; the main process says when, since under Electron
// neither the overlay's visible flag nor display-mode moves.
export function TitleBar() {
  const { sessions, layout, daemon } = useStore('sessions', 'layout', 'daemon');
  const skin = useSkin();
  const theme = useTheme();
  // M9 fix 1236: the browser ask's wait, a row of the app menu.
  const askWait = useAskWait();
  const { sidebarCollapsed, usageRecord, keepAwake } = useUi();
  // The running shells for the units (M9 fix 354): one Set that holds
  // while its members do, so the row renders on a shell starting or
  // stopping and not on every window of its output.
  const runningShells = useRunningShells(sessions);
  const [fullscreen, setFullscreen] = useState(false);
  // The app menu under the Z mark (M9 fix 234): What's new, the cheat
  // sheet and the palette, each reachable before this only by a chord or
  // the palette itself. The mark is the row's other no-drag spot, and the
  // menu hangs from its bottom left like a window's icon menu does.
  const [menuOpen, setMenuOpen] = useState(false);
  const [version, setVersion] = useState<string | null>(null);
  const markRef = useRef<HTMLButtonElement>(null);
  // The updater's state (M9 fix 239): asked once at mount, since the
  // first push may have gone out before this renderer loaded, then
  // followed by the pushes.
  const [update, setUpdate] = useState<UpdateState | null>(null);
  // M9 fix 1242: main's keep-awake hold, read each time the menu opens, for the checked pick's hint.
  const [awake, setAwake] = useState<KeepAwakeState | null>(null);
  useEffect(() => {
    if (menuOpen) window.emerald.keepAwake.state().then(setAwake, () => setAwake(null));
  }, [menuOpen]);

  useEffect(
    () =>
      window.emerald.on((msg) => {
        if (msg.type === 'window.fullscreen') setFullscreen(msg.on);
        if (msg.type === 'update.state') setUpdate(msg.state);
      }),
    [],
  );
  useEffect(() => {
    void window.emerald
      .info()
      .then((info) => setVersion(info.version))
      .catch((err: unknown) => console.warn('[emerald] could not read the version', err));
  }, []);
  useEffect(() => {
    let live = true;
    window.emerald.update.state().then(
      (s) => {
        if (live) setUpdate(s);
      },
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);
  const menuAt = markRef.current === null ? { x: 0, y: 26 } : { x: markRef.current.getBoundingClientRect().left, y: markRef.current.getBoundingClientRect().bottom };

  // The four units the headings carry, over every folder (M9 fix 88):
  // the sidebar may be collapsed, and this row is always on show. The
  // units open the headings' card with the sessions over every folder
  // (M73 task 3); the roster's span is the one no-drag spot on the row.
  const counts = layout === null ? null : titleCounts(sessions.values(), layout, runningShells);
  const summary = counts === null ? null : titleSummary(counts);
  // An asleep row holds no process either (M9 fix 1256).
  const alive = [...sessions.values()].filter((s) => s.state !== 'exited' && s.state !== 'asleep');
  // The gem's rare glint (M9 fix 571) stands in for the rows' marks while
  // the sidebar is collapsed and something works.
  const glint = titleGlint(skin, sidebarCollapsed, sessions.values());
  // The badge at the row's right (M9 fix 239): a newer build in the feed,
  // the download, the restart; nothing at all otherwise, so the row is
  // what it was for a build with no feed.
  const badge = update === null ? null : updateBadge(update.current, update.latest, update.phase, update.percent, update.message, window.emerald.platform);
  return (
    <div className="title-bar" hidden={fullscreen}>
      <button ref={markRef} className="title-bar-mark" title="Menu" aria-haspopup="menu" aria-expanded={menuOpen} data-glint={glint || undefined} data-usage={usageRecord ? 'on' : 'off'} onClick={() => setMenuOpen((o) => !o)}>
        {skin === 'emerald' ? <TitleGem /> : 'Z'}
      </button>
      {menuOpen && (
        <Menu
          x={menuAt.x}
          y={menuAt.y}
          onClose={() => setMenuOpen(false)}
          className="app-menu"
          anchor={markRef.current}
          items={appMenuItems(
            version,
            update,
            skin,
            usageRecord,
            windowsSupported(daemon),
            window.emerald.platform,
            theme,
            { mode: keepAwake, held: awake?.held ?? false, working: awake?.working ?? 0 },
            askWait,
          ).map((item) =>
            // M9 fix 1033: the theme row opens its submenu (Menu draws the
            // caret alone for an undefined hint); a pick closes the menu,
            // as the skin item's click does. M9 fix 1242: the keep-awake row
            // is a submenu too, the pick switching on the row's action.
            item.submenu !== undefined
              ? {
                  label: item.label,
                  hint: undefined,
                  title: item.title,
                  onClick: () => undefined,
                  submenu: item.submenu.map((t) => ({
                    label: t.label,
                    hint: t.hint,
                    checked: t.checked,
                    onClick: () => {
                      setMenuOpen(false);
                      // M9 fixes 1236 and 1242: the picks are the theme's, keep awake's or the browser ask's wait.
                      switch (item.action) {
                        case 'theme':
                          recordUse('set-theme', 'menu');
                          setThemePick(t.pick as ThemePick);
                          break;
                        case 'keep-awake':
                          recordUse('set-keep-awake', 'menu');
                          setKeepAwake(t.pick as KeepAwakeMode);
                          break;
                        case 'browser-ask-wait':
                          setAskWait(Number(t.pick));
                          break;
                      }
                    },
                  })),
                }
              : {
                  label: item.label,
                  hint: item.hint,
                  disabled: item.disabled,
                  title: item.title,
                  onClick: () => {
                    setMenuOpen(false);
                    if (item.action === 'check-updates') {
                      recordUse('check-updates', 'menu');
                      void window.emerald.update.act();
                    } else if (item.action === 'toggle-skin') {
                      recordUse('toggle-skin', 'menu');
                      setSkin(skin === 'emerald' ? 'classic' : 'emerald');
                    } else if (item.action === 'new-window') {
                      // M9 fix 866: the daemon opens it on the layout and main opens the window.
                      recordUse('new-window', 'menu');
                      void window.emerald.request('window.open', {}).catch((err: unknown) => console.warn('[emerald] new window failed', err));
                    } else if (item.action === 'toggle-usage-record') {
                      setUsageRecord(!usageRecord);
                    } else if (item.action !== 'theme' && item.action !== 'keep-awake' && item.action !== 'browser-ask-wait') void runAction(item.action, 'menu');
                  },
                },
          )}
        />
      )}
      <span className="title-bar-name">emerald</span>
      {summary !== null && <span className="title-bar-summary">{summary}</span>}
      {counts !== null && (
        <span className="title-bar-roster">
          <HeadingUnits id="title-bar" roll={counts.roll} sessions={alive} size="title" />
        </span>
      )}
      {badge !== null && update !== null && (
        <button type="button" className="title-bar-update" data-phase={update.phase} title={badge.title} onClick={() => void window.emerald.update.act()}>
          {badge.text}
        </button>
      )}
    </div>
  );
}
