---
name: emmer-cli
description: Use the `emmer` CLI to see, start, drive and wait on the other Claude Code and shell sessions in the emerald desktop app, to write a checkpoint on your own session so the person watching the sidebar knows where you are, and to drive a web page in an Emerald browser pane (a click-through, a dev server, a form) with `emmer browser`, preferred over an outside browser such as Chrome when running inside emerald (EMERALD_SESSION_ID is set). Use when the user says "emerald", "the other session", "hand this to another session", "wait for that session to finish", "what is the other Claude doing", "set a checkpoint", "click-through", "browser pane", "drive the page", "in Emerald", or asks to drive a page in Chrome or a browser while running inside emerald, or when you are running inside emerald (EMERALD_SESSION_ID is set) and reach a phase change worth reporting.
---

# emmer CLI

emerald is a desktop app that runs several Claude Code and shell sessions side by side and keeps them running in a daemon (`emmerd`) that survives the window. `emmer` is its command line. Every session in the app has an id; a command takes the id, the name, or a unique prefix of the id.

You are inside emerald when `EMERALD_SESSION_ID` is set; that is your own session's id. Use `emmer` when the app's sessions are the thing that matters: another session in the app, a handoff, waiting on a session. Plain shell tools are right for everything else.

`emmer help <command>` prints a command's synopsis; `emmer help` lists them all. Exit codes: 0 done, 1 failure, 2 `wait` or `prompt` timed out, 3 `prompt` sent the text and the session never started working, 64 bad usage.

## See what is there

```
emmer ls --json
```

The sidebar's rows: grouped by folder, most urgent first, exited last. Each row has `id`, `name`, `kind` (`claude` or `shell`), `cwd`, `branch`, `state` (`starting`, `idle`, `working`, `needs-input`, `done`, `errored`, `exited`), `label` (the badge words, such as `needs input: permission`, or `quiet 12m` on a working session that has stalled), `stale` (true when the daemon has flagged that stall), `inStateMs`, `lastPrompt`, `lastReply`, `model`, `contextPercent`, `comment` and `phase`. Prefer `--json`; the text form is for people.

`emmer ls --team` prints each session's team under its row, a subagent's line starting with its handle (`A3`, the number its box and card show, in spawn order and never reused while the team lives) and its agent id, which is the id `SendMessage` takes; asked about "A3", read that line and message the id. In `--json` they are `team[].seq` and `team[].id`.

## Start a session

```
emmer new <dir> [--host <name>] [--name x] [--json] [-- --model opus]
emmer shell <dir> [--host <name>] [--name x] [--json]
```

A Claude session or a plain shell in a folder, listed in the sidebar at once. Arguments after `--` go to `claude` (or to PowerShell). The reply carries the new id.

With `--host <name>` the session starts on that remote host, one the window lists, through the open window; `<dir>` is then an absolute path on the host or `~`, and `emmer ls --host <name>` lists that host's sessions, `emmer kill --host <name>` and `emmer rm --host <name>` end and forget one of them. The other commands reach this PC's sessions only.

## Type into a session

```
emmer send <session> <text...> --enter
emmer send <session> --interrupt
emmer send <session> <text...> --enter --if-idle
```

`--enter` presses Enter after the text; a Claude session gets a short pause first so the text is not taken for a paste. To an Emerald Claude session whose mod is loaded, `send --enter` goes in through the mod instead, with no pause; a slash command, a `!`, a `#` or an `@` mention is still typed, and a send in the first seconds after the session went idle waits up to three seconds for the mod's channel. `--interrupt` sends Ctrl+C, typed as before. `send` is raw keys: it types onto whatever the session's input already holds, a prompt Claude Code gave back after an interrupt included, so use `prompt` when that matters (it refuses such an input). Send a prompt to a Claude session only when it is `idle` or `done`; a `working` session queues it. A `send --enter` to a `working` Claude session is typed rather than sent through the mod, and prints `queued into a turn running <N>m; it goes in at the turn's next tool call, or when that turn ends` in place of `sent ...`: Claude Code takes the line into the running turn after its next tool call, so a turn that makes no more tool calls reads it only when it ends. `--if-idle` refuses a session that is busy (exit 1) and sends nothing, so a prompt never lands in a turn you did not mean to queue it behind.

