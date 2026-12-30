import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ATTENTION_STATES, RECENT_INPUT_MS, acknowledge, adoptAttention, answeringSession, attentionCount, attentionState, canMarkUnread, chiming, emptyAttention, hushAll, isAttentionSound, isRecentInput, markUnread, nextSound, observe, parseSharedAttention, setHushed, shareAttention, taskbarCounts, waitOverlay, waitingOrder } from './attention-model.ts';
import type { AttentionModel } from './attention-model.ts';
import type { SessionState } from '@emerald/shared';

const at = (pairs: Record<string, SessionState>) => Object.entries(pairs).map(([id, state]) => ({ id, state }));
const ids = (m: AttentionModel) => [...m.wanting].sort();

test('a change into needs-input, done or errored is an arrival; the first sighting is not', () => {
  let { model, arrived } = observe(emptyAttention(), at({ a: 'done', b: 'idle', c: 'working' }));
  assert.deepEqual(arrived, []);
  assert.deepEqual(ids(model), []);
  ({ model, arrived } = observe(model, at({ a: 'done', b: 'needs-input', c: 'errored' })));
  assert.deepEqual(arrived, ['b', 'c']);
  assert.deepEqual(ids(model), ['b', 'c']);
  ({ model, arrived } = observe(model, at({ a: 'working', b: 'needs-input', c: 'errored' })));
  assert.deepEqual(arrived, []);
  ({ model, arrived } = observe(model, at({ a: 'done', b: 'needs-input', c: 'errored' })));
  assert.deepEqual(arrived, ['a']);
  assert.deepEqual(ids(model), ['a', 'b', 'c']);
});

test('leaving the three states drops the session; so does leaving the list', () => {
  let { model } = observe(emptyAttention(), at({ a: 'working', b: 'working' }));
  ({ model } = observe(model, at({ a: 'done', b: 'needs-input' })));
  assert.deepEqual(ids(model), ['a', 'b']);
  ({ model } = observe(model, at({ a: 'idle', b: 'needs-input' })));
  assert.deepEqual(ids(model), ['b']);
  ({ model } = observe(model, at({})));
  assert.deepEqual(ids(model), []);
  assert.equal(model.seen.size, 0);
});

// M9 fix 41: a session still pulsing for done that then asks a question
// arrives again, so the chime plays for the question; the set holds it
// once either way.
test('a session that moves between the three states arrives again and stays in the set once', () => {
  let { model, arrived } = observe(emptyAttention(), at({ a: 'working' }));
  ({ model, arrived } = observe(model, at({ a: 'done' })));
  assert.deepEqual(arrived, ['a']);
  ({ model, arrived } = observe(model, at({ a: 'needs-input' })));
  assert.deepEqual(arrived, ['a']);
  assert.deepEqual(ids(model), ['a']);
  ({ model, arrived } = observe(model, at({ a: 'errored' })));
  assert.deepEqual(arrived, ['a']);
  assert.deepEqual(ids(model), ['a']);
});

test('the same needs-input seen twice is one arrival', () => {
  let { model, arrived } = observe(emptyAttention(), at({ a: 'working' }));
  ({ model, arrived } = observe(model, at({ a: 'needs-input' })));
  assert.deepEqual(arrived, ['a']);
  const before = model;
  ({ model, arrived } = observe(model, at({ a: 'needs-input' })));
  assert.deepEqual(arrived, []);
  assert.equal(model, before);
});

test('acknowledge drops the one session and keeps what was seen, so nothing re-arrives', () => {
  let { model, arrived } = observe(emptyAttention(), at({ a: 'working' }));
  ({ model } = observe(model, at({ a: 'done' })));
  const acked = acknowledge(model, 'a');
  assert.deepEqual(ids(acked), []);
  assert.equal(acked.seen.get('a'), 'done');
  ({ model, arrived } = observe(acked, at({ a: 'done' })));
  assert.equal(model, acked);
  assert.deepEqual(arrived, []);
  ({ model, arrived } = observe(model, at({ a: 'working' })));
  ({ model, arrived } = observe(model, at({ a: 'done' })));
  assert.deepEqual(arrived, ['a']);
  assert.equal(acknowledge(emptyAttention(), 'a').wanting.size, 0);
  assert.equal(acknowledge(acked, 'a'), acked, 'acking a session that is not wanting changes nothing');
});

