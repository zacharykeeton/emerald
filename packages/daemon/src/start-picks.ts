// The flags a resume leaves out of a Claude's own args (M9 fix 1283), with
// the value after each. Read on Claude Code 2.1.358: a bare --resume brings
// the conversation back on the model it was last on, so the flag it was
// started with would undo a /model since. It does not bring the effort back
// (a session started at low resumed at the saved level), so --effort stays.
export const RESUME_DROPS: readonly string[] = ['--model'];

// The args without the listed flags: a flag with the item after it, its
// --flag=value form as one item, every occurrence. Nothing from a bare -- on
// is a flag, and an item that only begins with the word (a first prompt,
// `--model is broken`) is not one either.
export function withoutStartPicks(args: readonly string[], flags: readonly string[] = RESUME_DROPS): string[] {
  const out: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === '--') return [...out, ...args.slice(i)];
    if (flags.includes(a)) {
      // The value goes with it, unless what follows is the bare --.
      if (args[i + 1] !== '--') i++;
      continue;
    }
    if (flags.some((f) => a.startsWith(`${f}=`))) continue;
    out.push(a);
  }
  return out;
}
