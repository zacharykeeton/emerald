import { formatDuration } from '@emerald/shared';
import type { SessionInfo, SessionState } from '@emerald/shared';

// Which sessions want a person, as renderer state on top of the daemon's
// session states. The daemon says when a session enters needs-input, done
// or errored; this keeps the ones nobody has acknowledged yet, so the row
// and the pane title can pulse and a chime can play until a click or a key
// in the window says someone is looking. Pure and unit tested; ui.ts holds
// the current value and attention.ts feeds it every sessions update.

// M9 fix 232: a stall is the fourth thing that wants a person. The daemon
// flags a working session `stale` when it has posted no hook for longer
// than its turn's pace allows; here that is its own attention state,
// `quiet`, with its own tone (the muted grey, never the needs-input
// teal: nothing is asking, something has stopped) and word (`quiet 12m`,
// describeState's), pulsing, chiming and notifying like the rest and
// hushable like them, and cleared by the next hook, which puts the
// session back to plain working.
export type AttentionState = SessionState | 'quiet';

export const ATTENTION_STATES: ReadonlySet<AttentionState> = new Set(['needs-input', 'done', 'errored', 'quiet']);

// M9 fix 812: a done row the idle compactor took to working reads done
// across the compaction, so the pulse, the hush and the seen state stay and
// its return to done is no arrival and no second chime.
// M9 fix 1254: a row slept (or waking) from done is a result nobody has
// looked at, so it reads done through the sleep and the wake, neither an
// arrival, until an ack sets its sleep.from to idle.
export function attentionState(session: { state: SessionState; stale?: boolean; compactFrom?: SessionInfo['compactFrom']; sleep?: SessionInfo['sleep'] }): AttentionState {
  if (session.state === 'working' && session.compactFrom?.state === 'done') return 'done';
  if ((session.state === 'asleep' || session.state === 'waking') && session.sleep?.from === 'done') return 'done';
  return session.state === 'working' && session.stale === true ? 'quiet' : session.state;
}

// The taskbar's bar (M9 fix 870): how many sessions are mid-turn by the
// sidebar's own word, and how many are not exited, the share's denominator;
// an exited row counting down is not one.
export function taskbarCounts(sessions: Iterable<Parameters<typeof attentionState>[0]>): { working: number; live: number } {
  let working = 0;
  let live = 0;
  for (const s of sessions) {
    // An asleep row holds no process (M9 fix 1256); a waking one does.
    if (s.state !== 'exited' && s.state !== 'asleep') live += 1;
    if (attentionState(s) === 'working') working += 1;
  }
  return { working, live };
}

export type AttentionSound = 'off' | 'once' | 'repeat';
export const ATTENTION_SOUNDS: readonly AttentionSound[] = ['repeat', 'once', 'off'];

export interface AttentionModel {
  // Sessions whose row pulses.
  wanting: ReadonlySet<string>;
  // M9 fix 189: wanting sessions whose chime is stopped while the pulse
  // goes on. A press that acknowledges one session hushes the rest (the
  // person is here, no need to keep beeping for the others), and the row's
  // hush button (fix 190) does it for one by hand. Always a subset of
  // wanting: an id that leaves the set leaves this one too, and a fresh
  // arrival is never hushed, so it chimes and restarts the repeat.
  hushed: ReadonlySet<string>;
  // The state each session was in at the last observe. Only a change into
  // one of the three states counts as an arrival, so a session that is
  // already done when the window opens does not pulse for a turn nobody
  // watched it finish, and a repeated needs-input for the same prompt
  // does not chime twice. A change from one of the three to another does
  // count, wanting or not (M9 fix 41): a question after a finished reply
  // is more urgent than the reply, so done to needs-input chimes again.
  seen: ReadonlyMap<string, AttentionState>;
  // M9 fix 1231: another window's word on a turn this window has not
  // observed yet (adoptAttention), applied by the observe that reaches that
  // turn and dropped by one that passes it.
  ahead: ReadonlyMap<string, SharedEntry>;
  // M9 fix 1232: sessions muted on their record whose arrival nobody has
  // looked at since. They count on the taskbar button (attentionCount) and
  // are drawn nowhere: a muted session never enters wanting, so no pulse,
  // chime, toast or flash, a permission ask included.
  mutedUnseen: ReadonlySet<string>;
}