// M9 fix 189: the acknowledge is per session, and hushes the rest.
test('acknowledging one session leaves the others pulsing with their chimes hushed', () => {
  let { model } = observe(emptyAttention(), at({ a: 'working', b: 'working', c: 'working' }));
  ({ model } = observe(model, at({ a: 'done', b: 'needs-input', c: 'done' })));
  assert.deepEqual(ids(model), ['a', 'b', 'c']);
  assert.equal(chiming(model), true);
  const acked = acknowledge(model, 'a');
  assert.deepEqual(ids(acked), ['b', 'c']);
  assert.deepEqual([...acked.hushed].sort(), ['b', 'c']);
  assert.equal(chiming(acked), false, 'hushed all round: no repeat');
  // A fresh arrival is never hushed, so the repeat runs for it.
  let next = observe(acked, at({ a: 'working', b: 'needs-input', c: 'done' }));
  next = observe(next.model, at({ a: 'done', b: 'needs-input', c: 'done' }));
  assert.deepEqual(next.arrived, ['a']);
  assert.deepEqual([...next.model.hushed].sort(), ['b', 'c']);
  assert.equal(chiming(next.model), true);
  // A change of state on a hushed session is news: its hush is over.
  const changed = observe(next.model, at({ a: 'done', b: 'done', c: 'done' })).model;
  assert.deepEqual([...changed.hushed], ['c']);
  // A hushed session that leaves the set leaves the hushed set with it.
  const left = observe(changed, at({ a: 'done', b: 'done', c: 'idle' })).model;
  assert.deepEqual(ids(left), ['a', 'b']);
  assert.deepEqual([...left.hushed], []);
  // And one gone from the list.
  const gone = observe(acknowledge(left, 'a'), at({ a: 'done' })).model;
  assert.deepEqual(ids(gone), []);
  assert.deepEqual([...gone.hushed], []);
});

test('hushAll stops every chime and no pulse; setHushed does one; a new arrival unhushes itself', () => {
  let { model } = observe(emptyAttention(), at({ a: 'working', b: 'working' }));
  ({ model } = observe(model, at({ a: 'done', b: 'done' })));
  const hushed = hushAll(model);
  assert.deepEqual(ids(hushed), ['a', 'b']);
  assert.equal(chiming(hushed), false);
  assert.equal(hushAll(hushed), hushed, 'nothing to hush twice');
  const one = setHushed(model, 'a', true);
  assert.deepEqual([...one.hushed], ['a']);
  assert.equal(chiming(one), true, 'b still chimes');
  assert.equal(setHushed(one, 'a', true), one);
  assert.equal(setHushed(one, 'zz', true), one, 'only a wanting session can be hushed');
  assert.deepEqual([...setHushed(one, 'a', false).hushed], []);
  // Mark unread on a hushed session clears its hush.
  assert.deepEqual([...markUnread(one, 'a').hushed], []);
  assert.deepEqual(ids(markUnread(one, 'a')), ['a', 'b']);
});

test('observe returns the same model when nothing changed', () => {
  const { model } = observe(emptyAttention(), at({ a: 'idle' }));
  const again = observe(model, at({ a: 'idle' }));
  assert.equal(again.model, model);
  assert.deepEqual(again.arrived, []);
});

