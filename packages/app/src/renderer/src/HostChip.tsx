// The chip that marks a thing as living on another machine (M9 fix 1089):
// a pane's title, a lower-list row of the empty pane and the Files tab's note.
// The title's alone has a menu (M9 fix 1285), the ports forwarded from the
// host.
import { useEffect, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';
import { Menu } from './Menu.tsx';
import { forwardMenuItems, hostChipMenuTitle } from './host-forward-model.ts';
import { hostChipTitle } from './host-marks-model.ts';

interface Props {
  name: string;
  destination: string;
}

export function HostChip({ name, destination, menu }: Props & { menu?: boolean }) {
  if (menu === true) return <HostChipWithMenu name={name} destination={destination} />;
  return (
    <span className="host-chip" title={hostChipTitle(name, destination)}>
      {name}
    </span>
  );
}

// Main holds the forwards, for every window, so the list is asked for at the
// click and the menu drawn when it arrives. The menu portals to the body
// (Menu.tsx), but a React event from it still bubbles through this span into
// the title, as in PaneModelMenu.tsx: a click from it toggles nothing and a
// press from it stops here, or it would start the title's drag. A press on
// the chip goes on, so the title is still dragged by it.
function HostChipWithMenu({ name, destination }: Props) {
  const chipRef = useRef<HTMLSpanElement>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; forwards: Array<{ remote: number; local: number }> } | null>(null);
  // The latest click's number: an answer to an earlier one, or to one from
  // before the host changed, opens nothing.
  const asked = useRef(0);
  useEffect(() => {
    asked.current += 1;
    setMenu(null);
  }, [name]);
  const onChip = (ev: ReactMouseEvent) => ev.target instanceof Node && chipRef.current !== null && chipRef.current.contains(ev.target);
  const close = () => setMenu(null);
  const open = async () => {
    const n = ++asked.current;
    try {
      const forwards = await window.emerald.hostForwards(name);
      const el = chipRef.current;
      if (el === null || n !== asked.current) return;
      const r = el.getBoundingClientRect();
      setMenu({ x: r.left, y: r.bottom, forwards });
    } catch (err) {
      console.warn('[emerald] the forwards of a host could not be listed', err);
    }
  };
  const stop = (remote: number) => {
    close();
    window.emerald.hostForwardStop(name, remote).catch((err: unknown) => console.warn('[emerald] a forward could not be stopped', err));
  };
  return (
    <span
      ref={chipRef}
      className="host-chip host-forward-chip"
      title={hostChipMenuTitle(name, destination)}
      onClick={(ev) => {
        if (!onChip(ev)) return;
        if (menu !== null) close();
        else void open();
      }}
      onMouseDown={(ev) => {
        if (!onChip(ev)) ev.stopPropagation();
      }}
    >
      {name}
      {menu !== null && <Menu x={menu.x} y={menu.y} items={forwardMenuItems(name, menu.forwards, stop)} onClose={close} className="host-forward-menu" data={{ menu: 'host-forwards' }} anchor={chipRef.current} />}
    </span>
  );
}
