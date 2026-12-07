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
