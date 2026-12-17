import type { SessionInfo } from '@emerald/shared';

// The daemon level that knows session.sleep (M9 fix 1256).
export const SLEEP_LEVEL = 88;

// The row menu's Sleep item (M9 fix 1256): enabled on a Claude session at
// done or idle on a daemon that knows the request, its title saying what
// it does or why it cannot. labelText is the row's badge words, so a
// refusal names the state as the row does. The daemon's gate has the last
// word; a refusal there goes to a toast.
export function sleepItem(session: Pick<SessionInfo, 'kind' | 'state' | 'name'>, level: number, labelText: string): { disabled: boolean; title: string } {
  if (level < SLEEP_LEVEL) return { disabled: true, title: 'The daemon is older than this window; restart it to put a session to sleep' };
  if (session.kind !== 'claude') return { disabled: true, title: 'Only a Claude session sleeps' };
  if (session.state === 'asleep') return { disabled: true, title: 'Already asleep' };
  if (session.state !== 'done' && session.state !== 'idle') return { disabled: true, title: `Only a session at done or idle sleeps; this one is ${labelText}` };
  return { disabled: false, title: `End ${session.name}'s process to free memory; any touch wakes it with claude --resume (emmer sleep)` };
}
