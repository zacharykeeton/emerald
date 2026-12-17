// A stand-in for claude (M9 fixes 1254 to 1256), for verify:sleep: the
// verify copies it beside a claude.cmd of npm's shape in a stub folder at
// the head of the window's PATH, with every folder holding a claude.exe
// dropped and the home pointed under the harness home, so the daemon's
// findClaude resolves the shim to node on this script and no sleep the
// verify drives ever ends the person's own claude.
//
// It takes the session id from --resume <id>, else a fresh uuid; writes
// transcripts/<id>.jsonl beside itself (one user line) when absent; draws
// on a cleared screen `sleep-claude <id> <startup|resume>`, a rule, `❯ `
// and a rule, the gate's empty prompt box; echoes each printable key after
// the ❯ and appends every key it reads to keys-<id>.log; and posts its
// SessionStart to the daemon's sink with the stamped session, port and
// token. Enter posts UserPromptSubmit and, 300 ms later, a Stop whose
// reply is `echo: <line>`, and redraws an empty box. Escape clears the box.
// On --resume it prints `No conversation found with session ID: <id>` and
// exits 1 when fail-resume is beside it, and draws the box and never posts
// when hang-resume is.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const at = argv.indexOf('--resume');
const resume = at !== -1 && typeof argv[at + 1] === 'string';
const id = resume ? argv[at + 1] : randomUUID();
fs.appendFileSync(path.join(here, 'sleep-claude.log'), JSON.stringify({ pid: process.pid, argv, id, at: Date.now() }) + '\n');

if (resume && fs.existsSync(path.join(here, 'fail-resume'))) {
  process.stdout.write(`No conversation found with session ID: ${id}\r\n`);
  setTimeout(() => process.exit(1), 100);
} else {
  run();
}

function run() {
  const transcripts = path.join(here, 'transcripts');
  fs.mkdirSync(transcripts, { recursive: true });
  const transcript = path.join(transcripts, `${id}.jsonl`);
  if (!fs.existsSync(transcript)) fs.writeFileSync(transcript, JSON.stringify({ type: 'user', message: { role: 'user', content: 'hello' } }) + '\n');
  const hang = resume && fs.existsSync(path.join(here, 'hang-resume'));
  const rule = '─'.repeat(40);
  let typed = '';
  const draw = () => process.stdout.write(`\x1b[2J\x1b[Hsleep-claude ${id} ${resume ? 'resume' : 'startup'}\r\n${rule}\r\n❯ ${typed}\r\n${rule}\r\n`);
  const post = async (name, extra = {}) => {
    if (hang) return;
    const port = process.env['EMERALD_HOOK_PORT'];
    const token = process.env['EMERALD_HOOK_TOKEN'];
    const session = process.env['EMERALD_SESSION_ID'];
    if (!port || !token || !session) return;
    try {
      await fetch(`http://127.0.0.1:${port}/hook`, {
        method: 'POST',
        headers: { 'X-Emerald-Token': token, 'X-Emerald-Session': session },
        body: JSON.stringify({ hook_event_name: name, session_id: id, cwd: process.cwd(), transcript_path: transcript, ...extra }),
      });
    } catch {
      // The sink is gone; the stand-in carries on.
    }
  };
  draw();
  void post('SessionStart', { source: resume ? 'resume' : 'startup' });
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  process.stdin.setEncoding('utf8');
  const keys = path.join(here, `keys-${id}.log`);
  process.stdin.on('data', (chunk) => {
    fs.appendFileSync(keys, chunk);
    for (let i = 0; i < chunk.length; i++) {
      const c = chunk[i];
      if (c === '\x1b') {
        // A CSI (a terminal's answer, an arrow) is read whole and ignored; a lone Escape clears the box.
        if (chunk[i + 1] === '[') {
          i += 2;
          while (i < chunk.length && !(chunk.charCodeAt(i) >= 0x40 && chunk.charCodeAt(i) <= 0x7e)) i++;
        } else {
          typed = '';
          draw();
        }
      } else if (c === '\r' || c === '\n') {
        const line = typed;
        typed = '';
        draw();
        void post('UserPromptSubmit', { prompt: line });
        setTimeout(() => void post('Stop', { last_assistant_message: `echo: ${line}`, background_tasks: [], session_crons: [] }), 300);
      } else if (c === '\x7f' || c === '\b') {
        typed = typed.slice(0, -1);
        draw();
      } else if (c === '\x03') {
        process.exit(130);
      } else if (c >= ' ') {
        typed += c;
        draw();
      }
    }
  });
  setInterval(() => {}, 1000);
}
