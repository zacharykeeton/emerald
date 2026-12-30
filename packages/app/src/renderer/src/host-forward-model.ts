// M9 fix 1285: what the menu under a pane title's host chip says, the ports
// forwarded from that host with a stop each. Pure, so node --test reads it;
// the chip is HostChip.tsx.
import type { MenuHeading, MenuItem } from './Menu.tsx';
import { hostChipTitle } from './host-marks-model.ts';

export function hostChipMenuTitle(name: string, destination: string): string {
  return `${hostChipTitle(name, destination)}; click for the ports forwarded from it`;
}

// The heading, then a row per forward in the order main lists them (by the
// port on the host), or one disabled row saying how a forward is made.
export function forwardMenuItems(name: string, forwards: ReadonlyArray<{ remote: number; local: number }>, stop: (remote: number) => void): Array<MenuHeading | MenuItem> {
  const heading: MenuHeading = { heading: `Ports forwarded from ${name}` };
  if (forwards.length === 0) return [heading, { label: `None: Ctrl+click a localhost link in a pane on ${name}`, disabled: true, onClick: () => {} }];
  return [
    heading,
    ...forwards.map(
      ({ remote, local }): MenuItem => ({
        label: `Stop forwarding port ${remote}`,
        line: `opens here at 127.0.0.1:${local}`,
        title: `Ends this forward. A page open on 127.0.0.1:${local} cannot load again until you Ctrl+click its link in the pane.`,
        onClick: () => stop(remote),
      }),
    ),
  ];
}
