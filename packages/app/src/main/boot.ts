// What the app's exe loads first (package.json's main, M9 fix 1262). A
// packaged Electron loads its main whatever its arguments say, and index.ts
// takes the single-instance lock and opens the pipe at its top level, so the
// windowless keep-awake holder is told apart here, before any of it runs.
//
// The load is synchronous, through a require of its own rather than an
// import the bundler would hoist or split, so the window's work before
// `ready` (the lock, the command line switches) still runs before it.
import { createRequire } from 'node:module';
import { KEEP_AWAKE_HOLDER_FLAG } from './holder-flag.ts';

const load = createRequire(__filename);
if (process.argv.includes(KEEP_AWAKE_HOLDER_FLAG)) load('./keep-awake-holder.js');
else load('./index.js');