test('mark unread puts a session back without an arrival, and it stays until its state changes', () => {
  let { model, arrived } = observe(emptyAttention(), at({ a: 'working', b: 'idle' }));
  ({ model } = observe(model, at({ a: 'done', b: 'idle' })));
  const acked = acknowledge(model, 'a');
  const marked = markUnread(acked, 'a');
  assert.deepEqual(ids(marked), ['a']);
  assert.equal(markUnread(marked, 'a'), marked);
  // The next push with the same states is not an arrival and keeps the mark.
  ({ model, arrived } = observe(marked, at({ a: 'done', b: 'idle' })));
  assert.deepEqual(arrived, []);
  assert.deepEqual(ids(model), ['a']);
  // An idle session marked unread stays through pushes and goes when its state changes.
  ({ model } = observe(markUnread(model, 'b'), at({ a: 'done', b: 'idle' })));
  assert.deepEqual(ids(model), ['a', 'b']);
  ({ model } = observe(model, at({ a: 'done', b: 'working' })));
  assert.deepEqual(ids(model), ['a']);
  assert.equal(canMarkUnread('done'), true);
  assert.equal(canMarkUnread('idle'), true);
  assert.equal(canMarkUnread('exited'), true);
  assert.equal(canMarkUnread('working'), false);
  assert.equal(canMarkUnread('starting'), false);
});

test('the sound setting cycles repeat, once, off and is validated', () => {
  assert.equal(nextSound('repeat'), 'once');
  assert.equal(nextSound('once'), 'off');
  assert.equal(nextSound('off'), 'repeat');
  assert.equal(isAttentionSound('once'), true);
  assert.equal(isAttentionSound('loud'), false);
  assert.equal(isAttentionSound(3), false);
});

test('recent input: within ten seconds of the last key or click, and never with none', () => {
  assert.equal(isRecentInput(null, 50_000), false);
  assert.equal(isRecentInput(40_000, 50_000), true);
  assert.equal(isRecentInput(50_000 - RECENT_INPUT_MS, 50_000), true);
  assert.equal(isRecentInput(50_000 - RECENT_INPUT_MS - 1, 50_000), false);
});

// M9 fix 201: the order the jump key walks and the picker opens in.
test('waitingOrder puts questions before replies before errors, the longest wait first, and only the wanting', () => {
  const sessions = [
    { id: 'reply-new', state: 'done' as SessionState, stateSince: 500 },
    { id: 'error', state: 'errored' as SessionState, stateSince: 100 },
    { id: 'question-new', state: 'needs-input' as SessionState, stateSince: 400 },
    { id: 'question-old', state: 'needs-input' as SessionState, stateSince: 200 },
    { id: 'reply-old', state: 'done' as SessionState, stateSince: 300 },
    { id: 'seen', state: 'needs-input' as SessionState, stateSince: 50 },
    { id: 'busy', state: 'working' as SessionState, stateSince: 10 },
  ];
  const wanting = new Set(['reply-new', 'error', 'question-new', 'question-old', 'reply-old', 'busy']);
  assert.deepEqual(
    waitingOrder(sessions, wanting).map((s) => s.id),
    ['question-old', 'question-new', 'reply-old', 'reply-new', 'error'],
  );
  assert.deepEqual(waitingOrder(sessions, new Set()), []);
});

