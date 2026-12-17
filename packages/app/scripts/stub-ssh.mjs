// A stand-in for ssh.exe (M9 fix 1082), run by the app's main process
// through EMERALD_SSH under verify:remote. It takes ssh's argv (each -o
// pair, the destination, then the command's words), logs the argv, and
// plays a host on this box: by default a Windows host whose sshd runs
// PowerShell 5.1, home EMERALD_STUB_HOME. Its mode is EMERALD_STUB_SSH_MODE
// when set (a run by hand), else the destination's entry in the JSON file
// EMERALD_STUB_SSH_MODES names (main's environment is fixed at launch, so a
// script changes the mode by rewriting that file), else powershell:
//   powershell  answers the two probes as wfs-db does and runs any other
//               command through powershell.exe -Command, as sshd does; a
//               relay whose kit node does not exist yet runs this checkout's
//               CLI relay instead, on the stub daemon's pipe
//   hostkey     an unknown host key: ssh's two lines, exit 255
//   down        a refused connection, exit 255
//   nokit       a relay whose node is not there: PowerShell's line, exit 1
//   linux       answers the sh probe as a Linux host
//   cmd         a Windows host whose sshd runs cmd.exe: cmd's own answers to the two probes, and every other command run through cmd.exe /c as sshd runs it, so the third probe and each wrapped command meet a real cmd and a real powershell -EncodedCommand
// A run with -N and -L (M9 fix 1257, a remote pane's loopback link) is a
// forward in every mode but hostkey and down: it listens on the local spec
// and pipes each connection to the target on this box, as sshd would on the
// host, and a local port already taken exits 255 with OpenSSH's three lines
// under ExitOnForwardFailure.
// Every command it runs gets the stub home as USERPROFILE, HOME and
// HOMEPATH, an SSH_CONNECTION as sshd's, and a Claude config under it, so the kit's hooks install never
// writes the harness's settings or the person's; EMERALD_HOME and
// EMERALD_PIPE are removed, as on a real host.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..');
const argv = process.argv.slice(2);
let i = 0;
let forwardOnly = false;
let forwardSpec = null;
// Each -o pair skipped, -N noted, the -L spec kept, then the destination.
for (;;) {
  if (argv[i] === '-o') i += 2;
  else if (argv[i] === '-N') {
    forwardOnly = true;
    i += 1;
  } else if (argv[i] === '-L') {
    forwardSpec = argv[i + 1] ?? '';
    i += 2;
  } else break;
}
if (!forwardOnly) forwardSpec = null;
const dest = argv[i] ?? '';
const words = argv.slice(i + 1);
const command = words.join(' ');
const H = process.env['EMERALD_STUB_HOME'] ?? '';
if (H === '') {
  process.stderr.write('stub-ssh: EMERALD_STUB_HOME is not set\n');
  process.exit(2);
}
fs.mkdirSync(H, { recursive: true });
// PowerShell 5.1 keeps its module analysis cache under LocalApplicationData, which answers an empty string, and so the working folder, while USERPROFILE has no AppData\Local (M9 fix 1120).
fs.mkdirSync(path.join(H, 'AppData', 'Local'), { recursive: true });
fs.appendFileSync(path.join(H, 'stub-ssh.log'), `${new Date().toISOString()} ${JSON.stringify(argv)}\n`);

function modeOf() {
  const forced = process.env['EMERALD_STUB_SSH_MODE'];
  if (forced !== undefined && forced !== '') return forced;
  const file = process.env['EMERALD_STUB_SSH_MODES'];
  if (file !== undefined) {
    try {
      const modes = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (typeof modes[dest] === 'string') return modes[dest];
    } catch {
      // No file or not JSON: the default.
    }
  }
  return 'powershell';
}

