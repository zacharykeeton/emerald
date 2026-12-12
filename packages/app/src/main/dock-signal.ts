import type { TaskbarWindow } from './taskbar-policy.ts';

// The dock as the attention signal on a Mac (M9 fix 1024). A Mac has one
// dock icon for every window. The largest count over the windows is taken
// before this, in createAppSignal (M9 fix 1229, which made the taskbar one
// signal for the app on every platform), so this is one dock: the badge is
// the count it is handed, set only when its text changes, and the flash is
// one informational bounce held until the policy clears it. The pulse, the
// bar, the tooltip and the glint (M9 fix 1200) are Windows' and do nothing
// here. No electron import: Electron's Dock fits DockLike, and the test
// hands a fake.

export interface DockLike {
  setBadge(text: string): void;
  bounce(type?: 'critical' | 'informational'): number;
  cancelBounce(id: number): void;
}

export function createDockSignal(dock: DockLike): TaskbarWindow {
  let bounceId: number | null = null;
  // The text last set, so a repeated count calls setBadge once.
  let shown: string | null = null;

  return {
    flashFrame(on) {
      if (on) {
        if (bounceId === null) bounceId = dock.bounce('informational');
      } else if (bounceId !== null) {
        dock.cancelBounce(bounceId);
        bounceId = null;
      }
    },
    setOverlay(count) {
      const text = count !== null && count > 0 ? String(count) : '';
      if (text === shown) return;
      shown = text;
      dock.setBadge(text);
    },
    setProgress() {},
    setTooltip() {},
    setGlint() {},
  };
}
