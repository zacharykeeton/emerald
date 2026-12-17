// M9 fix 1245: a window answers a program's terminal query once, live, and
// never from a replay or from a second pane on the same session.
//
// A reply written late or a second time reaches the program as typed
// input on every ConPTY (the drafter's probe read `ESC[?1;2c ESC[9;9R` in a
// child's stdin), so a reload that parsed the ring's old DA1 again would
// type garbage into the shell or into Claude's box. The daemon answers a
// query whose output arrived with no window attached; a window answers
// only what it parses live, as the attachment's first handle, the same
// rule as fix 1091's OSC 52 copy (FeedHandle.copies).

interface FunctionIdentifier {
  prefix?: string;
  intermediates?: string;
  final: string;
}

// The slice of xterm's parser this needs, so @xterm/xterm and
// @xterm/headless both fit and a test can hand in a recorder.
export interface ReplyParser {
  registerCsiHandler(id: FunctionIdentifier, callback: (params: (number | number[])[]) => boolean | Promise<boolean>): { dispose(): void };
  registerDcsHandler(id: FunctionIdentifier, callback: (data: string, params: (number | number[])[]) => boolean | Promise<boolean>): { dispose(): void };
  registerOscHandler(ident: number, callback: (data: string) => boolean | Promise<boolean>): { dispose(): void };
}

// The queries xterm answers by writing to its onData: DA1, DA2 and DA3,
// DSR (5n, 6n) and DECXCPR (?6n), DECRQM in both forms, and DECRQSS.
export const REPLY_CSI: readonly FunctionIdentifier[] = [
  { final: 'c' },
  { prefix: '>', final: 'c' },
  { prefix: '=', final: 'c' },
  { final: 'n' },
  { prefix: '?', final: 'n' },
  { intermediates: '$', final: 'p' },
  { prefix: '?', intermediates: '$', final: 'p' },
];
export const REPLY_DCS: readonly FunctionIdentifier[] = [{ intermediates: '$', final: 'q' }];
// The colour queries: a palette entry, the foreground, the background and
// the cursor. Only a query (`?`) is held; a colour that is set goes through.
export const REPLY_OSC: readonly number[] = [4, 10, 11, 12];

// Registers handlers that swallow each query unless `answers()` says this
// terminal is the one to answer now. A handler returning true has handled
// the sequence, so xterm's own reply never runs; false lets it through.
export function holdReplies(term: { parser: ReplyParser }, answers: () => boolean): void {
  for (const id of REPLY_CSI) term.parser.registerCsiHandler(id, () => !answers());
  for (const id of REPLY_DCS) term.parser.registerDcsHandler(id, () => !answers());
  for (const ident of REPLY_OSC) term.parser.registerOscHandler(ident, (data) => data.includes('?') && !answers());
}