// M9 fix 232: a stall is the fourth arrival. The daemon's stale flag on a
// working session reads as the quiet state here, pulsing and chiming
// like a question; the next hook clears the flag and the pulse with it.
test('a working session going stale arrives as quiet, is hushable, and the hook that clears the flag drops it', () => {
  const stale = (id: string, stale: boolean) => ({ id, state: 'working' as SessionState, stale });
  let { model, arrived } = observe(emptyAttention(), [stale('a', true), stale('b', false)]);
  assert.deepEqual(arrived, [], 'the first sighting is not an arrival, stale or not');
  assert.equal(attentionState(stale('a', true)), 'quiet');
  assert.equal(attentionState(stale('a', false)), 'working');
  assert.equal(attentionState({ state: 'needs-input', stale: true }), 'needs-input', 'only a working session can be quiet');
  ({ model, arrived } = observe(model, [stale('a', true), stale('b', true)]));
  assert.deepEqual(arrived, ['b']);
  assert.deepEqual(ids(model), ['b']);
  assert.equal(model.seen.get('b'), 'quiet');
  ({ model, arrived } = observe(model, [stale('a', true), stale('b', true)]));
  assert.deepEqual(arrived, [], 'still quiet is not news');
  model = setHushed(model, 'b', true);
  assert.equal(chiming(model), false);
  // The next hook clears the flag: back to plain working, out of the set.
  ({ model, arrived } = observe(model, [stale('a', true), stale('b', false)]));
  assert.deepEqual(ids(model), []);
  assert.equal(model.hushed.size, 0);
  // A quiet session that then asks is a change of state: it arrives again.
  ({ model, arrived } = observe(model, [stale('a', true), { id: 'b', state: 'working' as SessionState, stale: true }]));
  assert.deepEqual(arrived, ['b']);
  ({ model, arrived } = observe(model, [stale('a', true), { id: 'b', state: 'needs-input' as SessionState, stale: false }]));
  assert.deepEqual(arrived, ['b']);
  assert.deepEqual(ids(model), ['b']);
  assert.ok(ATTENTION_STATES.has('quiet'));
  // The jump order puts a stall after the errors: nothing is asking.
  const order = waitingOrder([{ id: 'q', state: 'working' as SessionState, stale: true, stateSince: 0 }, { id: 'd', state: 'done' as SessionState, stateSince: 5 }], new Set(['q', 'd']));
  assert.deepEqual(order.map((s) => s.id), ['d', 'q']);
});

test('M9 fix 247: the overlay words a question and a finished reply with the age, and nothing else', () => {
  const since = 1_000_000;
  assert.deepEqual(waitOverlay('needs-input', since, since + 5_400), { word: 'waiting', figure: '5s' });
  assert.deepEqual(waitOverlay('needs-input', since, since + 12_000), { word: 'waiting', figure: '12s' });
  assert.deepEqual(waitOverlay('done', since, since + 40_000), { word: 'done', figure: '40s' });
  assert.deepEqual(waitOverlay('done', since, since + 90_000), { word: 'done', figure: '1m' });
  assert.deepEqual(waitOverlay('needs-input', since, since - 500), { word: 'waiting', figure: '0s' }, 'a clock behind the state reads zero, never negative');
  assert.equal(waitOverlay('quiet', since, since + 5_000), null, 'quiet carries its own word');
  assert.equal(waitOverlay('errored', since, since + 5_000), null, 'errored has its age on the row');
  assert.equal(waitOverlay('working', since, since + 5_000), null);
  assert.equal(waitOverlay(undefined, since, since + 5_000), null, 'no pulse, no overlay');
});

// M9 fix 701: a question into the pane the person is typing in is settled
// as it arrives, with no chime, flash, toast or pulse.
test('an arrival on the session being answered is settled, not arrived and not wanting', () => {
  let { model } = observe(emptyAttention(), at({ a: 'working', b: 'working' }));
  const first = observe(model, at({ a: 'needs-input', b: 'done' }), 'a');
  assert.deepEqual(first.settled, ['a']);
  assert.deepEqual(first.arrived, ['b']);
  assert.deepEqual(ids(first.model), ['b']);
  assert.equal(first.model.hushed.has('b'), false, 'the other arrival chimes as ever');
  // A session already wanting for done that asks a question while answered
  // leaves the set and its hush with it.
  model = hushAll(first.model);
  assert.equal(model.hushed.has('b'), true);
  const second = observe(model, at({ a: 'needs-input', b: 'needs-input' }), 'b');
  assert.deepEqual(second.settled, ['b']);
  assert.deepEqual(second.arrived, []);
  assert.deepEqual(ids(second.model), []);
  assert.equal(second.model.hushed.size, 0);
  // Answering a session whose state did not change settles nothing.
  const third = observe(second.model, at({ a: 'needs-input', b: 'needs-input' }), 'a');
  assert.deepEqual(third.settled, []);
  assert.equal(third.model, second.model);
});

