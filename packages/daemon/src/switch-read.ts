import { liveSwitchDialog } from '@emerald/shared';
import { TRUST_READ_MS } from './trust-read.ts';

export interface SwitchReadOptions {
  read: () => Promise<{ rows: string[] }>;
  gate: () => 'look' | 'switch' | null;
  apply: (shown: boolean) => void;
  delayMs?: number;
  maxWaitMs?: number;
}

// M9 fix 1247: a working Claude's spinner redraws without a pause, so a
// read waits at most this long after the first output it has not read.
export const SWITCH_READ_MAX_MS = 1000;

// M9 fix 976: Claude Code's switch confirmation, read off the screen, since
// no hook fires while it is up; since fix 1247 at rest or mid-turn, the
// turn streaming on behind a dialog raised while it works. The gate says
// what the record is waiting to learn: `look` whether the dialog is up,
// `switch` whether it has gone, null nothing. A read follows a pause in the
// output, or at most maxWaitMs after the first output not yet read. One
// read in flight at a time; output during a read schedules one more after
// it, as TrustRead does.
export class SwitchRead {
  private timer: NodeJS.Timeout | null = null;
  private firstAt: number | null = null;
  private reading = false;
  private again = false;
  private disposed = false;
  private readonly delayMs: number;
  private readonly maxWaitMs: number;
  private readonly opts: SwitchReadOptions;

  constructor(opts: SwitchReadOptions) {
    this.opts = opts;
    this.delayMs = opts.delayMs ?? TRUST_READ_MS;
    this.maxWaitMs = opts.maxWaitMs ?? SWITCH_READ_MAX_MS;
  }

  poke(): void {
    if (this.disposed) return;
    if (this.reading) {
      this.again = true;
      return;
    }
    if (this.timer !== null) clearTimeout(this.timer);
    const now = Date.now();
    this.firstAt ??= now;
    const wait = Math.max(0, Math.min(now + this.delayMs, this.firstAt + this.maxWaitMs) - now);
    this.timer = setTimeout(() => {
      this.timer = null;
      this.firstAt = null;
      void this.run();
    }, wait);
  }

  dispose(): void {
    this.disposed = true;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private async run(): Promise<void> {
    if (this.disposed) return;
    this.reading = true;
    try {
      const { rows } = await this.opts.read();
      if (this.disposed) return;
      const gate = this.opts.gate();
      const shown = liveSwitchDialog(rows) !== null;
      if (gate === 'look' && shown) this.opts.apply(true);
      else if (gate === 'switch' && !shown) this.opts.apply(false);
    } catch {
      // A screen that could not be read says nothing either way.
    } finally {
      this.reading = false;
      if (this.again) {
        this.again = false;
        this.poke();
      }
    }
  }
}
