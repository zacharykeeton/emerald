import type { Layout, SingleTree } from './layout.ts';
import type { SavedPrompt } from './prompts.ts';
import type { FolderLabel, FormerFolders } from './folders.ts';
import type { ActivitySession, ActivityTotals, CappedSpan } from './activity.ts';
import type { LoadSample, SessionInfo, SessionKind, SessionPhase, ShellId, ShellOption } from './session.ts';
import type { UpdateState } from './update.ts';
import type { ConflictReport } from './conflicts.ts';
import type { BrowserAnswer, BrowserFilter, BrowserVerb } from './browser-drive.ts';
import type { KeepAwakeMode } from './keep-awake.ts';

export const PROTOCOL_VERSION = 1;

// Bumped whenever a new daemon build changes what a session reports, so a
// window can tell that the daemon it found (which survives an app upgrade
// on purpose) is an older build and offer a restart. The protocol version
// above stays put so that daemon still answers hello.
//   1: through M9 fix 7
//   2: fix 8, branch and the last turn on SessionInfo
//   3: fix 14, shells started by the daemon report their folder
//   4: M16, model and contextPercent on SessionInfo from the status line
//   5: M17, pty.screen, session.read since, the activity topic
//   6: M18, comment and phase on SessionInfo, session.set
//   7: M24, color on SessionInfo
//   8: M29, color on session.set
//   9: M30, the waiting state
//  10: M33, title on SessionInfo from the terminal title
//  11: M36, layout tabs: layout.get and layout.changed carry tabs
//  12: M9 fix 39, model and contextPercent cleared by a shell's SessionEnd and by a resume
//  13: M9 fix 52, waitingOn on SessionInfo, the tasks a waiting session waits on
//  14: M41, the rate topic and pty.rate, the output rate behind the state meter
//  15: M42, contextWindow on SessionInfo, the status line's token counts
//  16: M9 fix 60, groupCwd on SessionInfo, the folder the sidebar groups under
//  17: M46, team on SessionInfo, the subagents and background shells a session sent out
//  18: M47, transcriptPath and liveReply on SessionInfo, the row's agent line off the transcript
//  19: M48, conversation and shellCwd on SessionInfo, a resume picking the conversation up in its folder
//  20: M9 fix 79, liveTool on SessionInfo, the tool call as a verb phrase on the agent line
//  21: M49, commits on SessionInfo, the commits a session made for the Commits tab's lanes
//  22: M56, prompts.list and prompts.set, the saved prompts the box and emmer prompt --saved cycle
//  23: M52, view on a layout pane, a commits view pinned to a folder in place of a session
//  24: M54, activity.spans, the stretches each session spent working, off hooks.jsonl
//  25: M57 and M58, removed sessions kept behind session.list { removed }, the activity log naming them, and commits with an owner from the trailer
//  26: M61, cwd, branch and commits on a team member, a subagent's worktree branch and what it committed there
//  27: M62, agent rows in activity.spans, a subagent's span under its parent with parentId and agentId
//  28: M9 fix 109, agent-permission as a needs-input reason and permission on a team member, a subagent's permission prompt released by its own tool hook
//  29: M65, activity on a team member, the tool phrase of a subagent's latest call
//  30: M66, strip on a commits view, the day's strip above the commits scoped to the folder, all or the pane's tab
//  31: M9 fix 117, startHead on SessionInfo, the commit HEAD was at in the start folder when the session spawned
//  32: M69, an activity view on a layout pane, one window of the activity tab in place of a session
//  33: M9 fix 138, agent on a session's commit, a subagent's commits folded into the record when the member leaves the team
//  34: M9 fix 143, tokens on SessionInfo, the running sum of the status line's counts since the process started
//  35: M73, lastPromptAt and lastReplyAt on SessionInfo, when the last turn's prompt and reply landed
//  36: M9 fix 148, startHead read again where Claude started when SessionStart moves a shell's group folder
//  37: M9 fix 153, tasks on SessionInfo, Claude's own checklist off its TaskCreate, TaskUpdate and TodoWrite calls
//  38: M9 fix 158, liveVerb on SessionInfo, Claude Code's spinner word off the PTY for an empty agent line
//  38: M9 fix 159, pty.screen answers a kept frame for a session whose PTY is gone, and daemon.stop keeps every live one before exiting
//  38: M9 fix 154, costUsd on SessionInfo, Claude Code's own dollars so far off the status line (the batch of fixes 154 to 163 shares the level)
//  38: M9 fix 162, rows on a commits view, the pane's graph as lines alone (the batch of fixes 154 to 163 and M74 shares the level)
//  39: M9 fix 178, graph, scope, folder and layers on a pane's view record, the state a pane opened from the rail keeps; fix 179, chrome on the record
//  39: M9 fix 180, a file view on a pane's record, the kind a file dropped on a pane lands as
//  39: M9 fix 185, spans on SessionInfo, the conversations a session hosted, a /clear closing one and opening the next with its own start commit
//  39: M9 fix 194, folders.list, folders.set and folders.changed, the person's own label on a folder group (the batch of fixes 178 to 194 shares the level)
//  40: M9 fix 196, command on SessionInfo, a shell's last command off the OSC 133 marks its prompt writes, a long one's end at done or errored
//  41: M9 fix 198, touched on SessionInfo, the files the session's own and its members' Edit, Write, MultiEdit and NotebookEdit calls wrote (40 is fix 196's shell command marks)
//  42: M9 fix 215, cwd and groupCwd on ActivitySession, a removed session's folders so the activity view's folder scope keeps its row (the batch of fixes 211 to 227 shares the level)
//  42: M9 fix 217, requests on ActivitySession and requestsSince on activity.spans, each track's request points off its status lines for the window's tokens and cost
//  43: M9 fix 213, scale on a commits view's graph record, the Ctrl+wheel zoom a pane keeps (42 is the fixes 215 to 218 batch's)
//  44: M9 fix 231, debt on ActivitySession, the asked and unread stretches a session spent waiting on the person, beside its working spans
//  45: M9 fix 233, outside on ActivitySession and the unhosted hook post, a Claude emerald did not start credited on the activity view (44 is fix 231's span kinds)
//  46: M9 fix 244, scheme on SessionInfo and session.set, the terminal colour scheme one session wears in place of the window's
//  47: M9 fix 245, presence.away and presence.back, the app's lock, sleep and idle edges written as away lines, and awayMs on ActivitySession, the waiting docked by them (46 is fix 244's scheme on the record)
//  48: M9 fix 250, panes as an activity view's scope on its pane record, the validator taking the third value (46 is fix 244's scheme, 47 fix 245's presence)
//  49: M9 fix 261, here as an activity view's scope on its pane record, the sessions on the panes of the tab holding the pane (48 is fix 250's panes)
//  49: M9 fix 271, update.report, update.state and update.act with the app topic's update.requested push, the badge's clicks relayed from emmer update
//  50: M9 fix 285, usage.capped and usage.freed, the app's usage window edges written as capped lines, capped on activity.spans beside the sessions and cappedMs on ActivitySession, the waiting docked by the bands
//  50: M9 fix 286, remotes on a commits view's graph record, the chip that puts the remote branches on the graph (the batch of fixes 274 to 287 shares the level)
//  51: M9 fix 300, load and loadNames on SessionInfo, the process tree's cpu and memory samples the daemon's load sampler pushes every tick (50 is fix 285's capped and fix 286's remotes)
//  52: M9 fix 320, conflicts.get and conflicts.changed, the merge-tree forecast between live sessions' branches and each branch's base against the default
//  53: M9 fix 341, file.open with the app topic's file.open.requested push, a file opened in the window from emmer open
//  54: M9 fix 360, the daemon reports a shell's /exit without a hook: the prompt's D ending the command whose C opened the open conversation span unbinds the shell
//  55: M9 fix 375, scheme on file.open and its push with file.open.done, the window's answer held for the CLI (emmer open --scheme and --clear-scheme; fix 376's beside shares the level)
//  56: M9 fix 394, agentId on SessionTask, a subagent's own TaskCreate and TaskUpdate read off its hook's agent_id, so the lid can draw a strip per member's checklist
//  57: M9 fix 494, daemonStartedAt on the hello, so a client kills only the daemon it met
//  57: M9 fix 495, home on the hello, and the pipe named per user and per home
//  58: M9 fix 580, the unhosted hook post names its conversation in the body's session_id alone, so claude-hook.cmd posts it with curl and no node
//  58: M9 fix 582, featureLevel on the app's hello, and answered on file.open's reply: every open to windows at 58 waits for file.open.done
//  59: M9 fix 607, historyFrom on activity.spans, the earliest line the daemon's activity log holds, so the view and emmer activity say how far back the history goes
//  59: M9 fix 606, hooks.test and the Test hook event, answered and applied to no session, so emmer hooks status --test proves the hook script, curl, the sink and the pipe in one read
//  60: M9 fix 612, token on the hello, daemon.json's pipeToken, and a hello without it refused and closed
//  61: M9 fix 624, shells on the hello, the shells the daemon found at its start, and shell on session.spawn and SessionInfo, the shell a resume starts again
//  62: M9 fix 649, a cmd row's prompt with Claude bound and a hook landed unbinds the shell, as fix 360's D does for a shell that writes C
//  62: M9 fix 659, the browser view, { kind: 'browser', url } in a layout, and url on file.open and its push, a page opened in a pane from emmer open
//  63: M9 fix 672, browser.run with its browser.requested push and browser.done, a page in a browser pane driven from emmer browser
//  63: M9 fix 673, profile on a browser view, and upload, events and resume on browser.run
//  64: M9 fix 703, sessions.load on the sessions topic, one push per load tick with each sampled session's newest sample and names, to app windows at level 64; an older window gets session.changed per session as before, a CLI none
//  65: M9 fix 766, usage on an activity view's record, false while its usage windows row is hidden, absent while shown
//  65: M9 fix 739, usage.limits on the app topic, the rate limits a hosted session's mod measured, to app windows at level 65
//  65: M9 fix 738, the mod's Spinner, TurnStart and TurnComplete events on the hook sink, an aborted turn putting the row at idle
//  65: M9 fix 741, session.submit and mod.channel with its mod.submit push, a prompt to a Claude session whose emerald mod opened its channel submitted by the mod rather than typed
//  65: M9 fix 742, askedFor on SessionInfo, the tool and its input from the mod's ToolAsk post at a permission ask
//  66: M9 fix 769, transcript.row on the sessions topic, each row of the conversation a hosted session's emerald mod kept (its Append post on the hook sink), to app windows at level 66
//  66: M9 fix 779, ghost on the pty.screen reply, the dim run on Claude Code's prompt row (a suggested prompt, a placeholder or an inline completion), null when there is none
//  66: M9 fix 772, cache on SessionInfo, the prompt cache's TTL, expiry and warmth off the status line's prompt_cache, for the idle compaction's countdown
//  66: M9 fix 773, keepWhole on SessionInfo and session.set, and the hook sink's POST /compact, which the emerald mod asks before a compaction and which skips an idle one of a session marked to keep whole
//  66: M9 fixes 774 to 776, a top-level TurnComplete ending a turn that had no Stop, the mod's ToolRunning moving an answered permission ask back to working, and session.submit held up to 3 s for a hosted Claude's mod channel
//  66: M9 fix 781, submitId on the mod.submit push and the mod's ModSubmit post on the hook sink, session.submit answering typed for a prompt the engine did not enter (a person's Stop standing)
//  67: M9 fix 799, effort on SessionInfo, the session's effort level off the status line's effort.level, null for a model with no effort setting
//  67: M9 fix 800, effort on the activity reply's request points, off the same status line, now kept in hooks.jsonl
//  67: M9 fixes 812 and 813, compactFrom on SessionInfo, the state an idle compaction found, which its PostCompact puts the row back to, and endReason, the reason a Claude session's SessionEnd gave, by which an /exit drops its pane to a shell
//  67: M9 fix 808, needs-input with the reason trust on SessionInfo, a Claude session at its folder's trust dialog read off its screen while starting
//  67: M9 fix 802, needsInputReason question for an AskUserQuestion's PermissionRequest, which a permission_prompt Notification no longer turns back to permission
//  68: M9 fix 830, turn on SessionInfo, the open turn's id off the emerald mod's TurnStart and whether its Stop has landed, by which a late TurnComplete of the turn before ends nothing
//  68: M9 fix 833, session.set taking keepWhole on a shell with Claude running in it, and CLAUDE_CODE_PLUGIN_DIRS on every shell naming the emerald mod first, so a claude typed into an Emerald shell loads the mod
//  69: M9 fix 835, prompt, recent and model on a team member, the first lines of the Agent call's prompt, its last three tool phrases and the model its PostToolUse resolved
//  70: M9 fix 836, activity.totals, one folder's whole-history totals folded on the daemon's side, a total and a row per month with every folder's price beside it, for the Statistics tab
//  71: M9 fix 839, toolbar on a browser view, kept only when false, the pane's toolbar row hidden from its menu
//  72: M9 fix 874, drag on browser.run, a press, a move in ten steps and a release, relayed to app windows at level 72 alone
//  72: M9 fix 875, filter on browser.run and browser.requested, a snapshot's printed rows kept to a name or a region, and the snapshot's region rows (@r1), to app windows at level 72
//  73: M9 fix 865, windows on the layout (each window's tabs and its own current tab, layout.currentTabId the front window's) and window.open, window.close and window.front
//  74: M9 fix 896, a browser view's emerald-file: url and its root, a page from the disk served by the app from the folder the Files rail shows
//  74: M9 fix 915, drag from a point x,y on browser.run, relayed to app windows at level 74 alone
//  74: M9 fix 904, seq on a team member and teamSeq on SessionInfo, each subagent's handle number in spawn order (A3), kept when the members before it are dropped
//  75: M9 fix 935, click and hover from a point x,y on browser.run, relayed to app windows at level 75 alone
//  75: M9 fix 936, browser on file.open and file.open.requested, an absolute .html or .htm path the window renders in a browser pane on emerald-file:, its root the Files rail's folder when the file is under it, else the file's own
//  76: M9 fix 969, openedBy on a browser view, the EMERALD_SESSION_ID of the session whose emmer browser open made the pane, by which emmer browser close puts away only a pane its own session opened
//  76: M9 fix 970, upload with a CSS selector in place of a ref on browser.run (emmer browser upload --selector), for a hidden file input, relayed to app windows at level 76 alone
//  77: M9 fix 988, opener on file.open and file.open.requested, the EMERALD_SESSION_ID of the session whose emmer open <url> or --browser made the pane, kept on the view as openedBy
//  77: M9 fix 986, zoom on a browser view, the page's own whole zoom level, kept only when not 0 and dropped outside the app's zoom steps
//  77: M9 fix 976, needs-input with the reason switch on SessionInfo, a Claude session at rest at Claude Code's Change effort level? or Switch model? confirmation read off its screen
//  77: M9 fix 996, shells on the hello found again at each app hello on the PATH the registry holds then, waiting at most 500 ms for the read, so a shell installed since the daemon started is offered at the window's next connect; a new session's whole environment from the registry at its spawn
//  78: M9 fix 1001, queued on session.submit's reply, set when the mod's word says queued or no word came in time while the turn ran, so a send to a row read idle says it waits behind a turn
//  79: M9 fix 1036, context on SessionInfo, the emerald mod's breakdown of the context window off its Context post, and session.context, which asks a session's mod for one through its channel (mod.context)
//  79: M9 fix 1040, the context view, { kind: 'context', sessionId } in a layout, the context of one session in a pane
//  80: M9 fix 1080, hosts.list, hosts.set, hosts.remove and the hosts.changed push, the remote hosts added by hand with what first contact read of each
//  80: M9 fix 1081, host on a layout pane, the remote host its session runs on, which a daemon before 80 drops
//  80: M9 fix 1084, claude on the hello, whether the daemon finds a claude (~/.local/bin, then PATH) at its start and again at each app hello on the registry's PATH, by which the empty pane refuses a Claude session on a host without one
//  81: M9 fix 1094, claude.auth, whether the daemon's claude is signed in and when its stored claude.ai sign-in ends, off claude auth status --json, for the empty pane's sign-in line on a remote host
//  82: M9 fix 1125, the mod's prompt channel a long poll on the hook sink (POST /channel) in place of emmer mod-channel, whose mod.channel request this daemon refuses as unknown
//  83: M9 fix 1166, kitStage on a host record, the id of the stage the host's kit was assembled from, which a daemon before 83 drops
//  83: M9 fix 1167, host on session.spawn, carried to one app window at level 83 as the host.requested push and answered by its host.done, so emmer new --host and emmer shell --host start a session on a remote host through the window
//  83: M9 fix 1168, host on session.list, carried to the window the same way, so emmer ls --host lists a remote host's sessions
//  84: M9 fix 1184, a request naming a host and a browser.run settled at once when every window they went to closes, the host ask failing no-answer with the window closed before it answered and the run answering closed
//  84: M9 fix 1182, host on session.kill and session.remove, carried to one app window at level 84 as host.requested and answered by its host.done with done, so emmer kill --host and emmer rm --host end and forget a remote host's session through the window
//  85: M9 fix 1199, askedFor on SessionInfo gains tool, input, description, rule and reason off the mod's ToolAsk post, for the ask card's head and the toast's Allow once and Deny
//  85: M9 fix 1186, activity.totals places a track whose session record is gone by the folder on its own hook lines
//  85: M9 fix 1188, activity.totals adds the ledger's months of the generations dropped past the budget, and its historyFrom reaches back to the first of them
//  85: M9 fix 1189, agent request points on activity.spans (agent and count on a point, read from the subagents' transcripts at each Stop and SubagentStop and kept as the daemon's own agentUsage lines in hooks.jsonl) and agentsFrom on activity.totals, the day the agents' requests and tokens began to be counted
//  85: M9 fix 1191, former.list and former.set, a folder's former folders (former-folders.json), counted with it by activity.totals, which names them in former
//  86: M9 fix 1204, hosts.set and hosts.json take shell 'cmd', a Windows host whose ssh shell is cmd.exe
//  86: M9 fix 1206, viewport on a browser view, { width, height? } in CSS pixels from 200 to 3840, the page held at that size inside its pane; dropped, never refused, outside those bounds
//  87: M9 fix 1232, muted on SessionInfo and session.set, a session the person muted for good, kept on its record
//  87: M9 fix 1235, browser.run takes the verb ask, relayed to a window at level 87 alone, answered when the person picks on the pane's strip, the wait runs out or the person has left the pane
//  88: M9 fix 1245, a Windows build under 22000 runs its panes on node-pty's bundled ConPTY (conpty.dll and OpenConsole.exe), and the daemon answers a pane's terminal queries while no window is attached
//  88: M9 fix 1247, a switch dialog raised mid-turn puts a working Claude at needs-input/switch, back to working when it goes
//  88: M9 fixes 1254 to 1256, the asleep and waking states, session.sleep on the record, session.hold, session.wake and session.sleep requests (an app older than 88 reads either state as idle, cannot wake a sleeper, and its keys into one are dropped)
//  89: M9 fix 1262, awake.set, the app's keep-awake setting and the command that starts its windowless holder, by which the daemon holds the computer awake while a session works and no app is attached
//  90: M9 fix 1274, cutOff on SessionInfo, what a session was doing when the update or the banner's Restart ended its process; the row reads cut off, or done as it was, until a look or the next prompt
export const DAEMON_FEATURE_LEVEL = 90;

