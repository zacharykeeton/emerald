import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appMenuItems } from './app-menu-model.ts';
import type { UpdateState } from './update-model.ts';

test('appMenuItems: Open a file (M9 fix 341, its chord since fix 364), then What\'s new with the version, the cheat sheet and the palette with their keys (M9 fix 234)', () => {
  const items = appMenuItems('0.1.228');
  assert.deepEqual(
    items.map((i) => [i.action, i.label, i.hint]),
    [
      ['open-file', 'Open a file…', 'Ctrl+Shift+G'],
      ['whats-new', "What's new", '0.1.228'],
      ['cheat-sheet', 'Key cheat sheet', 'Ctrl+Shift+?'],
      ['open-actions', 'Run an action…', 'Ctrl+Shift+P'],
      ['toggle-skin', 'Skin: Classic', ''],
      ['theme', 'Theme: follow Windows', ''],
      ['toggle-usage-record', 'Usage record: off', ''],
      ['keep-awake', 'Keep awake: While a session works', ''],
      ['browser-ask-wait', 'Browser ask wait: 15 s', ''],
      ['check-updates', 'Check for updates', ''],
    ],
  );
  // Before the main process has said the version the hint is empty, not "null".
  assert.equal(appMenuItems(null)[1]!.hint, '');
});

// The check item's hint is the updater's phase (M9 fix 239), and the item
// is disabled until the updater has answered and while it is off.
test('appMenuItems: Check for updates reads the updater and is off in a build with no updater (M9 fix 239)', () => {
  const state = (phase: UpdateState['phase'], latest: string | null = null, percent: number | null = null, message: string | null = null): UpdateState => ({ phase, current: '0.1.228', latest, percent, message });
  const check = (update: UpdateState | null) => appMenuItems('0.1.228', update).at(-1)!;
  assert.deepEqual([check(null).hint, check(null).disabled], ['', true]);
  assert.deepEqual([check(state('off')).hint, check(state('off')).disabled], ['off in this build', true]);
  assert.deepEqual([check(state('idle')).hint, check(state('idle')).disabled], ['', false]);
  assert.equal(check(state('idle', '0.1.228')).hint, 'up to date');
  // The last check's outcome on idle (M9 fix 242).
  assert.equal(check(state('idle', null, null, 'no feed at 127.0.0.1:7420')).hint, 'no feed at 127.0.0.1:7420');
  assert.equal(check(state('idle', '0.1.228', null, 'checked 18:43, up to date')).hint, 'checked 18:43, up to date');
  assert.equal(check(state('checking')).hint, 'checking…');
  assert.equal(check(state('available', '0.1.240')).hint, 'retry 0.1.240');
  assert.equal(check(state('downloading', '0.1.240', 42)).hint, 'downloading 42%');
  assert.equal(check(state('ready', '0.1.240')).hint, 'restart to update');
  assert.equal(check(state('error')).hint, 'failed, try again');
});

test('appMenuItems: the skin item names the skin on show, before Check for updates (M9 fix 569)', () => {
  const emerald = appMenuItems('0.1.228', null, 'emerald');
  assert.deepEqual([emerald[4]!.action, emerald[4]!.label, emerald[4]!.hint], ['toggle-skin', 'Skin: Emerald', '']);
  assert.equal(appMenuItems('0.1.228')[4]!.label, 'Skin: Classic');
  assert.equal(appMenuItems('0.1.228', null, 'classic')[4]!.label, 'Skin: Classic');
  assert.equal(emerald.at(-1)!.action, 'check-updates');
  assert.equal(appMenuItems('0.1.228').at(-1)!.action, 'check-updates');
});

test('appMenuItems: the usage record item names its state, after the skin and before Check for updates (M9 fix 887)', () => {
  const off = appMenuItems('0.1.228');
  assert.deepEqual([off[6]!.action, off[6]!.label, off[6]!.hint], ['toggle-usage-record', 'Usage record: off', '']);
  assert.ok(off[6]!.title!.endsWith('Click to turn it on'));
  const on = appMenuItems('0.1.228', null, 'classic', true);
  assert.equal(on[6]!.label, 'Usage record: on');
  assert.ok(on[6]!.title!.endsWith('Click to turn it off'));
  assert.equal(off.at(-1)!.action, 'check-updates');
  assert.equal(on.at(-1)!.action, 'check-updates');
});