// M9 fix 1231: the attention set is one for the app. Every window computes
// the arrivals from the same daemon pushes; what travels between windows,
// through localStorage, is the person's word (an acknowledge, a hush, a
// mark unread, a settle), each entry tied to the turn it is about by the
// session's state and its stateSince, so a receiver can tell a word on the
// turn it is looking at from one on a turn it has not reached or has left.
export interface SharedEntry {
  id: string;
  state: AttentionState;
  since: number;
  wanting: boolean;
  hushed: boolean;
  // M9 fix 1232: counted on the button with no pulse (mutedUnseen).
  mutedUnseen: boolean;
}

export interface SharedAttention {
  v: 1;
  // The ask a write answers (attention.ts), null for a write after an act.
  // It also makes an answer differ from the stored value, since setItem of
  // the same string fires no storage event in the other windows.
  answers: string | null;
  entries: SharedEntry[];
}

export interface Observed {
  model: AttentionModel;
  // Sessions that joined the set in this observe, for the chime.
  arrived: readonly string[];
  // M9 fix 701: sessions that changed into an attention state while the
  // person was answering in the pane showing them. They are settled as
  // they arrive: not wanting, not hushed, no chime, flash, toast or pulse.
  settled: readonly string[];
}

export function emptyAttention(): AttentionModel {
  return { wanting: new Set(), hushed: new Set(), seen: new Map(), ahead: new Map(), mutedUnseen: new Set() };
}

// M9 fix 1232: the number the taskbar button wears: every pulsing session
// and every muted one nobody has looked at.
export function attentionCount(model: AttentionModel): number {
  return model.wanting.size + model.mutedUnseen.size;
}

// Whether the repeat should run: something wants attention and is not hushed.
export function chiming(model: AttentionModel): boolean {
  for (const id of model.wanting) if (!model.hushed.has(id)) return true;
  return false;
}

// Runs over the current session list. Returns the very same model when
// nothing changed, so a caller can skip a store update. `answering` is the
// session the person is typing into (fix 701, answeringSession), whose
// arrival is settled rather than announced.
export function observe(model: AttentionModel, sessions: Iterable<{ id: string; state: SessionState; stale?: boolean; compactFrom?: SessionInfo['compactFrom']; stateSince?: number; muted?: boolean; sleep?: SessionInfo['sleep']; cutOff?: SessionInfo['cutOff'] }>, answering: string | null = null): Observed {
  const seen = new Map<string, AttentionState>();
  const wanting = new Set(model.wanting);
  const hushed = new Set(model.hushed);
  const ahead = new Map(model.ahead);
  const mutedUnseen = new Set(model.mutedUnseen);
  const arrived: string[] = [];
  const settled: string[] = [];
  for (const session of sessions) {
    const { id } = session;
    const state = attentionState(session);
    seen.set(id, state);
    const before = model.seen.get(id);
    // M9 fix 1231: another window's word on this very turn, heard before
    // this window's push of it, is applied in place of the arrival rules:
    // the person already looked (or hushed, or marked) there, so this is
    // neither an arrival nor a settle. A word on a turn this push has passed
    // is dropped; one on a later turn waits.
    const muted = session.muted === true;
    let worded = false;
    const word = ahead.get(id);
    if (word !== undefined && session.stateSince !== undefined) {
      if (word.state === state && word.since === session.stateSince) {
        ahead.delete(id);
        takeFlags(wanting, hushed, mutedUnseen, word);
        worded = true;
      } else if (word.since < session.stateSince) ahead.delete(id);
    }
    let arrival = false;
    if (worded) {
      // Taken from the other window as it stands.
    } else if (session.cutOff !== undefined && state === 'done' && before !== 'done' && id !== answering) {
      // M9 fix 1274: a session the update or the banner's Restart ended,
      // back by itself and unread. Nothing finished just now, so it is no
      // arrival: it pulses, first sight included, with its chime held, as
      // an unmute does. A muted one goes to the count below.
      wanting.add(id);
      hushed.add(id);
    } else if (ATTENTION_STATES.has(state)) {
      // A session still pulsing for done that goes to needs-input arrives
      // again: the set already has it, but the chime is for the change.
      if (before !== undefined && before !== state) {
        arrival = true;
        if (id === answering) {
          // Someone is typing into this very pane: they see it, so it is
          // seen, and a pulse it carried from before ends with it.
          wanting.delete(id);
          hushed.delete(id);
          mutedUnseen.delete(id);
          settled.push(id);
        } else if (muted) {
          // M9 fix 1232: a muted session's arrival counts on the button
          // and nothing else: not wanting, so no pulse, and not arrived,
          // so no chime, flash or toast, a permission ask included.
          wanting.delete(id);
          hushed.delete(id);
          mutedUnseen.add(id);
        } else {
          wanting.add(id);
          // A change of state is news, so a hush on the old state is over.
          hushed.delete(id);
          mutedUnseen.delete(id);
          arrived.push(id);
        }
      }
    } else if (before !== state) {
      // Only a change out of the three states drops the session, so one
      // marked unread while idle or exited stays until the next change.
      wanting.delete(id);
      hushed.delete(id);
      mutedUnseen.delete(id);
    }
    // M9 fix 1232: a mute or an unmute with no arrival. Muted while it
    // pulsed (or another window's word said wanting): counted, not drawn.
    // Unmuted while counted: it pulses, hushed, since an unmute is no
    // arrival; its next arrival chimes as any.
    if (!arrival) {
      if (muted && wanting.has(id)) {
        wanting.delete(id);
        hushed.delete(id);
        mutedUnseen.add(id);
      } else if (!muted && mutedUnseen.has(id)) {
        mutedUnseen.delete(id);
        wanting.add(id);
        hushed.add(id);
      }
    }
  }
  // A session that is gone from the list wants nothing.
  for (const id of wanting) {
    if (!seen.has(id)) {
      wanting.delete(id);
      hushed.delete(id);
    }
  }
  for (const id of mutedUnseen) if (!seen.has(id)) mutedUnseen.delete(id);
  if (arrived.length === 0 && settled.length === 0 && sameSet(wanting, model.wanting) && sameSet(hushed, model.hushed) && sameSet(mutedUnseen, model.mutedUnseen) && sameMap(seen, model.seen) && ahead.size === model.ahead.size) return { model, arrived, settled };
  return { model: { wanting, hushed, seen, ahead, mutedUnseen }, arrived, settled };
}