// The level at which the daemon keeps the remote hosts record and pushes
// hosts.changed (M9 fix 1080).
export const HOSTS_LEVEL = 80;

// The level at which the daemon answers claude.auth (M9 fix 1094).
export const CLAUDE_AUTH_LEVEL = 81;

// One remote host the person added by hand, or a Host of ~/.ssh/config
// that first contact read facts about (M9 fix 1080), kept in hosts.json
// under the local daemon's home. The facts are absent until first contact.
export interface HostRecord {
  name: string;                       // the word the on row and the chip show; unique
  destination: string;                // what ssh is given: a Host of ~/.ssh/config, or user@host
  os?: 'win32' | 'darwin' | 'linux';  // read at first contact, absent until then
  arch?: string;                      // 'x64' | 'arm64', node's spelling
  shell?: 'powershell' | 'sh' | 'cmd';  // what sshd runs the command in, read at first contact; cmd is PowerShell reached through cmd.exe (M9 fix 1204)
  home?: string;                      // the host's home folder, absolute, in the host's spelling
  nodeVersion?: string;               // the kit's Node on the host, once copied
  kitVersion?: string;                // the emerald version on the host, once copied
  kitStage?: string;                  // the id of the stage the host's kit was assembled from (M9 fix 1166), a sha256 hex
  addedAt: number;                    // epoch ms, when added by hand or first contacted
}

