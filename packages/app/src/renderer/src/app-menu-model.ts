import { BROWSER_ASK_PICKS_S, BROWSER_ASK_WAIT_S } from '@emerald/shared';
import { plainKeyFor } from './keys-model.ts';
import type { Action } from './keys-model.ts';
import type { UpdateState } from './update-model.ts';
import type { Skin } from './skin.ts';
import type { ThemeState } from './theme.ts';
import type { KeepAwakeMode } from '../../preload/api.ts';

// The app menu under the title row's Z mark (M9 fix 234): the three things
// a person could only reach by a chord or the palette, each with a hint
// that says how else to get there. What's new carries the build's version,
// so the menu says which build this is; the other two carry their keys.
// The fourth item (M9 fix 239) asks the updater for a check, its hint the
// updater's own state, so a person can see where an update stands without
// waiting for the four-hourly check or the badge.
export interface AppMenuItem {
  action: Action | 'check-updates' | 'toggle-skin' | 'theme' | 'new-window' | 'toggle-usage-record' | 'keep-awake' | 'browser-ask-wait';
  label: string;
  hint: string;
  // The updater is off in this build (a dev build or EMERALD_NO_UPDATE), so
  // the item says so and a click does nothing.
  disabled?: boolean;
  title?: string;
  // A row's picks: the theme's (M9 fix 1033), keep awake's (M9 fix 1242), the browser ask's wait (M9 fix 1236).
  submenu?: AppMenuPick[];
}

export interface AppMenuPick {
  pick: string;
  label: string;
  hint: string;
  checked: boolean;
}

// M9 fix 1242: the keep-awake settings as the menu names them.
export const KEEP_AWAKE_LABELS: Record<KeepAwakeMode, string> = { off: 'Off', working: 'While a session works', always: 'Always while Emerald is open' };

// What the menu shows of main's hold: the setting, and whether main holds now.
export interface KeepAwakeView {
  mode: KeepAwakeMode;
  held: boolean;
  working: number;
}

// Only the checked pick carries a hint, and only while main holds.
function keepAwakeHint(view: KeepAwakeView): string {
  if (!view.held) return '';
  return view.working > 0 ? `holding, ${view.working} working` : 'holding';
}

// What the check item says beside its label for each phase of the updater.
// platform: off Windows a build does not update itself (M9 fix 1025), so
// available names the release that is out rather than a retry.
export function updateHint(update: UpdateState | null, platform: string = 'win32'): string {
  if (update === null) return '';
  switch (update.phase) {
    case 'off':
      return 'off in this build';
    case 'idle':
      // The last check's outcome (M9 fix 242): where the update stands,
      // rather than a blank that reads as never checked.
      return update.message ?? (update.latest === null ? '' : 'up to date');
    case 'checking':
      return 'checking…';
    case 'available':
      return platform === 'win32' ? `retry ${update.latest ?? ''}` : `${update.latest ?? ''} available`;
    case 'downloading':
      return update.percent === null ? 'downloading…' : `downloading ${update.percent}%`;
    case 'ready':
      return 'restart to update';
    case 'installing':
      return 'installing…';
    case 'error':
      return 'failed, try again';
  }
}

// windows: the daemon holds windows on the layout (M9 fix 866, level 73),
// so New window goes second; an older daemon offers none.
export function appMenuItems(
  version: string | null,
  update: UpdateState | null = null,
  skin: Skin = 'classic',
  usageRecord: boolean = false,
  windows = false,
  platform: string = 'win32',
  theme: ThemeState = { pick: 'system', theme: 'dark' },
  keepAwake: KeepAwakeView = { mode: 'working', held: false, working: 0 },
  askWait: number = BROWSER_ASK_WAIT_S,
): AppMenuItem[] {
  const os = platform === 'darwin' ? 'macOS' : 'Windows';
  const themeLabel = theme.pick === 'light' ? 'Theme: Light' : theme.pick === 'dark' ? 'Theme: Dark' : `Theme: follow ${os}`;
  return [
    // The file chooser (M9 fix 341), above the notes: the one item that
    // opens something of the person's own. Its chord is prefix-only, so
    // the hint is empty as a layout tab action's would be.
    { action: 'open-file', label: 'Open a file…', hint: plainKeyFor('open-file') },
    ...(windows ? [{ action: 'new-window' as const, label: 'New window', hint: '' }] : []),
    { action: 'whats-new', label: "What's new", hint: version ?? '' },
    { action: 'cheat-sheet', label: 'Key cheat sheet', hint: plainKeyFor('cheat-sheet') },
    { action: 'open-actions', label: 'Run an action…', hint: plainKeyFor('open-actions') },
    // The skin (M9 fix 569): the label names the skin on show, and a click
    // flips to the other, stored, with no restart.
    { action: 'toggle-skin', label: skin === 'emerald' ? 'Skin: Emerald' : 'Skin: Classic', hint: '' },
    // The theme (M9 fix 1033): the label names the pick, its submenu the
    // three picks. Only Follow Windows carries a hint, what it comes to
    // now, since the OS's own answer cannot be read while a pick forces it
    // (the probe of fix 1032).
    {
      action: 'theme',
      label: themeLabel,
      hint: '',
      submenu: [
        { pick: 'system', label: `Follow ${os}`, hint: theme.pick === 'system' ? `${theme.theme} now` : '', checked: theme.pick === 'system' },
        { pick: 'light', label: 'Light', hint: '', checked: theme.pick === 'light' },
        { pick: 'dark', label: 'Dark', hint: '', checked: theme.pick === 'dark' },
      ],
    },
    // The usage record's switch (M9 fix 887), moved here from the speaker button's menu: the label names its state and a click flips it, as the skin's does.
    {
      action: 'toggle-usage-record',
      label: usageRecord ? 'Usage record: on' : 'Usage record: off',
      hint: '',
      title:
        'A local record of which emerald actions and views you use, for emmer usage report; kept in logs/usage.jsonl under your emerald home and never sent anywhere. Click to turn it ' +
        (usageRecord ? 'off' : 'on'),
    },
    // Keep awake (M9 fix 1242): the label names the setting, its submenu the three.
    {
      action: 'keep-awake',
      label: 'Keep awake: ' + KEEP_AWAKE_LABELS[keepAwake.mode],
      hint: '',
      title: 'Keeps the computer from going to sleep on its idle timer; the screen may still turn off. A session still working holds it after the window closes; a remote host is not held.',
      submenu: (['off', 'working', 'always'] as const).map((pick) => ({
        pick,
        label: KEEP_AWAKE_LABELS[pick],
        hint: pick === keepAwake.mode ? keepAwakeHint(keepAwake) : '',
        checked: pick === keepAwake.mode,
      })),
    },
    // The browser ask's wait (M9 fix 1236): how long a session's ask to drive
    // a page the person paused waits for their answer, its submenu the picks.
    {
      action: 'browser-ask-wait',
      label: `Browser ask wait: ${askWait} s`,
      hint: '',
      title: "How long a session's ask to drive a browser page you paused waits for your answer before the page is handed back",
      submenu: BROWSER_ASK_PICKS_S.map((n) => ({ pick: String(n), label: `${n} s`, hint: '', checked: n === askWait })),
    },
    { action: 'check-updates', label: 'Check for updates', hint: updateHint(update, platform), disabled: update === null || update.phase === 'off' },
  ];
}
