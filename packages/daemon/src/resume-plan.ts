import { isSessionId } from '@emerald/shared';
import type { SessionInfo } from '@emerald/shared';
import { withoutStartPicks } from './start-picks.ts';

// What a resumed session is launched as (M48): the folder, the args and a
// line to type at the first prompt. A Claude session with a conversation
// starts in the folder Claude was in with its args and --resume; ours goes
// last so a session that was itself started with --resume <old> picks up
// the bound conversation, not the one from before. A shell that hosted one
// comes back as a shell in that folder and gets claude --resume typed, so
// the pane is a shell again when Claude leaves, as it was. A session with
// no conversation behind it starts again in its spawn folder with its
// args. A bound id with no conversation (a SessionStart without a cwd)
// still resumes, in the spawn folder. A Resume by hand types the line for
// any shell with a conversation; the automatic resume after a stop
// (`stopped`) types it only when a Claude was in the shell at the stop (M9
// fix 1273). A resume leaves out the model the session was started on (M9
// fix 1283): the conversation keeps its own, which /model may have moved
// since. Its own file since M9 fix 1254, so the sleep gate reads it
// without importing the manager.
export interface ResumePlan {
  cwd: string;
  args: string[];
  typed: string | null;
}

export function resumePlan(info: Pick<SessionInfo, 'kind' | 'claudeSessionId' | 'args' | 'spawnCwd' | 'conversation'>, opts: { stopped?: boolean } = {}): ResumePlan {
  // A malformed id already saved resumes like none (M9 fix 508): the
  // typed line would run whatever it held.
  const id = [info.conversation?.id, info.claudeSessionId].find(isSessionId) ?? null;
  const cwd = info.conversation?.cwd ?? info.spawnCwd;
  if (id === null) return { cwd: info.spawnCwd, args: [...info.args], typed: null };
  if (info.kind === 'claude') return { cwd, args: [...withoutStartPicks(info.args), '--resume', id], typed: null };
  // The automatic resume brings a shell back as it was at the stop (M9 fix
  // 1273): a Claude that had left it is not started again. Its id is
  // cleared when it leaves and its conversation kept, for a Resume by hand.
  if (opts.stopped === true && !isSessionId(info.claudeSessionId)) return { cwd, args: [...info.args], typed: null };
  return { cwd, args: [...info.args], typed: `claude --resume ${id}` };
}