// Whether a daemon's claude is signed in (M9 fix 1094), off claude auth
// status --json: expiresAt is when its stored claude.ai sign-in ends, epoch
// ms, or null when the answer names none.
export interface ClaudeAuth {
  signedIn: boolean;
  expiresAt: number | null;
}

// One rate-limit window as the mod's measure gives it (M9 fix 739): its
// kind (five_hour, seven_day, ...), the percent used and when it resets.
export interface UsageLimit {
  kind: string;
  percentUsed: number;
  resetsAt: string | null;
}

// What the emerald mod (M9 fix 725, packages/cli/mod) sends as
// X-Emerald-Hook in place of a hook file's path, so the sink knows its
// posts from the hook file's copies; register.js carries the same literal
// and the CLI's mod test holds the two together.
export const MOD_HOOK_NAME = 'emerald-mod';

// The event the emerald mod posts at a permission ask (M9 fix 742), as its
// hook_event_name: the tool and a short form of its input, at the
// decision rather than at the dialog. register.js carries the literal.
export const MOD_TOOL_ASK = 'ToolAsk';

// The event the emerald mod posts for each row the conversation keeps (M9
// fix 769), as its hook_event_name: the daemon pushes the row on as
// transcript.row and moves no state. register.js carries the literal.
export const MOD_APPEND = 'Append';

