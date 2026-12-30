import { useRef, useState } from 'react';
import { Menu } from './Menu.tsx';
import { loadModelNames } from './model-names.ts';
import { effortPickRows, modelPickRows } from './start-picks.ts';
import type { StartPicks } from './start-picks.ts';

interface Props {
  picks: StartPicks;
  onPick: (picks: StartPicks) => void;
  // No folder to keep a pick for yet.
  disabled?: boolean;
}

const WHICH = [
  { which: 'model', title: "The model the session starts on; Default is Claude Code's own" },
  { which: 'effort', title: "The effort the session starts on; Default is Claude Code's own" },
] as const;

// The two buttons for the model and the effort a Claude session starts on
// (M9 fix 1283), on the empty pane's start row and in More…'s dialog. A press
// leaves the focus where it is, so Enter still starts from the empty pane's
// box.
export function StartPickButtons({ picks, onPick, disabled = false }: Props) {
  const refs = { model: useRef<HTMLButtonElement>(null), effort: useRef<HTMLButtonElement>(null) };
  // The learned names are read at each open, since a pick on a running
  // session may have taught one since.
  const [names, setNames] = useState(loadModelNames);
  const [menu, setMenu] = useState<{ which: 'model' | 'effort'; x: number; y: number } | null>(null);
  const rows = { model: modelPickRows(picks.model, names), effort: effortPickRows(picks.effort) };
  const toggle = (which: 'model' | 'effort') => {
    const r = refs[which].current?.getBoundingClientRect();
    if (menu?.which === which || r === undefined) {
      setMenu(null);
      return;
    }
    setNames(loadModelNames());
    setMenu({ which, x: r.left, y: r.bottom + 2 });
  };
  return (
    <span className="empty-model" role="group" aria-label="The model and the effort the session starts on">
      {WHICH.map(({ which, title }) => (
        <span className="empty-model-pair" key={which}>
          <span className="muted">{which}</span>
          <button
            type="button"
            ref={refs[which]}
            className="secondary empty-model-pick"
            data-pick={which}
            data-value={picks[which]}
            aria-haspopup="menu"
            aria-expanded={menu?.which === which}
            title={title}
            disabled={disabled}
            onMouseDown={(ev) => ev.preventDefault()}
            onClick={() => toggle(which)}
          >
            {`${rows[which].find((r) => r.checked)?.label ?? picks[which]} ▾`}
          </button>
        </span>
      ))}
      {menu !== null && (
        <Menu
          key={menu.which}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          className="empty-model-menu"
          data={{ menu: `start-${menu.which}` }}
          anchor={refs[menu.which].current}
          items={rows[menu.which].map((r) => ({
            label: r.label,
            line: r.line,
            checked: r.checked,
            onClick: () => {
              onPick({ ...picks, [menu.which]: r.value });
              setMenu(null);
            },
          }))}
        />
      )}
    </span>
  );
}