test('answeringSession names the focused pane session within the ten seconds of a press in that pane', () => {
  const now = 1_000_000;
  const focused = { paneId: 'p1', sessionId: 's1' };
  assert.equal(answeringSession(focused, { paneId: 'p1', at: now - 9_000 }, now), 's1');
  assert.equal(answeringSession(focused, { paneId: 'p1', at: now - RECENT_INPUT_MS }, now), 's1', 'the edge is inclusive');
  assert.equal(answeringSession(focused, { paneId: 'p1', at: now - RECENT_INPUT_MS - 1 }, now), null);
  assert.equal(answeringSession(focused, { paneId: 'p2', at: now - 1_000 }, now), null, 'a press into another pane does not count');
  assert.equal(answeringSession({ paneId: 'p1', sessionId: null }, { paneId: 'p1', at: now - 1_000 }, now), null, 'an empty pane names nothing');
  assert.equal(answeringSession(null, { paneId: 'p1', at: now - 1_000 }, now), null);
  assert.equal(answeringSession(focused, null, now), null);
});

// M9 fix 812: the idle compactor takes a done row to working and back; the
// row reads done all the way through, so nothing arrives and it keeps
// pulsing for the reply nobody has read.
test('an idle compaction of a done row is no arrival and keeps it wanting', () => {
  const since = 1_000;
  let { model, arrived } = observe(emptyAttention(), [{ id: 'a', state: 'working' }]);
  ({ model, arrived } = observe(model, [{ id: 'a', state: 'done' }]));
  assert.deepEqual(arrived, ['a'], 'the finished turn arrives');
  ({ model, arrived } = observe(model, [{ id: 'a', state: 'working', compactFrom: { state: 'done', since } }]));
  assert.deepEqual(arrived, [], 'the compaction is no arrival');
  assert.deepEqual(ids(model), ['a'], 'and keeps the row wanting');
  assert.equal(model.seen.get('a'), 'done');
  ({ model, arrived } = observe(model, [{ id: 'a', state: 'done' }]));
  assert.deepEqual(arrived, [], 'its return to done is no second arrival');
  assert.deepEqual(ids(model), ['a']);
  assert.equal(attentionState({ state: 'working', compactFrom: { state: 'idle', since } }), 'working', 'an idle row compacting is plain working');
});

test('taskbarCounts reads working by the attention word and live as not exited (M9 fix 870)', () => {
  const T = 1_000;
  const sessions = [
    { state: 'working' as const },
    { state: 'working' as const, stale: true },
    { state: 'working' as const, compactFrom: { state: 'done' as const, since: T } },
    { state: 'idle' as const },
    { state: 'done' as const },
    { state: 'waiting' as const },
    { state: 'exited' as const },
  ];
  assert.deepEqual(taskbarCounts(sessions), { working: 1, live: 6 });
  assert.deepEqual(taskbarCounts([]), { working: 0, live: 0 });
});

test('taskbarCounts leaves an asleep row out of live and keeps a waking one (M9 fix 1256)', () => {
  assert.deepEqual(taskbarCounts([{ state: 'asleep' as const }, { state: 'waking' as const }, { state: 'idle' as const }]), { working: 0, live: 2 });
});

// M9 fix 1231: one attention set for the app. Each window observes the same
// pushes; the person's word travels as shareAttention's write, tied to each
// session's turn by (state, stateSince).
type Turned = { id: string; state: SessionState; stateSince: number };
const turns = (pairs: Record<string, [SessionState, number]>): Turned[] => Object.entries(pairs).map(([id, [state, stateSince]]) => ({ id, state, stateSince }));
const byId = (list: Turned[]) => new Map(list.map((s) => [s.id, s]));