// M9 fix 1231: the model as another window should hear it, one entry per
// session this window has observed and the list still holds.
export function shareAttention(model: AttentionModel, sessions: Iterable<{ id: string; stateSince: number }>, answers: string | null = null): SharedAttention {
  const entries: SharedEntry[] = [];
  for (const s of sessions) {
    const state = model.seen.get(s.id);
    if (state === undefined) continue;
    entries.push({ id: s.id, state, since: s.stateSince, wanting: model.wanting.has(s.id), hushed: model.hushed.has(s.id), mutedUnseen: model.mutedUnseen.has(s.id) });
  }
  return { v: 1, answers, entries };
}

// A write read back from localStorage; anything malformed drops the whole
// write, so a write is never half applied.
export function parseSharedAttention(raw: string | null): SharedAttention | null {
  if (raw === null) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (v['v'] !== 1 || !Array.isArray(v['entries'])) return null;
  const answers = v['answers'];
  if (answers !== null && typeof answers !== 'string') return null;
  const entries: SharedEntry[] = [];
  for (const e of v['entries'] as unknown[]) {
    if (typeof e !== 'object' || e === null) return null;
    const r = e as Record<string, unknown>;
    if (typeof r['id'] !== 'string' || typeof r['state'] !== 'string' || typeof r['since'] !== 'number' || typeof r['wanting'] !== 'boolean' || typeof r['hushed'] !== 'boolean' || typeof r['mutedUnseen'] !== 'boolean') return null;
    entries.push({ id: r['id'], state: r['state'] as AttentionState, since: r['since'], wanting: r['wanting'], hushed: r['hushed'], mutedUnseen: r['mutedUnseen'] });
  }
  return { v: 1, answers, entries };
}

