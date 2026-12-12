// M9 fix 1222: the model and effort picks both faces send, moved out of
// ChatView.tsx: the learned names (fix 1150), `/model <alias>` and
// `/effort <level>` typed into the session through sendPick (fix 1237,
// which refuses while a switch dialog is up and holds the chain until the
// pick's own dialog is drawn). Each face closes its own menu before it
// calls a pick and hands in its own read of Claude Code's input
// (`inputFirst`) and its own way of showing a refusal.
import { useEffect, useRef, useState } from 'react';
import { markKind } from '@emerald/shared';
import type { SessionInfo } from '@emerald/shared';
import { sendPick } from './actions.ts';
import { LEARNED_ALIASES, MODEL_LEARN_MS, carryRead, modelToLearn, noticeOf, noticeRefusal, pickRoute } from './chat-model.ts';
import { loadModelNames, rememberModelName } from './model-names.ts';
import { TITLE_PICK_BLOCKED } from './model-pick-model.ts';
import { flashCornerNote } from './ui.ts';

// M9 fix 1223: the pane title's read of Claude Code's input before a pick.
// The title has no chat box to carry a draft into, so a draft (or a row
// the read cannot place) refuses with the pane's corner note and types
// nothing: the draft is under the person's eye and stays where it is. A
// numbered notice refuses as the chat's does; a failed read types, as the
// chat's does; anything not a Claude types with no read.
export async function titleInputFirst(session: SessionInfo, paneId: string): Promise<boolean> {
  if (markKind(session) !== 'claude') return true;
  try {
    const sc = await window.emerald.request('pty.screen', { sessionId: session.id });
    const notice = noticeOf(sc.rows);
    if (notice !== null) {
      flashCornerNote(noticeRefusal(notice), paneId);
      return false;
    }
    if (pickRoute(carryRead(sc)) === 'type') return true;
    flashCornerNote(TITLE_PICK_BLOCKED, paneId);
    return false;
  } catch (err) {
    console.warn('[emerald] title pick input read failed', err);
    return true;
  }
}

export interface ModelPickOpts {
  // Resolves true when the pick may type: the face's read of Claude
  // Code's input (a notice, a draft) has cleared the way.
  inputFirst: () => Promise<boolean>;
  refuse: (reason: string) => void;
  // The chat face records its own pick so the chip shows it at once.
  onEffortSent?: ((level: string, live: string | null) => void) | undefined;
}

export function useModelPick(
  session: SessionInfo,
  opts: ModelPickOpts,
): { names: Record<string, string>; reloadNames: () => void; pickModel: (alias: string) => void; pickEffort: (level: string) => void } {
  // Kept in a ref refreshed every render, so a pick resolves against the
  // face's current inputFirst.
  const optsRef = useRef(opts);
  optsRef.current = opts;
  // M9 fix 1150: a pick of a family alias learns the name the status line
  // shows next, or the one shown when MODEL_LEARN_MS runs out (a pick of
  // the model the session is already on), so the row heals when Claude
  // Code moves the alias. Loaded at mount and at every open, so a name
  // another window or the other face learned shows at the next open.
  const [names, setNames] = useState<Record<string, string>>(() => loadModelNames());
  const modelNow = useRef(session.model);
  modelNow.current = session.model;
  const learnRef = useRef<{ alias: string; before: string | null; timer: ReturnType<typeof setTimeout> } | null>(null);
  const settleLearn = (expired: boolean) => {
    const p = learnRef.current;
    if (p === null) return;
    clearTimeout(p.timer);
    learnRef.current = null;
    const name = modelToLearn(p.alias, p.before, modelNow.current, expired);
    if (name !== null) setNames(rememberModelName(p.alias, name));
  };
  const settleRef = useRef(settleLearn);
  settleRef.current = settleLearn;
  useEffect(() => {
    const p = learnRef.current;
    if (p !== null && session.model !== p.before) settleRef.current(false);
  }, [session.model]);
  useEffect(
    () => () => {
      if (learnRef.current !== null) clearTimeout(learnRef.current.timer);
      learnRef.current = null;
    },
    [session.id],
  );
  const reloadNames = () => setNames(loadModelNames());
  const pickModel = (alias: string) => {
    const before = session.model;
    const sid = session.id;
    void optsRef.current.inputFirst().then((ok) => {
      if (ok)
        void sendPick(sid, `/model ${alias}`).then((outcome) => {
          if (outcome.kind === 'refused') {
            optsRef.current.refuse(outcome.reason);
            return;
          }
          if (!(LEARNED_ALIASES as readonly string[]).includes(alias)) return;
          if (learnRef.current !== null) clearTimeout(learnRef.current.timer);
          const timer = setTimeout(() => settleRef.current(true), MODEL_LEARN_MS);
          learnRef.current = { alias, before, timer };
          // The status line can land before the send resolves.
          if (modelNow.current !== before) settleRef.current(false);
        });
    });
  };
  const pickEffort = (level: string) => {
    const live = session.effort ?? null;
    const sid = session.id;
    void optsRef.current.inputFirst().then((ok) => {
      if (ok)
        void sendPick(sid, `/effort ${level}`).then((outcome) => {
          if (outcome.kind === 'refused') optsRef.current.refuse(outcome.reason);
          else optsRef.current.onEffortSent?.(level, live);
        });
    });
  };
  return { names, reloadNames, pickModel, pickEffort };
}
