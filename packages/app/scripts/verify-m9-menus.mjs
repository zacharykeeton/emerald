// M9 acceptance, part 1: the mouse can do what the keys do. An empty pane
// offers Split right and Split down; a right click on any pane, terminal
// included, opens a menu with the same actions and their key hints; a
// session pane's title bar has split and close buttons; the sidebar's
// collapse leaves a rail whose button brings it back, and the pane menu's
// Close pane is disabled on the last pane. The sidebar heading's order menu
// and a folder heading's + menu (M32) are listed too, and a layout tab's
// menu (M36) has Rename and Close tab, the latter off on the last tab, and
// the strip has a + after the tabs. Starts from an empty layout, so run it
// when no Emerald app is open.
// Run: npm run verify:menus -w @emerald/app
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { ALT, CTRL, SHIFT, emeraldHome, expect, freshPort, getLayout, killTree, launch, leaves, sleep, splitWithShell, startSessionByKey, startShellByKey, step, stopDaemon, zreq } from './cdp.mjs';

// 480 s since M9 fix 1220's two real Claudes and their collapse reads.
setTimeout(() => {
  console.error('[verify] WATCHDOG: run exceeded 480 s');
  process.exit(3);
}, 480000);

const read = async (s, id) => Buffer.from((await zreq(s, 'session.read', { sessionId: id })).data, 'base64').toString();

