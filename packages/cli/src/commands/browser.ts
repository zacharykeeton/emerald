import fs from 'node:fs';
import path from 'node:path';
import { BROWSER_ELEMENT_REF, BROWSER_FILTER_CHARS, BROWSER_FILTER_REF, BROWSER_PROFILE, BROWSER_ASK_WAIT_S, BROWSER_TIMEOUT_MAX_MS, BROWSER_TIMEOUT_MS, askWaitOf, browserUrl, closePane, dragOffset, pagePoint, currentTab, findPane, focusPane, paneShowingIn, replaceTab, setPaneView, splitPane, VIEWPORT_MAX, VIEWPORT_MIN, viewportFits, viewportOf, withViewport } from '@emerald/shared';
import type { BrowserAnswer, BrowserFilter, BrowserPaneView, BrowserVerb } from '@emerald/shared';
import { integerOption, parse, positionals, readText } from '../args.ts';
import { browserTarget } from '../browser-target.ts';
import { CliError, EXIT, NO_WINDOW, usageError } from '../cli-error.ts';
import { printJson, println } from '../command.ts';
import type { Command } from '../command.ts';
import { connectHello } from '../connect.ts';
import { shortId } from '../resolve.ts';

// emmer browser (M9 fix 672): a Claude session drives the page in a
// browser pane while the person watches. Every verb but open and close
// goes to the daemon as browser.run, which relays it to the window's main
// process; the main process runs it on the page through the debugger and
// answers with one line of text. open and close edit the layout
// themselves, as emmer focus does, so they need no window. No recipe ships with it: the verbs and
// this usage are the whole of it.
const options = {
  pane: { type: 'string' },
  timeout: { type: 'string' },
  json: { type: 'boolean', default: false },
  profile: { type: 'string' },
  stdin: { type: 'boolean', default: false },
  file: { type: 'string' },
  clear: { type: 'boolean', default: false },
  name: { type: 'string' },
  within: { type: 'string' },
  selector: { type: 'string' },
  wait: { type: 'string' },
  'no-ask': { type: 'boolean', default: false },
} as const;

// The first daemon that relays browser.run (M9 fix 672).
const BROWSER_LEVEL = 63;
// The first daemon and window that take drag and a snapshot's filter (M9 fixes 874 and 875).
const BROWSER_DRAG_LEVEL = 72;
// The first daemon and window that take drag from a point x,y (M9 fix 915).
const BROWSER_POINT_LEVEL = 74;
// The first daemon and window that take click and hover at a point x,y (M9 fix 935).
const BROWSER_CLICK_POINT_LEVEL = 75;
// The first daemon that keeps a browser view's openedBy, and so takes close (M9 fix 969).
const BROWSER_CLOSE_LEVEL = 76;
// The first daemon and window that take upload --selector (M9 fix 970).
const BROWSER_UPLOAD_SELECTOR_LEVEL = 76;
// The first daemon that keeps a browser view's viewport (M9 fix 1206).
const BROWSER_VIEWPORT_LEVEL = 86;
// The first daemon and window that answer ask (M9 fix 1235).
const BROWSER_ASK_LEVEL = 87;
// M9 fix 1236: the verbs that drive the page, each of which asks the person
// by itself on a paused page; events, resume and ask itself do not.
const DRIVING: readonly BrowserVerb[] = ['snapshot', 'click', 'hover', 'drag', 'fill', 'key', 'eval', 'screenshot', 'wait', 'navigate', 'upload'];

