import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { contextPercentText, modelEffortWords } from '@emerald/shared';
import type { SessionInfo } from '@emerald/shared';
import { Menu } from './Menu.tsx';
import { pickBlock, pickMenuItems } from './model-pick-model.ts';
import { titleInputFirst, useModelPick } from './model-pick.ts';
import { flashCornerNote } from './ui.ts';

// M9 fix 1223: the pane title's model words open the chat view's model
// and effort menu under them. The span is the one the title always drew
// (same class, same children, no caret, padding or width, since
// verify:context measures it at every squeeze); only its click is new. It
// sits inside the context reading's anchor, whose click pins the card, so
// the click stops there. The menu portals to the body (Menu.tsx), but a
// React event from it still bubbles through this span and the anchor, so
// every click and press stops here and only one on the words themselves
// toggles the menu.
export function PaneModelWords({ session, paneId, onMenu }: { session: SessionInfo; paneId: string; onMenu: (open: boolean) => void }) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const { names, reloadNames, pickModel, pickEffort } = useModelPick(session, {
    inputFirst: () => titleInputFirst(session, paneId),
    refuse: (reason) => flashCornerNote(reason, paneId),
  });
  const open = menu !== null;
  const onMenuRef = useRef(onMenu);
  onMenuRef.current = onMenu;
  useEffect(() => onMenuRef.current(open), [open]);
  // A pane shown another session closes the menu it had open.
  useEffect(() => setMenu(null), [session.id]);
  useEffect(() => () => onMenuRef.current(false), []);
  const onWords = (ev: ReactMouseEvent) => ev.target instanceof Node && spanRef.current !== null && spanRef.current.contains(ev.target);
  const close = () => setMenu(null);
  return (
    <span
      ref={spanRef}
      className="pane-context-model"
      onClick={(ev) => {
        ev.stopPropagation();
        if (!onWords(ev)) return;
        const el = spanRef.current;
        if (el === null) return;
        const r = el.getBoundingClientRect();
        reloadNames();
        setMenu((m) => (m === null ? { x: r.left, y: r.bottom } : null));
      }}
      onMouseDown={(ev) => {
        // The anchor's own press handler stops a press on the words from
        // starting the title's drag; one from the menu goes no further.
        if (!onWords(ev)) ev.stopPropagation();
      }}
    >
      {modelEffortWords(session)}
      {contextPercentText(session) !== null && ' · '}
      {menu !== null && (
        <Menu
          x={menu.x}
          y={menu.y}
          items={pickMenuItems(
            session.model,
            names,
            session.effort ?? null,
            pickBlock('title', session),
            (a) => {
              close();
              pickModel(a);
            },
            (l) => {
              close();
              pickEffort(l);
            },
          )}
          onClose={close}
          className="pane-model-menu"
          data={{ menu: 'pane-model' }}
          anchor={spanRef.current}
        />
      )}
    </span>
  );
}