const env = { ...process.env, USERPROFILE: H, HOME: H, HOMEPATH: H, SSH_CONNECTION: '127.0.0.1 50022 127.0.0.1 22', CLAUDE_CONFIG_DIR: path.join(H, '.claude'), CLAUDE_SETTINGS: path.join(H, '.claude', 'settings.json') };
delete env['EMERALD_HOME'];
delete env['EMERALD_PIPE'];
// A real Windows host's sshd finds Windows' own tar.exe (bsdtar) first; a
// run started from Git Bash hands this stub Git's usr\bin ahead of it, whose
// GNU tar reads the C: of the kit's archive path as a host (M9 fix 1241).
const pathKey = Object.keys(env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
env[pathKey] = `${path.join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32')};${env[pathKey] ?? ''}`;

// Whether a command is a relay, and its node and home words: the relay's
// first quoted word is the kit's node, then its CLI, then --home. A function
// of the text, so the cmd mode reads a decoded -EncodedCommand the same way.
function relayReads(text) {
  const isRelay = / relay /.test(` ${text} `);
  const quoted = [...text.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
  const home = /--home ("[^"]*"|\S+)/.exec(text);
  return { isRelay, nodeWord: quoted[0] ?? '', homeWord: home === null ? '' : home[1].replace(/^"|"$/g, '') };
}
const { isRelay, nodeWord, homeWord } = relayReads(command);

function run(exe, args, opts = {}) {
  const child = spawn(exe, args, { stdio: 'inherit', env, windowsHide: true, ...opts });
  child.on('exit', (code) => process.exit(code ?? 1));
  child.on('error', (err) => {
    process.stderr.write(`stub-ssh: ${err.message}\n`);
    process.exit(1);
  });
}

function writePid() {
  fs.writeFileSync(path.join(H, 'stub-ssh.pid'), String(process.pid));
}

const mode = modeOf();
if (mode === 'hostkey') {
  process.stderr.write(`No ED25519 host key is known for ${dest} and you have requested strict checking.\r\n`);
  process.stderr.write('Host key verification failed.\r\n');
  process.exit(255);
}
if (mode === 'down') {
  process.stderr.write(`ssh: connect to host ${dest} port 22: Connection refused\r\n`);
  process.exit(255);
}
if (mode === 'linux' && command === 'uname -sm; echo $HOME') {
  // A Unix home, as a Linux host has: the kit's sh probe takes a second
  // line that starts with / and nothing else, so the stub's own Windows
  // home here would read as no answer and fall through to PowerShell's.
  process.stdout.write('Linux x86_64\n/home/verify\n');
  process.exit(0);
}
if (forwardSpec !== null) {
  runForward(forwardSpec);
} else if (mode === 'cmd') {
  // M9 fix 1204: cmd's own answers to the two probes, scripted since this
  // box's PATH holds Git's uname, which a real host's cmd does not.
  if (command === 'uname -sm; echo $HOME') {
    process.stderr.write("'uname' is not recognized as an internal or external command,\r\noperable program or batch file.\r\n");
    process.exit(1);
  }
  if (command === '$env:PROCESSOR_ARCHITECTURE; $HOME') {
    process.stderr.write('The filename, directory name, or volume label syntax is incorrect.\r\n');
    process.exit(1);
  }
  const prefix = 'powershell -NoProfile -NonInteractive -EncodedCommand ';
  const reads = command.startsWith(prefix) ? relayReads(Buffer.from(command.slice(prefix.length), 'base64').toString('utf16le')) : { isRelay: false, nodeWord: '', homeWord: '' };
  if (reads.isRelay && !fs.existsSync(reads.nodeWord)) {
    writePid();
    run(process.execPath, [path.join(repo, 'packages', 'cli', 'dist', 'main.js'), 'relay', '--home', reads.homeWord, '--pipe', process.env['EMERALD_STUB_PIPE'] ?? '']);
  } else {
    if (reads.isRelay) writePid();
    // As sshd runs it: cmd.exe /c and the line verbatim, so a command the app forgot to wrap fails here as on a real host.
    run('cmd.exe', ['/c', command], { windowsVerbatimArguments: true });
  }
} else {
  runPowerShellHost();
}

// The PowerShell host and its nokit mode (every mode but cmd that has not
// exited above).
function runPowerShellHost() {
  if (mode === 'nokit' && isRelay) {
    process.stderr.write(`& : The term '${nodeWord}' is not recognized as the name of a cmdlet, function, script file, or operable program.\r\n`);
    process.exit(1);
  }
  if (command === 'uname -sm; echo $HOME') {
    // PowerShell 5.1 runs the sh probe too: uname is not found, echo $HOME
    // prints the home, and the exit follows the last statement (wfs-db's
    // answer, 2026-11-05); the probe is told apart by its line count.
    process.stderr.write("uname : The term 'uname' is not recognized as the name of a cmdlet, function, script file, or operable program.\r\n");
    process.stdout.write(`${H}\r\n`);
    process.exit(0);
  }
  if (command === '$env:PROCESSOR_ARCHITECTURE; $HOME') {
    process.stdout.write(`${process.env['PROCESSOR_ARCHITECTURE'] ?? 'AMD64'}\r\n${H}\r\n`);
    process.exit(0);
  }
  if (isRelay && !fs.existsSync(nodeWord)) {
    // No kit copied yet: this checkout's CLI stands in for it, on the stub
    // daemon's own pipe.
    writePid();
    run(process.execPath, [path.join(repo, 'packages', 'cli', 'dist', 'main.js'), 'relay', '--home', homeWord, '--pipe', process.env['EMERALD_STUB_PIPE'] ?? '']);
  } else {
    if (isRelay) writePid();
    run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command]);
  }
}

// M9 fix 1257: ssh -N -L 127.0.0.1:<local>:<target>:<remote>, played on this
// box: a listener on the local port, each connection piped both ways to the
// target (Node 24 tries both families for localhost, as sshd tries each
// address), a refused target logged as ssh logs it and that socket ended.
function runForward(spec) {
  const m = /^127\.0\.0\.1:(\d+):(\[[^\]]+\]|[^:]+):(\d+)$/.exec(spec);
  if (m === null) {
    process.stderr.write(`Bad local forwarding specification '${spec}'\r\n`);
    process.exit(255);
  }
  const local = Number(m[1]);
  const target = m[2].replace(/^\[|\]$/g, '');
  const remote = Number(m[3]);
  const server = net.createServer((sock) => {
    const up = net.connect({ host: target, port: remote });
    up.once('connect', () => {
      sock.pipe(up);
      up.pipe(sock);
    });
    up.once('error', () => {
      process.stderr.write('channel 2: open failed: connect failed: Connection refused\r\n');
      sock.destroy();
    });
    sock.once('error', () => up.destroy());
  });
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      process.stderr.write(`bind [127.0.0.1]:${local}: Address already in use\r\n`);
      process.stderr.write(`channel_setup_fwd_listener_tcpip: cannot listen to port: ${local}\r\n`);
      process.stderr.write('Could not request local forwarding.\r\n');
    } else {
      process.stderr.write(`stub-ssh: ${err.message}\r\n`);
    }
    process.exit(255);
  });
  server.listen({ host: '127.0.0.1', port: local, exclusive: true });
}
