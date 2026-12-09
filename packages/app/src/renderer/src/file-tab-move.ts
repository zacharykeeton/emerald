import { isDirty } from './file-edits.ts';
import { handOverModel } from './monaco.ts';
import { closeFileTab } from './ui.ts';

// M9 fix 1218: a file tab dropped as a pane is a move: once the drop has
// landed (landed, the pane's id, or null when it changed nothing), the
// model is handed to the pane and the tab closes without the unsaved ask,
// since the pane shows the same model. closeFile's own rule picks what is
// in front after: the window stays where it was.
export function closeMovedFileTab(path: string, landed: string | null): void {
  if (landed === null) return;
  handOverModel(path);
  closeFileTab(path, true);
}

// M9 fix 1225: a file tab dropped past the window's edge, onto another
// window or onto none, landed in another renderer, which has its own
// Monaco model read from disk. So the tab closes only when the file has
// no unsaved edits at the moment the answer arrives: edits cannot travel,
// and a dirty tab keeps them and their undo history here. Nothing is
// handed over, since no pane in this window keeps the model.
export function closeFileTabMovedOut(path: string, landed: string | null): void {
  if (landed === null || isDirty(path)) return;
  closeFileTab(path, true);
}