// Another window's word taken into this one. At equal turns the flags are
// the writer's; a turn this window has not observed yet is held in ahead
// for its observe; a turn this window has already passed is dropped, since
// its own observe is past it. Every write carries every session, so ahead
// is replaced by this write's. The very same model when nothing changed.
export function adoptAttention(model: AttentionModel, shared: SharedAttention, sessions: ReadonlyMap<string, { stateSince: number }>): AttentionModel {
  const wanting = new Set(model.wanting);
  const hushed = new Set(model.hushed);
  const mutedUnseen = new Set(model.mutedUnseen);
  const ahead = new Map<string, SharedEntry>();
  for (const entry of shared.entries) {
    const mine = model.seen.get(entry.id);
    const listed = sessions.get(entry.id);
    if (mine === undefined) {
      ahead.set(entry.id, entry);
      continue;
    }
    if (listed === undefined) continue;
    if (mine === entry.state && listed.stateSince === entry.since) takeFlags(wanting, hushed, mutedUnseen, entry);
    else if (entry.since > listed.stateSince) ahead.set(entry.id, entry);
  }
  if (sameSet(wanting, model.wanting) && sameSet(hushed, model.hushed) && sameSet(mutedUnseen, model.mutedUnseen) && sameAhead(ahead, model.ahead)) return model;
  return { ...model, wanting, hushed, mutedUnseen, ahead };
}

function takeFlags(wanting: Set<string>, hushed: Set<string>, mutedUnseen: Set<string>, entry: SharedEntry): void {
  if (entry.wanting) wanting.add(entry.id);
  else wanting.delete(entry.id);
  // Hushed stays a subset of wanting.
  if (entry.wanting && entry.hushed) hushed.add(entry.id);
  else hushed.delete(entry.id);
  // A muted session is counted or pulsing, never both.
  if (entry.mutedUnseen && !entry.wanting) mutedUnseen.add(entry.id);
  else mutedUnseen.delete(entry.id);
}

function sameAhead(a: ReadonlyMap<string, SharedEntry>, b: ReadonlyMap<string, SharedEntry>): boolean {
  if (a.size !== b.size) return false;
  for (const [k, x] of a) {
    const y = b.get(k);
    if (y === undefined || y.state !== x.state || y.since !== x.since || y.wanting !== x.wanting || y.hushed !== x.hushed || y.mutedUnseen !== x.mutedUnseen) return false;
  }
  return true;
}

// Someone clicked or typed on one session (M9 fix 189): its pulse stops,
// and every other pulse keeps going with its chime hushed, since the
// person is plainly at the keyboard and will get to them. Before fix 189
// one press anywhere emptied the whole set, which with eight panes on a
// tab left no way to tell which one had wanted them. The states seen
// stay, so the next observe does not read the same states as new
// arrivals.
export function acknowledge(model: AttentionModel, id: string): AttentionModel {
  const wanting = new Set(model.wanting);
  wanting.delete(id);
  const hushed = new Set(wanting);
  // M9 fix 1232: a muted session looked at stops counting too.
  const mutedUnseen = new Set(model.mutedUnseen);
  mutedUnseen.delete(id);
  if (sameSet(wanting, model.wanting) && sameSet(hushed, model.hushed) && sameSet(mutedUnseen, model.mutedUnseen)) return model;
  return { ...model, wanting, hushed, mutedUnseen };
}

// A press that names no session (the rail, the tab strip, a blank bit of
// the sidebar, a key that switches tabs): nothing is acknowledged and
// every chime stops, the pulses staying until each session is looked at.
export function hushAll(model: AttentionModel): AttentionModel {
  return sameSet(model.wanting, model.hushed) ? model : { ...model, hushed: new Set(model.wanting) };
}

// The row's hush button (fix 190): this one's chime stops or comes back,
// the pulse untouched. Only a wanting session can be hushed.
export function setHushed(model: AttentionModel, id: string, on: boolean): AttentionModel {
  if (!model.wanting.has(id) || model.hushed.has(id) === on) return model;
  const hushed = new Set(model.hushed);
  if (on) hushed.add(id);
  else hushed.delete(id);
  return { ...model, hushed };
}

// Mark unread from the row menu: the session pulses again as if it had
// just arrived, except that it is not an arrival, so no chime and no
// notification. A session that is working or starting cannot be marked,
// since its next transition would clear the mark anyway. A hush on it is
// cleared, so the repeat runs for it again.
export function markUnread(model: AttentionModel, id: string): AttentionModel {
  if (model.wanting.has(id) && !model.hushed.has(id)) return model;
  const wanting = new Set(model.wanting);
  wanting.add(id);
  const hushed = new Set(model.hushed);
  hushed.delete(id);
  return { ...model, wanting, hushed };
}

