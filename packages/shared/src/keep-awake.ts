// Keep awake (M9 fixes 1242, 1261 and 1262): what the app's main process and
// the daemon both read to decide whether the computer is held from its idle
// sleep. Main holds while a window is open, the daemon's helper once the last
// one has closed, so the two must agree on what a working session is.
//
// In the barrel, which the renderer loads, so nothing here reaches for node.
import type { SessionInfo } from './session.ts';

export type KeepAwakeMode = 'off' | 'working' | 'always';

// The daemon level that takes awake.set; an older daemon is sent nothing.
export const KEEP_AWAKE_LEVEL = 89;

// The setting's words in main.log and emmerd.log.
export const KEEP_AWAKE_SET_WORDS: Record<KeepAwakeMode, string> = {
  off: 'off',
  working: 'while a session works',
  always: 'always while Emerald is open',
};

export const KEEP_AWAKE_LINGER_MS = 60_000;

// The linger, ms: EMERALD_KEEP_AWAKE_LINGER_MS when it is a positive
// number, so a verify step waits seconds rather than a minute.
export function keepAwakeLingerMs(env: Record<string, string | undefined>): number {
  const raw = env['EMERALD_KEEP_AWAKE_LINGER_MS'];
  const ms = raw === undefined ? NaN : Number(raw);
  return Number.isFinite(ms) && ms > 0 ? ms : KEEP_AWAKE_LINGER_MS;
}

// A session works when Claude is working or waiting on its background
// tasks, or a plain shell runs a command. A row with Claude bound is read
// by its Claude state alone, since its shell's command is `claude` for the
// whole of Claude's life. A session waiting on the person can wait
// through a sleep, so needs-input does not hold. A switch dialog raised
// mid-turn holds, read off the live fields the turn left on the row, since
// the turn streams on behind it.
export function sessionWorks(s: SessionInfo): boolean {
  if (typeof s.removedAt === 'number') return false;
  if (s.state === 'exited') return false;
  if (s.state === 'working' || s.state === 'waiting') return true;
  if (
    s.state === 'needs-input' &&
    s.needsInputReason === 'switch' &&
    ((s.liveReply ?? null) !== null || (s.liveTool ?? null) !== null || (s.liveVerb ?? null) !== null)
  )
    return true;
  return s.kind === 'shell' && s.claudeSessionId === null && s.command?.state === 'running';
}