// The event the emerald mod posts once a submit the daemon pushed has an
// answer (M9 fix 781), as its hook_event_name: the push's submitId, whether
// the prompt entered and, when not, the engine's reason. The hook sink hands
// it to the waiting session.submit and writes no hooks.jsonl line.
// register.js carries the literal.
export const MOD_SUBMIT = 'ModSubmit';

// One row as the mod posts it (M9 fix 769): the transcript line's type and
// message, its long strings capped; a row the mod cut has no blocks.
export interface ModRow {
  type: 'user' | 'assistant';
  role?: 'user' | 'assistant';
  isMeta?: true;
  content: unknown[];
}

// The event the emerald mod posts when a call's progress row first draws
// (M9 fix 775), and the daemon raises when the spinner draws again on a
// row at a permission ask: the call is running, so its ask was answered.
export const MOD_TOOL_RUNNING = 'ToolRunning';

// The event the emerald mod posts with the session's context breakdown (M9 fix 1036), as its hook_event_name: what $.session.usage({ breakdown }) answers, less the grid, and how it was counted; the reducer keeps it on the session as context. register.js carries the literal.
export const MOD_CONTEXT = 'Context';

// Requests: every one has an id and gets exactly one Reply with that id.
// pty.input and pty.resize are fire-and-forget (no id, no reply) because they are hot.
export interface Requests {
  // featureLevel is absent from daemons older than M9 fix 11, which counts as level 1.
  // feed (M9 fix 240) is the update feed the daemon serves, absent from
  // older daemons and null on a box with no feed folder; no level for
  // it, since a client reads absent as none.
  // daemonStartedAt (M9 fix 494) is when the daemon's process started, in
  // epoch ms, so a client kills that pid only while it is still this
  // process; an older daemon leaves it out. home (M9 fix 495) is the
  // folder the daemon serves, resolved, so a client on another home can
  // say so; an older daemon leaves it out too.
  // featureLevel on the request: the app says the level its own build was
  // made at (M9 fix 582), so the daemon knows a window that answers every
  // file.open from one that predates it; the CLI says none.
  // token (M9 fix 612) is daemon.json's pipeToken; a daemon that has one
  // refuses a hello without it, or with another, and closes the connection.
  // shells (M9 fix 624) are the shells the daemon found, found again on the
  // registry's PATH at each app hello since fix 996, in SHELL_IDS order, the first the default New shell starts; an older
  // daemon leaves it out.
  // claude (M9 fix 1084) is whether the daemon finds a claude, found again at each app hello; an older daemon leaves it out.
  'hello':          { req: { client: 'app' | 'cli'; protocolVersion: number; featureLevel?: number; token?: string };            res: { daemonPid: number; daemonStartedAt?: number; home?: string; daemonVersion: string; featureLevel?: number; feed?: { dir: string; port: number } | null; shells?: ShellOption[]; claude?: boolean } };
  // removed (M57): the removed sessions after the listed ones, each with
  // its removedAt, for the Commits tab's lanes and the activity timeline.
  // host (M9 fix 1168) names a remote host whose list the window fetches through host.requested, each session stamped with the host.
  'session.list':   { req: { removed?: boolean; host?: string };                                       res: { sessions: SessionInfo[] } };
  // shell (M9 fix 624) picks one of the hello's shells for kind shell, the
  // first when left out; args go to that shell.
  // host (M9 fix 1167) names a remote host: this daemon starts nothing, carries the request to a window at level 83 as host.requested and replies with that window's host.done; its cwd is an absolute path in the host's spelling or ~.
  'session.spawn':  { req: { kind: SessionKind; cwd: string; name?: string; args?: string[]; shell?: ShellId; cols: number; rows: number; host?: string }; res: { session: SessionInfo } };
  // remove: forget the session once its PTY has exited, so a closed shell
  // leaves the list on its own rather than sitting in the exited group.
  // host (M9 fix 1182) names a remote host: this daemon carries the request to a window at level 84 as host.requested and replies when its host.done says done.
  'session.kill':   { req: { sessionId: string; remove?: boolean; host?: string };         res: {} };
  // New PTY for an exited session under the same id, in the folder of the
  // last conversation it hosted with claude --resume (typed into a shell
  // that hosted one), else a fresh claude or shell in spawnCwd (M48).
  'session.resume': { req: { sessionId: string; cols: number; rows: number };              res: { session: SessionInfo } };
  // Brings an asleep session back with claude --resume under the same id
  // (M9 fix 1255); a session in any other state is answered as it is, so a
  // caller need not read the state first. With no size it takes the pty's
  // last.
  'session.wake':   { req: { sessionId: string; cols?: number; rows?: number };            res: { session: SessionInfo } };
  // Puts a Claude session at done or idle to sleep at once (M9 fix 1256),
  // skipping the pressure, the age and the shown-pane rule and nothing
  // else; refused bad-request with the gate's words.
  'session.sleep':  { req: { sessionId: string };                                          res: { session: SessionInfo } };
  // Forgets an exited session: gone from the list, the file and every pane.
  // host (M9 fix 1182) names a remote host: this daemon carries the request to a window at level 84 as host.requested and replies when its host.done says done.
  'session.remove': { req: { sessionId: string; host?: string };                           res: {} };
  'session.rename': { req: { sessionId: string; name: string };                            res: {} };
  // The checkpoint: a field left out is unchanged, null clears it, and a
  // blank comment counts as null. color (M29) is one of SESSION_COLORS or
  // any lower-case hex; it cannot be cleared, every session has one.
  // scheme (M9 fix 244) is a colour scheme's name for this session alone,
  // null clears it back to the window's pick. keepWhole (M9 fix 773) marks
  // a Claude session whose idle compaction the emerald mod skips. muted
  // (M9 fix 1232) mutes a session for good.
  'session.set':    { req: { sessionId: string; comment?: string | null; phase?: SessionPhase | null; color?: string; scheme?: string | null; keepWhole?: boolean; muted?: boolean }; res: {} };
  'session.ack':    { req: { sessionId: string };                                          res: {} };   // done -> idle when you look at it
  // The session does not sleep while the connection that asked stays open
  // (M9 fix 1254); for emmer wait and emmer prompt, the nearest thing to a
  // coordinator's dispatch.
  'session.hold':   { req: { sessionId: string };                                          res: {} };
  // since: only the bytes after that sequence number; next is the number to
  // pass back for the bytes after these, and oldest is set when the ring had
  // already dropped some of what was asked for. lastOutputAt is when the
  // PTY last wrote anything, null before it has.
  'session.read':   { req: { sessionId: string; maxBytes?: number; since?: number };       res: { data: string /* base64 */; next: number; oldest?: number; lastOutputAt: number | null } };
  // The rendered screen from a headless terminal fed the same bytes: what
  // is on it now, not what was emitted over time. For a session whose PTY
  // is gone (M9 fix 159) the frame kept at its exit or at the daemon's
  // stop, marked kept; empty when none was kept.
  // ghost (M9 fix 779): the dim run on Claude Code's prompt row, the last row starting with ❯, as Claude Code draws a suggested prompt, a placeholder or an inline completion; y indexes rows, x is the index in rows[y] where the run's text begins; null when the row has none or there is no such row; absent on a kept frame and from a daemon below level 66.
  'pty.screen':     { req: { sessionId: string };                                          res: { rows: string[]; cursor: { x: number; y: number }; seq: number; kept?: boolean; ghost?: { y: number; x: number; text: string } | null } };
  'pty.attach':     { req: { sessionId: string };                                          res: {} };   // replay push arrives before this reply
  'pty.detach':     { req: { sessionId: string };                                          res: {} };
  'layout.get':     { req: {};                                                             res: { layout: Layout } };
  // The whole value, tabs and all (M36). A single tree, the shape before
  // M36, is still taken as an edit to the tab on show.
  'layout.set':     { req: { layout: Layout | SingleTree };                                res: { layout: Layout } };
  // Several windows (M9 fix 865): window.open adds a window holding the tab named (moved out of its window, never a window's only tab) or a new empty tab, in front; window.close removes a window and its tabs, the sessions untouched, never the last, and answers the layout unchanged for an id it does not hold; window.front puts a window in front, its current tab becoming layout.currentTabId. Absent from a daemon older than level 73, which answers bad-request.
  'window.open':    { req: { tabId?: string };                                             res: { layout: Layout; windowId: string } };
  'window.close':   { req: { windowId: string };                                           res: { layout: Layout } };
  'window.front':   { req: { windowId: string };                                           res: { layout: Layout } };
  // The saved prompts (M56), by name: set with text null removes one, and
  // a name already taken is replaced. The list comes back sorted by name.
  'prompts.list':   { req: {};                                                             res: { prompts: SavedPrompt[] } };
  'prompts.set':    { req: { name: string; text: string | null };                          res: {} };
  // The folder labels (M9 fix 194), by folder: set with label null
  // removes one, and a folder already labelled is relabelled. Every
  // change goes out as folders.changed on the sessions topic.
  'folders.list':   { req: {};                                                             res: { folders: FolderLabel[] } };
  'folders.set':    { req: { folder: string; label: string | null };                      res: {} };
  // M9 fix 1191: a folder's former folders, counted with it by activity.totals.
  'former.list':    { req: {};                                                             res: { former: FormerFolders[] } };
  'former.set':     { req: { folder: string; former: string; on: boolean };                res: { changed: boolean } };
  // The remote hosts record (M9 fix 1080): hosts.set upserts by name,
  // hosts.remove of an unknown name changes nothing. Every change goes out
  // as hosts.changed on the sessions topic to app windows at level 80.
  'hosts.list':     { req: {};                                                             res: { hosts: HostRecord[] } };
  'hosts.set':      { req: { host: HostRecord };                                           res: {} };
  'hosts.remove':   { req: { name: string };                                               res: {} };
  // The sessions active between from and to (epoch ms) with their working
  // spans clipped to that window (M54), in start order. With
  // requestsSince (M9 fix 217), a row's request points are those opened
  // at or after it plus the track's open one, for a caller that keeps
  // the earlier ones; without it, every point in the window.
  // `capped` (M9 fix 285) is the account's capped stretches inside the
  // window, an open one running to now or to its reset; absent from a
  // daemon older than level 50, which reads as none.
  // `historyFrom` (M9 fix 607) is the earliest line the daemon's activity
  // log holds, null when it holds none; absent from a daemon older than
  // level 59, which reads as null.
  'activity.spans': { req: { from: number; to: number; requestsSince?: number };           res: { sessions: ActivitySession[]; capped: CappedSpan[]; historyFrom: number | null } };
  // One folder's totals over a window (M9 fix 836), folded on the daemon's
  // side so a whole life is one small answer: the total and a row per
  // local month, with every folder's price beside each. from defaults to
  // the log's first line, to to now. Absent from a daemon older than
  // level 70, which answers bad-request.
  'activity.totals': { req: { folder: string; from?: number; to?: number }; res: ActivityTotals };
  // activity: pty.activity pushes, at most one per session every
  // Limits.activityIntervalMs while it writes. Its own topic so the app,
  // which only wants sessions and layout, is not woken by them.
  // rate: pty.rate pushes, one per session every Limits.rateWindowMs while
  // it writes (M41), its own topic for the same reason the other way
  // round: the app wants these and a CLI waiting on activity does not.
  // app (M9 fix 271): update.requested pushes, the clicks emmer update
  // relays; only the app's main process subscribes.
  'subscribe':      { req: { topics: Array<'sessions' | 'layout' | 'activity' | 'rate' | 'app'> }; res: {} };
  // Presence (M9 fix 245): the app says nobody is at the box (the screen
  // locked, the box asleep, nothing touched for EMERALD_AWAY_AFTER_MS) and
  // that someone is back. The daemon writes the edge to its log and docks
  // every waiting stretch by the away time; a second away inside an open
  // one, or a back with none open, is nothing. The app posts these only
  // to a daemon at level 47 or later.
  'presence.away':  { req: {};                                                             res: {} };
  'presence.back':  { req: {};                                                             res: {} };
  // Capped (M9 fix 285): the app says a usage window reached 100 percent
  // (with when it resets) and that it dropped under. The daemon writes
  // the edge to its log, keeps one open band per window closed at the
  // earlier of the freed edge and the reset, and docks every waiting
  // stretch by the bands as by the away time; a second capped on an open
  // band, or a freed with none open, is nothing. The app posts these
  // only to a daemon at level 50 or later.
  'usage.capped':   { req: { window: string; resetsAt: number };                          res: {} };
  'usage.freed':    { req: { window: string };                                             res: {} };
  // Keep awake (M9 fix 1262): the app's setting and the command that starts
  // its exe as a windowless holder. A connection that has sent it is a window
  // that holds the computer for itself; once the last of them has closed the
  // daemon starts the holder while a session works. The app sends it only to
  // a daemon at level 89 or later, and never to a remote host's.
  'awake.set':      { req: { mode: KeepAwakeMode; holder: { exe: string; args: string[] } }; res: {} };
  // Stop the daemon the way a signal would, keeping every live session's
  // screen first (M9 fix 159): the app's restart and emmer daemon stop
  // ask this before falling back to a kill, since a killed process keeps
  // nothing. The reply says how many frames were kept; the daemon exits
  // once it has gone out.
  'daemon.stop':    { req: {};                                                             res: { kept: number } };
  // The update relay (M9 fix 271). The app reports its updater's state on
  // every change and at each connect; the daemon keeps the last one and
  // answers update.state with it, apps being how many windows are on the
  // app topic (0 means nobody would take a click). update.act asks every
  // window on the app topic to do whatever its badge's click does next
  // (check, download, restart to install), as an update.requested push;
  // the reply says how many were asked.
  'update.report':  { req: { state: UpdateState };                                        res: {} };
  'update.state':   { req: {};                                                             res: { state: UpdateState | null; apps: number } };
  'update.act':     { req: {};                                                             res: { apps: number } };
  // A file opened in the window from the CLI (M9 fix 341, `emmer open`):
  // every window on the app topic gets it as file.open.requested and
  // opens the path as a pinned tab, or with pane in a pane beside the
  // focused one; the reply says how many were asked, 0 being the CLI's
  // `no window open`. The daemon does not check the path. M9 fix 375:
  // scheme is the file's own colour scheme to set before it opens (null
  // clears a pick); with it the push carries an openId and the daemon
  // holds the reply for the window's file.open.done, a few seconds at
  // most, so the CLI can say when the name is not on the window's list
  // (known). M9 fix 582: when every window on the app topic said level
  // 58 or more at hello, a plain request carries an openId too and waits
  // the same way, and the reply says whether the window answered
  // (answered); with an older window on the topic a plain request is
  // answered at once as before and carries no answered. M9 fix 376:
  // beside is a session id whose pane the file goes beside, on that
  // pane's tab (pane implied); a session on no pane falls back to
  // beside the focused pane and the answer says so (besideFound). M9
  // fix 404: a session can be on several panes, so the window says
  // which one it picked, besidePane the pane's id and besideTab its
  // tab's name; both are absent from a daemon or a window older than
  // the fix, and the CLI then says what it said before.
  // M9 fix 659: url says path holds a URL the browser pane takes, as
  // browserUrl writes it, opened in a pane and never with a scheme.
  // M9 fix 936: browser says path is an absolute .html or .htm file the
  // window renders in a browser pane on emerald-file:, its root the Files
  // rail's folder when the file is under it, else the file's own folder;
  // never with url or a scheme.
  // M9 fix 988: opener is the EMERALD_SESSION_ID of the session whose
  // emmer open <url> or --browser asked, kept on the browser view as
  // openedBy so emmer browser close takes the pane; with url or browser only.
  'file.open':      { req: { path: string; pane: boolean; scheme?: string | null; beside?: string; url?: boolean; browser?: boolean; opener?: string }; res: { apps: number; known?: boolean; besideFound?: boolean; besidePane?: string; besideTab?: string; answered?: boolean } };
  // The window's answer to a file.open.requested push that carried an
  // openId (M9 fix 375): whether the scheme named is on its list,
  // whether the session named by beside was on a pane (fix 376), and
  // which of its panes was picked (fix 404).
  'file.open.done': { req: { openId: number; known?: boolean; besideFound?: boolean; besidePane?: string; besideTab?: string };     res: {} };
  // M9 fix 672: a command for the page in a browser pane, from emmer
  // browser, relayed to the windows at level 63 as browser.requested. by
  // is the driving session's name, shown on the pane; drivers counts the
  // windows that can drive; answered is false when none answered by the
  // deadline, the verb's own timeoutMs and the daemon's slack. filter
  // (M9 fix 875) keeps a snapshot's printed rows to a name or a region.
  // closed (M9 fix 1184) is set only when every driver window closed
  // before any answered, so the CLI says so rather than its timeout's line.
  'browser.run':    { req: { paneId: string; verb: BrowserVerb; args: string[]; by: string; timeoutMs: number; filter?: BrowserFilter }; res: { apps: number; drivers?: number; answered?: boolean; answer?: BrowserAnswer; closed?: true } };
  // The window's answer to a browser.requested push (M9 fix 672).
  'browser.done':   { req: { runId: number; answer: BrowserAnswer };             res: {} };
  // The window's answer to a host.requested push (M9 fix 1167): the session the host's daemon started, the sessions it lists (M9 fix 1168), done for a kill or a remove (M9 fix 1182), or the one line that says why none came.
  'host.done':      { req: { relayId: number; session?: SessionInfo; sessions?: SessionInfo[]; done?: true; error?: string }; res: {} };
  // Whether a Test event carrying this test_id reached the hook sink
  // within the last minute (M9 fix 606); emmer hooks status --test posts
  // one through the installed hook and then asks; a daemon older than 59
  // answers bad-request.
  'hooks.test':     { req: { testId: string };                                     res: { arrived: boolean } };
  // The conflict forecast (M9 fix 320): the pairs of live sessions whose
  // branches would conflict on a merge, with the files, and each
  // branch's ahead, behind and fork time against the default branch,
  // read on a minute's poll and after every credited commit. Every
  // change goes out as conflicts.changed on the sessions topic.
  'conflicts.get':  { req: {};                                                             res: ConflictReport };
  // A prompt for a Claude session (M9 fix 741): with its mod's channel
  // up the daemon pushes mod.submit to it and answers 'mod'; with none it
  // does nothing and answers 'typed', and the caller types the text.
  // queued (M9 fix 1001) is set, never false, when the mod's word says the
  // prompt waits behind a turn, or no word came in time while the row was
  // working, so a caller that read the row idle still says queued.
  'session.submit': { req: { sessionId: string; text: string };                    res: { via: 'mod' | 'typed'; queued?: true } };
  // Ask a Claude session's mod for its context breakdown (M9 fix 1036):
  // with the mod's channel up the daemon pushes mod.context and answers
  // asked; the breakdown itself arrives later as a session.changed. mod
  // says whether the session's mod has posted at all, so a caller tells a
  // Claude with no mod from one typed into a shell, which has no channel.
  'session.context': { req: { sessionId: string; detail: 'summary' | 'full' };    res: { asked: boolean; mod: boolean } };
  // Whether the daemon's claude is signed in (M9 fix 1094), read off claude auth status --json when asked, never on the hello's path; auth is null with no claude found or output that is not JSON.
  'claude.auth':     { req: {};                                                       res: { auth: ClaudeAuth | null } };
}