Text that holds a `%`, a newline or a double quote does not survive the command line on Windows: `emmer` runs through `emmer.cmd`, where cmd expands a `%NAME%` and cuts the line at its first newline, and Windows PowerShell 5.1 strips the double quotes inside an argument on its way to any program. Give such text by file or by pipe instead: write it to a file and pass `--file <path>`, or pipe it in with `--stdin`. `send` and `prompt` take either in place of the text words, `set` takes `--comment-file <path>` or `--comment-stdin`, and `emmer browser fill` and `eval` take `--file` or `--stdin` in place of their text. The text is read whole as UTF-8 and one trailing newline is dropped (`eval` keeps it). From Windows PowerShell 5.1 a pipe sends text as ASCII (`$OutputEncoding`), so a character outside it arrives as `?`; `--file` has no such loss. From Git Bash (Claude Code's Bash tool on Windows) `emmer` runs through the `emmer` script beside `emmer.cmd` instead, which keeps a `%`, a newline and a double quote as typed, but Git Bash turns a word that begins with `/` into a Windows path before any Windows program sees it, so `emmer send <id> "/clear" --enter` would send `C:/Program Files/Git/clear` as a prompt: put `MSYS_NO_PATHCONV=1` before the call (`MSYS_NO_PATHCONV=1 emmer send <id> "/clear" --enter`), or pipe the text in (`printf '/clear' | emmer send <id> --stdin --enter`); the same holds for `emmer prompt`.

## Read what a session wrote

```
emmer read <session> --screen
emmer read <session> --cursor <n> --json
emmer read <session> --lines 40
```

Two views. `--screen` is what is on the terminal right now, as a person sees it; use it whenever the session runs a TUI (Claude Code is one), since the stream form of a TUI comes back as stacked repaints. The stream form (no `--screen`) is what was written over time, escapes stripped, last N lines with `--lines`; use `--cursor <n>` with the `nextCursor` from an earlier `--json` read to get only what came after it. Read before you send, then read with the cursor after you wait, so you get just the reply.

## Find an earlier conversation

```
emmer history search <words> [--since 3d] [--folder <path>]
```

This answers "which session was it where we decided X" by reading every Claude Code conversation on this machine, prompts and replies only, never tool calls or their output. Every word must be in one message. The newest conversations come first, each with its title, id, folder and time and up to three matching lines; a pass stops at the 50 newest conversations with a hit, and `--since` (a day as `YYYY-MM-DD`, or `12h`, `3d`, `2w`) or `--folder` narrows it. It reads files and needs no window. The id is what `claude --resume <id>` takes.

## Send a prompt and wait for the reply

```
emmer prompt <session> "the prompt" --timeout 900000
emmer prompt <session> "the prompt" --json
emmer prompt <session> tests --saved
```

`send --enter` and `wait` in one: types the text, presses Enter, waits for the session to go `working` and then for the turn to end, and prints the whole last reply, read off the session's transcript, or its first line when there is no transcript (`--json` has the whole session, its `state`, the `reply` and its first line as `replyLine`). Two gates. A session that `needs-input` is refused (exit 1) since the text would land as the answer to whatever it is asking; read the screen, answer it with `send`, or pass `--force` to send anyway. A typed prompt is refused the same way (exit 1, nothing typed) when the session's input still holds the prompt Claude Code gave back after an interrupt, since the text would be joined onto it; clear the input, or `--force`. `send` is raw keys and types whatever the input already holds. A session that does not go `working` within five seconds is `stalled` (exit 3): the text is most likely sitting in its input box, or it is not a Claude session; `read --screen` shows which. A turn that ends in a question prints `needs input: ...` with exit 0; `--timeout` (milliseconds) is exit 2 as `wait`'s. Prefer it over `send` plus `wait` whenever you want the answer. To an Emerald Claude session whose mod is loaded the prompt goes in through the mod, as `send --enter` does; `--if-idle` refuses a busy session with exit 1. A prompt to a `working` Claude session is typed into the running turn, writes `send`'s queued line to stderr (`--json` adds `queued: true`), and the reply is that turn's, which has read the prompt. `--saved` takes the text from a saved prompt by name: `emmer prompts ls` lists them, `emmer prompts add <name> <text>` and `emmer prompts rm <name>` keep the list, which is the daemon's, so the app's prompt box (Send a prompt on a row's menu) cycles the same ones.

