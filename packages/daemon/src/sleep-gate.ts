import { formatDuration } from '@emerald/shared';
import type { SessionInfo } from '@emerald/shared';
import { resumePlan } from './resume-plan.ts';

// The sleep gate (M9 fix 1254): whether an idle Claude session may have its
// process ended to free memory, and which one. Pure, so every rule is a unit
// test; the manager gathers the facts and does the sleep. This is the one
// place emerald ends a person's process by itself, so every rule here fails
// safe: anything the gate cannot read keeps the session awake.
//
// What is not read: the process tree. A Claude's children always include
// its MCP servers and the like, so "no child process" would never hold; a
// process Claude Code started outside its own tracking (a detached
// Start-Process) dies with the sleep. What the record says is still out (a
// team member running, a background task waited on, an open turn, a timer
// of Claude's own) keeps it awake.

export type SleepRefusal = string;

export interface SleepFacts {
  info: SessionInfo;
  // The record's pty is set (the process is running).
  live: boolean;
  // The last touch the daemon saw (a key, an attach, an ack, a submit, a
  // hold, a wake, a tick on a front pane).
  touchedAt: number;
  // An emmer wait or emmer prompt holds the session (session.hold).
  held: boolean;
  // The session is on a pane of a window's front tab, or attached by a
  // connection that keeps no layout (a remote host's window).
  shown: boolean;
  // The record's transcript is on disk, which claude --resume needs.
  transcriptOnDisk: boolean;
}

// The first rule that holds, in order, as the words the CLI and the row
// menu print; null when the session may sleep. hand skips the shown pane
// and the age (the row menu's Sleep and emmer sleep), and nothing else.
export function sleepRefusal(f: SleepFacts, hand: boolean, now: number, afterMs: number): SleepRefusal | null {
  const { info } = f;
  // A shell never sleeps, nor one that hosted a Claude: its resume types
  // claude --resume blind at a prompt.
  if (info.kind !== 'claude') return 'only a Claude session sleeps';
  if (info.state !== 'done' && info.state !== 'idle') return `only a session at done or idle sleeps, and this one is ${info.state}`;
  if (!f.live) return 'its process is not running';
  if (!resumePlan(info).args.includes('--resume')) return 'no conversation to resume';
  if (!f.transcriptOnDisk) return 'its transcript is not on disk';
  // A done straight off a Stop has no running member, but a subagent hook
  // landing after the Stop, or an idle reached by acking an errored turn,
  // can leave one; so the record's word is read, not the state.
  if (info.team.some((m) => m.outcome === 'running') || info.waitingOn.length > 0 || (info.turn != null && !info.turn.stopped)) return 'a subagent or background task is still running';
  // Claude's own timers live in its process, and a resume does not bring a
  // self-paced /loop back; the hand form is refused too.
  if ((info.timers ?? 0) > 0) return 'a timer of its own is set (a /loop or a scheduled prompt)';
  if (f.held) return 'an emmer wait or emmer prompt is holding it';
  if (hand) return null;
  if (f.shown) return 'it is on a pane in front';
  const touched = Math.max(f.touchedAt, info.stateSince, info.lastEventAt ?? 0);
  if (now - touched < afterMs) return `it was touched less than ${formatDuration(now - afterMs, now)} ago`;
  return null;
}

// Whether Claude's prompt box is empty, off a screen frame. The daemon's
// own read, narrower than the renderer's carryRead (chat-model.ts): the
// last row whose trimStart() starts with ❯ (the row the ghost read uses),
// with a rule right above it (an earlier prompt quoted in the conversation
// has a ❯ and no rule over it, and bash mode's box has no ❯ at all); its
// text after the ❯, cut at the ghost run, blank; and every row below it up
// to the next rule blank once the box characters are dropped (a second
// input line). Any other shape is false, so a dialog, a plan, a question or
// a trust card, which replace the prompt box, read as not empty; a dialog's
// pointer ❯ on an option row reads as text. Fails safe.
export function inputEmpty(screen: { rows: readonly string[]; ghost?: { y: number; x: number; text: string } | null }): boolean {
  const { rows } = screen;
  let y = rows.length - 1;
  while (y >= 0 && !rows[y]!.trimStart().startsWith('❯')) y--;
  if (y < 1) return false;
  if (!rows[y - 1]!.trimStart().startsWith('─')) return false;
  const row = rows[y]!;
  const cut = screen.ghost != null && screen.ghost.y === y ? row.slice(0, screen.ghost.x) : row;
  const after = cut.slice(cut.indexOf('❯') + 1);
  if (dropBox(after) !== '') return false;
  for (let i = y + 1; i < rows.length; i++) {
    const r = rows[i]!;
    if (r.trimStart().startsWith('─')) break;
    if (dropBox(r) !== '') return false;
  }
  return true;
}

// A row with the box's drawing characters and whitespace taken out.
function dropBox(s: string): string {
  return s.replace(/[│╭╮╰╯─\s]/g, '');
}

// Which session sleeps this tick, if any. live is every session running
// Claude (a shell hosting one counted, waking counted, asleep and exited
// not), each with its last touch; eligible is the ids the gate passes. One
// session per tick, so memory is read again before the next.
//
// Under the memory floor, the eligible one touched longest ago, by memory.
// Else, past keepAwake alive, the newest touched keepAwake are exempt and
// the eligible one touched longest ago of the rest sleeps, by count. The
// age is in the gate, so the floor lifts the count's exemption and nothing
// else: with every session touched inside the age, nothing sleeps.
export function pickSleeper(c: { live: Array<{ id: string; touched: number; claude: boolean }>; eligible: ReadonlySet<string>; keepAwake: number; freeBytes: number; floorBytes: number }): { id: string; by: 'count' | 'memory' } | null {
  const oldestEligible = (list: Array<{ id: string; touched: number }>): string | null => {
    let pick: { id: string; touched: number } | null = null;
    for (const s of list) {
      if (!c.eligible.has(s.id)) continue;
      if (pick === null || s.touched < pick.touched) pick = s;
    }
    return pick?.id ?? null;
  };
  if (c.freeBytes < c.floorBytes) {
    const id = oldestEligible(c.live);
    return id === null ? null : { id, by: 'memory' };
  }
  if (c.live.length <= c.keepAwake) return null;
  const ranked = [...c.live].sort((a, b) => b.touched - a.touched);
  const id = oldestEligible(ranked.slice(c.keepAwake));
  return id === null ? null : { id, by: 'count' };
}