// A session's last screen (M9 fix 159): the rows and the cursor the
// emulator held when the PTY ended, kept on the record so a pane shows
// what the session was doing until it is resumed.
export interface KeptScreen {
  rows: string[];
  cursor: { x: number; y: number };
}

export type RequestType = keyof Requests;

// One concrete request message, narrowed by type. Handy for dispatch tables.
export type Request<K extends RequestType = RequestType> =
  { [P in RequestType]: { id: number; type: P } & Requests[P]['req'] }[K];

export type ClientMessage =
  | Request
  | { type: 'pty.input';  sessionId: string; data: string }                 // utf8 keystrokes
  | { type: 'pty.resize'; sessionId: string; cols: number; rows: number };

export type Reply<K extends RequestType = RequestType> =
  | { type: 'reply'; id: number; ok: true;  result: Requests[K]['res'] }
  | { type: 'reply'; id: number; ok: false; error: { code: string; message: string } };

// M9 fix 1167: what a request naming a host carries to the window, its body without the host.
export type HostAsk =
  | { type: 'session.spawn'; body: Omit<Requests['session.spawn']['req'], 'host'> }
  // M9 fix 1168: emmer ls --host.
  | { type: 'session.list'; body: Omit<Requests['session.list']['req'], 'host'> }
  // M9 fix 1182: emmer kill --host and emmer rm --host.
  | { type: 'session.kill'; body: Omit<Requests['session.kill']['req'], 'host'> }
  | { type: 'session.remove'; body: Omit<Requests['session.remove']['req'], 'host'> };

