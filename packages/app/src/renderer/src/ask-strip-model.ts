// M9 fix 1249: what the ask's strip keeps as the keyboard's last holder while it is up. A newer holder replaces the kept one; nothing, the body or a node of the strip itself never does.
export function nextHolder<T>(kept: T | null, seen: T | null, notAHolder: (el: T) => boolean): T | null {
  return seen === null || notAHolder(seen) ? kept : seen;
}

// M9 fix 1249: whom to give the keyboard back to after a pick, or null. The kept holder, while it is still in the document, is not already the active element, and nothing else holds the keyboard (the active element is nothing or the body).
export function giveBackTo<T extends { isConnected: boolean }>(kept: T | null, active: T | null, body: T | null): T | null {
  if (kept === null || !kept.isConnected || kept === active) return null;
  return active === null || active === body ? kept : null;
}