const USAGE = [
  'emmer browser <verb> [<args>] [--pane <id>] [--json]',
  '  open <url> [--profile <name>]  a browser pane on the page, beside the pane of the session this runs in; --profile gives it cookies and storage of its own',
  '  close                         the browser pane this session opened, closed; one the person or another session opened is refused',
  "  snapshot [--name <text>] [--within <ref>]  the page's controls, each with a ref (@e1), its role, name, value and state, and its regions (@r1); --name keeps the rows whose name or value holds the text, --within the rows inside a region or a control",
  "  click <ref>|<x>,<y>           a click at the control's centre or at x,y in the page's CSS pixels",
  "  hover <ref>|<x>,<y>           the pointer moved over the control or to x,y in the page's CSS pixels",
  "  drag <ref>|<x>,<y> <ref>|<dx>,<dy>  a press on the control or at x,y in the page's CSS pixels, a move in steps and a release on the second control, or dx,dy CSS pixels from the start (a negative dx after --)",
  '  fill <ref> <text>|--stdin|--file <path>|--clear  the text typed into a field, in place of what it held; --clear empties it; a select takes the option by its value or text',
  '  key <key>                     one key: Enter, Escape, Tab, an arrow, a letter, with Ctrl+, Shift+ or Alt+ before it',
  '  eval <js>|--stdin|--file <path>  an expression run in the page; prints its value as JSON',
  "  screenshot                    a PNG of the page under the emerald home; prints its path, the page's size in CSS pixels and the device pixels in one CSS pixel",
  "  viewport <w>x<h>|<w>|fit      the page held at that size in CSS pixels inside its pane, whatever the pane's size; a width alone takes the pane's height, fit gives the page the pane again",
  '  wait <text|ref> [--timeout <s>]  until the text is on the page, in a field\'s value or an aria-label, or the control is on screen (10 s by default)',
  '  navigate <url> [--timeout <s>]   the page loaded at that URL (http://, https:// or host:port)',
  '  upload <ref>|--selector <css> <path>  a file set on a file input; --selector names the input by CSS, for a hidden one the snapshot does not list',
  '  events                        what happened since the last read: a window the page tried to open, a download, a console error',
  "  resume                        drive the pane again after the person's click or key paused it",
  '  ask [--wait <s>]              the person asked on the pane for a page their click or key paused; Yes, or no answer in the wait, hands it back',
  "the target is the one browser pane on the layout tab holding this session's pane (else the tab in front); --pane <id> names one when there are several",
  "a click or a key of the person's in a driven page pauses it; the next verb but events and resume asks the person on the pane, and Yes or no answer in the wait (15 s by default, set on the app menu) hands it back; exit 77 is their No",
  '--no-ask stops at a paused page with exit 77 at once; --wait <s> sets the wait for this call, 1 to 60 seconds',
  'a newline, a % or a double quote in <text> or <js> does not survive emmer.cmd or Windows PowerShell 5.1 on the command line; --stdin or --file <path> reads it verbatim',
].join('\n');

// Each verb's positionals, under names that make its own messages.
const ARGS: Record<BrowserVerb | 'open' | 'close' | 'viewport', string[]> = {
  open: ['url'],
  close: [],
  viewport: ['size'],
  snapshot: [],
  click: ['ref'],
  hover: ['ref'],
  drag: ['ref', 'target'],
  fill: ['ref', 'text'],
  key: ['key'],
  eval: ['js'],
  screenshot: [],
  wait: ['text'],
  navigate: ['url'],
  upload: ['ref', 'path'],
  events: [],
  resume: [],
  ask: [],
};

function badUrl(url: string): CliError {
  return usageError(`${url} is not a URL the browser pane opens: http://, https:// or host:port`);
}