test('appMenuItems: the theme item after the skin names the pick and holds a submenu of Follow Windows, Light and Dark (fix 1033)', () => {
  const item = (theme?: { pick: 'system' | 'light' | 'dark'; theme: 'light' | 'dark' }, platform = 'win32') => appMenuItems('0.1.228', null, 'classic', false, false, platform, theme)[5]!;
  const def = item();
  assert.equal(def.action, 'theme');
  assert.equal(def.label, 'Theme: follow Windows');
  assert.deepEqual(def.submenu, [
    { pick: 'system', label: 'Follow Windows', hint: 'dark now', checked: true },
    { pick: 'light', label: 'Light', hint: '', checked: false },
    { pick: 'dark', label: 'Dark', hint: '', checked: false },
  ]);
  assert.equal(item({ pick: 'system', theme: 'light' }).submenu![0]!.hint, 'light now');
  const light = item({ pick: 'light', theme: 'light' });
  assert.equal(light.label, 'Theme: Light');
  assert.deepEqual(
    light.submenu!.map((t) => [t.label, t.checked, t.hint]),
    [
      ['Follow Windows', false, ''],
      ['Light', true, ''],
      ['Dark', false, ''],
    ],
  );
  assert.equal(item({ pick: 'dark', theme: 'dark' }).label, 'Theme: Dark');
  const mac = item(undefined, 'darwin');
  assert.equal(mac.label, 'Theme: follow macOS');
  assert.equal(mac.submenu![0]!.label, 'Follow macOS');
  assert.equal(appMenuItems('0.1.228')[4]!.submenu, undefined, 'the skin item has no submenu');
});

test('appMenuItems: the keep-awake item after the usage record names the setting and holds a submenu of Off, While a session works and Always while Emerald is open (M9 fix 1242)', () => {
  const items = (keepAwake?: { mode: 'off' | 'working' | 'always'; held: boolean; working: number }) => appMenuItems('0.1.228', null, 'classic', false, false, 'win32', undefined, keepAwake);
  const def = items()[7]!;
  assert.equal(def.action, 'keep-awake');
  assert.equal(def.label, 'Keep awake: While a session works');
  assert.ok(def.title!.startsWith('Keeps the computer from going to sleep'));
  assert.equal(items({ mode: 'off', held: false, working: 0 })[7]!.label, 'Keep awake: Off');
  assert.equal(items({ mode: 'always', held: false, working: 0 })[7]!.label, 'Keep awake: Always while Emerald is open');
  assert.deepEqual(items({ mode: 'working', held: true, working: 2 })[7]!.submenu, [
    { pick: 'off', label: 'Off', hint: '', checked: false },
    { pick: 'working', label: 'While a session works', hint: 'holding, 2 working', checked: true },
    { pick: 'always', label: 'Always while Emerald is open', hint: '', checked: false },
  ]);
  assert.deepEqual(
    items({ mode: 'always', held: true, working: 0 })[7]!.submenu!.map((p) => [p.checked, p.hint]),
    [
      [false, ''],
      [false, ''],
      [true, 'holding'],
    ],
  );
  assert.ok(def.submenu!.every((p) => p.hint === ''), 'no hint while main holds nothing');
  assert.equal(items().at(-1)!.action, 'check-updates');
});

// M9 fix 1025: off Windows the hint names the release that is out.
test('appMenuItems: off Windows available names the release, not a retry', () => {
  const update: UpdateState = { phase: 'available', current: '0.1.1015', latest: '0.1.1030', percent: null, message: null };
  assert.equal(appMenuItems('0.1.1015', update, 'classic', false, false, 'darwin').at(-1)!.hint, '0.1.1030 available');
  assert.equal(appMenuItems('0.1.1015', update, 'classic', false, false, 'win32').at(-1)!.hint, 'retry 0.1.1030');
  assert.equal(appMenuItems('0.1.1015', update).at(-1)!.hint, 'retry 0.1.1030');
});

test('appMenuItems: the browser ask wait row before Check for updates names the wait and holds the five picks (M9 fix 1236)', () => {
  const row = appMenuItems('0.1.1235', null, 'classic', false, false, 'win32', undefined, undefined, 30).at(-2)!;
  assert.equal(row.action, 'browser-ask-wait');
  assert.equal(row.label, 'Browser ask wait: 30 s');
  assert.deepEqual(
    row.submenu!.map((p) => [p.pick, p.label, p.checked]),
    [
      ['5', '5 s', false],
      ['10', '10 s', false],
      ['15', '15 s', false],
      ['30', '30 s', true],
      ['60', '60 s', false],
    ],
  );
});