export function canMarkUnread(state: SessionState): boolean {
  return state !== 'working' && state !== 'starting';
}

// M9 fix 201: the wanting sessions in the order a person should get to
// them: a question first (needs-input), then a finished reply (done), then
// an error, and within each the one that has waited longest first, off
// stateSince. The jump key walks this list and the picker's empty query
// puts it at the top, so both agree on who is next.
const WAIT_RANK: Readonly<Record<string, number>> = { 'needs-input': 0, done: 1, errored: 2, quiet: 3 };

export function waitingOrder<S extends { id: string; state: SessionState; stale?: boolean; compactFrom?: SessionInfo['compactFrom']; stateSince: number }>(sessions: Iterable<S>, wanting: ReadonlySet<string>): S[] {
  const out: S[] = [];
  for (const s of sessions) if (wanting.has(s.id) && attentionState(s) in WAIT_RANK) out.push(s);
  out.sort((a, b) => {
    const byState = WAIT_RANK[attentionState(a)]! - WAIT_RANK[attentionState(b)]!;
    return byState !== 0 ? byState : a.stateSince - b.stateSince;
  });
  return out;
}

export function nextSound(sound: AttentionSound): AttentionSound {
  const at = ATTENTION_SOUNDS.indexOf(sound);
  return ATTENTION_SOUNDS[(at + 1) % ATTENTION_SOUNDS.length] ?? 'repeat';
}

export function isAttentionSound(value: unknown): value is AttentionSound {
  return typeof value === 'string' && (ATTENTION_SOUNDS as readonly string[]).includes(value);
}

// M9 fix 30: whether a key or a click landed in the window recently enough
// that a reply into the focused pane counts as seen without a gesture. The
// pane used to ack a done session the moment it had focus (M1), so a reply
// into an empty room never pulsed or chimed, since nothing checked that
// anyone was typing. Ten seconds after the last key or click is the window
// in which someone is taken to still be sitting there. M9 fix 701 reads the
// same window, per pane, for a question that comes into the pane being
// typed in: it gets no chime, flash, toast or pulse.
export const RECENT_INPUT_MS = 10_000;

export function isRecentInput(lastInputAt: number | null, now: number): boolean {
  return lastInputAt !== null && now - lastInputAt <= RECENT_INPUT_MS;
}

// M9 fix 701: the session the person is answering, if any: the focused
// pane's, when the last real press or key that landed in a pane landed in
// that one within RECENT_INPUT_MS. A key into another pane does not count
// for this one, and a focused pane with no session names nothing.
export function answeringSession(
  focused: { paneId: string; sessionId: string | null } | null,
  lastPaneInput: { paneId: string; at: number } | null,
  now: number,
): string | null {
  if (focused === null || focused.sessionId === null || lastPaneInput === null) return null;
  if (lastPaneInput.paneId !== focused.paneId) return null;
  return isRecentInput(lastPaneInput.at, now) ? focused.sessionId : null;
}

// M9 fix 247: the counter laid over a pulsing pane and lit on its row,
// `waiting 12s` for a question and `done 40s` for a finished reply, the
// figure climbing a second at a time off stateSince on the shared clock
// so the wait reads in front of the person and not only in the row's
// age. Only the two states a person is meant to answer: quiet carries
// its own `quiet 22s` word and errored an age on the row.
export interface WaitOverlay {
  word: 'waiting' | 'done' | 'cut off';
  figure: string;
}

// `cutOff` is wasCutOff's (M9 fix 1274): the turn a restart ended reads
// `cut off 12s` where a finished one reads done.
export function waitOverlay(state: AttentionState | undefined, stateSince: number, now: number, cutOff: boolean = false): WaitOverlay | null {
  if (state !== 'needs-input' && state !== 'done') return null;
  return { word: state === 'needs-input' ? 'waiting' : cutOff ? 'cut off' : 'done', figure: formatDuration(stateSince, now) };
}

function sameSet(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

function sameMap(a: ReadonlyMap<string, AttentionState>, b: ReadonlyMap<string, AttentionState>): boolean {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) if (b.get(k) !== v) return false;
  return true;
}