## Wait for a session

```
emmer wait <session> --for done --timeout 600000
emmer wait <session> --for needs-input --timeout 60000
emmer wait <session> --for tui-idle --timeout 30000
emmer wait <session> --for stale --timeout 3600000
emmer wait <session> --for exit
```

Blocks until the session reaches the state, exit 2 on timeout (milliseconds). `done` is a Claude session that finished a turn; `needs-input` is one waiting for a person (a permission prompt, a question); `tui-idle` is any session whose output has been quiet for a moment, which works on a plain shell too; `stale` is a working session that has stopped posting hooks for longer than its own turn's pace allows (three times the median gap between its tool calls, never under ten minutes), the row reading `quiet 12m`; `exit` is the process ending. Wait, then read, then decide; do not poll with `read` in a loop.

## Watch a session for a stall

A session you started or were asked to supervise can stop making progress while its row still says working: an agent that finished its edit and never reported, a tool call that hangs, a process that died under it. The daemon flags it `quiet` after the wait above; you are the first to act, before the app's own alarm reaches a person. Run this as a watchdog, in order, and stop at the first step that moves it:

```
emmer wait <session> --for stale --timeout 3600000
emmer explain <session>
emmer read <session> --screen
emmer send <session> "Are you still working on this? Reply with where you are." --enter
emmer wait <session> --for done --timeout 300000
emmer kill <session>
```

1. `wait --for stale` is the trigger, with a `--timeout` for however long the work should take at most; exit 2 means the session never stalled in that time and is still working, which is fine. Do not poll `ls` in a loop for it.
2. `explain` says how long the silence is and which threshold it tripped, and its last hook events show what the session was doing when it went quiet (a `PreToolUse` with no `PostToolUse` after it is a tool call still running, or one that hung).
3. `read --screen` shows what the session has on its terminal: a permission prompt the hooks missed, an error, a shell prompt where Claude used to be, or a long command still printing (which is not a stall; leave it).
4. Nudge it with `send --enter` and give it a few minutes with `wait --for done`; a session at a prompt answers, a session mid-turn takes the line as its next prompt when the turn ends.
5. A session that does not answer is stuck: `kill` it if you started it, else say so to the person and leave it. Its work so far is in its folder and its record can be resumed.

Say what you found in your reply or in a checkpoint (`emmer set`), so the person sees why a row went from quiet to gone.

## When a state looks wrong

```
emmer explain <session>
emmer explain <session> --lines 50 --json
```

Why the row says what it says: the state and since when, the sentence behind the badge, the last prompt and reply, then the session's last hook events from `~/.emerald/logs/hooks.jsonl`, oldest first, each with the time, the event, whether it was applied (`ignored-agent` is a subagent's, `ignored-foreign` a nested `claude`'s, `unknown-session` a hook from a session emmerd does not know) and the state change it made. Run it before deciding a session is stuck, and when `wait` returns something you did not expect: a `working` that never ends with no events after the prompt means the hooks are not posting (`emmer hooks status`, with `--test` to send one event through the installed hook); a `done` right after a prompt with a foreign `Stop` between means a nested `claude -p` answered, not the session. It reads the log directly, so it works with emmerd down.

## Hand work to another session

Start a Claude session in the right folder, wait for it to be ready, then either `send` the brief and stop (a handoff) or `prompt` it and get the reply back (supervising).

```
emmer new C:\path\to\repo --name fix-login --json
emmer wait fix-login --for idle --timeout 60000
emmer prompt fix-login "Fix the login redirect loop; the failing test is in auth.test.ts" --timeout 900000
emmer read fix-login --screen
```

`prompt` exits 1 if the session is asking something, 3 if the text never took, 2 on the timeout; `emmer explain fix-login` says why in each case.

