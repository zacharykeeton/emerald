import { app, nativeImage, systemPreferences } from 'electron';
import type { BrowserWindow, NativeImage } from 'electron';
import type { AttentionRequest } from '../preload/api.ts';
import { BADGE_SIZE, badgeColour, createAppSignal, createTaskbarFanOut, createTaskbarPolicy, drawBadge } from './taskbar-policy.ts';
import { currentSkin } from './skin.ts';
import { createDockSignal } from './dock-signal.ts';
import type { TaskbarLog, TaskbarWindow } from './taskbar-policy.ts';

// The taskbar button as an attention signal (M9 fix 104). From another
// window the sidebar's pulse and the chime are all a session at needs-input
// has, and the toast is gone in seconds; the button at the bottom of the
// screen is what a glance finds. The policy (the count, the flash, the
// pulse, the held lines under a private EMERALD_HOME) is taskbar-policy.ts's
// since M9 fix 560, tested there; this adapts a BrowserWindow to it: the
// flash is flashFrame (which Windows clears on its own when the window
// takes focus), a count is the cached badge frame with its description,
// and the pulse is a setInterval; the bar is setProgressBar, the tooltip
// setThumbnailToolTip (M9 fix 870).
//
// M9 fix 1229: one signal for the app, not one per window. Every window's
// page reports its counts here; createAppSignal feeds one policy the
// largest of each over the windows, and on Windows the fan-out hands each
// of that policy's calls to every window's button, so the buttons wear one
// badge breathing on one clock. On a Mac the one dock stands in for them all.

export type { TaskbarLog };

export interface AppTaskbar {
  add(contentsId: number, win: BrowserWindow): void;
  remove(contentsId: number): void;
  set(contentsId: number, req: AttentionRequest): void;
}

export function createAppTaskbar(log: TaskbarLog, front: () => number | null): AppTaskbar {
  const frames = new Map<string, NativeImage>();
  const frame = (count: number, isBright: boolean): NativeImage => {
    // The skin is in the key (M9 fix 569), so a flip shows on the badge's
    // next frame; the pulse repaints every 900 ms while anything wants.
    const key = `${currentSkin()}:${count}:${isBright ? 'bright' : 'dim'}`;
    let img = frames.get(key);
    if (img === undefined) {
      img = nativeImage.createFromBitmap(drawBadge(count, isBright, badgeColour(currentSkin())), { width: BADGE_SIZE, height: BADGE_SIZE });
      frames.set(key, img);
    }
    return img;
  };
  // M9 fix 1200: the glint's images, keyed on the policy's own buffers,
  // which it draws once and hands over every sweep.
  const glints = new Map<Buffer, NativeImage>();
  const glintImage = (buf: Buffer): NativeImage => {
    let img = glints.get(buf);
    if (img === undefined) {
      img = nativeImage.createFromBitmap(buf, { width: BADGE_SIZE, height: BADGE_SIZE });
      glints.set(buf, img);
    }
    return img;
  };
  // One window's button; a window destroyed between its close and its
  // removal is skipped at each call.
  const adapt = (win: BrowserWindow): TaskbarWindow => ({
    flashFrame: (on) => {
      if (!win.isDestroyed()) win.flashFrame(on);
    },
    setOverlay: (count, bright) => {
      if (win.isDestroyed()) return;
      if (count === null) win.setOverlayIcon(null, '');
      else win.setOverlayIcon(frame(count, bright), `${count} ${count === 1 ? 'session wants' : 'sessions want'} you`);
    },
    // Electron removes the bar below zero; the mode is normal by default.
    setProgress: (fraction) => {
      if (!win.isDestroyed()) win.setProgressBar(fraction === null ? -1 : fraction);
    },
    setTooltip: (text) => {
      if (!win.isDestroyed()) win.setThumbnailToolTip(text);
    },
    setGlint: (buf, description) => {
      if (win.isDestroyed()) return;
      if (buf === null) win.setOverlayIcon(null, '');
      else win.setOverlayIcon(glintImage(buf), description);
    },
  });
  const held = process.env['EMERALD_HOME'] !== undefined;
  const windows = process.platform === 'win32';
  // On a Mac the dock stands in for the buttons, made at the first paint
  // and always there, so it clears when the last window closes.
  const dock = process.platform === 'darwin' ? app.dock : undefined;
  let dockWindow: TaskbarWindow | null = null;
  const fanOut = createTaskbarFanOut({ held, windows, log, front });
  const getWindow = (): TaskbarWindow | null => {
    if (dock !== undefined) return (dockWindow ??= createDockSignal(dock));
    return fanOut.size() === 0 ? null : fanOut.window;
  };
  const policy = createTaskbarPolicy(getWindow, {
    held,
    windows,
    dock: dock !== undefined,
    log,
    every: (ms, fn) => {
      const timer = setInterval(fn, ms);
      return () => clearInterval(timer);
    },
    // M9 fix 1200: the glint's one timeout at a time, its clock, and the
    // system's reduced motion, read at each turn-on.
    timeout: (ms, fn) => {
      const t = setTimeout(fn, ms);
      return () => clearTimeout(t);
    },
    now: () => performance.now(),
    reducedMotion: () => systemPreferences.getAnimationSettings().prefersReducedMotion,
  });
  const signal = createAppSignal(policy);
  const keys = new Set<number>();
  return {
    add(contentsId, win) {
      keys.add(contentsId);
      if (dock === undefined) fanOut.add(contentsId, adapt(win));
    },
    set(contentsId, req) {
      if (keys.has(contentsId)) signal.set(contentsId, req);
    },
    remove(contentsId) {
      if (!keys.delete(contentsId)) return;
      // The closing window is painted no more, then the app's count drops
      // its report; with no button left the pulse and the glint stop, since
      // the policy returns before its badge with no window to paint.
      fanOut.remove(contentsId);
      signal.drop(contentsId);
      if (dock === undefined && fanOut.size() === 0) policy.dispose();
    },
  };
}