test('fix 1231: an acknowledge in one window, adopted at equal turns, stops the other window pulse', () => {
  const before = turns({ a: ['working', 100], b: ['working', 100] });
  const after = turns({ a: ['done', 200], b: ['needs-input', 210] });
  let A = observe(emptyAttention(), before).model;
  let B = observe(emptyAttention(), before).model;
  A = observe(A, after).model;
  B = observe(B, after).model;
  assert.deepEqual(ids(A), ['a', 'b']);
  assert.deepEqual(ids(B), ['a', 'b']);
  A = acknowledge(A, 'a');
  B = adoptAttention(B, shareAttention(A, after), byId(after));
  assert.deepEqual(ids(B), ids(A));
  assert.deepEqual([...B.hushed].sort(), [...A.hushed].sort());
  assert.deepEqual([...B.hushed], ['b']);
});

test('fix 1231: the settle race, storage first: the word waits in ahead and the push applies it', () => {
  const before = turns({ q: ['working', 100] });
  const asked = turns({ q: ['needs-input', 300] });
  let A = observe(emptyAttention(), before).model;
  let B = observe(emptyAttention(), before).model;
  const settledA = observe(A, asked, 'q');
  A = settledA.model;
  assert.deepEqual(settledA.settled, ['q']);
  B = adoptAttention(B, shareAttention(A, asked), byId(before));
  assert.equal(B.ahead.get('q')?.since, 300);
  const o = observe(B, asked);
  assert.deepEqual(o.arrived, []);
  assert.deepEqual(o.settled, []);
  assert.deepEqual(ids(o.model), []);
  assert.equal(o.model.ahead.size, 0);
});

test('fix 1231: the settle race, push first: the adopt at equal turns clears the pulse', () => {
  const before = turns({ q: ['working', 100] });
  const asked = turns({ q: ['needs-input', 300] });
  let A = observe(emptyAttention(), before).model;
  const B = observe(emptyAttention(), before).model;
  A = observe(A, asked, 'q').model;
  const o = observe(B, asked);
  assert.deepEqual(o.arrived, ['q']);
  const B2 = adoptAttention(o.model, shareAttention(A, asked), byId(asked));
  assert.deepEqual(ids(B2), []);
  assert.equal(B2.ahead.size, 0);
});

test('fix 1231: a new window starts empty and takes the other windows set from an answer', () => {
  const before = turns({ a: ['working', 100], b: ['working', 100], c: ['idle', 50] });
  const after = turns({ a: ['done', 200], b: ['errored', 220], c: ['idle', 50] });
  let A = observe(observe(emptyAttention(), before).model, after).model;
  A = setHushed(A, 'b', true);
  let B = observe(emptyAttention(), after).model;
  assert.deepEqual(ids(B), []);
  B = adoptAttention(B, shareAttention(A, after, 'ask-1'), byId(after));
  assert.deepEqual(ids(B), ['a', 'b']);
  assert.deepEqual([...B.hushed], ['b']);
  // An adopt that changes nothing is the very same model.
  assert.equal(adoptAttention(B, shareAttention(A, after), byId(after)), B);
});

test('fix 1231: a stale word is dropped, and an ahead word the observe has passed is deleted unapplied', () => {
  const old = turns({ s: ['done', 200] });
  const now = turns({ s: ['needs-input', 400] });
  let A = observe(observe(emptyAttention(), turns({ s: ['working', 100] })).model, old).model;
  A = acknowledge(A, 's');
  let B = observe(observe(emptyAttention(), turns({ s: ['working', 100] })).model, old).model;
  B = observe(B, now).model;
  assert.deepEqual(ids(B), ['s']);
  assert.equal(adoptAttention(B, shareAttention(A, old), byId(now)), B);
  const working = turns({ s: ['working', 100] });
  const C0 = observe(emptyAttention(), working).model;
  const C1 = adoptAttention(C0, { v: 1, answers: null, entries: [{ id: 's', state: 'done', since: 200, wanting: false, hushed: false, mutedUnseen: false }] }, byId(working));
  assert.equal(C1.ahead.size, 1);
  const o = observe(C1, now);
  assert.equal(o.model.ahead.size, 0);
  assert.deepEqual(o.arrived, ['s']);
});