`emmer focus <session>` shows a session in the focused pane for the person watching, or switches to the layout tab and pane already showing it (`ls --json` names that tab as `tab`). `emmer kill|resume|rm <session>` end a session, start it again under the same id (a Claude session resumes its conversation), or forget an exited one; kill and rm take `--host <name>` for a remote host's session. `emmer sleep <session>` ends an idle Claude session's process now (done or idle only); emerald also puts sessions idle four hours to sleep when more than six Claude sessions are alive or memory is short. An asleep session lists as `asleep 3h`; `emmer send`, `prompt` and `focus` wake it with claude --resume and wait for it, and `emmer wait` and `prompt` hold it awake while they run.

`emmer open <path>` opens a file in the window as a pinned tab for the person watching (`--pane` puts it in a pane beside the focused one), so a report or a diff you wrote can be put in front of them without a paste; `emmer open localhost:3000` (or any http or https URL) puts that page in a browser pane beside your own pane, on your own tab, which is not brought in front if the person has moved to another, so a dev server you started sits beside your work; `emmer open page.html --browser` renders an `.html` or `.htm` file you wrote in a browser pane placed the same way, served from the Files rail's folder when the file is under it, else from its own, so its stylesheets and links resolve; exit 69 means no window is open, the same for `emmer update`; exit 75 means the window is there and did not answer within 3 s (a reload, say), and the open may still land.

## Drive a web page in a browser pane

When you run inside emerald and the work needs a web page driven (a click-through, a dev server you started, a form to fill), use `emmer browser` rather than an outside browser: the page opens in a pane beside your own and the person watches it there. This is the answer to "drive it in Chrome" or "do the click-through in a browser" while EMERALD_SESSION_ID is set.

```
emmer browser open localhost:3000
emmer browser snapshot
emmer browser click @e3
emmer browser fill @e5 "hello"
emmer browser screenshot
emmer browser close
```

Open the page, take a `snapshot` (each control with a ref such as `@e1`, its role, name, value and state), then act on the refs with `click`, `hover`, `drag`, `fill`, `key`, `eval`, `wait`, `navigate` and `upload`; take a fresh `snapshot` after the page changes, since refs belong to the snapshot that made them. The page stays focused from one command to the next for a minute after the last, so a menu a `click` opened is still open for the next `snapshot`. `drag <ref> <ref>` drags one control onto another and `drag <ref> <dx>,<dy>` by that many CSS pixels, for a list reordered by the mouse (a negative dx goes after `--`). `drag <x>,<y> <ref>|<dx>,<dy>` starts at a point on the page in CSS pixels instead, and `click <x>,<y>` and `hover <x>,<y>` act at one, for a canvas or a map with no rows to snapshot. On a big page, `snapshot --name <text>` prints only the rows whose name holds the text, and `snapshot --within @r2` only those inside one region (a snapshot lists each dialog, menu, list and landmark with an `@r` ref for this and the count of rows inside it, such as `@r2 dialog "Edit step" (3 rows)`). The `@e` refs are the same as in the whole page's snapshot, so a ref from a filtered list clicks. `screenshot` saves a PNG and prints its path, the page's size in CSS pixels and the device pixels in one CSS pixel, so a point read off the image is divided by that number before a `drag`, a `click` or a `hover`, and `events` says what happened since the last read (a window the page tried to open, a download, a console error). `viewport 390x844` holds the page at that size inside its pane whatever the pane's size, kept with the pane, so a phone layout is checked on the page itself rather than through an iframe in it; `viewport 390` holds the width alone with the pane's height, and `viewport fit` gives the page the pane again. The person sets the same from the size chip on the pane's toolbar. When the person clicks or types in the page it is paused for them, and the next verb asks them on the pane itself: Yes, or no answer in 15 s (their setting on the app menu), hands it back and the verb runs, with one line on stderr while it waits. A paused page they have left (another pane, tab, window or app in front) is handed back at once with no ask. Exit 77 now means they said No (`the person kept the page`): leave the page to them and say so; the window answers 77 by itself for a minute after a No unless they press Resume, so do not loop on it. `--no-ask` stops at a paused page with 77 at once instead, and `--wait <s>` sets one call's wait. A newline, a `%` or a double quote in a `fill` text or an `eval` expression does not survive `emmer.cmd` or Windows PowerShell 5.1 on the command line, so give such text with `--stdin` (piped in) or `--file <path>` (a file you wrote) in place of it; `fill <ref> --clear` empties a field. `fill` on a select picks the option by its value or its text; a checkbox or a radio button takes `click`, a file input `upload`, and a hidden file input the snapshot does not list `upload --selector <css> <path>`. `emmer help browser` lists the verbs and their options. When the work on the page is done, close the pane you opened with `emmer browser close` in the same message that reports it; when the person should look at the page first, leave it open and say in that message that it is safe to close, naming the pane. `close` puts away only a pane this session opened, with `emmer browser open`, `emmer open <url>` or `emmer open --browser`; a pane the person opened, or another session's, stays as it is.