const panes = (s) => s.evalJs(`document.querySelectorAll('.pane').length`);
const centerOf = (s, selector) =>
  s.evalJs(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
const menuItems = (s) => s.evalJs(`[...document.querySelectorAll('.pane-menu .menu-item')].map(b => b.querySelector('.menu-label').textContent + (b.classList.contains('menu-heading') ? ' (heading)' : '') + (b.disabled ? ' (disabled)' : ''))`);
const menuHint = (s, label) =>
  s.evalJs(`[...document.querySelectorAll('.pane-menu .menu-item')].find(b => b.querySelector('.menu-label').textContent === ${JSON.stringify(label)})?.querySelector('.menu-hint')?.textContent ?? null`);
const chooseMenu = async (s, label) => {
  await s.evalJs(`[...document.querySelectorAll('.pane-menu .menu-item')].find(b => b.querySelector('.menu-label').textContent === ${JSON.stringify(label)}).click()`);
};
const openMenuOn = async (s, paneId) => {
  const c = await centerOf(s, `[data-pane-id=${JSON.stringify(paneId)}]`);
  await s.rightClick(c.x, c.y, SHIFT);
  await s.waitFor(`document.querySelector('.pane-menu')?.dataset.paneId === ${JSON.stringify(paneId)}`, `menu on pane ${paneId.slice(0, 8)}`);
};

// EMERALD_NO_UPDATE for the M9 fix 239 step below: the title row carries
// no update badge while the check is off (a dev build never checks
// either; the flag is what the user's own app would set).
let s = await launch(freshPort(), { freshState: true, env: { EMERALD_NO_UPDATE: '1' } });
try {
  await s.waitFor(`!!document.querySelector('.empty-pane .empty-start')`, 'empty pane');
  let layout = await getLayout(s);
  const p1 = leaves(layout)[0].id;

  // The empty pane's own buttons. The only pane has no Close pane button
  // (M9 fix 103): nothing to close.
  expect((await s.evalJs(`document.querySelector('.empty-split-right')?.textContent`)) === 'Split right', 'empty pane offers Split right');
  expect((await s.evalJs(`document.querySelector('.empty-close')`)) === null, 'the only pane shows no Close pane button');
  expect((await s.evalJs(`document.querySelector('.empty-x')`)) === null, 'the only pane shows no corner ×');
  await s.evalJs(`document.querySelector('.empty-split-right').click()`);
  await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'two panes after the Split right button');
  layout = await getLayout(s);
  expect(layout.root.kind === 'split' && layout.root.direction === 'row', 'side by side');
  let p2 = leaves(layout)[1].id;
  expect(layout.focusedPaneId === p2, 'the new pane is focused');
  step('Split right button: two panes side by side');

  // A split's empty pane offers Close pane on its split row (M9 fix 103),
  // with the key beside it; a click removes the pane, and the pane left
  // alone loses the button again.
  const closeSel = `[data-pane-id=${JSON.stringify(p2)}] .empty-close`;
  expect((await s.evalJs(`document.querySelector(${JSON.stringify(closeSel)})?.textContent`)) === 'Close pane', 'the split pane offers Close pane');
  expect((await s.evalJs(`document.querySelector(${JSON.stringify(closeSel)}).nextElementSibling.textContent`)) === 'Ctrl+Shift+W', 'Close pane shows its key');
  // M9 fix 124: in a pane about 340px wide the split row wraps, and it
  // wraps between a button and its key no longer: every key sits on the
  // same line as its button (the pair is one unit that wraps only within itself), and the row
  // did wrap, so the reading means something. The root split's ratio
  // puts the second pane at that width and is put back after.
  const ratioBefore = layout.root.ratio;
  const surfaceWidth = await s.evalJs(`document.querySelector('.splitview .split').getBoundingClientRect().width`);
  const narrowRatio = Math.min(0.9, Math.max(0.1, 1 - 340 / surfaceWidth));
  // M9 fix 127: two shells in the sidebar alone, so the narrow pane's
  // picker lists them, one named with a hyphenated word and one with
  // four words, the two shapes that wrapped onto three and four lines.
  const pickerNames = ['emerald-ct3-repo', 'Git worktree agent task'];
  const pickerIds = [];
  for (const name of pickerNames) pickerIds.push((await zreq(s, 'session.spawn', { kind: 'shell', cwd: os.homedir(), name, cols: 80, rows: 24 })).session.id);
  const pickerSel = `[data-pane-id=${JSON.stringify(p2)}] .empty-list .session-row`;
  await s.waitFor(`document.querySelectorAll(${JSON.stringify(pickerSel)}).length === 2`, 'the picker lists the two shells');
  await zreq(s, 'layout.set', { layout: { ...layout, root: { ...layout.root, ratio: narrowRatio } } });
  await s.waitFor(`Math.abs(document.querySelector('[data-pane-id=${JSON.stringify(p2)}]').getBoundingClientRect().width - 340) < 12`, 'the second pane about 340px wide');
  const picker = await s.evalJs(`[...document.querySelectorAll(${JSON.stringify(pickerSel)})].map((row) => {
    const name = row.querySelector('.pane-name');
    const folder = row.lastElementChild;
    // The line height is 'normal', so the font size stands in: a second
    // line would put the height past twice it.
    const font = parseFloat(getComputedStyle(name).fontSize);
    return { name: name.textContent, title: name.title, height: name.getBoundingClientRect().height, font, folderCut: folder.scrollWidth > folder.clientWidth, folder: folder.textContent };
  })`);
  expect(picker.length === 2 && picker.every((r) => r.height < r.font * 2), `each picker name on one line at 340px, got ${JSON.stringify(picker)}`);
  expect(picker.every((r) => r.title === r.name && pickerNames.includes(r.name)), `the whole name in the title, got ${JSON.stringify(picker)}`);
  expect(picker.every((r) => r.folderCut), `the folder gives way first, got ${JSON.stringify(picker)}`);
  const pairs = await s.evalJs(`(() => {
    const pane = document.querySelector('[data-pane-id=${JSON.stringify(p2)}]');
    const row = pane.querySelector('.empty-close').closest('.empty-row');
    const tops = [...row.children].map((el) => Math.round(el.getBoundingClientRect().top / 8));
    return {
      width: Math.round(pane.getBoundingClientRect().width),
      lines: new Set(tops).size,
      pairs: [...row.querySelectorAll('.empty-pair')].map((pair) => {
        const b = pair.querySelector('button').getBoundingClientRect();
        const k = pair.querySelector('.muted').getBoundingClientRect();
        return { button: pair.querySelector('button').textContent, key: pair.querySelector('.muted').textContent, sameLine: k.top < b.bottom && k.bottom > b.top && k.left > b.right };
      }),
    };
  })()`);
  expect(pairs.pairs.length === 3 && pairs.pairs.every((x) => x.sameLine), `every key sits beside its button at ${pairs.width}px, got ${JSON.stringify(pairs)}`);
  expect(pairs.lines >= 2, `the row wrapped at ${pairs.width}px so the pairs were tested, got ${JSON.stringify(pairs)}`);
  const narrowed = await getLayout(s);
  await zreq(s, 'layout.set', { layout: { ...narrowed, root: { ...narrowed.root, ratio: ratioBefore } } });
  // The harness window's surface is about 680px, so the default half is
  // the 340 already; the wait is for the ratio's own width either way.
  await s.waitFor(`Math.abs(document.querySelector('[data-pane-id=${JSON.stringify(p2)}]').getBoundingClientRect().width - ${(1 - ratioBefore) * surfaceWidth}) < 12`, 'the second pane back at its width');
  step(`M9 fix 124: at ${pairs.width}px the split row wrapped onto ${pairs.lines} lines with every key beside its button`);
  step(`M9 fix 127: at ${pairs.width}px the picker keeps ${picker.map((r) => JSON.stringify(r.name)).join(' and ')} on one line each, the folder cut first`);
  for (const id of pickerIds) await zreq(s, 'session.kill', { sessionId: id, remove: true });
  await s.waitFor(`document.querySelectorAll(${JSON.stringify(pickerSel)}).length === 0`, 'the two shells gone again');
  await s.evalJs(`document.querySelector(${JSON.stringify(closeSel)}).click()`);
  await s.waitFor(`document.querySelectorAll('.pane').length === 1`, 'one pane after the Close pane button');
  expect((await s.evalJs(`document.querySelector('.empty-close')`)) === null, 'the pane left alone shows no Close pane button');
  step('Close pane button on a split pane that is empty');

  // M9 fix 704: the corner × on a split pane stays put while the body scrolls.
  await s.evalJs(`document.querySelector('.empty-split-right').click()`);
  await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'two panes for the corner ×');
  const p704 = leaves(await getLayout(s))[1].id;
  const sel704 = `[data-pane-id=${JSON.stringify(p704)}]`;
  expect((await s.evalJs(`document.querySelector(${JSON.stringify(sel704 + ' .empty-x')})?.textContent`)) === '×', 'the split pane shows the corner ×');
  expect((await s.evalJs(`document.querySelector(${JSON.stringify(sel704 + ' .empty-x')})?.title`)) === 'Close pane (Ctrl+Shift+W)', 'the corner × is titled with its key');
  const width704 = await s.evalJs(`window.innerWidth`);
  const read704 = () =>
    s.evalJs(`(() => {
      const pane = document.querySelector(${JSON.stringify(sel704)});
      const x = pane.querySelector('.empty-x').getBoundingClientRect();
      const p = pane.getBoundingClientRect();
      const body = pane.querySelector('.empty-body');
      const foot = pane.querySelector('.empty-foot').getBoundingClientRect();
      const close = pane.querySelector('.empty-close').getBoundingClientRect();
      const cx = x.left + x.width / 2;
      const cy = x.top + x.height / 2;
      return { px: p.left, py: p.top, pr: p.right, pb: p.bottom, xl: x.left, xt: x.top, xr: x.right, xb: x.bottom, cx, cy, footBottom: foot.bottom, closeBottom: close.bottom, sh: body.scrollHeight, ch: body.clientHeight, hit: document.elementFromPoint(cx, cy)?.className ?? null };
    })()`);
  let height704 = 400;
  let r704;
  for (;;) {
    await s.send('Emulation.setDeviceMetricsOverride', { width: width704, height: height704, deviceScaleFactor: 0, mobile: false });
    await sleep(400);
    r704 = await read704();
    if ((r704.footBottom > r704.pb && r704.sh > r704.ch) || height704 <= 250) break;
    height704 -= 50;
  }
  console.log(`[704] window height ${height704}`);
  expect(r704.footBottom > r704.pb && r704.sh > r704.ch, `the foot is out of view at ${height704}px, got ${JSON.stringify(r704)}`);
  expect(r704.xl >= r704.px && r704.xr <= r704.pr && r704.xt >= r704.py && r704.xb <= r704.pb, `the × is inside the pane, got ${JSON.stringify(r704)}`);
  expect(r704.hit === 'empty-x', `the × is what sits at its own centre, got ${JSON.stringify(r704)}`);
  await s.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(sel704 + ' .empty-body')}); b.scrollTop = b.scrollHeight; })()`);
  await sleep(200);
  const after704 = await read704();
  expect(Math.abs(after704.xt - r704.xt) <= 1, `the × stays put through a scroll, got ${r704.xt} then ${after704.xt}`);
  expect(after704.closeBottom <= after704.pb + 0.5, `the foot's Close pane is in view after the scroll, got ${JSON.stringify(after704)}`);
  await s.click(after704.cx, after704.cy);
  await s.waitFor(`document.querySelectorAll('.pane').length === 1`, 'one pane after the corner ×');
  expect((await s.evalJs(`document.querySelector('.empty-x')`)) === null, 'the pane left alone shows no corner ×');
  await s.send('Emulation.clearDeviceMetricsOverride', {});
  await sleep(300);
  step('M9 fix 704: a split pane shows the corner ×, titled with its key; at 400 px of window the foot is out of view while the × stays put through a scroll, and a click on it closes the pane');

  // Split again for the menu steps below.
  await s.evalJs(`document.querySelector('.empty-split-right').click()`);
  await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'two panes again');
  layout = await getLayout(s);
  p2 = leaves(layout)[1].id;

  // The right-click menu on an empty pane. The last section is the
  // terminal's colour schemes (M9 fixes 225, 648): a heading and two rows,
  // This session (off limits with no session in the pane) and The window,
  // each opening a list of the eight shipped schemes (emerald gem, the Emerald
  // skin's default, after emerald, M9 fix 572; the two light defaults after
  // the dark two, fix 1034).
  await openMenuOn(s, p2);
  const items = await menuItems(s);
  expect(
    JSON.stringify(items) ===
      JSON.stringify(['Split right', 'Split down', 'Focus', 'Reset text size (disabled)', 'New shell here', 'Other shell here', 'New Claude session here', 'Rename session (disabled)', 'Show a session here', 'Find in scrollback (disabled)', 'Close pane', 'Copy on select', 'Terminal colours (heading)', 'This session (disabled)', 'The window']),
    'menu items, got ' + JSON.stringify(items),
  );
  const look = await s.evalJs(`(() => { const h = document.querySelector('.pane-menu .menu-heading'); const d = [...document.querySelectorAll('.pane-menu button.menu-item')].find((b) => b.disabled); if (!h || !d) return null; const pick = (e) => { const c = getComputedStyle(e); return [c.color, c.fontSize, c.fontFamily].join('|'); }; return { heading: pick(h), button: pick(d) }; })()`);
  expect(look !== null && look.heading === look.button, `the Terminal colours heading wears the disabled look, same colour, size and face, got ${JSON.stringify(look)}`);
  expect((await menuHint(s, 'Split down')) === 'Ctrl+Shift+O', 'Split down shows its key');
  expect((await menuHint(s, 'Reset text size')) === 'Ctrl+B 0', `fix 1253: Reset text size shows its prefixed key, got ${await menuHint(s, 'Reset text size')}`);
  // M9 fix 624: the other installed shells, a list of their own at the
  // row's edge; every box has Windows PowerShell and cmd, so the row is
  // always there on a daemon at 61.
  expect((await menuHint(s, 'Other shell here')) === '›', 'Other shell here opens a list');
  await chooseMenu(s, 'Other shell here');
  await s.waitFor(`!!document.querySelector('.menu-sub')`, 'the other shells list');
  const subLabels = await s.evalJs(`[...document.querySelectorAll('.menu-sub .menu-item .menu-label')].map((l) => l.textContent)`);
  const offered = (await s.evalJs('window.emerald.daemonInfo()')).shells.slice(1).map((o) => o.label);
  expect(JSON.stringify(subLabels) === JSON.stringify(offered) && subLabels.includes('Command Prompt'), `the list is the installed shells past the default, got ${JSON.stringify(subLabels)} against ${JSON.stringify(offered)}`);
  expect(await s.evalJs(`!!document.querySelector('.pane-menu')`), 'the pane menu stays open under its list');
  step('M9 fix 624: the pane menu offers Other shell here after New shell here, and its list is the installed shells past the default');
  await chooseMenu(s, 'Split down');
  await s.waitFor(`document.querySelectorAll('.pane').length === 3`, 'three panes after the menu');
  await s.waitFor(`!document.querySelector('.pane-menu')`, 'menu closed');
  layout = await getLayout(s);
  expect(layout.root.second.kind === 'split' && layout.root.second.direction === 'column', 'pane 2 split stacked');
  const p3 = leaves(layout)[2].id;
  step('Right-click menu: Split down made a third pane');

  // Escape closes the menu without acting. M9 fix 589: the Escape that
  // closes the menu stops there, so the empty pane's action box keeps
  // its query; a second Escape, with no menu up, empties it (fix 202).
  const p3Box = `[data-pane-id=${JSON.stringify(p3)}] .palette-input`;
  await s.evalJs(`document.querySelector(${JSON.stringify(p3Box)}).focus()`);
  await s.type('>split');
  await s.waitFor(`document.querySelector(${JSON.stringify(p3Box)})?.dataset.mode === 'actions' && document.querySelector(${JSON.stringify(p3Box)})?.value === '>split'`, 'the action box holds >split');
  await openMenuOn(s, p3);
  expect(await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(p3)}] .empty-pane').contains(document.activeElement)`), 'the keyboard is inside the empty pane under the menu');
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.pane-menu')`, 'Escape closed the menu');
  expect((await s.evalJs(`document.querySelector(${JSON.stringify(p3Box)})?.value`)) === '>split', `the menu's Escape left the action box its query: ${JSON.stringify(await s.evalJs(`document.querySelector(${JSON.stringify(p3Box)})?.value`))}`);
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`document.querySelector(${JSON.stringify(p3Box)})?.value === ''`, 'a second Escape, with no menu up, empties the box');
  expect((await panes(s)) === 3, 'still three panes');

  // A shell in pane 3 (focused): the title bar gets the buttons, and the
  // menu opens over the terminal on a Shift+right-click (M9 fix 989).
  await startSessionByKey(s, { kind: 'shell', cwd: os.homedir() });
  await s.waitFor(`document.querySelectorAll('.term-host').length === 1`, 'shell in pane 3');
  await sleep(300);
  layout = await getLayout(s);
  const s3 = leaves(layout).find((p) => p.id === p3).sessionId;
  // The prompt first, so fix 989's paste lands at a live prompt.
  const promptBy = Date.now() + 10000;
  while (!/PS [^\n]*>/.test(await read(s, s3)) && Date.now() < promptBy) await sleep(200);
  expect(/PS [^\n]*>/.test(await read(s, s3)), 'the shell in pane 3 shows its prompt');
  // M9 fix 989: a plain right-click on the terminal pastes the window's own
  // clipboard (private under the harness, fix 493) and opens no pane menu;
  // Shift+right-click opens the menu and pastes nothing.
  const word989 = 'menus989-' + Date.now();
  await s.evalJs(`window.emerald.clipboard.write(${JSON.stringify(word989)})`);
  const buffer989 = `(() => { const b = document.querySelector(${JSON.stringify(`[data-pane-id=${JSON.stringify(p3)}] .term-host`)}).emeraldTerm.buffer.active; let text = ''; for (let y = 0; y < b.length; y++) text += b.getLine(y)?.translateToString(true) ?? ''; return text; })()`;
  const c = await centerOf(s, `[data-pane-id=${JSON.stringify(p3)}] .term-host`);
  await s.rightClick(c.x, c.y);
  await s.waitFor(`${buffer989}.includes(${JSON.stringify(word989)})`, 'fix 989: a right-click on the terminal pastes the clipboard', 3000);
  await sleep(400);
  expect(!(await s.evalJs(`!!document.querySelector('.pane-menu')`)), 'fix 989: a right-click on the terminal pasted and opened no pane menu');
  await s.screenshot('m9-menus-989-paste.png');
  await s.rightClick(c.x, c.y, SHIFT);
  await s.waitFor(`document.querySelector('.pane-menu')?.dataset.paneId === ${JSON.stringify(p3)}`, 'fix 989: Shift+right-click opens the pane menu over the terminal');
  await s.screenshot('m9-menus-menu.png');
  await sleep(300);
  expect((await s.evalJs(buffer989)).split(word989).length - 1 === 1, 'fix 989: the Shift+right-click pasted nothing');
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.pane-menu')`, 'menu closed');
  step('M9 fix 989: a right-click on a shell pastes with no pane menu, and Shift+right-click opens the menu with nothing pasted');
  // Five since M63: split right, split down, the shade, hide and close.
  expect((await s.evalJs(`document.querySelectorAll('[data-pane-id=${JSON.stringify(p3)}] .pane-title-actions button').length`)) === 7, 'seven title bar buttons (the focus and collapse buttons among them since M9 fixes 181 and 1220)');
  // M9 fix 589: a half-typed line in a shell under the pane menu is kept
  // when the menu's Escape closes it. The menu is opened by a dispatched
  // Shift+contextmenu on the term-host (fix 989); the expression only evaluates to
  // 280091 if the typed half survived the Escape (PSReadLine reverts the
  // line on an Escape that reaches it).
  await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(p3)}] .xterm-helper-textarea').focus()`);
  // The plain right-click above pasted the word (fix 989), which the
  // menu's Escape now leaves; an Escape with no menu up
  // reverts whatever is there before the half line is typed.
  await s.key('Escape', 'Escape', 27);
  await sleep(300);
  await s.type('[string](40013*');
  const halfBy = Date.now() + 5000;
  while (!(await read(s, s3)).includes('40013') && Date.now() < halfBy) await sleep(100);
  expect((await read(s, s3)).includes('40013'), 'the half line is echoed');
  await s.evalJs(
    `(() => { const h = document.querySelector('[data-pane-id=${JSON.stringify(p3)}] .term-host'); const b = h.getBoundingClientRect(); h.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, shiftKey: true, clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 })); })()`,
  );
  await s.waitFor(`document.querySelector('.pane-menu')?.dataset.paneId === ${JSON.stringify(p3)}`, 'the pane menu over the half line');
  expect(
    await s.evalJs(`document.activeElement === document.querySelector('[data-pane-id=${JSON.stringify(p3)}] .xterm-helper-textarea')`),
    'the keyboard stays in the terminal under the menu',
  );
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.pane-menu')`, "the menu's Escape closed it");
  await s.type('7)');
  await s.key('Enter', 'Enter', 13);
  const lineBy = Date.now() + 5000;
  while (!(await read(s, s3)).includes('280091') && Date.now() < lineBy) await sleep(100);
  const lineTail = (await read(s, s3)).slice(-300);
  expect(lineTail.includes('280091') || (await read(s, s3)).includes('280091'), `the half line survived the menu's Escape and ran: ${JSON.stringify(lineTail)}`);
  step('M9 fix 589: the Escape that closes a menu stops at the menu: an empty pane keeps its query, and a half-typed line in a shell under the pane menu is kept');
  await splitWithShell(s, `[data-pane-id=${JSON.stringify(p3)}] .pane-split-down`);
  await s.waitFor(`document.querySelectorAll('.pane').length === 4`, 'four panes after the title bar button');
  // The title bar menu's Split with shell (a plain click gives an empty
  // pane since M9 fix 537) starts a shell in the new pane, in the same folder.
  await s.waitFor(`document.querySelectorAll('.term-host').length === 2`, 'a shell in the new pane');
  layout = await getLayout(s);
  const p4 = leaves(layout)[3].id;
  expect(layout.focusedPaneId === p4, 'new pane focused');
  const s4 = leaves(layout)[3].sessionId;
  const sessions = (await zreq(s, 'session.list', {})).sessions;
  expect(s4 !== null && s4 !== s3 && sessions.find((x) => x.id === s4)?.spawnCwd === os.homedir(), 'the new shell is in the same folder as the one it was split from');

  // M9 fixes 244 and 648: a colour scheme for one session. The section's
  // first row, This session, is on offer on a session pane and opens a list;
  // a pick in it lands on the session's record (session.set's scheme),
  // themes that pane's terminal and its own host's ground, and leaves the
  // other pane and the root on the window's pick; the list's checkmark, the
  // row's hint and the heading's tooltip say so. The scheme follows the
  // session into another pane, and the list's The window's clears it.
  const hostOf = (paneId) => `document.querySelector('[data-pane-id=${JSON.stringify(paneId)}] .term-host')`;
  const schemeProbe = (paneId) =>
    s.evalJs(
      `(() => { const host = ${hostOf(paneId)}; return { theme: host.emeraldTerm.options.theme.background, ground: getComputedStyle(host).backgroundColor, viewport: getComputedStyle(host.querySelector('.xterm-viewport')).backgroundColor, name: host.dataset.scheme ?? null, root: document.documentElement.dataset.scheme ?? null, stored: localStorage.getItem('emerald.scheme') }; })()`,
    );
  const menuRows = () => s.evalJs(`[...document.querySelectorAll('.pane-menu .menu-item')].map((b) => ({ label: b.querySelector('.menu-label').textContent.replace(/^✓/, ''), checked: b.dataset.checked ?? null, disabled: b.disabled, title: b.title, hint: b.querySelector('.menu-hint')?.textContent ?? null }))`);
  const subRows = () => s.evalJs(`[...document.querySelectorAll('.menu-sub .menu-item')].map((b) => ({ label: b.querySelector('.menu-label').textContent.replace(/^✓/, ''), checked: b.dataset.checked ?? null, hint: b.querySelector('.menu-hint')?.textContent ?? null }))`);
  const chooseSub = (label) => s.evalJs(`[...document.querySelectorAll('.menu-sub .menu-item')].find((b) => b.querySelector('.menu-label').textContent.replace(/^✓/, '') === ${JSON.stringify(label)}).click()`);
  const openSub = async (label) => {
    await chooseRow(label);
    await s.waitFor(`!!document.querySelector('.menu-sub[data-parent=${JSON.stringify(label)}]')`, `the ${label} list`);
  };
  const rowNamed = (rows, label) => rows.find((r) => r.label === label);
  // chooseMenu above matches the label whole, and a checked row's text
  // starts with the tick.
  const chooseRow = (label) => s.evalJs(`[...document.querySelectorAll('.pane-menu .menu-item')].find((b) => b.querySelector('.menu-label').textContent.replace(/^✓/, '') === ${JSON.stringify(label)}).click()`);
  const sessionScheme = async (id) => (await zreq(s, 'session.list', {})).sessions.find((x) => x.id === id)?.scheme ?? null;
  await openMenuOn(s, p4);
  let rows = await menuRows();
  const sessionRow = rowNamed(rows, 'This session');
  expect(sessionRow !== undefined && sessionRow.disabled === false && sessionRow.hint === "the window's ›", `This session is on offer with the window's scheme as its hint, got ${JSON.stringify(sessionRow)}`);
  expect(rowNamed(rows, 'The window')?.hint === 'emerald ›', `The window carries the window's scheme, got ${JSON.stringify(rowNamed(rows, 'The window'))}`);
  expect(rowNamed(rows, 'This session only') === undefined && rowNamed(rows, "Window's scheme") === undefined, 'the toggle and the clear row are gone');
  // M9 fix 419: New shell here no longer puts the shell over the session
  // the pane is showing, and its tooltip says where the shell lands.
  expect(rowNamed(rows, 'New shell here').title === "A shell in this session's folder, beside it", `New shell here says the shell goes beside the session, got ${JSON.stringify(rowNamed(rows, 'New shell here')?.title)}`);
  await openSub('This session');
  let sub = await subRows();
  expect(JSON.stringify(sub.map((r) => [r.label, r.checked])) === JSON.stringify([["The window's", 'true'], ['emerald', 'false'], ['emerald gem', 'false'], ['emerald light', 'false'], ['emerald gem light', 'false'], ['Dracula', 'false'], ['One Dark', 'false'], ['Solarized Dark', 'false'], ['Tokyo Night', 'false']]), `the session's list checks The window's alone, got ${JSON.stringify(sub)}`);
  await chooseSub('Solarized Dark');
  await s.waitFor(`${hostOf(p4)}.emeraldTerm.options.theme.background === '#002b36'`, "pane 4's terminal on Solarized Dark");
  expect((await sessionScheme(s4)) === 'Solarized Dark', 'the pick is on the session\'s record');
  expect((await sessionScheme(s3)) === null, 'the other session has none');
  let own = await schemeProbe(p4);
  let other = await schemeProbe(p3);
  expect(own.ground === 'rgb(0, 43, 54)' && own.viewport === 'rgb(0, 43, 54)' && own.name === 'Solarized Dark', `pane 4's host wears the session's ground, got ${JSON.stringify(own)}`);
  expect(other.theme === '#1e1e1e' && other.ground === 'rgb(30, 30, 30)' && other.name === 'emerald', `pane 3's terminal and ground are the window's, got ${JSON.stringify(other)}`);
  expect(own.root === 'emerald' && own.stored === null, `the root and localStorage keep the window's pick, got ${JSON.stringify(own)}`);
  rows = await menuRows();
  sub = await subRows();
  expect(rowNamed(sub, 'Solarized Dark').checked === 'true' && rowNamed(sub, "The window's").checked === 'false', `the list marks the session's scheme, got ${JSON.stringify(sub)}`);
  expect(rowNamed(rows, 'This session').hint === 'Solarized Dark ›', `the row's hint names the scheme, got ${JSON.stringify(rowNamed(rows, 'This session'))}`);
  expect(rowNamed(rows, 'Terminal colours').title.startsWith("This session wears Solarized Dark, its own; the window's pick, in every other pane, is emerald"), `the heading names both, got ${JSON.stringify(rowNamed(rows, 'Terminal colours').title)}`);
  await s.screenshot('m9-fix244-session-scheme.png');
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.pane-menu')`, 'menu closed');
  // Pane 3's menu: no scheme of its own, and the window's list has the
  // window's pick checked.
  await openMenuOn(s, p3);
  rows = await menuRows();
  expect(rowNamed(rows, 'This session').hint === "the window's ›" && rowNamed(rows, 'The window').hint === 'emerald ›', `pane 3's rows read the window's scheme, got ${JSON.stringify(rows.filter((r) => r.hint !== null))}`);
  await openSub('The window');
  sub = await subRows();
  expect(sub.filter((r) => r.checked === 'true').map((r) => r.label).join() === 'emerald', `the window's list checks emerald alone, got ${JSON.stringify(sub)}`);
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.pane-menu')`, 'menu closed');
  // The session shown in pane 3 as well (M50): its scheme comes with it.
  const withSession = (node, paneId, sessionId) =>
    node.kind === 'pane' ? (node.id === paneId ? { ...node, sessionId } : node) : { ...node, first: withSession(node.first, paneId, sessionId), second: withSession(node.second, paneId, sessionId) };
  layout = await getLayout(s);
  await zreq(s, 'layout.set', { layout: { ...layout, root: withSession(layout.root, p3, s4) } });
  await s.waitFor(`${hostOf(p3)}?.emeraldTerm?.options.theme.background === '#002b36' && ${hostOf(p3)}.dataset.scheme === 'Solarized Dark'`, 'the scheme followed the session into pane 3');
  expect((await schemeProbe(p3)).ground === 'rgb(0, 43, 54)', "pane 3's ground followed too");
  layout = await getLayout(s);
  await zreq(s, 'layout.set', { layout: { ...layout, root: withSession(layout.root, p3, s3) } });
  await s.waitFor(`${hostOf(p3)}?.emeraldTerm?.options.theme.background === '#1e1e1e'`, 'pane 3 back on its own shell and the window\'s scheme');
  // The session list's The window's clears the record.
  await openMenuOn(s, p4);
  await openSub('This session');
  await chooseSub("The window's");
  await s.waitFor(`${hostOf(p4)}.emeraldTerm.options.theme.background === '#1e1e1e'`, "pane 4 back on the window's scheme");
  expect((await sessionScheme(s4)) === null, 'the record\'s scheme is cleared');
  await s.waitFor(`[...document.querySelectorAll('.pane-menu .menu-item')].some((b) => b.textContent.startsWith('This session') && b.querySelector('.menu-hint')?.textContent === "the window's ›")`, "This session's hint back to the window's");
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.pane-menu')`, 'menu closed');
  step("M9 fix 244 and 648: This session's list puts a pick on the session's record, themes that pane alone and follows the session between panes; The window's clears it");

  // M9 fix 299: a pane menu opened beside the files rail floats above it.
  // The menu renders from the body now, so the rail after the panes view
  // in the DOM no longer paints over it; and any key closes a menu, so
  // Ctrl+PageDown with one open takes the menu with it.
  if (await s.evalJs(`!!document.querySelector('.files-rail-collapsed')`)) {
    await s.evalJs(`document.querySelector('.files-expand').click()`);
  }
  await s.waitFor(`!!document.querySelector('.files-rail')`, 'the files rail open');
  // The title bar nearest the rail, right-clicked 20px in from the rail's
  // left edge.
  const railPress = await s.evalJs(
    `(() => { const rail = document.querySelector('.files-rail').getBoundingClientRect(); const titles = [...document.querySelectorAll('.pane-title')].map((t) => t.getBoundingClientRect()); const t = titles.reduce((a, b) => (b.right > a.right ? b : a)); return { gap: rail.left - t.right, x: rail.left - 20, y: t.y + t.height / 2 }; })()`,
  );
  expect(railPress.gap >= 0 && railPress.gap < 12, `a pane title ends at the rail's left edge, got a gap of ${railPress.gap}px`);
  await s.rightClick(railPress.x, railPress.y);
  await s.waitFor(`!!document.querySelector('.pane-menu')`, 'the pane menu beside the rail');
  expect(await s.evalJs(`document.querySelector('.pane-menu').parentElement === document.body`), 'the menu is a child of the body');
  // What is drawn at the centre of the menu's rightmost 10px, over the
  // rail: the item nearest the menu's middle, not the rail.
  const railTop = await s.evalJs(
    `(() => { const m = document.querySelector('.pane-menu'); const r = m.getBoundingClientRect(); const mid = r.y + r.height / 2; const item = [...m.querySelectorAll('.menu-item')].map((b) => b.getBoundingClientRect()).reduce((a, b) => (Math.abs(b.y + b.height / 2 - mid) < Math.abs(a.y + a.height / 2 - mid) ? b : a)); const el = document.elementFromPoint(r.right - 5, item.y + item.height / 2); const rail = document.querySelector('.files-rail').getBoundingClientRect(); return { overRail: r.right - 5 > rail.left, inMenu: !!el?.closest('.pane-menu'), item: !!el?.closest('.menu-item'), cls: el?.className ?? null }; })()`,
  );
  expect(railTop.overRail, 'the menu reaches over the rail');
  expect(railTop.inMenu && railTop.item, `the point over the rail draws a menu item of the pane menu, got ${JSON.stringify(railTop)}`);
  await s.screenshot('m9-menu-rail.png');
  await s.key('PageDown', 'PageDown', 34, CTRL);
  await s.waitFor(`!document.querySelector('.pane-menu')`, 'Ctrl+PageDown closed the menu');
  step('M9 fix 299: the pane menu floats above the files rail from the body, and a key closes it');

  // Since M9 fix 7 the × kills; the − is the hide that keeps the session.
  await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(p3)}] .pane-hide').click()`);
  await s.waitFor(`document.querySelectorAll('.pane').length === 3`, 'three panes after the title bar hide');
  layout = await getLayout(s);
  expect(leaves(layout).every((p) => p.id !== p3), 'pane 3 gone');
  expect(leaves(layout).every((p) => p.sessionId !== s3), 'the first shell is off screen but not killed');
  expect((await s.evalJs(`document.querySelectorAll('.sidebar-row').length`)) === 2, 'both shells still listed in the sidebar');
  step('Title bar buttons: Split with shell starts a shell in the same folder, hide keeps the session');

  // Hide the rest from the menu; the last one refuses.
  await openMenuOn(s, p4);
  await chooseMenu(s, 'Hide pane');
  await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'two panes');
  // Panes 2 and 1 are empty, so the same item reads Close pane there.
  await openMenuOn(s, p2);
  await chooseMenu(s, 'Close pane');
  await s.waitFor(`document.querySelectorAll('.pane').length === 1`, 'one pane');
  await openMenuOn(s, p1);
  const last = await menuItems(s);
  expect(last.includes('Close pane (disabled)') && last.includes('Focus (disabled)'), 'close and focus disabled on the last pane, got ' + JSON.stringify(last));
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.pane-menu')`, 'menu closed');
  step('Hide pane from the menu, disabled on the last pane');

  // M9 fix 343: the title bar's split buttons give a shell or a Claude,
  // whichever is the default; a right-click offers the other kind once
  // and a checked item sets the default. The title bar only shows once
  // the pane holds a session.
  await startShellByKey(s);
  layout = await getLayout(s);
  const soloPaneId = leaves(layout)[0].id;
  const soloSessionId = leaves(layout)[0].sessionId;
  const splitMenuItems = () =>
    s.evalJs(`[...document.querySelectorAll('.split-menu .menu-item')].map((b) => ({ label: b.querySelector('.menu-label').textContent.replace(/^✓/, ''), checked: b.dataset.checked ?? null, disabled: b.disabled, heading: b.classList.contains('menu-heading') }))`);
  const chooseSplitMenu = (label) =>
    s.evalJs(`[...document.querySelectorAll('.split-menu .menu-item')].find((b) => b.querySelector('.menu-label').textContent.replace(/^✓/, '') === ${JSON.stringify(label)}).click()`);
  const rightSel = `[data-pane-id=${JSON.stringify(soloPaneId)}] .pane-split-right`;
  const titles1145 = await s.evalJs(`({ right: document.querySelector(${JSON.stringify(rightSel)}).title, down: document.querySelector(${JSON.stringify(`[data-pane-id=${JSON.stringify(soloPaneId)}] .pane-split-down`)}).title })`);
  expect(titles1145.right.startsWith('Split right, ') && titles1145.down.startsWith('Split down, ') && titles1145.right.endsWith('; right-click for what a split gives') && titles1145.down.endsWith('; right-click for what a split gives'), `fix 1145: both split titles end with the right-click clause, got ${JSON.stringify(titles1145)}`);
  step('fix 1145: both split buttons\' titles end with ; right-click for what a split gives');
  // The pane is in the layout before its spawn answers, and a Claude's
  // spawn takes longer than a shell's, so the session id is waited for.
  const newPaneKind = async () => {
    let extra;
    for (let i = 0; i < 40; i++) {
      const l = await getLayout(s);
      extra = leaves(l).find((p) => p.id !== soloPaneId);
      if (extra?.sessionId) break;
      await sleep(250);
    }
    if (extra === undefined) return { pane: undefined, kind: null };
    const kind = (await zreq(s, 'session.list', {})).sessions.find((x) => x.id === extra.sessionId)?.kind ?? null;
    return { pane: extra, kind };
  };
  const closeExtraPane = async (extraPaneId, extraSessionId) => {
    await zreq(s, 'session.kill', { sessionId: extraSessionId, remove: true });
    await s.waitFor(`document.querySelector('[data-pane-id=${JSON.stringify(extraPaneId)}] .empty-close') !== null`, 'the split pane empties once its session is gone');
    await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(extraPaneId)}] .empty-close').click()`);
    await s.waitFor(`document.querySelectorAll('.pane').length === 1`, 'back to the one pane');
  };

  const openSplitMenuHere = async (why) => {
    const btn = await centerOf(s, rightSel);
    await s.rightClick(btn.x, btn.y);
    await s.waitFor(`!!document.querySelector('.split-menu')`, why);
  };
  // A pane that holds nothing, split off the solo pane: no session, the
  // filter box focused (M9 fix 537), and no session started behind it.
  const closeEmptyExtra = async () => {
    const extra = leaves(await getLayout(s)).find((p) => p.id !== soloPaneId);
    await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(extra.id)}] .empty-close').click()`);
    await s.waitFor(`document.querySelectorAll('.pane').length === 1`, 'back to the one pane');
  };
  const expectEmptyExtra = async (what) => {
    await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'a second pane ' + what);
    const extra = leaves(await getLayout(s)).find((p) => p.id !== soloPaneId);
    expect(extra !== undefined && extra.sessionId === null, `the new pane holds no session ${what}, got ${JSON.stringify(extra)}`);
    expect(await s.evalJs(`!!document.querySelector('[data-pane-id=${JSON.stringify(extra.id)}] .empty-pane')`), `the new pane is an empty pane ${what}`);
    await sleep(500);
    expect((await zreq(s, 'session.list', {})).sessions.length === sessionsBefore, `no session started behind the empty pane ${what}`);
    return extra;
  };
  const sessionsBefore = (await zreq(s, 'session.list', {})).sessions.length;

  // Step 1: a plain click gives an empty pane with its filter box focused.
  await s.evalJs(`document.querySelector(${JSON.stringify(rightSel)}).click()`);
  const plain = await expectEmptyExtra('from a plain click');
  await s.waitFor(`document.activeElement?.classList.contains('palette-input') && !!document.activeElement.closest('[data-pane-id=${JSON.stringify(plain.id)}]')`, "the new pane's filter box has focus");
  await closeEmptyExtra();
  step('M9 fix 537: a plain split gives an empty pane with its filter box focused and no session');

  // Step 2: the menu's items.
  await openSplitMenuHere('the split button menu opens');
  expect(await s.evalJs(`!document.querySelector('.pane-menu')`), 'the split menu opens alone, no pane menu over it (M9 fix 536)');
  expect(
    await s.evalJs(`(() => { const first = document.querySelector('.split-menu .menu-item'); const r = first.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.menu-item') === first; })()`),
    "the split menu's first item is on top at its own centre (M9 fix 536)",
  );
  let items343 = await splitMenuItems();
  expect(
    JSON.stringify(items343.map((i) => i.label)) === JSON.stringify(['Split empty', 'Split with shell', 'Split with Claude', 'By default', 'Empty pane', 'Shell', 'Claude']),
    `the split button menu's seven items, got ${JSON.stringify(items343)}`,
  );
  expect(items343[3].heading === true && items343[3].disabled === undefined, 'By default is a menu heading, not a disabled button');
  expect(items343[4].checked === 'true' && items343[5].checked === 'false' && items343[6].checked === 'false', `the default starts on Empty pane, got ${JSON.stringify(items343)}`);

  // Step 3: Split with shell.
  await chooseSplitMenu('Split with shell');
  await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'a second pane after Split with shell');
  let found = await newPaneKind();
  expect(found.kind === 'shell', `Split with shell started a shell session, got ${JSON.stringify(found)}`);
  await closeExtraPane(found.pane.id, found.pane.sessionId);

  // Step 4: Split with Claude.
  await openSplitMenuHere('the split menu again');
  await chooseSplitMenu('Split with Claude');
  await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'a second pane after Split with Claude');
  found = await newPaneKind();
  expect(found.kind === 'claude', `Split with Claude started a claude session, got ${JSON.stringify(found)}`);
  await closeExtraPane(found.pane.id, found.pane.sessionId);

  // Step 5: the default set to Claude, then a plain click.
  await openSplitMenuHere('the split menu a third time');
  await chooseSplitMenu('Claude');
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.split-menu')`, 'the menu closes, the default set to Claude');
  await s.evalJs(`document.querySelector(${JSON.stringify(rightSel)}).click()`);
  await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'a second pane from the plain button, now on the Claude default');
  found = await newPaneKind();
  expect(found.kind === 'claude', `the plain split now starts a claude session, got ${JSON.stringify(found)}`);
  await closeExtraPane(found.pane.id, found.pane.sessionId);

  // Step 6: Claude reads checked; Split empty still gives an empty pane.
  await openSplitMenuHere('the split menu a fourth time');
  items343 = await splitMenuItems();
  expect(items343[6].checked === 'true' && items343[4].checked === 'false', `Claude now checked, got ${JSON.stringify(items343)}`);
  await chooseSplitMenu('Split empty');
  await expectEmptyExtra('from Split empty');
  await closeEmptyExtra();

  // Step 7: back to the empty default, so the block ends as it found it.
  await openSplitMenuHere('the split menu a fifth time');
  await chooseSplitMenu('Empty pane');
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.split-menu')`, 'the menu closes, the default back on the empty pane');
  await s.evalJs(`document.querySelector(${JSON.stringify(rightSel)}).click()`);
  await expectEmptyExtra('from the plain button on the empty default');
  await closeEmptyExtra();

  // The pane the step started with, closed too, so the layout is as found.
  await zreq(s, 'session.kill', { sessionId: soloSessionId, remove: true });
  await s.waitFor(`!!document.querySelector('.empty-pane .empty-start') && document.querySelectorAll('.pane').length === 1`, 'back to the empty pane the run started from');
  step('M9 fix 343 and 537: the split menu offers an empty pane, a shell or a Claude for one split and picks the default among the three');

  // M9 fix 1131: New Claude session here over a live Claude closes the one
  // it replaces, through a ticked Close "<name>" box in the dialog. Each
  // Claude is a real claude at the trust dialog of a fresh folder, which
  // makes no request (fix 787's stub). Every session the block starts is
  // removed before the sidebar menus below count one folder heading.
  const dir1131 = fs.mkdtempSync(path.join(os.tmpdir(), 'm9-1131-'));
  const pane1131 = (id) => `[data-pane-id=${JSON.stringify(id)}]`;
  const row1131 = (id) => `.sidebar-row[data-session-id=${JSON.stringify(id)}]`;
  const listed1131 = async () => (await zreq(s, 'session.list', {})).sessions;
  const paneSession1131 = async (paneId) => leaves(await getLayout(s)).find((p) => p.id === paneId)?.sessionId ?? null;
  const waitNewSession1131 = async (paneId, notId, what) => {
    let id = null;
    for (const end = Date.now() + 15_000; Date.now() < end; await sleep(250)) {
      id = await paneSession1131(paneId);
      if (id !== null && id !== notId) return id;
    }
    throw new Error(`expected ${what}, the pane still holds ${id}`);
  };
  const openReplace1131 = async () => {
    await openMenuOn(s, soloPaneId);
    await chooseMenu(s, 'New Claude session here');
    await s.waitFor(`!!document.querySelector('.dialog.new-session')`, 'the new session dialog');
    await s.waitFor(`(document.querySelector('.dialog input[name=cwd]')?.value ?? '') !== ''`, 'the dialog folder box');
  };
  const box1131 = () =>
    s.evalJs(`(() => { const box = document.querySelector('.dialog-close-old'); if (box === null) return null; const input = box.querySelector('input[name=closeOld]'); return { checked: input?.checked ?? null, label: box.querySelector('label').textContent.trim(), busy: box.querySelector('.dialog-close-old-busy')?.textContent ?? null }; })()`);
  const startDialog1131 = async () => {
    await s.evalJs(`[...document.querySelectorAll('.dialog button')].find(b => b.textContent === 'Start').click()`);
    await s.waitFor(`!document.querySelector('.dialog')`, 'the dialog closed after Start');
  };
  const escapeDialog1131 = async () => {
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!document.querySelector('.dialog')`, 'Escape closed the dialog');
  };
  const nameOf1131 = async (id) => (await listed1131()).find((x) => x.id === id)?.name ?? null;
  const faceOf1131 = () => s.evalJs(`document.querySelector(${JSON.stringify('.pane' + pane1131(soloPaneId))})?.dataset.face ?? null`);
  // A hook post on the sink, daemon.json read per post.
  const post1131 = async (id, event, extra = {}) => {
    const daemon = JSON.parse(fs.readFileSync(path.join(emeraldHome, 'daemon.json'), 'utf8'));
    const res = await fetch(`http://127.0.0.1:${daemon.hookPort}/hook`, {
      method: 'POST',
      headers: { 'X-Emerald-Token': daemon.hookToken, 'X-Emerald-Session': id },
      body: JSON.stringify({ session_id: 'sim-' + id.slice(0, 8), cwd: dir1131, hook_event_name: event, ...(event === 'SessionStart' ? { source: 'startup' } : {}), ...extra }),
    });
    expect(res.status === 204, `fix 1131: the hook sink answered 204 to ${event}, got ${res.status}`);
  };
  // Each Claude here sits at the folder trust dialog, which the daemon reads
  // as needs-input (fix 808) a moment after the start, and an asking Claude
  // reads the box unticked whatever is remembered; when that read lands
  // raced the box reads. A SessionStart puts the row at idle, and a trust
  // read after it moves nothing, so the remembered tick is what each read
  // sees.
  const settle1131 = async (id) => {
    await post1131(id, 'SessionStart');
    await s.waitFor(`document.querySelector(${JSON.stringify(row1131(id))})?.dataset.state === 'idle'`, 'the Claude idle past its trust dialog', 8000);
  };

  await startSessionByKey(s, { kind: 'claude', cwd: dir1131 });
  const a1131 = await waitNewSession1131(soloPaneId, null, 'Claude A in the solo pane');
  await s.waitFor(`!!document.querySelector(${JSON.stringify(pane1131(soloPaneId) + ' .pane-face-toggle')})`, 'the face button on Claude A');
  await s.evalJs(`document.querySelector(${JSON.stringify(pane1131(soloPaneId) + ' .pane-face-toggle')}).click()`);
  await s.waitFor(`document.querySelector(${JSON.stringify('.pane' + pane1131(soloPaneId))})?.dataset.face === 'chat'`, 'Claude A on the chat face');

  // (1) The box is ticked by default and names A; Start closes A.
  const aName1131 = await nameOf1131(a1131);
  await settle1131(a1131);
  await openReplace1131();
  let box1131now = await box1131();
  expect(box1131now !== null && box1131now.checked === true && box1131now.label === `Close "${aName1131}"` && box1131now.busy === null, `fix 1131 (1): the box reads Close "${aName1131}" ticked with no working line, got ${JSON.stringify(box1131now)}`);
  await startDialog1131();
  const b1131 = await waitNewSession1131(soloPaneId, a1131, 'Claude B in the solo pane');
  // The face follows the session id, so it is read once B has its own entry.
  await s.waitFor(`document.querySelector(${JSON.stringify('.pane' + pane1131(soloPaneId))})?.dataset.face === 'chat'`, 'B on the chat face', 5000).catch(() => {});
  expect((await faceOf1131()) === 'chat', 'fix 1131 (1): the new Claude opens on the chat face the replaced one was on');
  await s.waitFor(
    `(() => { const r = document.querySelector(${JSON.stringify('.sidebar-group[data-group="exited"] ' + row1131(a1131))}); const t = r?.querySelector('.sidebar-row-removal')?.textContent ?? ''; return !!r && r.dataset.removing !== undefined && /^removing in (10|[1-9])s$/.test(t); })()`,
    "A's Exited row counting down",
    8000,
  );
  await s.evalJs(`document.querySelector(${JSON.stringify(row1131(a1131) + ' .sidebar-row-resume')}).click()`);
  let back1131 = null;
  let backOk1131 = false;
  for (const end = Date.now() + 15_000; !backOk1131 && Date.now() < end; await sleep(250)) {
    const ls = leaves(await getLayout(s));
    const aState = (await listed1131()).find((x) => x.id === a1131)?.state;
    back1131 = { leaves: ls.map((p) => ({ id: p.id, sessionId: p.sessionId })), aState };
    backOk1131 = ls.length === 2 && ls[0].id === soloPaneId && ls[0].sessionId === b1131 && ls[1].sessionId === a1131 && aState !== undefined && aState !== 'exited';
  }
  expect(backOk1131, `fix 1131 (1): Resume puts A back to the right of B, got ${JSON.stringify(back1131)}`);
  const second1131 = leaves(await getLayout(s))[1].id;
  step("fix 1131 (1): New Claude session here over a live Claude closes it, ticked by default, on the pane's chat face; its row counts removing in Ns and Resume puts it back to the right of the new one");

  // (2) The tick is remembered; with it off the replaced session stays.
  await settle1131(b1131);
  await openReplace1131();
  box1131now = await box1131();
  expect(box1131now !== null && box1131now.checked === true, `fix 1131 (2): the box remembered ticked, got ${JSON.stringify(box1131now)}`);
  await s.evalJs(`document.querySelector('.dialog-close-old input[name=closeOld]').click()`);
  await s.waitFor(`document.querySelector('.dialog-close-old input[name=closeOld]')?.checked === false`, 'the box unticked');
  await startDialog1131();
  const c1131 = await waitNewSession1131(soloPaneId, b1131, 'Claude C in the solo pane');
  await sleep(1000);
  const bAfter1131 = (await listed1131()).find((x) => x.id === b1131);
  const bShown1131 = leaves(await getLayout(s)).some((p) => p.sessionId === b1131);
  const bCounting1131 = await s.evalJs(`document.querySelector(${JSON.stringify(row1131(b1131))})?.dataset.removing !== undefined`);
  expect(bAfter1131 !== undefined && bAfter1131.state !== 'exited' && !bShown1131 && !bCounting1131, `fix 1131 (2): B live, unshown and not counting, got ${JSON.stringify({ state: bAfter1131?.state, bShown1131, bCounting1131 })}`);
  step('fix 1131 (2): with the tick off the replaced session stays live and unshown');

  // (3) The untick is remembered; a working Claude reads the box off with
  // its line whatever is remembered.
  await settle1131(c1131);
  await openReplace1131();
  box1131now = await box1131();
  expect(box1131now !== null && box1131now.checked === false && box1131now.busy === null, `fix 1131 (3): the box remembered unticked, got ${JSON.stringify(box1131now)}`);
  await escapeDialog1131();
  await s.evalJs(`localStorage.setItem('emerald.closeReplaced', '1')`);
  await post1131(c1131, 'UserPromptSubmit');
  await s.waitFor(`document.querySelector(${JSON.stringify(row1131(c1131))})?.dataset.state === 'working'`, "C's row working", 8000);
  const cName1131 = await nameOf1131(c1131);
  await openReplace1131();
  box1131now = await box1131();
  expect(box1131now !== null && box1131now.checked === false && box1131now.busy === `"${cName1131}" is working`, `fix 1131 (3): a working Claude's box reads unticked with its line, got ${JSON.stringify(box1131now)}`);
  await escapeDialog1131();
  step('fix 1131 (3): the untick is remembered, and a working Claude reads the box off with its line whatever is remembered');

  // M9 fix 1146: C, still working, replaced with the box ticked, exits while
  // the dialog is up (killed, not removed, with no SessionEnd, so nothing
  // drops its pane to a shell or counts it); Start forgets it.
  await openReplace1131();
  box1131now = await box1131();
  expect(box1131now !== null && box1131now.checked === false && box1131now.busy === `"${cName1131}" is working`, `fix 1146: the box reads unticked with C's working line, got ${JSON.stringify(box1131now)}`);
  await s.evalJs(`document.querySelector('.dialog-close-old input[name=closeOld]').click()`);
  await s.waitFor(`document.querySelector('.dialog-close-old input[name=closeOld]')?.checked === true`, 'the Close box ticked');
  await zreq(s, 'session.kill', { sessionId: c1131 });
  for (let i = 0; i < 40 && (await listed1131()).find((x) => x.id === c1131)?.state !== 'exited'; i++) await sleep(200);
  expect((await listed1131()).find((x) => x.id === c1131)?.state === 'exited', 'fix 1146: C exited under the dialog');
  expect((await s.evalJs(`!!document.querySelector('.dialog.new-session')`)) === true, 'fix 1146: the dialog is still up after C exited');
  await startDialog1131();
  const d1131 = await waitNewSession1131(soloPaneId, c1131, 'Claude D in the solo pane');
  await s.waitFor(`!document.querySelector(${JSON.stringify(row1131(c1131))})`, "C's row forgotten", 8000);
  expect(!(await listed1131()).some((x) => x.id === c1131), 'fix 1146: C is gone from session.list');
  step('fix 1146: a replaced Claude that exits while the dialog is up, its box ticked, is forgotten by Start');

  // M9 fix 1158: D, idle, replaced with the box unticked, leaves by /exit while the dialog is up; its pane drops to a shell, and Start closes that shell whatever the box says.
  await settle1131(d1131);
  await openReplace1131();
  box1131now = await box1131();
  expect(box1131now !== null && box1131now.checked === true && box1131now.busy === null, `fix 1158: the box reads ticked for idle D, got ${JSON.stringify(box1131now)}`);
  await s.evalJs(`document.querySelector('.dialog-close-old input[name=closeOld]').click()`);
  await s.waitFor(`document.querySelector('.dialog-close-old input[name=closeOld]')?.checked === false`, 'the Close box unticked for D');
  await post1131(d1131, 'SessionEnd', { reason: 'prompt_input_exit' });
  await zreq(s, 'session.kill', { sessionId: d1131 });
  let shell1158 = null;
  for (const end = Date.now() + 10_000; shell1158 === null && Date.now() < end; await sleep(250)) {
    const on = await paneSession1131(soloPaneId);
    if (on !== null && on !== d1131 && (await listed1131()).find((x) => x.id === on)?.kind === 'shell') shell1158 = on;
  }
  expect(shell1158 !== null, 'fix 1158: the /exit dropped the pane to a shell under the dialog');
  expect((await s.evalJs(`!!document.querySelector('.dialog.new-session')`)) === true, 'fix 1158: the dialog is still up after the drop');
  await startDialog1131();
  const e1131 = await waitNewSession1131(soloPaneId, shell1158, 'Claude E in the solo pane');
  let shellGone1158 = false;
  for (const end = Date.now() + 8000; !shellGone1158 && Date.now() < end; await sleep(250)) shellGone1158 = !(await listed1131()).some((x) => x.id === shell1158);
  expect(shellGone1158, 'fix 1158: the dropped shell is gone from session.list after Start');
  // D's own count, armed by its /exit, removes it; a hand remove could race it.
  await s.waitFor(`!document.querySelector(${JSON.stringify(row1131(d1131))})`, "D's row counted away", 20_000);
  expect(!(await listed1131()).some((x) => x.id === d1131), 'fix 1158: D is gone from session.list');
  step('fix 1158: a replaced Claude that leaves by /exit while the dialog is up, its box unticked, has the shell it dropped into the pane closed by Start');

  // (4) A session also shown in another pane is offered no box.
  const mirror1131 = await getLayout(s);
  const withMirror1131 = (node) =>
    node.kind === 'pane' ? (node.id === second1131 ? { ...node, sessionId: e1131, view: null } : node) : { ...node, first: withMirror1131(node.first), second: withMirror1131(node.second) };
  await zreq(s, 'layout.set', { layout: { ...mirror1131, root: withMirror1131(mirror1131.root), focusedPaneId: soloPaneId } });
  for (const end = Date.now() + 8000; Date.now() < end && (await paneSession1131(second1131)) !== e1131; ) await sleep(200);
  await openReplace1131();
  expect((await box1131()) === null, 'fix 1131 (4): no Close box over a session shown in another pane');
  await escapeDialog1131();
  step('fix 1131 (4): a session shown in another pane is offered no box');

  // Clean-up: every session of the block removed, back to one empty pane.
  for (const id of [a1131, b1131, e1131]) await zreq(s, 'session.kill', { sessionId: id, remove: true });
  for (const id of [a1131, b1131, e1131]) await s.waitFor(`!document.querySelector(${JSON.stringify(row1131(id))})`, "the block's rows gone", 8000);
  await s.waitFor(`document.querySelector(${JSON.stringify(pane1131(second1131) + ' .empty-close')}) !== null`, 'the second pane empties');
  await s.evalJs(`document.querySelector(${JSON.stringify(pane1131(second1131) + ' .empty-close')}).click()`);
  await s.waitFor(`document.querySelectorAll('.pane').length === 1 && !!document.querySelector('.empty-pane')`, 'one empty pane after fix 1131');

  // M9 fix 1132: three empty splits in a day, each followed within 10 s by
  // a Claude start in the new pane, and the next split's empty pane offers
  // Always start a Claude on a split? once per profile. The Claudes sit at
  // the trust dialog of their folder and make no request.
  const kind1132 = await s.evalJs(`localStorage.getItem('emerald.emptyPaneKind')`);
  await s.evalJs(`(() => { localStorage.removeItem('emerald.splitClaudePairs'); localStorage.removeItem('emerald.splitClaudeOffer'); })()`);
  // M9 fix 1145: one pair from an earlier day in the old per-day shape, the profile an update meets; two more make three over any days.
  await s.evalJs(`localStorage.setItem('emerald.splitClaudePairs', '{"day":"2026-11-01","count":1}')`);
  const split1132 = async () => {
    await s.evalJs(`document.querySelector(${JSON.stringify(pane1131(soloPaneId) + ' .empty-split-right')}).click()`);
    await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'two panes after the empty split');
    const l = await getLayout(s);
    const extra = leaves(l).find((p) => p.id !== soloPaneId);
    expect(extra !== undefined && l.focusedPaneId === extra.id, `fix 1132: the new leaf is focused, got ${JSON.stringify(l.focusedPaneId)}`);
    await s.waitFor(`!!document.querySelector(${JSON.stringify(pane1131(extra.id) + ' .empty-pane')})`, 'the new leaf is an empty pane');
    return extra.id;
  };
  const closeLeaf1132 = async (leafId) => {
    await s.waitFor(`document.querySelector(${JSON.stringify(pane1131(leafId) + ' .empty-close')}) !== null`, 'the leaf empties');
    await s.evalJs(`document.querySelector(${JSON.stringify(pane1131(leafId) + ' .empty-close')}).click()`);
    await s.waitFor(`document.querySelectorAll('.pane').length === 1`, 'back to the one pane');
  };
  const offerCount1132 = () => s.evalJs(`document.querySelectorAll('.empty-split-offer').length`);
  for (let i = 0; i < 2; i++) {
    const leaf = await split1132();
    const tile = pane1131(leaf) + ' .empty-pane .empty-kind[data-kind="claude"]';
    const start = pane1131(leaf) + ' .empty-pane .empty-start';
    await s.evalJs(`document.querySelector(${JSON.stringify(tile)}).click()`);
    await s.waitFor(`document.querySelector(${JSON.stringify(start)})?.disabled === false && document.querySelector(${JSON.stringify(tile)})?.getAttribute('aria-pressed') === 'true'`, 'the empty pane ready to start a Claude');
    // Past the old 10 s window, inside the 45 s one (fix 1145).
    if (i === 1) await sleep(12_000);
    await s.evalJs(`document.querySelector(${JSON.stringify(start)}).click()`);
    const id = await waitNewSession1131(leaf, null, `the Claude of split ${i + 1}`);
    await zreq(s, 'session.kill', { sessionId: id, remove: true });
    await closeLeaf1132(leaf);
  }
  const pairs1132 = JSON.parse((await s.evalJs(`localStorage.getItem('emerald.splitClaudePairs')`)) ?? 'null');
  expect(JSON.stringify(pairs1132) === '{"count":3}', `fix 1145 (1): one old pair from 2026-11-01 and two new ones, the second 12 s after its split, count three over any days, got ${JSON.stringify(pairs1132)}`);
  expect((await offerCount1132()) === 0, 'fix 1132 (1): no offer before the fourth split');
  const fourth1132 = await split1132();
  await s.waitFor(`document.querySelectorAll('.empty-split-offer').length === 1 && !!document.querySelector(${JSON.stringify(pane1131(fourth1132) + ' .empty-split-offer')})`, 'the offer on the fourth split', 5000);
  const offerText1132 = await s.evalJs(`document.querySelector('.empty-split-offer .empty-split-offer-text')?.textContent ?? null`);
  const offerKey1132 = await s.evalJs(`localStorage.getItem('emerald.splitClaudeOffer')`);
  expect(offerText1132 === 'Always start a Claude on a split?' && offerKey1132 === 'shown', `fix 1132 (1): the offer reads its question and is marked shown, got ${JSON.stringify({ offerText1132, offerKey1132 })}`);
  await s.evalJs(`document.querySelector('.empty-split-offer .empty-split-offer-yes').click()`);
  await s.waitFor(`document.querySelectorAll('.empty-split-offer').length === 0`, 'the offer gone after Yes');
  expect((await s.evalJs(`localStorage.getItem('emerald.splitKind')`)) === 'claude', 'fix 1132 (1): Yes sets the split default to Claude');
  await closeLeaf1132(fourth1132);
  step('fix 1132 (1), fix 1145: an old per-day pair and two splits each followed by a Claude start, one 12 s later, count three, the third split\'s empty pane offers Always start a Claude on a split? and Yes sets the default');

  // (2) Shown once per profile: back on the empty default, a split with
  // the count still at three offers nothing.
  await startShellByKey(s);
  const shell1132 = await paneSession1131(soloPaneId);
  await openSplitMenuHere('the split menu for the empty default');
  await chooseSplitMenu('Empty pane');
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.split-menu')`, 'the menu closes, the default back on the empty pane');
  await s.evalJs(`document.querySelector(${JSON.stringify(rightSel)}).click()`);
  await s.waitFor(`document.querySelectorAll('.pane').length === 2`, 'a second pane from the plain button');
  const again1132 = leaves(await getLayout(s)).find((p) => p.id !== soloPaneId).id;
  await s.waitFor(`!!document.querySelector(${JSON.stringify(pane1131(again1132) + ' .empty-pane')})`, 'the plain split is an empty pane');
  await sleep(500);
  expect((await offerCount1132()) === 0, 'fix 1132 (2): no offer on a split once it has been shown');
  await closeEmptyExtra();
  await zreq(s, 'session.kill', { sessionId: shell1132, remove: true });
  await s.waitFor(`document.querySelectorAll('.pane').length === 1 && !!document.querySelector('.empty-pane .empty-start')`, 'one empty pane after fix 1132');
  await s.evalJs(kind1132 === null ? `localStorage.removeItem('emerald.emptyPaneKind')` : `localStorage.setItem('emerald.emptyPaneKind', ${JSON.stringify(kind1132)})`);
  step('fix 1132 (2): the offer shows once per profile');

  // The sidebar's own menus (M32): a right click on the heading offers
  // the two orders with the current one marked, and a right click on a
  // folder heading's + offers a Claude session in that folder.
  const header = await centerOf(s, '.sidebar-header');
  await s.rightClick(header.x, header.y);
  await s.waitFor(`!!document.querySelector('.order-menu')`, 'the order menu');
  const orderItems = await s.evalJs(`[...document.querySelectorAll('.order-menu .menu-item')].map(b => b.querySelector('.menu-label').textContent + (b.querySelector('.menu-hint') ? ' (' + b.querySelector('.menu-hint').textContent + ')' : ''))`);
  expect(JSON.stringify(orderItems) === JSON.stringify(['Order: as created (current)', 'Order: by state']), 'order menu items, got ' + JSON.stringify(orderItems));
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.order-menu')`, 'Escape closed the order menu');
  expect((await s.evalJs(`document.querySelectorAll('.sidebar-group-add').length`)) === 1, 'one + for the one folder heading');
  const plus = await centerOf(s, '.sidebar-group-add');
  await s.rightClick(plus.x, plus.y);
  await s.waitFor(`!!document.querySelector('.group-menu')`, 'the + menu');
  const addItems = await s.evalJs(`[...document.querySelectorAll('.group-menu .menu-item')].map(b => b.querySelector('.menu-label').textContent)`);
  expect(JSON.stringify(addItems) === JSON.stringify(['New Claude session here', 'Other shell here', 'Commits in a pane', 'Commits in a tab', 'Statistics in a tab']) && (await s.evalJs(`document.querySelector('.group-menu').dataset.folder`)) === os.homedir(), 'the + menu offers Claude in the folder, the commits view (M52), the commits tab (M61) and the Statistics tab (M9 fix 837), got ' + JSON.stringify(addItems));
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.group-menu')`, 'Escape closed the + menu');
  step('Sidebar menus: the order on the heading, Claude and a commits view on a folder heading\'s +');

  // The sidebar rail.
  await s.key('B', 'KeyB', 66, CTRL | SHIFT);
  await s.waitFor(`!document.querySelector('.sidebar') && !!document.querySelector('.sidebar-rail .sidebar-expand')`, 'rail after Ctrl+Shift+B');
  await s.screenshot('m9-menus-rail.png');
  const rail = await centerOf(s, '.sidebar-expand');
  await s.click(rail.x, rail.y);
  await s.waitFor(`!!document.querySelector('.sidebar') && !document.querySelector('.sidebar-rail')`, 'sidebar back from the rail button');
  await s.evalJs(`document.querySelector('.sidebar-collapse').click()`);
  await s.waitFor(`!!document.querySelector('.sidebar-rail')`, 'rail after the header button');
  await s.evalJs(`document.querySelector('.sidebar-expand').click()`);
  await s.waitFor(`!!document.querySelector('.sidebar')`, 'sidebar back again');
  step('Sidebar rail brings the sidebar back');

  // The layout tab's menu (M36): Rename and Close tab, off on the last tab,
  // then on once + has made a second one, and the strip's + itself.
  const tabItems = (s) => s.evalJs(`[...document.querySelectorAll('.layout-tab-menu .menu-item')].map(b => b.querySelector('.menu-label').textContent + (b.disabled ? ' (disabled)' : ''))`);
  const tabCenter = await centerOf(s, '.tab.tab-panes');
  await s.rightClick(tabCenter.x, tabCenter.y);
  await s.waitFor(`!!document.querySelector('.layout-tab-menu')`, 'the layout tab menu');
  // M63: Shade all and Lift all sit between them, off here since the one pane left is empty.
  expect((await tabItems(s)).join(',') === 'Rename,Shade all (disabled),Lift all (disabled),Move to new window (disabled),Close tab (disabled)', 'Rename, the shade pair off on an empty pane, and a disabled Close tab on the last tab, got ' + JSON.stringify(await tabItems(s)));
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.layout-tab-menu')`, 'tab menu closed');
  expect(await s.evalJs(`!!document.querySelector('.tab-add')`), 'the + after the tabs');
  await s.evalJs(`document.querySelector('.tab-add').click()`);
  await s.waitFor(`document.querySelectorAll('.tab.tab-panes').length === 2`, 'a second tab from the +');
  const second = await centerOf(s, '.tab.tab-panes[data-current]');
  await s.rightClick(second.x, second.y);
  await s.waitFor(`!!document.querySelector('.layout-tab-menu')`, 'the second tab menu');
  expect((await tabItems(s)).join(',') === 'Rename,Shade all (disabled),Lift all (disabled),Move to new window,Close tab', 'Close tab is on with two tabs, got ' + JSON.stringify(await tabItems(s)));
  await s.evalJs(`[...document.querySelectorAll('.layout-tab-menu .menu-item')].find(b => b.querySelector('.menu-label').textContent === 'Close tab').click()`);
  await s.waitFor(`document.querySelectorAll('.tab.tab-panes').length === 1`, 'the tab closed from its menu');
  step('Layout tab menu: Rename, Shade all and Lift all (off on an empty pane), Close tab off on the last tab; the + makes one');

  // The app menu on the Z mark (M9 fix 234): the mark is a button and the
  // row's other no-drag spot; a click opens What's new with the build's
  // version as its hint, Key cheat sheet and Run an action... with their
  // keys; What's new opens the tab active, the cheat sheet the sheet, and
  // a second click on the mark closes the menu.
  const appItems = (s) => s.evalJs(`[...document.querySelectorAll('.app-menu .menu-item')].map(b => b.querySelector('.menu-label').textContent + '|' + (b.querySelector('.menu-hint')?.textContent ?? ''))`);
  const markProbe = await s.evalJs(
    `(() => { const m = document.querySelector('.title-bar-mark'); const st = getComputedStyle(m); return { tag: m.tagName, text: m.textContent.trim(), title: m.getAttribute('title'), region: st.getPropertyValue('app-region') || st.webkitAppRegion || null }; })()`,
  );
  expect(markProbe.tag === 'BUTTON' && markProbe.text === 'Z' && markProbe.title === 'Menu' && markProbe.region === 'no-drag', `the Z mark is a no-drag button with a Menu tooltip (${JSON.stringify(markProbe)})`);
  const mark = await centerOf(s, '.title-bar-mark');
  await s.click(mark.x, mark.y);
  await s.waitFor(`!!document.querySelector('.app-menu')`, 'the app menu under the Z');
  const version = await s.evalJs(`window.emerald.info().then((i) => i.version)`);
  const pkgVersion = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  expect(version === pkgVersion, `the app says its own package version, not Electron's (${version} vs ${pkgVersion})`);
  const appList = await appItems(s);
  // The fourth item (M9 fix 239) reads the updater, off under EMERALD_NO_UPDATE.
  // Open a file… first (M9 fix 341), its plain chord since M9 fix 364.
  // The skin item (M9 fix 569) sits before the check item, which stays last.
  // New window (M9 fix 866) goes second, the harness daemon being at level 73;
  // the usage record's switch (M9 fix 887) sits after the skin. The theme
  // item (M9 fix 1033) after the skin reads Dark under the harness's
  // EMERALD_THEME pin with no theme.json, its hint the submenu's caret.
  expect(JSON.stringify(appList) === JSON.stringify(['Open a file…|Ctrl+Shift+G', 'New window|', `What's new|${version}`, 'Key cheat sheet|Ctrl+Shift+?', 'Run an action…|Ctrl+Shift+P', 'Skin: Classic|', 'Theme: Dark|›', 'Usage record: off|', 'Keep awake: While a session works|›', 'Browser ask wait: 15 s|›', 'Check for updates|off in this build']), "Open a file with its chord, New window, What's new with the version, the cheat sheet and the palette with their keys, the skin item, the theme item, the usage record, the keep-awake item (fix 1242), the browser ask's wait (fix 1236), Check for updates off, got " + JSON.stringify(appList));
  expect(await s.evalJs(`[...document.querySelectorAll('.app-menu .menu-item')].at(-1).disabled`), 'the check item is disabled while the updater is off');
  const menuBox = await s.evalJs(`(() => { const m = document.querySelector('.app-menu').getBoundingClientRect(); const z = document.querySelector('.title-bar-mark').getBoundingClientRect(); return { under: m.top >= z.bottom - 1, left: Math.abs(m.left - z.left) <= 2 }; })()`);
  expect(menuBox.under && menuBox.left, `the menu hangs from the mark's bottom left (${JSON.stringify(menuBox)})`);
  await s.screenshot('app-menu-234.png');
  await s.click(mark.x, mark.y);
  await s.waitFor(`!document.querySelector('.app-menu')`, 'a second click on the mark closes the menu');
  await s.click(mark.x, mark.y);
  await s.waitFor(`!!document.querySelector('.app-menu')`, 'the app menu again');
  await s.evalJs(`[...document.querySelectorAll('.app-menu .menu-item')].find(b => b.querySelector('.menu-label').textContent === "What's new").click()`);
  await s.waitFor(`!document.querySelector('.app-menu') && document.querySelector('.whats-new-view')?.dataset.state === 'text' && !!document.querySelector('.tab-file[data-active]')`, "What's new opened the tab active with the notes read", 15000);
  await s.key('w', 'KeyW', 87, CTRL);
  await s.waitFor(`!document.querySelector('.whats-new-view')`, 'Ctrl+W closed the tab');
  await s.click(mark.x, mark.y);
  await s.waitFor(`!!document.querySelector('.app-menu')`, 'the app menu a third time');
  await s.evalJs(`[...document.querySelectorAll('.app-menu .menu-item')].find(b => b.querySelector('.menu-label').textContent === 'Key cheat sheet').click()`);
  await s.waitFor(`!document.querySelector('.app-menu') && !!document.querySelector('.cheat-sheet')`, 'Key cheat sheet opened the sheet');
  expect(await s.evalJs(`document.querySelector('.cheat-sheet .cheat-ways')?.textContent.includes('Ctrl+Shift+P') && document.querySelector('.cheat-sheet .cheat-ways')?.textContent.includes('the Z at the top left')`), "the sheet names the palette's key and the menu");
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.cheat-sheet')`, 'Escape closed the sheet');
  expect(await s.evalJs(`document.querySelector('.empty-pane')?.textContent.includes('Right-click any pane for more, or the Z at the top left.') === !!document.querySelector('.empty-state')`), 'the Right-click sentence shows only in the No sessions block');
  step("App menu on the Z mark: What's new with the version, the cheat sheet and the palette, the tab and the sheet open from it");
  // M9 fix 887: the usage record's switch is on the app menu, after the skin and before the check; a click flips it and the mark's data-usage, and the speaker's menu no longer lists it.
  const usageItem887 = () => s.evalJs(`(() => { const items = [...document.querySelectorAll('.app-menu .menu-item')]; const i = items.findIndex((b) => b.querySelector('.menu-label').textContent.startsWith('Usage record: ')); return { i, n: items.length, label: items[i]?.querySelector('.menu-label').textContent ?? null, title: items[i]?.getAttribute('title') ?? '' }; })()`);
  await s.click(mark.x, mark.y);
  await s.waitFor(`!!document.querySelector('.app-menu')`, 'the app menu for the usage switch');
  const usageOff887 = await usageItem887();
  // Item 7 of 11: New window (M9 fix 866) sits second at the harness's level 73, the theme (M9 fix 1033) after the skin, keep awake (M9 fix 1242) and the browser ask's wait (M9 fix 1236) after the usage record.
  expect(usageOff887.i === 7 && usageOff887.n === 11 && usageOff887.label === 'Usage record: off' && usageOff887.title.includes('never sent anywhere') && usageOff887.title.endsWith('Click to turn it on'), `the usage record is item 7 of 11, off, with its title (${JSON.stringify(usageOff887)})`);
  await s.evalJs(`[...document.querySelectorAll('.app-menu .menu-item')][${usageOff887.i}].click()`);
  await s.waitFor(`!document.querySelector('.app-menu') && document.querySelector('.title-bar-mark')?.dataset.usage === 'on'`, 'the usage switch on from the app menu');
  expect(await s.evalJs(`JSON.parse(localStorage.getItem('emerald.attention')).usage === true`), 'the switch is kept in emerald.attention');
  await s.click(mark.x, mark.y);
  await s.waitFor(`!!document.querySelector('.app-menu')`, 'the app menu again for the usage switch');
  const usageOn887 = await usageItem887();
  expect(usageOn887.label === 'Usage record: on' && usageOn887.title.endsWith('Click to turn it off'), `the item reads on with the off title (${JSON.stringify(usageOn887)})`);
  await s.evalJs(`[...document.querySelectorAll('.app-menu .menu-item')][${usageOn887.i}].click()`);
  await s.waitFor(`!document.querySelector('.app-menu') && document.querySelector('.title-bar-mark')?.dataset.usage === 'off'`, 'the usage switch off again');
  const speaker887 = await centerOf(s, '.attention-sound');
  await s.rightClick(speaker887.x, speaker887.y);
  await s.waitFor(`!!document.querySelector('.attention-menu')`, 'the speaker menu open');
  const speakerLabels887 = await s.evalJs(`[...document.querySelectorAll('.attention-menu .menu-label')].map((b) => b.textContent)`);
  expect(speakerLabels887.length === 4 && !speakerLabels887.some((t) => t.startsWith('Usage record')), `the speaker menu holds four labels and no usage record (${JSON.stringify(speakerLabels887)})`);
  await s.key('Escape', 'Escape', 27);
  await s.waitFor(`!document.querySelector('.attention-menu')`, 'the speaker menu closed');
  step("M9 fix 887: Usage record on the app menu after the skin, a click flips it and the mark's data-usage, and the speaker menu holds the sound and notifications alone");
  // M9 fix 239: the title row's buttons are counted whole, and the update
  // badge is not among them while the check is off; the one button is
  // fix 234's mark. A branch adding a button to the row changes the count.
  const titleButtons = await s.evalJs(`[...document.querySelectorAll('.title-bar button')].map((b) => b.className)`);
  expect(titleButtons.length === 1 && titleButtons[0] === 'title-bar-mark', `the title row's one button is the Z mark with the update check off, got ${JSON.stringify(titleButtons)}`);
  expect(await s.evalJs(`document.querySelector('.title-bar-update') === null`), 'no update badge under EMERALD_NO_UPDATE');
  const updateState = await s.evalJs(`window.emerald.update.state()`);
  expect(updateState.phase === 'off' && typeof updateState.current === 'string' && /^\d+\.\d+\.\d+$/.test(updateState.current), `the updater says off and names the build (${JSON.stringify(updateState)})`);
  step('M9 fix 239: no update badge on the title row under EMERALD_NO_UPDATE, the updater off');

  // M9 fix 242: the same window with the updater on and pointed at a port
  // nothing serves (a box that only ever installed by hand); the launch
  // check fails to connect, and the item's hint says so as a fact rather
  // than a fault, on the check the app runs and on a click alike, with
  // no badge and no error phase. The port is one the OS just handed out
  // and let go, so nothing answers on it.
  const emptyPort = await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
    probe.once('error', reject);
  });
  s.close();
  killTree(s.child);
  s = await launch(freshPort(), { env: { EMERALD_UPDATE_URL: `http://127.0.0.1:${emptyPort}/` } });
  await s.waitFor(`!!document.querySelector('.empty-pane .empty-start')`, 'empty pane after the relaunch');
  const noFeed = `no feed at 127.0.0.1:${emptyPort}`;
  await s.waitFor(`window.emerald.update.state().then((u) => u.phase === 'idle' && u.message === ${JSON.stringify(noFeed)})`, `the launch check found no feed (${noFeed})`, 20000);
  expect(await s.evalJs(`document.querySelector('.title-bar-update') === null`), 'no badge for a missing feed');
  await s.click(mark.x, mark.y);
  await s.waitFor(`!!document.querySelector('.app-menu')`, 'the app menu with the updater on');
  const checkItem = () => s.evalJs(`(() => { const b = [...document.querySelectorAll('.app-menu .menu-item')].at(-1); return { label: b.querySelector('.menu-label').textContent, hint: b.querySelector('.menu-hint')?.textContent ?? '', disabled: b.disabled }; })()`);
  let item = await checkItem();
  expect(item.label === 'Check for updates' && item.hint === noFeed && item.disabled === false, `the check item's hint says where the update stands, got ${JSON.stringify(item)}`);
  await s.screenshot('m9-fix242-no-feed.png');
  await s.evalJs(`[...document.querySelectorAll('.app-menu .menu-item')].at(-1).click()`);
  await s.waitFor(`window.emerald.update.state().then((u) => u.phase === 'idle' && u.message === ${JSON.stringify(noFeed)})`, 'the click met the refused connection and reads no feed, not failed', 20000);
  const clicked = await s.evalJs(`window.emerald.update.state()`);
  expect(clicked.phase === 'idle' && clicked.message === noFeed, `a click that meets no feed stays idle with the fact (${JSON.stringify(clicked)})`);
  expect(await s.evalJs(`document.querySelector('.title-bar-update') === null`), 'still no badge after the click');
  if (await s.evalJs(`!document.querySelector('.app-menu')`)) await s.click(mark.x, mark.y);
  await s.waitFor(`!!document.querySelector('.app-menu')`, 'the app menu after the click');
  item = await checkItem();
  expect(item.hint === noFeed, `the hint after the click reads the no feed line, got ${JSON.stringify(item)}`);
  await s.click(mark.x, mark.y);
  await s.waitFor(`!document.querySelector('.app-menu')`, 'the menu closed');
  step('M9 fix 242: Check for updates on a box with no feed says no feed at <host>, on the launch check and on a click, no badge');
  await s.screenshot('m9-menus-final.png');

  // M9 fix 624: Command Prompt from Other shell here starts a cmd shell
  // beside the pane. Before fix 647's steps, which start from the pane it leaves.
  const before = new Set((await zreq(s, 'session.list', {})).sessions.map((x) => x.id));
  const focusedPane = (await getLayout(s)).focusedPaneId;
  await openMenuOn(s, focusedPane);
  await chooseMenu(s, 'Other shell here');
  await s.waitFor(`!!document.querySelector('.menu-sub')`, 'the other shells list on the focused pane');
  await s.evalJs(`[...document.querySelectorAll('.menu-sub .menu-item')].find((b) => b.querySelector('.menu-label').textContent === 'Command Prompt').click()`);
  let cmdRow = null;
  for (let i = 0; i < 100 && cmdRow === null; i++) {
    cmdRow = (await zreq(s, 'session.list', {})).sessions.find((x) => !before.has(x.id) && x.shell === 'cmd') ?? null;
    if (cmdRow === null) await sleep(100);
  }
  expect(cmdRow !== null, 'a new cmd session after Command Prompt');
  await s.waitFor(`!document.querySelector('.pane-menu')`, 'the menu closed after Command Prompt');
  let shown = false;
  for (let i = 0; i < 100 && !shown; i++) {
    shown = leaves(await getLayout(s)).some((p) => p.sessionId === cmdRow.id);
    if (!shown) await sleep(100);
  }
  expect(shown, 'a pane shows the cmd session');
  step('M9 fix 624: Command Prompt from Other shell here starts a cmd shell beside the pane');
  console.log('[verify] layout before fix 647:', JSON.stringify(leaves(await getLayout(s)).map((p) => [p.id.slice(0, 8), p.sessionId?.slice(0, 8) ?? null])));

  // M9 fix 647 (a): the palette lists a shell past the default in its Pane
  // group, and Enter starts it beside the pane.
  const offered647 = (await s.evalJs('window.emerald.daemonInfo()')).shells.slice(1);
  const want = offered647.find((o) => o.id === 'gitbash') ?? offered647.find((o) => o.id === 'cmd');
  expect(want !== undefined, 'a shell past the default is installed');
  const startSessions = new Set((await zreq(s, 'session.list', {})).sessions.map((x) => x.id));
  const cmdPane = leaves(await getLayout(s)).find((p) => p.sessionId === cmdRow.id);
  const cmdCentre = await centerOf(s, `[data-pane-id=${JSON.stringify(cmdPane.id)}] .term-host`);
  await s.click(cmdCentre.x, cmdCentre.y);
  for (let i = 0; i < 50 && (await getLayout(s)).focusedPaneId !== cmdPane.id; i++) await sleep(100);
  expect((await getLayout(s)).focusedPaneId === cmdPane.id, 'the cmd pane focused');
  await s.key('P', 'KeyP', 80, CTRL | SHIFT);
  await s.waitFor(`document.querySelector('.picker-overlay .palette-input')?.dataset.mode === 'actions'`, 'the palette in action mode');
  await s.type(want.id === 'gitbash' ? 'git' : 'prompt');
  const rowSel = `.picker-overlay .action-row[data-kind="pane"][data-shell=${JSON.stringify(want.id)}]`;
  await s.waitFor(`!!document.querySelector(${JSON.stringify(rowSel)})`, `the ${want.label} pane row`);
  const shellRow = await s.evalJs(`(() => { const r = document.querySelector(${JSON.stringify(rowSel)}); return { label: r.querySelector('.action-label').textContent, detail: r.querySelector('.action-detail').textContent }; })()`);
  expect(shellRow.label === `New ${want.label} here` && shellRow.detail === cmdRow.name, `the row reads New ${want.label} here and names the session ${cmdRow.name}, got ${JSON.stringify(shellRow)}`);
  for (let i = 0; i < 12 && !(await s.evalJs(`document.querySelector(${JSON.stringify(rowSel)})?.dataset.highlighted === 'true'`)); i++) await s.key('ArrowDown', 'ArrowDown', 40);
  expect(await s.evalJs(`document.querySelector(${JSON.stringify(rowSel)})?.dataset.highlighted === 'true'`), 'the shell row is highlighted');
  await s.key('Enter', 'Enter', 13);
  let paletteShell = null;
  for (let i = 0; i < 100 && paletteShell === null; i++) {
    paletteShell = (await zreq(s, 'session.list', {})).sessions.find((x) => !startSessions.has(x.id) && x.shell === want.id) ?? null;
    if (paletteShell === null) await sleep(100);
  }
  expect(paletteShell !== null, `a new ${want.id} session after Enter on the palette row`);
  let paletteShown = false;
  for (let i = 0; i < 100 && !paletteShown; i++) {
    paletteShown = leaves(await getLayout(s)).some((p) => p.sessionId === paletteShell.id);
    if (!paletteShown) await sleep(100);
  }
  expect(paletteShown, 'a pane shows the palette-started shell');
  step('M9 fix 647: >git lists New Git Bash here in the Pane group and Enter starts Git Bash beside the pane');

  // M9 fix 647 (b): the empty pane's Shell tile picks which shell it starts.
  const shells647 = (await s.evalJs('window.emerald.daemonInfo()')).shells;
  // The panes the earlier steps left, split twice more, are narrower than a tile can draw its caret in, so the viewport is widened for these reads (cleared after).
  const viewport647 = await s.evalJs('({ width: innerWidth, height: innerHeight })');
  await s.send('Emulation.setDeviceMetricsOverride', { width: 2400, height: viewport647.height, deviceScaleFactor: 0, mobile: false });
  const emptyFocused = async () => {
    for (let i = 0; i < 100; i++) {
      const id = (await getLayout(s)).focusedPaneId;
      if (await s.evalJs(`!!document.querySelector('[data-pane-id=${JSON.stringify(id)}] .empty-pane[data-mode="empty"]')`)) return id;
      await sleep(100);
    }
    throw new Error('timed out waiting for a focused empty pane');
  };
  const tileRead = (id) =>
    s.evalJs(`(() => { const p = document.querySelector('[data-pane-id=${JSON.stringify(id)}]'); const t = p.querySelector('.empty-kind[data-kind="shell"]'); return { pressed: t.getAttribute('aria-pressed'), sub: t.querySelector('.empty-kind-sub').textContent, caret: !!t.querySelector('.empty-kind-caret'), start: p.querySelector('.empty-start').textContent, stored: localStorage.getItem('emerald.emptyPaneShell') }; })()`);
  // A new pane's box is still settling when it is first measured (the point
  // read at once hit the glyph beside the caret), so the click waits until
  // the caret is the element under its own centre.
  const openCaret = async (id) => {
    const sel = `[data-pane-id=${JSON.stringify(id)}] .empty-kind-caret`;
    let c = null;
    for (let i = 0; i < 50; i++) {
      c = await centerOf(s, sel);
      if (await s.evalJs(`document.elementFromPoint(${c.x}, ${c.y})?.classList.contains('empty-kind-caret') === true`)) break;
      await sleep(100);
    }
    await s.click(c.x, c.y);
    await s.waitFor(`!!document.querySelector('.shell-menu')`, 'the shell menu');
  };
  await s.key('E', 'KeyE', 69, CTRL | SHIFT);
  const tilePane = await emptyFocused();
  const before647 = await tileRead(tilePane);
  expect(before647.caret && before647.sub === 'your default shell, nothing else asked' && before647.stored === null, `the Shell tile has a caret and no pick, got ${JSON.stringify(before647)}`);
  await openCaret(tilePane);
  const shellMenuRows = await s.evalJs(`[...document.querySelectorAll('.shell-menu .menu-item')].map((b) => ({ label: b.querySelector('.menu-label').textContent.replace('\u2713', ''), checked: b.querySelector('.menu-check')?.textContent !== '', hint: b.querySelector('.menu-hint')?.textContent ?? null }))`);
  expect(JSON.stringify(shellMenuRows.map((r) => r.label)) === JSON.stringify(shells647.map((o) => o.label)), `the menu lists the installed shells, got ${JSON.stringify(shellMenuRows)}`);
  expect(shellMenuRows[0].hint === 'default' && shellMenuRows[0].checked && shellMenuRows.slice(1).every((r) => !r.checked && r.hint === null), `the first is the default and checked alone, got ${JSON.stringify(shellMenuRows)}`);
  await s.screenshot('m9-fix647-shell-tile.png');
  await s.evalJs(`[...document.querySelectorAll('.shell-menu .menu-item')].find((b) => b.querySelector('.menu-label').textContent.includes('Command Prompt')).click()`);
  await s.waitFor(`!document.querySelector('.shell-menu')`, 'the shell menu closed');
  const picked = await tileRead(tilePane);
  expect(picked.pressed === 'true' && picked.sub === `Command Prompt in place of ${shells647[0].label}` && picked.start.startsWith('Start Command Prompt in') && picked.stored === 'cmd', `the pick shows on the tile and is stored, got ${JSON.stringify(picked)}`);
  const beforeStart = new Set((await zreq(s, 'session.list', {})).sessions.map((x) => x.id));
  await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(tilePane)}] .empty-start').click()`);
  let tileSession = null;
  for (let i = 0; i < 100 && tileSession === null; i++) {
    const row = (await zreq(s, 'session.list', {})).sessions.find((x) => !beforeStart.has(x.id) && x.shell === 'cmd') ?? null;
    if (row !== null && leaves(await getLayout(s)).some((p) => p.id === tilePane && p.sessionId === row.id)) tileSession = row;
    else await sleep(100);
  }
  expect(tileSession !== null, 'Start started a cmd session in that pane');
  await s.key('E', 'KeyE', 69, CTRL | SHIFT);
  const secondEmpty = await emptyFocused();
  // An earlier step left the split default on Claude, so the new pane selects that kind; the Shell tile is clicked, which only selects it.
  await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(secondEmpty)}] .empty-kind[data-kind="shell"]').click()`);
  const remembered = await tileRead(secondEmpty);
  expect(remembered.start.startsWith('Start Command Prompt in') && remembered.stored === 'cmd', `the next empty pane remembers the pick, got ${JSON.stringify(remembered)}`);
  await openCaret(secondEmpty);
  await s.evalJs(`document.querySelector('.shell-menu .menu-item').click()`);
  await s.waitFor(`!document.querySelector('.shell-menu')`, 'the shell menu closed on the default');
  const cleared = await tileRead(secondEmpty);
  expect(cleared.stored === null && cleared.start.startsWith('Start shell in') && cleared.sub === 'your default shell, nothing else asked', `the default clears the pick, got ${JSON.stringify(cleared)}`);
  // M9 fix 705: a double-click on the caret opens and closes the menu and starts nothing.
  const count705 = (await zreq(s, 'session.list', {})).sessions.length;
  let caret705 = null;
  for (let i = 0; i < 50; i++) {
    caret705 = await centerOf(s, `[data-pane-id=${JSON.stringify(secondEmpty)}] .empty-kind-caret`);
    if (await s.evalJs(`document.elementFromPoint(${caret705.x}, ${caret705.y})?.classList.contains('empty-kind-caret') === true`)) break;
    await sleep(100);
  }
  for (const n of [1, 2]) {
    await s.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: caret705.x, y: caret705.y, button: 'left', clickCount: n });
    await s.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: caret705.x, y: caret705.y, button: 'left', clickCount: n });
  }
  await sleep(600);
  expect((await zreq(s, 'session.list', {})).sessions.length === count705, 'a double-click on the caret started no session');
  expect(await s.evalJs(`!!document.querySelector('[data-pane-id=${JSON.stringify(secondEmpty)}] .empty-pane[data-mode="empty"]')`), 'the pane is still empty after the caret double-click');
  if (await s.evalJs(`!!document.querySelector('.shell-menu')`)) {
    await s.key('Escape', 'Escape', 27);
    await s.waitFor(`!document.querySelector('.shell-menu')`, 'the shell menu closed on Escape');
  }
  await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(secondEmpty)}] .empty-close').click()`);
  await s.waitFor(`!document.querySelector('[data-pane-id=${JSON.stringify(secondEmpty)}]')`, 'the secondEmpty empty pane closed');
  await s.send('Emulation.clearDeviceMetricsOverride', {});
  step("M9 fix 647: the Shell tile's caret picks Command Prompt, Start starts it, the next empty pane remembers it, and the default clears the pick, and a double-click on its caret starts nothing (fix 705)");

  // M9 fix 768: the palette picks the empty pane's shell and the terminal colours.
  const pickRow768 = async (sel) => {
    for (let i = 0; i < 40 && !(await s.evalJs(`document.querySelector(${JSON.stringify(sel)})?.dataset.highlighted === 'true'`)); i++) await s.key('ArrowDown', 'ArrowDown', 40);
    expect(await s.evalJs(`document.querySelector(${JSON.stringify(sel)})?.dataset.highlighted === 'true'`), `${sel} highlighted`);
    await s.key('Enter', 'Enter', 13);
  };
  await s.send('Emulation.setDeviceMetricsOverride', { width: 2400, height: viewport647.height, deviceScaleFactor: 0, mobile: false });
  await s.key('E', 'KeyE', 69, CTRL | SHIFT);
  const empty768 = await emptyFocused();
  const box768 = `[data-pane-id=${JSON.stringify(empty768)}] .empty-pane .palette-input`;
  await s.key('P', 'KeyP', 80, CTRL | SHIFT);
  await s.waitFor(`document.querySelector(${JSON.stringify(box768)})?.dataset.mode === 'actions' && document.querySelector(${JSON.stringify(box768)}).value === '>'`, 'the empty pane in action mode');
  await s.type('shell:');
  const shellSel768 = `[data-pane-id=${JSON.stringify(empty768)}] .action-row[data-kind="shell"]`;
  await s.waitFor(`document.querySelectorAll(${JSON.stringify(shellSel768)}).length === ${shells647.length}`, 'the Shell rows');
  const shellRead768 = await s.evalJs(`(() => ({ rows: [...document.querySelectorAll(${JSON.stringify(shellSel768)})].map((r) => ({ label: r.querySelector('.action-label').textContent, shell: r.dataset.shell, checked: r.dataset.checked ?? null, detail: r.querySelector('.action-detail').textContent })), groups: [...document.querySelectorAll('[data-pane-id=${JSON.stringify(empty768)}] .palette-group')].map((g) => g.textContent) }))()`);
  expect(JSON.stringify(shellRead768.rows.map((r) => r.label)) === JSON.stringify(shells647.map((o) => `Shell: ${o.label}`)), `the Shell rows list the installed shells, got ${JSON.stringify(shellRead768)}`);
  expect(shellRead768.rows[0].checked === 'true' && shellRead768.rows[0].detail === 'default · in use' && shellRead768.rows.slice(1).every((r) => r.checked === null), `the default is checked alone, got ${JSON.stringify(shellRead768)}`);
  expect(JSON.stringify(shellRead768.groups) === JSON.stringify(['Shell']), `the group is Shell alone, got ${JSON.stringify(shellRead768.groups)}`);
  const count768 = (await zreq(s, 'session.list', {})).sessions.length;
  await pickRow768(`${shellSel768}[data-shell="cmd"]`);
  await s.waitFor(`localStorage.getItem('emerald.emptyPaneShell') === 'cmd'`, 'the pick stored');
  const tile768 = await tileRead(empty768);
  expect(tile768.pressed === 'true' && tile768.sub === `Command Prompt in place of ${shells647[0].label}`, `the tile shows the pick, got ${JSON.stringify(tile768)}`);
  expect((await s.evalJs(`document.querySelector(${JSON.stringify(box768)}).value`)) === '', 'the box is empty again');
  expect((await zreq(s, 'session.list', {})).sessions.length === count768, 'a pick starts nothing');
  await s.key('P', 'KeyP', 80, CTRL | SHIFT);
  await s.waitFor(`document.querySelector(${JSON.stringify(box768)})?.dataset.mode === 'actions'`, 'the empty pane in action mode again');
  await s.type('shell:');
  await s.waitFor(`document.querySelectorAll(${JSON.stringify(shellSel768)}).length === ${shells647.length}`, 'the Shell rows again');
  await s.key('Enter', 'Enter', 13);
  await s.waitFor(`localStorage.getItem('emerald.emptyPaneShell') === null`, 'the pick cleared');
  const tileClear768 = await tileRead(empty768);
  expect(tileClear768.sub === 'your default shell, nothing else asked', `the first row clears the pick, got ${JSON.stringify(tileClear768)}`);
  await s.evalJs(`document.querySelector('[data-pane-id=${JSON.stringify(empty768)}] .empty-close').click()`);
  await s.waitFor(`!document.querySelector('[data-pane-id=${JSON.stringify(empty768)}]')`, 'the empty pane closed');
  await s.send('Emulation.clearDeviceMetricsOverride', {});
  step('M9 fix 768: on an empty pane >shell: lists Shell: <name> for each installed shell, the default checked, and Enter on Command Prompt picks it for the Shell tile as the caret does, starting nothing');

  const tileCentre768 = await centerOf(s, `[data-pane-id=${JSON.stringify(tilePane)}] .term-host`);
  await s.click(tileCentre768.x, tileCentre768.y);
  for (let i = 0; i < 50 && (await getLayout(s)).focusedPaneId !== tilePane; i++) await sleep(100);
  expect((await getLayout(s)).focusedPaneId === tilePane, 'the cmd session pane focused');
  const root768 = await s.evalJs('document.documentElement.dataset.scheme');
  const overlayRows768 = `.picker-overlay .action-row[data-kind="scheme"]`;
  const openPalette768 = async (text, count) => {
    await s.key('P', 'KeyP', 80, CTRL | SHIFT);
    await s.waitFor(`document.querySelector('.picker-overlay .palette-input')?.dataset.mode === 'actions'`, 'the palette in action mode');
    await s.type(text);
    await s.waitFor(`document.querySelectorAll(${JSON.stringify(overlayRows768)}).length === ${count}`, `${count} rows for ${text}`);
  };
  await openPalette768('colours:', 8);
  const colours768 = await s.evalJs(`(() => ({ rows: [...document.querySelectorAll(${JSON.stringify(overlayRows768)})].map((r) => ({ label: r.querySelector('.action-label').textContent, scope: r.dataset.scope, scheme: r.dataset.scheme, checked: r.dataset.checked ?? null })), groups: [...document.querySelectorAll('.picker-overlay .palette-group')].map((g) => g.textContent) }))()`);
  const names768 = ['emerald', 'emerald gem', 'emerald light', 'emerald gem light', 'Dracula', 'One Dark', 'Solarized Dark', 'Tokyo Night'];
  expect(JSON.stringify(colours768.rows.map((r) => r.scheme)) === JSON.stringify(names768) && colours768.rows.every((r) => r.scope === 'window' && r.label === `Terminal colours: ${r.scheme}`), `the window rows list the eight schemes, got ${JSON.stringify(colours768)}`);
  expect(JSON.stringify(colours768.rows.filter((r) => r.checked === 'true').map((r) => r.scheme)) === JSON.stringify([root768]), `the window's scheme is checked alone, got ${JSON.stringify(colours768)}`);
  expect(JSON.stringify(colours768.groups) === JSON.stringify(['Terminal colours']), `the group is Terminal colours alone, got ${JSON.stringify(colours768.groups)}`);
  const target768 = root768 === 'Dracula' ? 'Tokyo Night' : 'Dracula';
  await pickRow768(`.picker-overlay .action-row[data-scope="window"][data-scheme=${JSON.stringify(target768)}]`);
  await s.waitFor(`!document.querySelector('.picker-overlay') && document.documentElement.dataset.scheme === ${JSON.stringify(target768)}`, 'the window on the picked scheme');
  expect((await sessionScheme(tileSession.id)) === null, 'the session has no scheme of its own yet');
  await openPalette768('this session:', 9);
  const session768 = await s.evalJs(`(() => [...document.querySelectorAll(${JSON.stringify(overlayRows768)})].map((r) => ({ label: r.querySelector('.action-label').textContent, scope: r.dataset.scope, checked: r.dataset.checked ?? null })))()`);
  expect(session768.every((r) => r.scope === 'session') && session768[0].label === "This session: The window's" && session768[0].checked === 'true', `the clear row is first and checked, got ${JSON.stringify(session768)}`);
  await pickRow768(`.picker-overlay .action-row[data-scope="session"][data-scheme="Solarized Dark"]`);
  let own768 = null;
  for (let i = 0; i < 50 && own768 !== 'Solarized Dark'; i++) {
    own768 = await sessionScheme(tileSession.id);
    if (own768 !== 'Solarized Dark') await sleep(100);
  }
  expect(own768 === 'Solarized Dark', `the session's record holds Solarized Dark, got ${own768}`);
  await s.waitFor(`${hostOf(tilePane)}.emeraldTerm.options.theme.background === '#002b36'`, "the session's terminal on Solarized Dark");
  await openPalette768('this session:', 9);
  await s.key('Enter', 'Enter', 13);
  let cleared768 = 'x';
  for (let i = 0; i < 50 && cleared768 !== null; i++) {
    cleared768 = await sessionScheme(tileSession.id);
    if (cleared768 !== null) await sleep(100);
  }
  expect(cleared768 === null, 'the clear row empties the session record');
  await openPalette768('colours:', 8);
  await pickRow768(`.picker-overlay .action-row[data-scope="window"][data-scheme=${JSON.stringify(root768)}]`);
  await s.waitFor(`document.documentElement.dataset.scheme === ${JSON.stringify(root768)}`, 'the window back on its scheme');
  step("M9 fix 768: >colours: lists Terminal colours: <name> with the window's checked and Enter sets the window's scheme; >this session: lists This session: The window's and the schemes, and Enter puts Solarized Dark on the session's record and clears it again");

  // M9 fix 1220: a pane collapses to a bar beside its sibling, or to its
  // title in a column split, and expands back at the size it had. Two real
  // Claudes in a row on a tab of their own: W taken to working by its
  // hooks, Q left at its trust dialog, which the daemon reads as asking.
  await s.evalJs(`document.querySelector('.tab-add').click()`);
  await s.waitFor(`!!document.querySelector('.tab.tab-panes[data-current]') && document.querySelectorAll('.layout-tab:not([hidden]) .pane').length >= 1`, 'a fresh tab for the collapse');
  const sel1220 = (id) => `[data-pane-id=${JSON.stringify(id)}]`;
  const box1220 = (selector) => s.evalJs(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (el === null) return null; const r = el.getBoundingClientRect(); return { width: r.width, height: r.height }; })()`);
  const term1220 = (id) => s.evalJs(`(() => { const t = document.querySelector(${JSON.stringify(sel1220(id) + ' .term-host')})?.emeraldTerm; return t ? { cols: t.cols, rows: t.rows } : null; })()`);
  const focused1220 = async () => (await getLayout(s)).focusedPaneId;
  const waitFocus1220 = async (id, what) => {
    for (let i = 0; i < 50 && (await focused1220()) !== id; i++) await sleep(100);
    expect((await focused1220()) === id, `fix 1220: ${what}, the focused pane is ${await focused1220()}`);
  };
  const stored1220 = () => s.evalJs(`localStorage.getItem('emerald.collapsedPanes')`);
  const paneW = (await getLayout(s)).focusedPaneId;
  await startSessionByKey(s, { kind: 'claude', cwd: dir1131 });
  const w1220 = await waitNewSession1131(paneW, null, 'Claude W in the fresh tab');
  await post1131(w1220, 'SessionStart');
  await post1131(w1220, 'UserPromptSubmit', { prompt: 'collapse frame' });
  await s.waitFor(`document.querySelector(${JSON.stringify(row1131(w1220))})?.dataset.state === 'working'`, 'Claude W working', 10000);
  await s.evalJs(`document.querySelector(${JSON.stringify(sel1220(paneW) + ' .pane-split-right')}).click()`);
  await s.waitFor(`(async () => { const l = (await window.emerald.request('layout.get', {})).layout; const t = l.tabs.find((x) => x.id === l.currentTabId); return t.root.kind === 'split' && t.focusedPaneId !== ${JSON.stringify(paneW)}; })()`, 'an empty pane beside W');
  const paneQ = await focused1220();
  await startSessionByKey(s, { kind: 'claude', cwd: dir1131 });
  const q1220 = await waitNewSession1131(paneQ, null, 'Claude Q beside W');
  await s.waitFor(`document.querySelector(${JSON.stringify(row1131(q1220))})?.dataset.state === 'needs-input'`, 'Claude Q asking at its trust dialog', 20000);
  const qName1220 = await nameOf1131(q1220);
  let layout1220 = await getLayout(s);
  const root1220 = layout1220.root.id;
  const ratio1220 = layout1220.root.ratio;
  const splitSel1220 = `.split[data-split-id=${JSON.stringify(root1220)}]`;
  const split1220 = await box1220(splitSel1220);
  const wBefore1220 = await box1220(sel1220(paneW));
  const qBefore1220 = await box1220(sel1220(paneQ));
  await s.waitFor(`(document.querySelector(${JSON.stringify(sel1220(paneQ) + ' .term-host')})?.emeraldTerm?.cols ?? 0) > 20`, "Q's terminal fitted");
  const qTerm1220 = await term1220(paneQ);

  // (2) Collapse Q by its title's button: focus goes to W, Q is its bar.
  const qHost1220 = await centerOf(s, sel1220(paneQ) + ' .term-host');
  await s.click(qHost1220.x, qHost1220.y);
  await waitFocus1220(paneQ, 'a click on Q focuses it');
  // M9 fixes 1233 and 1234: the button names the plain chord, and each open chevron points away from its neighbour.
  const open1233 = await s.evalJs(`(() => { const q = document.querySelector(${JSON.stringify(sel1220(paneQ) + ' .pane-collapse')}); const w = document.querySelector(${JSON.stringify(sel1220(paneW) + ' .pane-collapse')}); return { title: q?.title ?? null, way: q?.querySelector('.pane-collapse-icon')?.dataset.way ?? null, wWay: w?.querySelector('.pane-collapse-icon')?.dataset.way ?? null }; })()`);
  expect(open1233.title === 'Collapse to a bar beside its neighbour (Ctrl+Shift+X)', `fix 1233: Q's button names the chord, got ${JSON.stringify(open1233)}`);
  expect(open1233.way === 'right' && open1233.wWay === 'left', `fix 1234: open, Q's chevron points right and W's left, each away from the other, got ${JSON.stringify(open1233)}`);
  const qButton1220 =await centerOf(s, sel1220(paneQ) + ' .pane-collapse');
  await s.click(qButton1220.x, qButton1220.y);
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1220(paneQ))})?.dataset.collapsed === 'row'`, 'Q collapsed to its bar');
  await waitFocus1220(paneW, 'the collapse moves the focus to W');
  await sleep(300);
  const qSide1220 = await box1220(`${splitSel1220} > .split-second`);
  const wCollapsed1220 = await box1220(sel1220(paneW));
  expect(Math.abs(qSide1220.width - 28) <= 1, `fix 1220: Q's side is the 28 px bar, got ${JSON.stringify(qSide1220)}`);
  expect(Math.abs(wCollapsed1220.width - (split1220.width - 28)) <= 1, `fix 1220: W takes the split less the bar, got ${wCollapsed1220.width} of ${split1220.width}`);
  const barRead1220 = await s.evalJs(`(() => { const bar = document.querySelector(${JSON.stringify(sel1220(paneQ) + ' .pane-collapsed-bar')}); const g = document.querySelector(${JSON.stringify(`.gutter[data-split-id=${JSON.stringify(root1220)}]`)}); const wTitle = document.querySelector(${JSON.stringify(sel1220(paneW) + ' .pane-title')}); return { name: bar?.querySelector('.pane-collapsed-name')?.textContent ?? null, tone: bar?.dataset.tone ?? null, bg: bar === null ? null : getComputedStyle(bar).backgroundColor, wBg: getComputedStyle(wTitle).backgroundColor, gutterHidden: g === null || g.hidden, wrapRects: document.querySelector(${JSON.stringify(sel1220(paneQ) + ' .term-wrap')})?.getClientRects().length ?? -1 }; })()`);
  expect(barRead1220.name === qName1220 && barRead1220.tone === 'needs-input' && barRead1220.bg !== barRead1220.wBg, `fix 1220: the bar names Q and wears the asking tint, got ${JSON.stringify(barRead1220)} for ${qName1220}`);
  expect(barRead1220.gutterHidden && barRead1220.wrapRects === 0, `fix 1220: the gutter and Q's terminal are hidden, got ${JSON.stringify(barRead1220)}`);
  const qTermCollapsed1220 = await term1220(paneQ);
  expect(JSON.stringify(qTermCollapsed1220) === JSON.stringify(qTerm1220), `fix 1220: Q's PTY keeps its size, ${JSON.stringify(qTerm1220)} then ${JSON.stringify(qTermCollapsed1220)}`);
  expect((await stored1220()) === JSON.stringify({ [paneQ]: root1220 }), `fix 1220: the collapse is stored by pane and split, got ${await stored1220()}`);
  expect((await getLayout(s)).root.ratio === ratio1220, 'fix 1220: the ratio is untouched');
  await s.screenshot('m9-fix1220-row-collapsed.png');
  const barTitle1233 = await s.evalJs(`document.querySelector(${JSON.stringify(sel1220(paneQ) + ' .pane-collapsed-bar')})?.title ?? null`);
  expect(barTitle1233 === `Expand ${qName1220} (Ctrl+Shift+X)`, `fix 1233: the bar names the chord, got ${barTitle1233}`);
  await s.screenshot('m9-fix1234-chevron-row.png');

  // (3) A reload finds Q collapsed, from storage.
  await s.send('Page.reload');
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1220(paneQ))})?.dataset.collapsed === 'row' && Math.abs((document.querySelector(${JSON.stringify(sel1220(paneQ))})?.getBoundingClientRect().width ?? 0) - 28) <= 1`, 'Q still its 28 px bar after a reload', 15000);

  // (4) Q's sidebar row shows Q, which expands it at the old ratio.
  await s.evalJs(`document.querySelector(${JSON.stringify(row1131(q1220))}).click()`);
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1220(paneQ))})?.dataset.collapsed === undefined`, "Q expanded by its sidebar row");
  await waitFocus1220(paneQ, 'the sidebar row focuses Q');
  await s.waitFor(`(() => { const t = document.querySelector(${JSON.stringify(sel1220(paneQ) + ' .term-host')})?.emeraldTerm; return t?.cols === ${qTerm1220.cols} && t?.rows === ${qTerm1220.rows}; })()`, "Q's terminal back at its size");
  const qAfter1220 = await box1220(sel1220(paneQ));
  const wAfter1220 = await box1220(sel1220(paneW));
  expect(Math.abs(qAfter1220.width - qBefore1220.width) <= 2 && Math.abs(wAfter1220.width - wBefore1220.width) <= 2, `fix 1220: Q and W are back at the ratio's widths, Q ${qBefore1220.width} then ${qAfter1220.width}, W ${wBefore1220.width} then ${wAfter1220.width}`);

  // (7) The pane menu's Collapse after Focus, and Expand from the bar's menu.
  await openMenuOn(s, paneQ);
  const labels1220 = await menuItems(s);
  const from1220 = labels1220.indexOf('Split right');
  expect(JSON.stringify(labels1220.slice(from1220, from1220 + 4)) === JSON.stringify(['Split right', 'Split down', 'Focus', 'Collapse']), `fix 1220: Collapse follows Focus on Q's menu, got ${JSON.stringify(labels1220)}`);
  expect((await menuHint(s, 'Collapse')) === 'Ctrl+Shift+X', `fix 1233: the Collapse row shows the chord, got ${await menuHint(s, 'Collapse')}`);
  await chooseMenu(s, 'Collapse');
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1220(paneQ))})?.dataset.collapsed === 'row'`, "Q collapsed from its menu");
  await waitFocus1220(paneW, 'the menu collapse moves the focus to W');
  const qBar1220 = await centerOf(s, sel1220(paneQ) + ' .pane-collapsed-bar');
  await s.rightClick(qBar1220.x, qBar1220.y);
  await s.waitFor(`document.querySelector('.pane-menu')?.dataset.paneId === ${JSON.stringify(paneQ)}`, "the menu on Q's bar");
  const barLabels1220 = await menuItems(s);
  expect(barLabels1220.includes('Expand') && !barLabels1220.includes('Collapse'), `fix 1220: the bar's menu offers Expand, got ${JSON.stringify(barLabels1220)}`);
  expect(await s.evalJs(`document.querySelector(${JSON.stringify(sel1220(paneQ))})?.dataset.collapsed === 'row'`), 'fix 1220: a right-click on the bar leaves it collapsed');
  expect((await menuHint(s, 'Expand')) === 'Ctrl+Shift+X', `fix 1233: the bar's Expand row shows the chord, got ${await menuHint(s, 'Expand')}`);
  await chooseMenu(s, 'Expand');
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1220(paneQ))})?.dataset.collapsed === undefined`, "Q expanded from its bar's menu");
  await waitFocus1220(paneQ, 'Expand focuses Q');

  // (5) A shell S under W; collapsed, it is its title alone, and W cannot go too.
  await s.evalJs(`document.querySelector(${JSON.stringify(sel1220(paneW) + ' .pane-split-down')}).click()`);
  await s.waitFor(`(async () => { const l = (await window.emerald.request('layout.get', {})).layout; const t = l.tabs.find((x) => x.id === l.currentTabId); const ids = []; const walk = (n) => (n.kind === 'pane' ? ids.push(n.id) : (walk(n.first), walk(n.second))); walk(t.root); return ids.length === 3 && t.focusedPaneId !== ${JSON.stringify(paneW)} && t.focusedPaneId !== ${JSON.stringify(paneQ)}; })()`, 'an empty pane under W');
  const paneS = await focused1220();
  await startShellByKey(s);
  await s.waitFor(`!!document.querySelector(${JSON.stringify(sel1220(paneS) + ' .pane-collapse')})`, "S's collapse button");
  layout1220 = await getLayout(s);
  const colSplit1220 = leaves(layout1220).length === 3 ? (() => { const find = (n) => (n.kind === 'split' ? ((n.first.id === paneS || n.second.id === paneS) ? n : (find(n.first) ?? find(n.second))) : null); return find(layout1220.root); })() : null;
  expect(colSplit1220 !== null && colSplit1220.direction === 'column', 'fix 1220: S is in a column split under W');
  const sBefore1220 = await box1220(sel1220(paneS));
  const sOpen1233 = await s.evalJs(`(() => { const b = document.querySelector(${JSON.stringify(sel1220(paneS) + ' .pane-collapse')}); return { title: b?.title ?? null, way: b?.querySelector('.pane-collapse-icon')?.dataset.way ?? null }; })()`);
  expect(sOpen1233.title === 'Collapse to its title bar (Ctrl+Shift+X)', `fix 1233: S's button names the chord, got ${JSON.stringify(sOpen1233)}`);
  expect(sOpen1233.way === 'down', `fix 1234: open, S's chevron points down, away from W, got ${JSON.stringify(sOpen1233)}`);
  const sCollapse1220 = await centerOf(s, sel1220(paneS) + ' .pane-collapse');
  await s.click(sCollapse1220.x, sCollapse1220.y);
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1220(paneS))})?.dataset.collapsed === 'column'`, 'S collapsed to its title');
  await waitFocus1220(paneW, 'the column collapse moves the focus to W');
  await sleep(300);
  const colSel1220 = `.split[data-split-id=${JSON.stringify(colSplit1220.id)}] > .split-second`;
  const sSide1220 = await box1220(colSel1220);
  const sRead1220 = await s.evalJs(`(() => { const p = document.querySelector(${JSON.stringify(sel1220(paneS))}); const t = p.querySelector('.pane-title'); const w = document.querySelector(${JSON.stringify(sel1220(paneW) + ' .pane-collapse')}); return { titleShown: t !== null && t.getClientRects().length > 0, name: t?.querySelector('.pane-name')?.textContent ?? null, wrapRects: p.querySelector('.term-wrap')?.getClientRects().length ?? -1, wDisabled: w?.disabled ?? null, wTitle: w?.title ?? null }; })()`);
  expect(Math.abs(sSide1220.height - 26) <= 1, `fix 1220: S's side is the title's 26 px, got ${JSON.stringify(sSide1220)}`);
  expect(sRead1220.titleShown && sRead1220.name !== null && sRead1220.name !== '' && sRead1220.wrapRects === 0, `fix 1220: S shows its title alone, got ${JSON.stringify(sRead1220)}`);
  expect(sRead1220.wDisabled === true && sRead1220.wTitle === 'The last open pane of this split', `fix 1220: W's collapse is refused while S is collapsed, got ${JSON.stringify(sRead1220)}`);
  await s.screenshot('m9-fix1220-column-collapsed.png');
  expect((await s.evalJs(`document.querySelector(${JSON.stringify(sel1220(paneS) + ' .pane-collapse')}).title`)) === 'Expand, back to its size (Ctrl+Shift+X)', "fix 1220: S's button says Expand, with fix 1233's chord");
  expect((await s.evalJs(`document.querySelector(${JSON.stringify(sel1220(paneS) + ' .pane-collapse-icon')})?.dataset.way ?? null`)) === 'up', "fix 1234: collapsed, S's chevron points up, toward W");
  await s.screenshot('m9-fix1234-chevron-column.png');
  const sExpand1220 = await centerOf(s, sel1220(paneS) + ' .pane-collapse');
  await s.click(sExpand1220.x, sExpand1220.y);
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1220(paneS))})?.dataset.collapsed === undefined`, 'S expanded by its button');
  await sleep(300);
  const sAfter1220 = await box1220(sel1220(paneS));
  expect(Math.abs(sAfter1220.height - sBefore1220.height) <= 2, `fix 1220: S is back at the column split's ratio, ${sBefore1220.height} then ${sAfter1220.height}`);

  // (6) The collapse goes with its split: S collapsed, W hidden.
  const sAgain1220 = await centerOf(s, sel1220(paneS) + ' .pane-collapse');
  await s.click(sAgain1220.x, sAgain1220.y);
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1220(paneS))})?.dataset.collapsed === 'column'`, 'S collapsed again');
  await s.evalJs(`document.querySelector(${JSON.stringify(sel1220(paneW) + ' .pane-hide')}).click()`);
  await s.waitFor(`!document.querySelector(${JSON.stringify(sel1220(paneW))})`, 'W hidden');
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1220(paneS))})?.dataset.collapsed === undefined`, 'S whole once its split is gone');
  await s.waitFor(`!(localStorage.getItem('emerald.collapsedPanes') ?? '').includes(${JSON.stringify(paneS)})`, 'the prune took S out of storage');
  await s.evalJs(`document.querySelector(${JSON.stringify(sel1220(paneS) + ' .pane-close')}).click()`);
  await s.waitFor(`!document.querySelector(${JSON.stringify(sel1220(paneS))})`, 'S closed');
  await s.evalJs(`document.querySelector(${JSON.stringify(sel1220(paneQ) + ' .pane-close')}).click()`);
  await s.waitFor(`document.querySelectorAll('.layout-tab:not([hidden]) .pane').length === 1 && !!document.querySelector('.layout-tab:not([hidden]) .empty-pane')`, 'the tab back to one empty pane');
  await zreq(s, 'session.kill', { sessionId: w1220, remove: true });
  step('M9 fix 1220: a row split\'s pane collapses to its 28 px bar with its name and the waiting tint, the PTY at its size and focus moved to its neighbour, kept over a reload, expanded by its sidebar row at the old ratio; a column split\'s to its title, the last open side refused, the collapse gone with its split');
  step('M9 fix 1233: the collapse button, the collapsed bar and the menu\'s Collapse and Expand rows name Ctrl+Shift+X');
  step('M9 fix 1234: the collapse button\'s chevron points the way the pane\'s edge moves, away from the neighbour while open and toward it while collapsed, as the bar does');

  // M9 fix 1221: the prefix and X collapse the focused pane, the arrows and
  // Ctrl+Tab walk past a collapsed one, jump-to-waiting expands what it
  // reaches, and a zoom of a collapsed pane gives it back collapsed. On
  // the same tab, three shells in a row: A beside (B beside C).
  const sel1221 = (id) => `[data-pane-id=${JSON.stringify(id)}]`;
  const width1221 = (id) => s.evalJs(`document.querySelector(${JSON.stringify(sel1221(id))})?.getBoundingClientRect().width ?? null`);
  const collapsed1221 = (id) => s.evalJs(`document.querySelector(${JSON.stringify(sel1221(id))})?.dataset.collapsed ?? null`);
  const focused1221 = async () => (await getLayout(s)).focusedPaneId;
  const waitFocus1221 = async (id, what) => {
    for (let i = 0; i < 50 && (await focused1221()) !== id; i++) await sleep(100);
    expect((await focused1221()) === id, `fix 1221: ${what}, the focused pane is ${await focused1221()}`);
  };
  const clickHost1221 = async (id) => {
    const c = await centerOf(s, sel1221(id) + ' .term-host');
    await s.click(c.x, c.y);
    await waitFocus1221(id, `a click focuses ${id.slice(0, 8)}`);
  };
  const ratios1221 = async () => {
    const out = [];
    const walk = (n) => (n.kind === 'split' ? (out.push(n.ratio), walk(n.first), walk(n.second)) : null);
    walk((await getLayout(s)).root);
    return JSON.stringify(out);
  };
  const splitRight1221 = async (id, what) => {
    const before = leaves(await getLayout(s)).length;
    await s.evalJs(`document.querySelector(${JSON.stringify(sel1221(id) + ' .pane-split-right')}).click()`);
    for (let i = 0; i < 50 && leaves(await getLayout(s)).length === before; i++) await sleep(100);
    const now = await focused1221();
    expect(now !== id && leaves(await getLayout(s)).length === before + 1, `fix 1221: ${what}`);
    return now;
  };
  const prefixX1221 = async () => {
    await s.key('b', 'KeyB', 66, CTRL);
    await s.key('x', 'KeyX', 88);
  };
  const paneA = await focused1221();
  await startShellByKey(s);
  const paneB = await splitRight1221(paneA, 'B beside A');
  await startShellByKey(s);
  const paneC = await splitRight1221(paneB, 'C beside B');
  await startShellByKey(s);
  await sleep(300);
  const aW1221 = await width1221(paneA);
  const bW1221 = await width1221(paneB);
  const cW1221 = await width1221(paneC);
  const r1221 = await ratios1221();

  // (1) Ctrl+B X on B: B gives its share to C alone.
  await clickHost1221(paneB);
  await prefixX1221();
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1221(paneB))})?.dataset.collapsed === 'row'`, 'B collapsed by Ctrl+B X');
  await sleep(300);
  const cW2 = await width1221(paneC);
  const aW2 = await width1221(paneA);
  // C takes the inner split's box less the bar (the gutter's width goes with B's).
  const inner1221 = (await getLayout(s)).root.second.id;
  const innerW1221 = await s.evalJs(`document.querySelector(${JSON.stringify(`.split[data-split-id=${JSON.stringify(inner1221)}]`)}).getBoundingClientRect().width`);
  expect(cW2 > cW1221 + bW1221 - 28 - 2 && Math.abs(cW2 - (innerW1221 - 28)) <= 2 && Math.abs(aW2 - aW1221) <= 1, `fix 1221: C took B's width less the bar and A kept its own, A ${aW1221} then ${aW2}, B ${bW1221}, C ${cW1221} then ${cW2} of ${innerW1221}`);
  expect((await ratios1221()) === r1221, 'fix 1221: no split ratio changed');

  // (2) Alt+Right from A lands on C, and Ctrl+Tab from C on A; B stays a bar.
  await clickHost1221(paneA);
  await s.key('ArrowRight', 'ArrowRight', 39, ALT);
  await waitFocus1221(paneC, 'Alt+Right from A walks past the collapsed B');
  expect((await collapsed1221(paneB)) === 'row', 'fix 1221: B is still collapsed after Alt+Right');
  await s.key('Tab', 'Tab', 9, CTRL);
  await waitFocus1221(paneA, 'Ctrl+Tab from C walks past B to A');
  expect((await collapsed1221(paneB)) === 'row', 'fix 1221: B is still collapsed after Ctrl+Tab');

  // (3) Ctrl+B X on A collapses A (its sibling is a split); on C it expands B.
  await prefixX1221();
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1221(paneA))})?.dataset.collapsed === 'row'`, 'A collapsed by Ctrl+B X');
  await waitFocus1221(paneC, 'the collapse of A moves the focus to C');
  await prefixX1221();
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1221(paneB))})?.dataset.collapsed === undefined`, "B expanded by Ctrl+B X on its neighbour C");
  await waitFocus1221(paneB, 'the expand focuses B');
  await s.evalJs(`document.querySelector(${JSON.stringify(sel1221(paneA) + ' .pane-collapsed-bar')}).click()`);
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1221(paneA))})?.dataset.collapsed === undefined`, 'A expanded by its bar');
  // A and B go here rather than at the end: a Claude in a fourth pane of
  // the row is too narrow for the daemon to read its trust dialog.
  for (const id of [paneA, paneB]) {
    await s.evalJs(`document.querySelector(${JSON.stringify(sel1221(id) + ' .pane-close')}).click()`);
    await s.waitFor(`!document.querySelector(${JSON.stringify(sel1221(id))})`, `pane ${id.slice(0, 8)} closed`);
  }

  // (4) Jump to the waiting Claude Q, collapsed beside C: it expands.
  await clickHost1221(paneC);
  const paneQ1221 = await splitRight1221(paneC, 'an empty pane beside C');
  await startSessionByKey(s, { kind: 'claude', cwd: dir1131 });
  const q1221 = await waitNewSession1131(paneQ1221, null, 'Claude Q beside C');
  await s.waitFor(`document.querySelector(${JSON.stringify(row1131(q1221))})?.dataset.state === 'needs-input'`, 'Claude Q asking at its trust dialog', 20000);
  await clickHost1221(paneC);
  const qCollapse1221 = await centerOf(s, sel1221(paneQ1221) + ' .pane-collapse');
  await s.click(qCollapse1221.x, qCollapse1221.y);
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1221(paneQ1221))})?.dataset.collapsed === 'row'`, 'Q collapsed by its button');
  await waitFocus1221(paneC, "Q's collapse leaves C focused");
  // Its trust dialog arrived while the dialog's own presses made Q the pane
  // being answered (fix 701), so it was settled, never wanting. A fresh
  // question while collapsed and away is news: idle, then a permission ask.
  await post1131(q1221, 'SessionStart');
  await s.waitFor(`document.querySelector(${JSON.stringify(row1131(q1221))})?.dataset.state === 'idle'`, 'Claude Q idle', 8000);
  await post1131(q1221, 'PermissionRequest', { tool_name: 'Bash', tool_input: { command: 'echo collapse' } });
  await s.waitFor(`document.querySelector(${JSON.stringify(row1131(q1221))})?.dataset.state === 'needs-input' && document.querySelector(${JSON.stringify(row1131(q1221))})?.hasAttribute('data-attention')`, 'Claude Q asking again, its row wanting', 10000);
  expect((await collapsed1221(paneQ1221)) === 'row', 'fix 1221: a question while collapsed expands nothing (fix 1220)');
  const qTone1221 = await s.evalJs(`document.querySelector(${JSON.stringify(sel1221(paneQ1221) + ' .pane-collapsed-bar')})?.dataset.tone ?? null`);
  expect(qTone1221 === 'needs-input', `fix 1220: the asking session marks its bar, got ${qTone1221}`);
  const asking1221 = await s.evalJs(`[...document.querySelectorAll('.sidebar-row[data-attention]')].filter((r) => r.dataset.state === 'needs-input').map((r) => r.dataset.sessionId)`);
  expect(JSON.stringify(asking1221) === JSON.stringify([q1221]), `fix 1221: Q is the only session asking before the jump, got ${JSON.stringify(asking1221)}`);
  await s.key('A', 'KeyA', 65, CTRL | SHIFT);
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1221(paneQ1221))})?.dataset.collapsed === undefined`, 'Q expanded by the jump to the waiting session');
  await waitFocus1221(paneQ1221, 'the jump focuses Q');

  // (5) A Focus on the collapsed Q shows it alone and whole; Ctrl+Shift+Z gives it back collapsed.
  const qButton1221 = await centerOf(s, sel1221(paneQ1221) + ' .pane-collapse');
  await s.click(qButton1221.x, qButton1221.y);
  await s.waitFor(`document.querySelector(${JSON.stringify(sel1221(paneQ1221))})?.dataset.collapsed === 'row'`, 'Q collapsed again');
  await waitFocus1221(paneC, "Q's second collapse moves the focus to C");
  const qBar1221 = await centerOf(s, sel1221(paneQ1221) + ' .pane-collapsed-bar');
  await s.rightClick(qBar1221.x, qBar1221.y);
  await s.waitFor(`document.querySelector('.pane-menu')?.dataset.paneId === ${JSON.stringify(paneQ1221)}`, "the menu on Q's bar");
  await chooseMenu(s, 'Focus');
  await s.waitFor(`!!document.querySelector('.layout-tab:not([hidden]) .splitview.zoomed') && document.querySelector(${JSON.stringify(sel1221(paneQ1221))})?.dataset.collapsed === undefined`, 'Q zoomed and drawn whole');
  await waitFocus1221(paneQ1221, 'the Focus row focuses Q');
  await sleep(300);
  expect(await s.evalJs(`!!document.querySelector('.layout-tab:not([hidden]) .splitview.zoomed') && document.querySelector(${JSON.stringify(sel1221(paneQ1221))})?.dataset.collapsed === undefined`), 'fix 1221: Q stays zoomed and whole');
  expect((await s.evalJs(`localStorage.getItem('emerald.collapsedPanes') ?? ''`)).includes(paneQ1221), 'fix 1221: the zoom keeps Q in the collapsed set');
  await s.key('Z', 'KeyZ', 90, CTRL | SHIFT);
  await s.waitFor(`!document.querySelector('.layout-tab:not([hidden]) .splitview.zoomed') && document.querySelector(${JSON.stringify(sel1221(paneQ1221))})?.dataset.collapsed === 'row' && Math.abs((document.querySelector(${JSON.stringify(sel1221(paneQ1221))})?.getBoundingClientRect().width ?? 0) - 28) <= 1`, 'Q its 28 px bar again once the zoom is off');
  await waitFocus1221(paneC, 'the way back focuses C');

  // (6) Close Q and C (A and B went after the third read).
  for (const id of [paneQ1221, paneC]) {
    await s.evalJs(`document.querySelector(${JSON.stringify(sel1221(id) + ' .pane-close')}).click()`);
    if (id !== paneC) await s.waitFor(`!document.querySelector(${JSON.stringify(sel1221(id))})`, `pane ${id.slice(0, 8)} closed`);
  }
  await s.waitFor(`document.querySelectorAll('.layout-tab:not([hidden]) .pane').length === 1 && !!document.querySelector('.layout-tab:not([hidden]) .empty-pane')`, 'the tab back to one empty pane');
  step('M9 fix 1221: Ctrl+B X collapses a row-of-three middle pane into its tree sibling alone, Alt+Right and Ctrl+Tab walk past it, a second press on its neighbour expands it, Ctrl+Shift+A expands the asking Claude it jumps to, and a Focus on a collapsed pane shows it alone and gives it back collapsed');

  // M9 fix 1258: a muted session's crossed speaker on its pane's title,
  // after the name, gone with the name in a squeeze and on an unmute; the
  // row keeps its own and the layout tab draws none.
  await startShellByKey(s);
  const layout1258 = await getLayout(s);
  const pane1258 = layout1258.focusedPaneId;
  const shell1258 = leaves(layout1258).find((p) => p.id === pane1258)?.sessionId ?? null;
  expect(shell1258 !== null, 'fix 1258: the focused pane holds the new shell');
  const title1258 = `.pane[data-pane-id=${JSON.stringify(pane1258)}] .pane-title`;
  const row1258 = `.sidebar-row[data-session-id=${JSON.stringify(shell1258)}]`;
  const mutedTitle1258 = 'Muted: no pulse, chime, toast or taskbar flash for this session, a permission ask included; it still counts on the taskbar button. Unmute it from the row menu (emmer set --unmute)';
  await zreq(s, 'session.set', { sessionId: shell1258, muted: true });
  await s.waitFor(`document.querySelector(${JSON.stringify(title1258 + ' .pane-name + .pane-muted')})?.title === ${JSON.stringify(mutedTitle1258)}`, 'fix 1258: the muted mark after the name on the pane title', 5000);
  expect(await s.evalJs(`!!document.querySelector(${JSON.stringify(row1258 + ' .sidebar-row-muted')})`), 'fix 1258: the sidebar row keeps its own muted mark');
  expect(await s.evalJs(`!document.querySelector('.tab-strip .sidebar-row-muted')`), 'fix 1258: the layout tab draws no muted mark');
  // Level 6 set by hand and read back in one evaluation, so no render runs
  // between; then the level the hook had set put back.
  const squeezed1258 = await s.evalJs(
    `(() => { const t = document.querySelector(${JSON.stringify(title1258)}); const had = t.getAttribute('data-squeeze'); t.setAttribute('data-squeeze', '6'); const mark = getComputedStyle(t.querySelector('.pane-muted')).display; const name = getComputedStyle(t.querySelector('.pane-name')).display; if (had === null) t.removeAttribute('data-squeeze'); else t.setAttribute('data-squeeze', had); return { mark, name }; })()`,
  );
  expect(squeezed1258.mark === 'none' && squeezed1258.name === 'none', `fix 1258: at squeeze level 6 the mark goes with the name, got ${JSON.stringify(squeezed1258)}`);
  await zreq(s, 'session.set', { sessionId: shell1258, muted: false });
  await s.waitFor(`!!document.querySelector(${JSON.stringify(title1258 + ' .pane-name')}) && !document.querySelector(${JSON.stringify(title1258 + ' .pane-muted')})`, 'fix 1258: the pane mark gone on the unmute', 5000);
  step('M9 fix 1258: a muted shell shows the crossed speaker after its name on the pane title with the row\'s tooltip, hidden with the name at squeeze level 6, none on the layout tab, and gone on the unmute');
  step('PASS');
} catch (err) {
  console.error('[verify] FAIL', err);
  await s.screenshot('m9-menus-fail.png').catch(() => {});
  console.error(s.logs.join(''));
  console.error(s.consoleLog.slice(-15).join('\n'));
  process.exitCode = 1;
} finally {
  s.close();
  killTree(s.child);
  stopDaemon();
  setTimeout(() => process.exit(process.exitCode ?? 0), 500);
}