export type ServerMessage =
  | Reply
  | { type: 'pty.output';      sessionId: string; data: string /* base64 */; replay?: true }
  | { type: 'pty.exit';        sessionId: string; exitCode: number }
  | { type: 'pty.activity';    sessionId: string; at: number }
  // The bytes the PTY wrote in each of the last Limits.rateSamples windows,
  // oldest first; all zeros once a burst has ended.
  | { type: 'pty.rate';        sessionId: string; samples: number[]; at: number }
  | { type: 'session.changed'; session: SessionInfo }
  // One load tick's samples (M9 fix 703), on the sessions topic, to app
  // windows at level 64; each sample is appended to its session's ring and
  // the names replace loadNames. A window at an older level gets each
  // sampled session's whole record as session.changed, and a CLI gets none.
  | { type: 'sessions.load';   at: number; samples: Array<{ sessionId: string; sample: LoadSample; names: string[] }> }
  // The rate-limit windows a hosted session's mod last measured (M9 fix
  // 739), on the app topic to windows at level 65; the account's, so one
  // push whichever session measured them, and only when they moved.
  | { type: 'usage.limits';    at: number; limits: UsageLimit[] }
  // A row of the conversation a hosted session's mod kept (M9 fix 769), on
  // the sessions topic to app windows at level 66, so the chat view draws
  // it before the transcript file has it; cut, present only when true,
  // marks a row the mod cut, which the view never draws.
  | { type: 'transcript.row';  sessionId: string; at: number; uuid: string; row: ModRow; cut?: true }
  | { type: 'session.removed'; sessionId: string }
  | { type: 'layout.changed';  layout: Layout }
  // The whole list after a folders.set (M9 fix 194), on the sessions topic.
  | { type: 'folders.changed'; folders: FolderLabel[] }
  // The whole hosts record after a change (M9 fix 1080), on the sessions
  // topic to app windows at level 80.
  | { type: 'hosts.changed'; hosts: HostRecord[] }
  // The forecast after a poll that changed it (M9 fix 320), on the
  // sessions topic.
  | { type: 'conflicts.changed'; report: ConflictReport }
  // A click on the update badge relayed from the CLI (M9 fix 271), on
  // the app topic; the app runs its updater's act().
  | { type: 'update.requested' }
  // A file to open relayed from emmer open (M9 fix 341), on the app topic;
  // with a scheme or a beside (M9 fix 375), or to windows at level 58
  // (M9 fix 582), the openId the window answers with.
  // M9 fix 659: url says path holds a URL the browser pane takes.
  // M9 fix 936: browser says path is an .html file for a browser pane.
  // M9 fix 988: opener, the session the browser pane is recorded as opened by.
  | { type: 'file.open.requested'; path: string; pane: boolean; openId?: number; scheme?: string | null; beside?: string; url?: boolean; browser?: boolean; opener?: string }
  // A command for a browser pane's page relayed from emmer browser (M9 fix
  // 672), to the app-topic windows at level 63 alone; the window answers
  // with browser.done and the runId.
  | { type: 'browser.requested'; runId: number; paneId: string; verb: BrowserVerb; args: string[]; by: string; timeoutMs: number; filter?: BrowserFilter }
  // A request naming a remote host (M9 fix 1167), to one app window at level 83 alone; the window runs it on the host and answers with host.done and the relayId.
  | { type: 'host.requested'; relayId: number; host: string; ask: HostAsk };