`emmer conflicts` is the conflict forecast: which live sessions' branches would conflict on a merge and on which files, and how far each branch is ahead of and behind the default. Read it before setting a merge order or handing a file's ownership to one lane; `--json` gives `{ conflicts, base }`, `--folder <path>` one repository's block.

## Checkpoints: say where you are

With no session named, `emmer set --comment "..."` writes on the session it runs in, off `EMERALD_SESSION_ID`, the same in every shell; outside emerald it says so and asks for a session. Name one to set another session's row instead, as in the last line below. A comment is at most 2000 characters; the daemon refuses a longer one.

```
emmer set --comment "reproduced the bug; testing a fix" --phase in-progress
emmer set --comment "blocked: needs the staging credentials"
emmer set --comment "fix is in, suite green" --phase in-review
emmer set --clear-comment --clear-phase
emmer set beta --comment "handed off; watching for pickup" --phase in-review
```

The comment shows on your sidebar row in place of the last turn, with a pin, until you replace or clear it; the phase (`todo`, `in-progress`, `in-review`, `done`) sits beside the kind. It is for the person glancing at the sidebar, so write the action first: what happened, where, what is next. Set one when you confirm or refute a hypothesis, when you hit a blocker, when you move from investigating to fixing to verifying, and when you finish. Keep it to one line. `emmer ls --json` shows the current one, so read before you write if someone else may have set it.

`emmer set [<session>] --keep-whole on` marks a Claude session Emerald started to be kept whole while idle, the row menu's Keep whole while idle: the emerald mod then skips Claude Code's idle compaction for it while it sits idle, waiting or done, so a long conversation left for the hour is not summarised. A `/compact` typed into it still runs, and so does any compaction mid-turn. `--keep-whole off` clears the mark; a shell is refused unless Claude is running in it (a claude typed into an Emerald shell loads the mod too). The mark is the person's choice about their session, so set it when they ask for it.

`emmer set [<session>] --mute` mutes a session, the row menu's Mute: its row never pulses, chimes, posts a notification or flashes the taskbar, a permission ask included, while it still counts on the taskbar button's number and its badge still changes. `--unmute` lets it through again. The mute is kept on the session's record, so it holds across a restart and a resume and shows as `[muted]` in `emmer ls`. It is the person's choice about their own attention, so set it only when they ask for it.

## Install a newer build

```
emmer update
emmer update --check
emmer update --download
emmer update --install
```

The app checks its update feed at launch and every four hours and shows a badge in its title row when a newer build is there; `emmer update` prints where that stands (`0.1.240 installed, 0.1.258 available`), and the flags click the badge from here: `--check` asks the feed now, `--download` fetches the build and stops at `ready`, `--install` does both and then the restart. The restart closes the window and stops the daemon, so every session in the app, this one included, ends with it; the screens are kept and every pane comes back through Resume once the new build opens, and this conversation can be resumed on its row. Say so before you run `--install`, and only run it when asked. A box with no window open answers `no window open; open the Emerald app`, exit 69.

## Rules

- `--json` for anything you parse; the text forms may change.
- Read the screen for a TUI, the stream for a shell command's output.
- Wait on a state, do not poll.
- Never `kill` a session you did not start unless asked.
- If `emmer` says emmerd is not running, the app is closed; `emmer daemon start` starts the daemon on its own, but say so rather than doing it silently.