test('fix 1231: parseSharedAttention refuses a bad write whole', () => {
  assert.equal(parseSharedAttention(null), null);
  assert.equal(parseSharedAttention('not json'), null);
  assert.equal(parseSharedAttention(JSON.stringify({ v: 2, answers: null, entries: [] })), null);
  assert.equal(parseSharedAttention(JSON.stringify({ v: 1, answers: null, entries: [{ id: 'a', state: 'done', since: '200', wanting: true, hushed: false }] })), null);
});

test('fix 1231: shareAttention round-trips through parseSharedAttention', () => {
  const before = turns({ a: ['working', 100], b: ['working', 100] });
  const after = turns({ a: ['done', 200], b: ['needs-input', 210] });
  const A = setHushed(observe(observe(emptyAttention(), before).model, after).model, 'b', true);
  const shared = shareAttention(A, after, 'x');
  assert.deepEqual(parseSharedAttention(JSON.stringify(shared)), shared);
  assert.equal(shared.entries.length, 2);
});

// M9 fix 1232: a session muted on its record counts on the taskbar button
// and is drawn nowhere: no pulse, chime, toast or flash.
type Muted = { id: string; state: SessionState; stateSince: number; muted?: boolean };
const mute = (pairs: Record<string, [SessionState, number, boolean?]>): Muted[] => Object.entries(pairs).map(([id, [state, stateSince, muted]]) => ({ id, state, stateSince, ...(muted === undefined ? {} : { muted }) }));

test('fix 1232: a muted arrival is not arrived and not wanting, and it counts', () => {
  let m = observe(emptyAttention(), mute({ a: ['working', 100, true], b: ['working', 100, true] })).model;
  const o = observe(m, mute({ a: ['done', 200, true], b: ['needs-input', 210, true] }));
  assert.deepEqual(o.arrived, []);
  assert.deepEqual(ids(o.model), []);
  assert.deepEqual([...o.model.mutedUnseen].sort(), ['a', 'b']);
  assert.equal(attentionCount(o.model), 2);
  assert.equal(chiming(o.model), false);
  m = o.model;
  // Acknowledge drops it from the count.
  m = acknowledge(m, 'a');
  assert.deepEqual([...m.mutedUnseen], ['b']);
  assert.equal(attentionCount(m), 1);
});

test('fix 1232: muting a pulsing session moves it at the next observe; unmuting pulses it hushed with no arrival', () => {
  let m = observe(emptyAttention(), mute({ a: ['working', 100] })).model;
  m = observe(m, mute({ a: ['done', 200] })).model;
  assert.deepEqual(ids(m), ['a']);
  let o = observe(m, mute({ a: ['done', 200, true] }));
  assert.deepEqual(ids(o.model), []);
  assert.deepEqual([...o.model.mutedUnseen], ['a']);
  assert.equal(attentionCount(o.model), 1);
  o = observe(o.model, mute({ a: ['done', 200, false] }));
  assert.deepEqual(o.arrived, []);
  assert.deepEqual(ids(o.model), ['a']);
  assert.deepEqual([...o.model.hushed], ['a']);
  assert.equal(o.model.mutedUnseen.size, 0);
  // Its next arrival chimes as any.
  o = observe(observe(o.model, mute({ a: ['working', 300] })).model, mute({ a: ['done', 400] }));
  assert.deepEqual(o.arrived, ['a']);
  assert.equal(o.model.hushed.size, 0);
});

test('fix 1232: leaving the attention states or the list drops a muted session from the count', () => {
  let m = observe(emptyAttention(), mute({ a: ['working', 100, true], b: ['working', 100, true] })).model;
  m = observe(m, mute({ a: ['done', 200, true], b: ['errored', 200, true] })).model;
  assert.equal(attentionCount(m), 2);
  m = observe(m, mute({ a: ['working', 300, true] })).model;
  assert.equal(attentionCount(m), 0);
});

