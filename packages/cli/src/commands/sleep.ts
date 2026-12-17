import { parse, positionals } from '../args.ts';
import { CliError } from '../cli-error.ts';
import { printJson, println } from '../command.ts';
import type { Command } from '../command.ts';
import { connectHello, findSessionHinted } from '../connect.ts';
import { shortId } from '../resolve.ts';

// The daemon level that knows session.sleep (M9 fix 1256).
const SLEEP_LEVEL = 88;

const options = {
  json: { type: 'boolean', default: false },
} as const;

// M9 fix 1256: the hand form of the sleep. The daemon runs the gate with
// the pressure, the age and the shown-pane rule skipped, and refuses with
// its words otherwise.
const command: Command = {
  name: 'sleep',
  summary: "end an idle Claude session's process now; any touch wakes it with claude --resume",
  usage: 'emmer sleep <session> [--json]\na Claude session at done or idle only; emmer send, prompt or focus, or a click on its row, wakes it',
  async run(argv) {
    const parsed = parse(argv, options);
    const { session } = positionals(parsed, ['session']);
    const { client, hello } = await connectHello();
    try {
      if ((hello.featureLevel ?? 1) < SLEEP_LEVEL) throw new CliError('emmerd is older than this emmer; restart it (emmer daemon stop) to put a session to sleep');
      const found = await findSessionHinted(client, session);
      let slept;
      try {
        slept = (await client.request('session.sleep', { sessionId: found.id })).session;
      } catch (err) {
        const code = (err as { code?: unknown }).code;
        if (code === 'bad-request') throw new CliError(`${shortId(found.id)} ${found.name} cannot sleep: ${(err as Error).message}`);
        throw err;
      }
      if (parsed.values.json) printJson(slept);
      else println(`${shortId(slept.id)} ${slept.name} is asleep`);
    } finally {
      client.close();
    }
  },
};

export default command;
