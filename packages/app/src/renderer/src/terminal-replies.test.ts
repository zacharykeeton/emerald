import { test } from 'node:test';
import assert from 'node:assert/strict';
// A CommonJS bundle, so under ESM only the default import carries anything
// (as pty-session.ts takes it); hoisted to the root from the daemon's deps.
import xtermHeadless from '@xterm/headless';
import { holdReplies, type ReplyParser } from './terminal-replies.ts';

const { Terminal } = xtermHeadless;

type Id = { prefix?: string; intermediates?: string; final: string };

// Records every registration so the test can call each handler itself.
function recorder() {
  const csi: Array<{ id: Id; cb: (params: (number | number[])[]) => boolean | Promise<boolean> }> = [];
  const dcs: Array<{ id: Id; cb: (data: string, params: (number | number[])[]) => boolean | Promise<boolean> }> = [];
  const osc: Array<{ ident: number; cb: (data: string) => boolean | Promise<boolean> }> = [];
  const none = { dispose() {} };
  const parser: ReplyParser = {
    registerCsiHandler(id, cb) { csi.push({ id, cb }); return none; },
    registerDcsHandler(id, cb) { dcs.push({ id, cb }); return none; },
    registerOscHandler(ident, cb) { osc.push({ ident, cb }); return none; },
  };
  return { parser, csi, dcs, osc };
}

const key = (id: Id) => `${id.prefix ?? ''}${id.intermediates ?? ''}${id.final}`;

test('holdReplies registers every query xterm answers and holds each unless this terminal answers now (M9 fix 1245)', () => {
  for (const answering of [false, true]) {
    const r = recorder();
    holdReplies({ parser: r.parser }, () => answering);
    assert.deepEqual(r.csi.map((h) => key(h.id)).sort(), ['$p', '=c', '>c', '?$p', '?n', 'c', 'n'].sort());
    assert.deepEqual(r.dcs.map((h) => key(h.id)), ['$q']);
    assert.deepEqual(r.osc.map((h) => h.ident), [4, 10, 11, 12]);
    for (const h of r.csi) assert.equal(h.cb([]), !answering, `CSI ${key(h.id)}`);
    for (const h of r.dcs) assert.equal(h.cb('', []), !answering, `DCS ${key(h.id)}`);
    const osc11 = r.osc.find((h) => h.ident === 11)!;
    assert.equal(osc11.cb('rgb:0000/0000/0000'), false, 'a colour that is set goes through');
    assert.equal(osc11.cb('?'), !answering, 'a colour query is held unless answering');
  }
});

async function replies(answering: boolean, input: string): Promise<string[]> {
  const term = new Terminal({ cols: 40, rows: 6, allowProposedApi: true });
  holdReplies(term as unknown as { parser: ReplyParser }, () => answering);
  const out: string[] = [];
  term.onData((d) => out.push(d));
  await new Promise<void>((resolve) => term.write(input, resolve));
  term.dispose();
  return out;
}

test('a real headless terminal answers DA1, the cursor and DA2 only while it is the one to answer (M9 fix 1245)', async () => {
  assert.deepEqual(await replies(false, '\x1b[c\x1b[6n\x1b[>c'), []);
  const live = await replies(true, '\x1b[c\x1b[6n\x1b[>c');
  assert.equal(live[0], '\x1b[?1;2c');
  assert.ok(live.length >= 2, `the cursor and DA2 answered too: ${JSON.stringify(live)}`);
});
