// M9 fix 1222: the model and effort menu both faces draw, the chat
// view's footer chip and the pane title's model words (fix 1223), and the
// one rule for a pick while the session's turn is working. Pure, so
// node --test reads it; the hook that sends the picks is model-pick.ts.
import type { SessionInfo } from '@emerald/shared';
import type { MenuHeading, MenuItem, MenuSegments } from './Menu.tsx';
import { EFFORT_LEVELS, EFFORT_LINES, MODEL_CHOICES, modelItems } from './chat-model.ts';
import { promptRefusal } from './prompt-model.ts';

// What a `/model <alias>` or `/effort <level>` typed and entered while a
// turn works does on a real Claude Code: 'send' when it applies at once or
// is held and applied after the turn with nothing lost, 'after' when it
// reaches the model as a prompt, garbles the turn or is refused, so both
// faces draw the rows disabled while the session is working. Read on
// Claude Code 2.1.340 by the probe in emerald-wt/probe-1222-midturn/
// (summary.txt): `/effort low` typed mid-turn set the effort at once,
// `/model sonnet` raised Claude Code's own "Switch model?" confirmation
// and switched once it was answered, the turn ran on to its reply with
// nothing queued to the model. So both faces send while working.
export const MID_TURN: 'send' | 'after' = 'send';

export const AFTER_TURN = 'After this turn';

// The title's refusal of a pick while Claude Code's input holds a draft:
// the title has no chat box to carry it into, and the draft is under the
// person's eye in the terminal (fix 1223).
export const TITLE_PICK_BLOCKED = "Claude Code's input holds text; send or clear it first";

// Why the menu's rows are disabled, or null when a pick may go. The title
// refuses a session waiting on a person or exited up front; the chat face
// keeps its own path for those (its send refuses in the same words). Only
// `working` gates mid-turn: `waiting` leaves Claude Code's input free.
export function pickBlock(face: 'chat' | 'title', session: Pick<SessionInfo, 'state'>): string | null {
  if (face === 'title') {
    const refused = promptRefusal(session);
    if (refused !== null) return refused;
  }
  return MID_TURN === 'after' && session.state === 'working' ? AFTER_TURN : null;
}

// The menu's items: the Model heading, a row per choice (an unlisted
// model first as the disabled `Current model` row) and the Effort
// segments with the shown level lit. `blocked` disables every row and
// segment with itself as the title; the heading stays as it is.
export function pickMenuItems(
  model: string | null,
  names: Readonly<Record<string, string>>,
  shownEffort: string | null,
  blocked: string | null,
  onModel: (alias: string) => void,
  onEffort: (level: string) => void,
): Array<MenuItem | MenuHeading | MenuSegments> {
  const off = blocked === null ? {} : { disabled: true, title: blocked };
  return [
    { heading: 'Model' },
    ...modelItems(model, MODEL_CHOICES, names).map(({ alias, name, line, checked }): MenuItem =>
      alias === null ? { label: name, line, checked, disabled: true, onClick: () => {} } : { label: name, line, checked, ...off, onClick: () => onModel(alias) },
    ),
    {
      segments: 'Effort',
      separator: true,
      options: EFFORT_LEVELS.map((l) => ({ word: l, title: blocked ?? EFFORT_LINES[l], active: l === shownEffort, ...(blocked === null ? {} : { disabled: true }), onPick: () => onEffort(l) })),
    },
  ];
}