test('fix 1232: the shared form carries mutedUnseen across an adopt', () => {
  const before = mute({ a: ['working', 100, true] });
  const after = mute({ a: ['needs-input', 200, true] });
  const A = observe(observe(emptyAttention(), before).model, after).model;
  let B = observe(emptyAttention(), after).model;
  assert.equal(attentionCount(B), 0);
  B = adoptAttention(B, shareAttention(A, after), new Map(after.map((s) => [s.id, s])));
  assert.deepEqual([...B.mutedUnseen], ['a']);
  assert.equal(attentionCount(B), 1);
  const A2 = acknowledge(A, 'a');
  B = adoptAttention(B, shareAttention(A2, after), new Map(after.map((s) => [s.id, s])));
  assert.equal(attentionCount(B), 0);
});

// M9 fix 1254: a done row nobody looked at stays wanting through its sleep
// and its wake, with no arrival, and a look (the ack's from idle) drops it.
test('a wanting done row that sleeps, wakes and lands done again stays wanting with nothing arrived; an ack drops it', () => {
  const sleep = { at: 2000, from: 'done' as const, by: 'count' as const, wokeAt: null, failed: null };
  let { model, arrived } = observe(emptyAttention(), [{ id: 'a', state: 'idle' as SessionState }]);
  ({ model, arrived } = observe(model, [{ id: 'a', state: 'done' as SessionState }]));
  assert.deepEqual(arrived, ['a']);
  for (const state of ['asleep', 'waking', 'done'] as SessionState[]) {
    ({ model, arrived } = observe(model, [{ id: 'a', state, sleep }]));
    assert.deepEqual(arrived, [], `${state} is no arrival`);
    assert.deepEqual(ids(model), ['a'], `still wanting at ${state}`);
  }
  assert.equal(attentionState({ state: 'asleep', sleep }), 'done');
  assert.equal(attentionState({ state: 'asleep', sleep: { ...sleep, from: 'idle' } }), 'asleep');
  ({ model, arrived } = observe(model, [{ id: 'a', state: 'asleep', sleep: { ...sleep, from: 'idle' } }]));
  assert.deepEqual(ids(model), [], 'the look ends the pulse');
});

// M9 fix 1274: a session a restart cut off comes back unread, which is no
// arrival: it pulses with its chime held.
test('a cut-off session pulses hushed with nothing arrived, first seen or from starting, and a muted one is counted alone', () => {
  const cut = (state: SessionState, was: 'working' | 'done' = 'working', muted = false) => [{ id: 'a', state, muted, cutOff: { was, tasks: 0 } }];
  const pulsesHushed = (o: ReturnType<typeof observe>, what: string) => {
    assert.deepEqual(o.arrived, [], what);
    assert.deepEqual(ids(o.model), ['a'], what);
    assert.deepEqual([...o.model.hushed], ['a'], what);
    assert.equal(chiming(o.model), false, what);
  };
  pulsesHushed(observe(emptyAttention(), cut('done')), 'first seen');
  pulsesHushed(observe(emptyAttention(), cut('done', 'done')), 'an unread done one pulses again');
  const starting = observe(emptyAttention(), cut('starting'));
  assert.deepEqual(ids(starting.model), [], 'nothing until it is up');
  const back = observe(starting.model, cut('done'));
  pulsesHushed(back, 'from starting');
  // The same push again changes nothing, and a look is not undone by one.
  assert.equal(observe(back.model, cut('done')).model, back.model);
  const looked = acknowledge(back.model, 'a');
  assert.deepEqual(ids(observe(looked, cut('done')).model), []);

  const muted = observe(starting.model, cut('done', 'working', true));
  assert.deepEqual(ids(muted.model), []);
  assert.equal(attentionCount(muted.model), 1);

  assert.deepEqual(ids(observe(emptyAttention(), at({ a: 'done' })).model), [], 'an unmarked done first seen is as before');
  const since = 1_000_000;
  assert.deepEqual(waitOverlay('done', since, since + 12_000, true), { word: 'cut off', figure: '12s' });
  assert.deepEqual(waitOverlay('needs-input', since, since + 12_000, true), { word: 'waiting', figure: '12s' }, 'a question is still a question');
});
