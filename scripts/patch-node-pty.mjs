// The root postinstall (M9 fixes 1156 and 1276): lays emerald's three files
// from scripts/node-pty/lib over node-pty 1.1.0's. The two conout files make
// every pty of a process drain its output through one shared worker thread
// where node-pty starts one per pty (about 11 MB each, and never freed for a
// pty that exits on its own); the pty agent never ends a process by a bare
// pid when a session closes. Copied on every platform, though only Windows
// loads the files, so the stage's check is one rule everywhere.
//
// It never fails an install: a missing node-pty, another version or a
// throw prints one line and exits 0, and packages/app/scripts/stage.mjs is
// what refuses to stage without the files.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const NODE_PTY_VERSION = '1.1.0';
// rel is a path under node-pty's lib/, mark the text that says the file there
// is emerald's.
export const LAID_FILES = [
  { rel: 'windowsConoutConnection.js', mark: 'emerald fix 1156' },
  { rel: 'worker/conoutSocketWorker.js', mark: 'emerald fix 1156' },
  { rel: 'windowsPtyAgent.js', mark: 'emerald fix 1276' },
];

// version: the installed package.json's, or null when node-pty is not there.
// installed, ours: the texts in LAID_FILES order, installed entries null when
// missing.
export function planCopy({ version, installed, ours }) {
  if (version === null) return 'missing';
  if (version !== NODE_PTY_VERSION) return 'version';
  if (installed.every((text, i) => text !== null && text === ours[i])) return 'already';
  return 'copy';
}

function main() {
  // The root from this file, never the cwd: npm runs a postinstall at the
  // root, but a person may run it from anywhere.
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const nodePty = path.join(root, 'node_modules', 'node-pty');
  const pkg = path.join(nodePty, 'package.json');
  const version = fs.existsSync(pkg) ? JSON.parse(fs.readFileSync(pkg, 'utf8')).version : null;
  const readOr = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null);
  const oursPaths = LAID_FILES.map(({ rel }) => path.join(root, 'scripts', 'node-pty', 'lib', rel));
  const installedPaths = LAID_FILES.map(({ rel }) => path.join(nodePty, 'lib', rel));
  const ours = oursPaths.map((f) => fs.readFileSync(f, 'utf8'));
  const installed = version === null ? LAID_FILES.map(() => null) : installedPaths.map(readOr);
  const plan = planCopy({ version, installed, ours });
  if (plan === 'missing') {
    console.log('patch-node-pty: node_modules/node-pty is not installed; nothing to patch');
  } else if (plan === 'version') {
    console.log(`patch-node-pty: node-pty is ${version}, not ${NODE_PTY_VERSION}; left as it is (fixes 1156, 1276)`);
  } else if (plan === 'copy') {
    for (let i = 0; i < LAID_FILES.length; i++) {
      fs.mkdirSync(path.dirname(installedPaths[i]), { recursive: true });
      fs.copyFileSync(oursPaths[i], installedPaths[i]);
    }
    console.log("patch-node-pty: emerald's conout worker and pty agent laid over node-pty (fixes 1156, 1276)");
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    main();
  } catch (err) {
    console.log(`patch-node-pty: could not patch (${err?.message ?? err}); left as it is (fixes 1156, 1276)`);
  }
  process.exit(0);
}
