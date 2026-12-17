import { Limits } from '@emerald/shared';
import type { ServerMessage, SessionInfo } from '@emerald/shared';
import type { PipeClient } from '@emerald/shared/pipe-client';
import { CliError, EXIT } from './cli-error.ts';
import { shortId } from './resolve.ts';
import { SPAWN_COLS, SPAWN_ROWS } from './spawn.ts';

const down = (s: SessionInfo) => s.state === 'asleep' || s.state === 'waking';

// M9 fix 1255: a session asleep or waking is woken with claude --resume and
// waited on until it is up, so emmer send and emmer prompt reach a live
// Claude. Any other session is answered as it is. A wake that ends exited
// throws with its reason; one past the deadline throws as a timeout.
export async function wakeAndWait(client: PipeClient, found: SessionInfo, timeoutMs: number = Limits.wakeTimeoutMs + 5000): Promise<SessionInfo> {
  if (!down(found)) return found;
  const name = `${shortId(found.id)} ${found.name}`;
  const failed = (s: SessionInfo) => new CliError(`${name} did not wake: ${s.sleep?.failed ?? 'the process exited'}`);
  // Subscribed before the wake, so no change falls between the two.
  await client.request('subscribe', { topics: ['sessions'] });
  return await new Promise<SessionInfo>((resolve, reject) => {
    let timer: NodeJS.Timeout | null = null;
    const finish = (err: Error | null, s?: SessionInfo) => {
      if (timer !== null) clearTimeout(timer);
      client.off('message', onMessage);
      client.off('close', onClose);
      if (err !== null) reject(err);
      else resolve(s!);
    };
    const settle = (s: SessionInfo) => {
      if (s.state === 'exited') finish(failed(s));
      else if (!down(s)) finish(null, s);
    };
    const onMessage = (msg: ServerMessage) => {
      if (msg.type === 'session.changed' && msg.session.id === found.id) settle(msg.session);
      else if (msg.type === 'session.removed' && msg.sessionId === found.id) finish(new CliError(`${name} was removed while waking`));
    };
    const onClose = () => finish(new CliError(`the daemon closed the connection while ${name} was waking`));
    client.on('message', onMessage);
    client.on('close', onClose);
    timer = setTimeout(() => finish(new CliError(`timed out after ${timeoutMs} ms waiting for ${name} to wake`, EXIT.timeout)), timeoutMs);
    client.request('session.wake', { sessionId: found.id, cols: SPAWN_COLS, rows: SPAWN_ROWS }).then(
      (reply) => settle(reply.session),
      (err: unknown) => finish(err instanceof Error ? err : new Error(String(err))),
    );
  });
}