export async function runBrowser(argv: string[]): Promise<number> {
  if (argv[0] === '--help' || argv[0] === '-h' || argv[0] === 'help') {
    println(USAGE);
    return EXIT.ok;
  }
  const parsed = parse(argv, options);
  // Anything after a bare -- is a positional too, so eval -- -1 works.
  const words = [...parsed.positionals, ...parsed.rest];
  const verb = words[0];
  if (verb === undefined) throw usageError('missing verb');
  if (!Object.hasOwn(ARGS, verb)) throw usageError(`unknown verb ${JSON.stringify(verb)}; emmer help browser lists them`);
  const v = parsed.values;
  // M9 fix 854: fill's text or eval's expression read verbatim from stdin
  // or a file, or --clear for an empty fill; the verb's last positional is
  // then not on the line.
  const textVerb = verb === 'fill' || verb === 'eval';
  if (v.stdin && !textVerb) throw usageError('--stdin is for fill and eval');
  if (v.file !== undefined && !textVerb) throw usageError('--file is for fill and eval');
  if (v.clear && verb !== 'fill') throw usageError('--clear is for fill');
  if (v.clear && v.stdin) throw usageError('--clear and --stdin together');
  if (v.clear && v.file !== undefined) throw usageError('--clear and --file together');
  // M9 fix 970: a hidden file input named by CSS, sent in the ref's place.
  const selector = v.selector;
  if (selector !== undefined) {
    if (verb !== 'upload') throw usageError('--selector is for upload');
    if (selector === '') throw usageError('--selector takes a CSS selector, such as #file or input[type=file]');
    if (BROWSER_ELEMENT_REF.test(selector)) throw usageError('--selector takes a CSS selector, not a ref; upload @e3 <path> takes the ref');
  }
  const fromText = v.stdin || v.file !== undefined || v.clear;
  const all = ARGS[verb as keyof typeof ARGS];
  const names = fromText ? all.slice(0, -1) : selector !== undefined ? all.slice(1) : all;
  const got = positionals({ positionals: words.slice(1) }, names);
  const args = names.map((n) => (got as Record<string, string>)[n]!);
  if (selector !== undefined) args.unshift(selector);
  else if (verb === 'upload' && !BROWSER_ELEMENT_REF.test(args[0]!)) {
    throw usageError(`upload takes a ref such as @e7, or --selector <css> for a file input the snapshot does not list; got ${JSON.stringify(args[0])}`);
  }
  if (fromText) {
    const text = v.clear ? '' : ((await readText({ stdin: v.stdin, file: v.file }, { stdin: '--stdin', file: '--file' }, verb === 'eval')) ?? '');
    if (verb === 'eval' && text === '') throw usageError(`the expression from ${v.stdin ? '--stdin' : '--file'} is empty`);
    args.push(text);
  }
  let timeoutMs = BROWSER_TIMEOUT_MS;
  if (v.timeout !== undefined) {
    if (verb !== 'wait' && verb !== 'navigate') throw usageError('--timeout is for wait and navigate');
    const s = integerOption(v.timeout, 'timeout', 0);
    if (s < 1 || s > 120) throw usageError('--timeout takes 1 to 120 seconds');
    timeoutMs = s * 1000;
  }
  // M9 fix 1235: the ask's wait for this call, 1 to 60 seconds; fix 1236
  // takes it on every driving verb too, and --no-ask stops at a paused page.
  const driving = (DRIVING as readonly string[]).includes(verb);
  let waitS: number | null = null;
  if (v.wait !== undefined) {
    waitS = askWaitOf(v.wait);
    if (waitS === null) throw usageError('--wait takes 1 to 60 seconds');
    if (verb !== 'ask' && !driving) throw usageError('--wait is for ask and the verbs that drive the page');
  }
  if (v['no-ask'] && !driving) throw usageError('--no-ask is for snapshot, click, hover, drag, fill, key, eval, screenshot, wait, navigate and upload');
  if (v['no-ask'] && v.wait !== undefined) throw usageError('--no-ask and --wait together');
  // The ask's own budget outlasts the window's ceiling on it, whatever the wait.
  if (verb === 'ask') timeoutMs = BROWSER_TIMEOUT_MAX_MS;
  const askArgs = waitS === null ? [] : [String(waitS)];
  if (verb === 'ask') args.push(...askArgs);
  if (verb === 'navigate' || verb === 'open') {
    const url = browserUrl(args[0]!);
    if (url === null) throw badUrl(args[0]!);
    args[0] = url;
  }
  // M9 fix 673: a profile of its own for a new pane's page.
  const profile = v.profile;
  if (profile !== undefined) {
    if (verb !== 'open') throw usageError('--profile is for open');
    if (!BROWSER_PROFILE.test(profile)) throw usageError('--profile takes lowercase letters, digits and hyphens, up to 32, such as b or viewer');
  }
  // The file is checked here, before the pipe, and sent whole.
  if (verb === 'upload') {
    const file = path.resolve(args[1]!);
    if (!isFile(file)) throw new CliError(`no file ${file}`);
    args[1] = file;
  }
  if (verb === 'drag' && !/^@?e\d+$/.test(args[0]!) && pagePoint(args[0]!) === null) {
    throw usageError(`drag starts at a ref or at x,y in the page's CSS pixels, such as @e7 or 120,300; got ${JSON.stringify(args[0])}`);
  }
  if (verb === 'drag' && !/^@?e\d+$/.test(args[1]!) && dragOffset(args[1]!) === null) {
    throw usageError(`drag goes to a ref or to dx,dy in CSS pixels, such as @e7 or 0,-40; got ${JSON.stringify(args[1])}`);
  }
  if ((verb === 'click' || verb === 'hover') && !/^@?e\d+$/.test(args[0]!) && pagePoint(args[0]!) === null) {
    throw usageError(`${verb} takes a ref or x,y in the page's CSS pixels, such as @e7 or 120,300; got ${JSON.stringify(args[0])}`);
  }
  // M9 fix 1208: the held size, read before the pipe.
  const size = verb === 'viewport' ? viewportOf(args[0]!) : null;
  if (verb === 'viewport') {
    if (size === null) throw usageError(`viewport takes <w>x<h>, <w> or fit, such as 390x844 or 390; got ${JSON.stringify(args[0])}`);
    if (size !== 'fit' && !viewportFits(size)) throw usageError(`viewport takes a width and a height of ${VIEWPORT_MIN} to ${VIEWPORT_MAX} CSS pixels; got ${JSON.stringify(args[0])}`);
  }
  // M9 fix 875: a snapshot's printed rows kept to a name or a region.
  if (v.name !== undefined && verb !== 'snapshot') throw usageError('--name is for snapshot');
  if (v.within !== undefined && verb !== 'snapshot') throw usageError('--within is for snapshot');
  if (v.name !== undefined && (v.name.length < 1 || v.name.length > BROWSER_FILTER_CHARS)) throw usageError(`--name takes 1 to ${BROWSER_FILTER_CHARS} characters`);
  if (v.within !== undefined && !BROWSER_FILTER_REF.test(v.within)) throw usageError('--within takes a ref such as @r1 or @e3');
  const filter: BrowserFilter = { ...(v.name === undefined ? {} : { name: v.name }), ...(v.within === undefined ? {} : { within: v.within }) };
  const filtered = v.name !== undefined || v.within !== undefined;
  const fromPoint = (verb === 'drag' || verb === 'click' || verb === 'hover') && pagePoint(args[0]!) !== null;
  const closing = verb === 'close';
  const needs = verb === 'ask' ? BROWSER_ASK_LEVEL : verb === 'viewport' ? BROWSER_VIEWPORT_LEVEL : closing ? BROWSER_CLOSE_LEVEL : selector !== undefined ? BROWSER_UPLOAD_SELECTOR_LEVEL : fromPoint ? (verb === 'drag' ? BROWSER_POINT_LEVEL : BROWSER_CLICK_POINT_LEVEL) : verb === 'drag' || filtered ? BROWSER_DRAG_LEVEL : BROWSER_LEVEL;
  const what = verb === 'ask' ? 'emmer browser ask' : verb === 'viewport' ? 'emmer browser viewport' : closing ? 'emmer browser close' : selector !== undefined ? 'emmer browser upload --selector' : fromPoint ? `emmer browser ${verb} from a point` : verb === 'drag' ? 'emmer browser drag' : filtered ? 'emmer browser snapshot --name and --within' : 'emmer browser';
  const own = process.env['EMERALD_SESSION_ID'];
  // M9 fix 969: close puts away only a pane this session opened, so a
  // caller outside emerald has none.
  if (closing && (own === undefined || own === '')) throw new CliError('close is for the session that opened the pane');
  const { client, hello } = await connectHello();
  try {
    const level = hello.featureLevel ?? 1;
    if (level < needs) throw new CliError(`emmerd ${hello.daemonVersion} is older than ${what} (level ${level}, needs ${needs}); restart it from the app's banner`);
    const { layout } = await client.request('layout.get', {});
    if (verb === 'open') {
      // Beside the caller's own pane, else the focused pane of the tab in
      // front; the focus is put back so the person's keyboard stays put.
      const showing = own === undefined || own === '' ? null : paneShowingIn(layout, own);
      const tab = showing?.tab ?? currentTab(layout);
      const beside = showing?.pane ?? findPane(tab, tab.focusedPaneId);
      if (beside === null) throw new CliError(`no pane to open beside on tab ${tab.name}`);
      const split = splitPane(tab, beside.id, 'row');
      const newId = split.focusedPaneId;
      // M9 fix 969: the opener kept on the view, by which close knows the pane is this session's.
      const placed = focusPane(setPaneView(split, newId, { kind: 'browser', url: args[0]!, ...(profile === undefined ? {} : { profile }), ...(own === undefined || own === '' ? {} : { openedBy: own }) }), tab.focusedPaneId);
      // The revision read travels with the edit; a stale one is the
      // daemon's refusal, printed as any wire error is.
      await client.request('layout.set', { layout: replaceTab(layout, placed) });
      if (v.json) printJson({ pane: newId, tab: tab.name, url: args[0], ...(profile === undefined ? {} : { profile }) });
      else println(`opened ${args[0]} in pane ${shortId(newId)} on tab ${tab.name}${profile === undefined ? '' : ` under profile ${profile}`}`);
      return EXIT.ok;
    }
    const { tab, pane } = browserTarget(layout, own, v.pane);
    // M9 fix 1208: the held size written to the record, as close edits the
    // layout itself; the window places the page on the layout push, so this
    // needs no window and the page takes the size when one opens.
    if (verb === 'viewport') {
      const next = size === 'fit' || size === null ? undefined : size;
      await client.request('layout.set', { layout: replaceTab(layout, setPaneView(tab, pane.id, withViewport(pane.view as BrowserPaneView, next))) });
      const where = `the page in pane ${shortId(pane.id)} on tab ${tab.name}`;
      if (v.json) printJson({ pane: pane.id, tab: tab.name, viewport: next ?? null });
      else if (next === undefined) println(`${where} fits the pane again`);
      else if (next.height === undefined) println(`${where} is held at ${next.width} wide, its height the pane's`);
      else println(`${where} is held at ${next.width}x${next.height}`);
      return EXIT.ok;
    }
    if (closing) {
      if (pane.view?.kind !== 'browser' || pane.view.openedBy !== own) throw new CliError(`pane ${shortId(pane.id)} was not opened by this session; the person closes it`);
      // The revision read travels with the edit, as open's does.
      await client.request('layout.set', { layout: replaceTab(layout, closePane(tab, pane.id)) });
      if (v.json) printJson({ pane: pane.id, tab: tab.name });
      else println(`closed pane ${shortId(pane.id)} on tab ${tab.name}`);
      return EXIT.ok;
    }
    let by = 'emmer';
    if (own !== undefined && own !== '') {
      const { sessions } = await client.request('session.list', {});
      by = sessions.find((s) => s.id === own)?.name ?? 'emmer';
    }
    // One browser.run; 'older' is a window that does not drive this verb.
    const sendRun = async (runVerb: BrowserVerb, runArgs: string[], budget: number, withFilter: boolean): Promise<BrowserAnswer | 'older'> => {
      const res = await client.request('browser.run', { paneId: pane.id, verb: runVerb, args: runArgs, by, timeoutMs: budget, ...(withFilter ? { filter } : {}) });
      if (res.apps === 0) throw new CliError(NO_WINDOW, EXIT.noWindow);
      if (res.drivers === 0) return 'older';
      // M9 fix 1184: every window the run went to closed before any answered.
      if (res.closed === true) throw new CliError('sent to the window; the window closed before it answered', EXIT.noAnswer);
      if (res.answered === false || res.answer === undefined) {
        throw new CliError(`sent to the window; it did not answer within ${Math.round((budget + 5000) / 1000)} s`, EXIT.noAnswer);
      }
      return res.answer;
    };
    const older = () => new CliError(`the window is older than ${what} (it needs level ${needs}); quit Emerald and open it again`);
    const first = await sendRun(verb as BrowserVerb, args, timeoutMs, filtered);
    if (first === 'older') throw older();
    let answer: BrowserAnswer = first;
    // M9 fix 1236: a driving verb on a page the person paused asks them on
    // the pane, once per call, and runs again on their Yes or their silence.
    // A daemon older than the ask is never sent one; a window older than it
    // keeps the paused answer.
    if (!answer.ok && answer.reason === 'paused' && driving && !v['no-ask'] && level >= BROWSER_ASK_LEVEL) {
      const fromWindow = (answer.data as { wait?: unknown } | undefined)?.wait;
      const n = waitS ?? (typeof fromWindow === 'number' && Number.isInteger(fromWindow) ? fromWindow : BROWSER_ASK_WAIT_S);
      process.stderr.write(`emmer: asked the person on pane ${shortId(pane.id)}; Yes, or no answer in ${n} s, hands it back\n`);
      const asked = await sendRun('ask', askArgs, BROWSER_TIMEOUT_MAX_MS, false);
      if (asked !== 'older') {
        if (asked.ok) {
          const again = await sendRun(verb as BrowserVerb, args, timeoutMs, filtered);
          if (again === 'older') throw older();
          answer = again;
        } else answer = asked;
      }
    }
    const code = answer.ok ? EXIT.ok : answerCode(answer);
    if (v.json) {
      printJson({ pane: pane.id, tab: tab.name, verb, ...answer });
      return code;
    }
    if (!answer.ok) throw new CliError(answer.text, code);
    println(answer.text);
    return EXIT.ok;
  } finally {
    client.close();
  }
}

function answerCode(answer: BrowserAnswer): number {
  return answer.reason === 'timeout' ? EXIT.timeout : answer.reason === 'paused' ? EXIT.paused : EXIT.failure;
}

function isFile(file: string): boolean {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

const command: Command = {
  name: 'browser',
  summary: 'drive the page in a browser pane: a snapshot of its controls, a click, a fill, a key, a screenshot (emmer help browser lists the verbs)',
  usage: USAGE,
  run: (argv) => runBrowser(argv),
};

export default command;
