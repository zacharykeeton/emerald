# What's new in emerald

The notes the app opens after an install, newest batch first. Each section is one batch of fixes, written for someone who was not there: an opening line on the batch and whether the daemon needs a restart, then Highlights, the few changes worth trying first and how to try them, and Details, a paragraph for every other change you can see. Click a heading to fold or unfold its section; the older batches open folded. The longer record of every batch, with the measurements and the gotchas, is kept in the working repository and not published; this file is the short version, and the app's What's New tab shows it (Ctrl+Shift+P, then `what`, brings it back once it has been closed).

## Fixes 1273 to 1285, 2026-12-28

Thirteen fixes: a session that an update interrupts says so when it comes back, a sleeping session takes a paste or an image, the model and effort picked before a Claude starts, the folder trust card working again on Claude Code's new wording, and the ports forwarded from a remote host listed with a stop. Start with the new pane: pick Claude session, then a model and an effort beside `opens on`. The daemon goes to level 90; the update stops the old one, so nothing asks for a restart.

### Highlights

**Pick the model and the effort before you start.** On the new pane, the Claude session tile now has `model` and `effort` buttons beside `opens on`. Default leaves the choice to Claude Code. What you pick is remembered for that folder, and More… has the same two buttons. When you resume a session it comes back on the model it was last using, even if you had changed it with `/model` since; the effort goes back to the one it was started with.

**`cut off`, when an update interrupts a session.** A session that was in the middle of a turn, waiting on its tasks or asking you something when the update stopped it now comes back pulsing green and reading `cut off`, with no chime, until you look at it or send it a prompt. One that had finished and that you had not looked at comes back as done. You will first see this at the next update, not at this one, because it is the old build that stops your sessions.

**Give a sleeping session something and it wakes for it.** Paste into a sleeping session's terminal, or drop or paste an image or a file into its chat box, and it wakes first and takes it once it is up. If the wake fails, nothing is typed and the corner says so. Text you had not sent stays in the chat box when you switch between the terminal and the chat.

**The folder trust card, back.** Claude Code changed the wording of the question it asks in a folder it has not seen, and inside a git repository Emerald no longer recognised it, so the row sat at starting with no card. The card reads both wordings now, asks about the repository when Claude Code does, and names the folder that a Yes would trust.

### Details

**A plain shell stays a plain shell.** After an update, a shell where you had already left Claude comes back as a shell. Before, Emerald typed `claude --resume` into it and started that conversation again.

**How much a folder loads.** Under the new pane's Start button, a line says how many tokens the last Claude started in that folder had loaded before your first prompt: its tools, MCP servers, memory files and skills. It is an estimate and can read a little low. It is marked Preview, since the list of what makes up the figure, with a way to turn parts off, is still to come.

**The ports forwarded from a host.** Click the host's name in a remote pane's title to see the ports you have forwarded from it, each with a stop.

**Restart on a remote host.** When a host's daemon is older than the app, the Restart on its row now brings the host's running sessions back by themselves, as the banner for this computer does. They used to stay exited.

**Waking a session you put to sleep yourself.** If the pane already had the focus, a click in it did nothing. Now it wakes the session, and a key pressed there says `asleep: click to wake`.

**Opus 5.6 and Sonnet 5.6.** The model menus name them, and sessions on them have prices.

## Fixes 1259 to 1272, 2026-12-18

Fourteen fixes: your sessions come back by themselves after an update, the computer stays awake for a working session once the window is closed, a file dropped on a sleeping session wakes it first, and the cause of a daemon crash found and ended. There is nothing to do for the first one: the update that brought you here already did it, so look down the sidebar. Then start something long, close the window and leave it. The daemon goes to level 89; the update stops the old one, so nothing asks for a restart.

### Highlights

**Sessions resume by themselves after Restart to update.** Every session that was running when you clicked the badge is resumed by the new build, with no Resume to press. One that had exited before stays exited, one that was asleep stays asleep, and one that was in the middle of a turn comes back with its conversation and is sent nothing, so a turn the update cut short is yours to pick up. The badge's tooltip says so. Restart emmerd, on the banner that shows when the daemon is older than the app, does the same; after a crash or a reboot the rows still wait for your Resume. At this first update alone, a session that a crash had ended and that you never started again may come back with the rest.

**The computer stays awake with the window closed.** Keep awake, on the app menu, used to let go when the last window closed. Now a session still working after you close Emerald keeps the computer from its idle sleep until a minute after it stops, and opening a window takes the hold back. With no window open, Always holds only while something works. The screen still turns off on its own, and a remote host is not held.

### Details

**A file dropped on a sleeping session.** Dropping a file on the pane of a session that is asleep, Insert path into pane in the Files rail, and Send in Design Mode now wake the session first and type once it is up; before, the text went nowhere. When the wake fails nothing is typed, the corner says `The wake failed; the path was not typed`, and Design Mode copies your notes and keeps them.

**A switch question in the middle of a turn.** Keep awake holds on while Claude Code asks `Switch model?` or `Change effort level?` during a turn, since the turn goes on behind the question.

**The daemon's crash around a closing shell.** A session told to end twice before its shell had gone could take the whole daemon down, and every session with it. The second request now does nothing.

**The search inside the conversations.** Once a search in the Sessions tab has hits, the line under In the conversations reads `Down walks the hits, Enter opens the marked one`.

**Enter in PowerShell.** If your PowerShell profile binds Enter to a script block with a description of its own, Enter works again in an Emerald shell, where that block was never run.

## Fixes 1245 to 1258, 2026-12-17

Fourteen fixes: idle Claude sessions put to sleep when the machine is busy and woken by any touch, a dev server on a remote host opened here by a Ctrl+click, a Windows 10 host's panes drawing Claude's suggestion dim, arrow keys and a quick repeat for the search inside the conversations, and a few small ones. Read the first highlight before anything else, since sleeping is on from this install; then Ctrl+click a `localhost` link in a remote pane, and press Down after a search in the Sessions tab. The daemon goes to level 88; the update stops the old one, so nothing asks for a restart, and your sessions come back through Resume.

### Highlights

**Idle sessions sleep, and any touch wakes them.** Emerald now ends the process of a Claude session that has sat at rest for a long time, to free memory, and brings it back with `claude --resume` when you touch it. It is on from this install, with no setting, and it is careful about whom it picks: only a Claude at done or idle that nobody has touched for over four hours, and only while more than six Claude sessions are alive (the six you touched last stay awake unless memory is short) or free memory is under 2 GB, one session a minute at most. A session on a pane in front of you, one whose input holds text or which shows a dialog, one with a subagent or a background task running, and one with a timer of its own, a `/loop` or a scheduled prompt, is never put to sleep, since a resume would not bring the timer back. Its record and its last screen are kept: the row shows a crescent where the star was and `asleep 3h`, the pane shows the last screen dimmed, and a session that finished before it slept keeps its pulse until you look at it. Any touch wakes it, a click on its row, its pane shown or clicked, a prompt from the chat box, `emmer send`, `prompt` or `focus`; the row reads `waking` for a few seconds, keys typed into its pane meanwhile are dropped, and a prompt you sent goes in once it is up. What lived only in the process, and not in the conversation, is gone after a sleep. If a wake fails, the row goes under Exited with the reason and Resume tries again. `Sleep` on a row's menu, and `emmer sleep <session>`, put a session to sleep at once.

**A remote dev server, opened here.** A Ctrl+click on a `localhost` or `127.0.0.1` link printed in a remote pane now forwards that one port from the host over a second ssh and opens the page in a browser pane beside, as a local link opens; the link's tooltip says which port it forwards and from which host. The page opens on this PC's `127.0.0.1` at the same port, or the next free one if something of yours already answers there, so your own dev server on that port is never shadowed. A second click reuses the forward, and the forward ends when the host's connection drops, when you forget the host, or when Emerald quits. A list of the forwards with a stop for each, the host's open ports, and an `emmer forward` command are still to come; the click is whole as it stands.

**A Windows 10 host draws the suggestion dim.** On a host running Windows 10, the system's console layer dropped dim text, so Claude's suggested next prompt drew white and the chat view took it for typed text. Panes there now run on the console layer Emerald ships with, so the suggestion draws dim as it does on Windows 11, and a reload of the window types nothing into a live Claude. The same holds for this PC when it runs Windows 10; Windows 11 is unchanged.

**Arrow keys in the conversation search, and a quick repeat.** After pressing Enter in the Sessions tab's search box, Down marks the first hit inside the conversations, Up and Down walk the hits from one conversation to the next, Enter opens the marked one at its turn, and Up from the first goes back to the box. The first search after a launch still takes a few seconds; every search after it answers in a moment, since only what changed is read again.

### Details

**A model pick on the newer Claude Code.** A model pick made while Claude Code's `Switch model?` question is up is refused again on Claude Code 2.1.346 and later, whose footer is drawn in lower case, and on a pane narrow enough to wrap the question; before, the pick was typed into the question and its Enter answered yes.

**A switch question in the middle of a turn.** A `Switch model?` or `Change effort level?` question that Claude Code raises while it works now puts the row at needs input, with the pulse, the chime and the ask card, as one at rest does; once you answer, the row goes back to working, the turn having gone on behind it. While it asks, the pane title's model menu is disabled.

**The folder trust card on a narrow pane.** The trust card keeps its sentences whole on a narrow pane, where a wrapped space was read as a paragraph break and a sentence broke in the middle.

**The browser ask's strip.** After Let it drive or Keep it, your keyboard goes back to whatever last held it while the strip was up, the page included, where it could be left on nothing. While the strip is up it pushes the page down by its height rather than covering the page's top row, so that row stays pressable; a page held at a size of its own keeps it and scrolls.

**Two small words.** The pane menu's Reset text size shows its key, `Ctrl+B 0` with your prefix, where the hint was blank, and the empty pane's chooser says `in another window` for a session shown in another window, as the sidebar does.

**A muted pane.** A muted session's crossed speaker now shows on its pane's title too, right after the name, so a muted pane can be told at a glance.

## Fixes 1229 to 1244, 2026-12-11

Sixteen fixes: a session that asks on the page before it drives a browser page you took, a session muted for good, a search inside the prompts and replies of every conversation, the computer kept awake while a session works, two windows that agree on the taskbar's number and on what you have seen, a plain key and a chevron for the pane collapse, and a few small ones. Look first at the app menu's new `Keep awake` and `Browser ask wait` rows under the mark at the top left, and press Enter in the Sessions tab's search box. The daemon goes to level 87; the update stops the old one, so nothing asks for a restart, and your sessions come back through Resume.

### Highlights

**A session asks before it drives a page you took.** A click or a key of yours in a page a session is driving still pauses it for you; now the session's next step asks you on the page itself, with a strip across its top, `<session> wants to drive this page`, a countdown and two buttons, Let it drive and Keep it. Let it drive, or no answer in the wait, hands the page back and the session carries on; Keep it keeps the page, and the session is told no for a minute unless you press Resume. A click in the page restarts the countdown, and the strip never takes your keyboard. If you have already moved on, to another pane, tab, window or app, or minimized the window, the page is handed back at once with no strip. The wait is 15 s; the app menu's `Browser ask wait` row sets it to 5, 10, 15, 30 or 60 s. A session can also ask with `emmer browser ask`, or pass `--no-ask` to stop at a paused page as before.

**Mute a session.** Mute on a sidebar row's menu silences a session for good, not for one pulse as Hush does: its row never pulses, chimes, posts a notification or flashes the taskbar, a permission ask included, while it still counts in the taskbar button's number. A dimmed crossed speaker marks the row, the mute is kept across a restart and a resume, and Unmute on the same menu lets it through again. `emmer set --mute` and `--unmute` do the same, and `emmer ls` shows `[muted]`.

**Search inside the conversations.** Typing in the Sessions tab's search box still narrows the rows by title, folder, branch and model; press Enter and it also searches the prompts and replies of every Claude Code conversation on this PC, never the tool calls or their output. The hits are listed under In the conversations, newest first, each with up to three matching lines and the words marked, and a click on one opens the Turns tab at that turn with its reply whole. A search over a couple of hundred conversations takes a few seconds. From a terminal, `emmer history search <words>` reads the same, with `--since 3d` or `--folder <path>` to narrow it.

**Keep the computer awake.** The app menu's `Keep awake` row keeps the computer from going to sleep on its idle timer while a session works: a Claude session working or waiting on a background task, or a shell running a command. That is the default, on battery too; Off and Always while Emerald is open sit beside it. The hold lets go a minute after the last session stops and when Emerald closes, the screen still turns off on its own timer, and a remote host is not held. While it holds, the checked pick says how many sessions are working, `holding, 2 working`.

### Details

**Two windows, one taskbar number.** With two windows open both taskbar buttons wear the same badge, the larger of the two windows' counts, breathing on one clock, so a combined button no longer flips between two numbers. A click, a key, a hush or a Mark unread in one window now holds in every window, and a window opened or reloaded starts from what the others have seen.

**A row in another window.** A sidebar row whose session is on a pane of another window only reads `in another window`, and a click on it brings that window to the front with the pane focused. Shift-click and the row menu's Show here still show it in this window too.

**The pane collapse.** Ctrl+Shift+X collapses or expands the focused pane, as the prefix then `x` does, and the collapse button's tooltip, the collapsed bar's and the pane menu's Collapse and Expand rows name it. The collapse button is now a chevron pointing the way the pane's edge moves when you click it, away from its neighbour while open and toward it while collapsed, so it no longer reads as a second zoom button.

**A model pick while Claude Code asks.** A model or effort pick, from a pane's title or the chat view, made while Claude Code's `Switch model?` or `Change effort level?` question is up is refused with `Claude Code is asking 'Switch model?'; answer it first` and types nothing, where before its letters were lost and its Enter answered yes.

**Folder trust on a narrow pane.** A Claude started in a new folder on a narrow pane now shows its folder trust card and asks for you, where before the wrapped dialog was missed and the row stayed at starting; the `Switch model?` confirmation is read the same way.

**The remote kit's Node.** The Node Emerald copies to a remote host is now 24.24.0, a security release; each host gets it once, about 32 MB, at its first connect after the update, and the old one is removed.

## Fixes 1220 to 1228, 2026-12-09

Nine fixes: a pane collapsed to a bar beside its neighbour, the model and effort menu on a pane title's model words, an Azure DevOps style `:::mermaid` block drawn as its diagram, a clean file tab moved to another window by a drag past the edge, and a few small ones. Look first at the new collapse button beside the zoom on a pane's title bar, and click the model's words on a Claude pane's title. The daemon stays at level 86, so nothing asks for a restart.

### Highlights

**Collapse a pane.** The button beside the zoom on a pane's title bar, Collapse on the pane menu, or the prefix then `x` folds a pane out of the way. Beside its neighbour it becomes a 28 px bar with the session's mark, its name turned sideways and the session's state as a tint; in a stack it becomes its title bar alone. The neighbour takes the room, and a click anywhere on the bar puts both back at the sizes they had. Clicking the session's row in the sidebar, its notification or jumping to the waiting session (Ctrl+Shift+A) expands it too, while a session that starts asking while collapsed only tints its bar. Alt+arrows and Ctrl+Tab walk past a collapsed pane, Focus shows it whole and gives it back collapsed, and the collapse is kept per window across a reload.

**The model menu on the title.** A click on the model's words in a Claude pane's title (`Opus 5.5 · high`) opens the chat view's model and effort menu under them, and a pick types `/model` or `/effort` into the terminal for you. Hovering the words still opens the context card. If Claude Code's input holds text you have typed, the pick is refused with a note in the pane rather than typed over your draft; while Claude asks for something the rows are disabled; while it works the pick goes in at once, and a model change raises Claude Code's own `Switch model?` question, which wants an answer before the next pick.

### Details

**Mermaid in the wiki's form.** A diagram written as a `:::mermaid` line, the diagram, and a closing `:::` line, as Azure DevOps wikis write them, now draws in the Markdown viewer with the same Code | Diagram toggle as a backtick mermaid fence. A block with no closing line stays text.

**A file tab past the window's edge.** A file tab dragged out of the window onto another window, or released below every window, now moves when the file has no unsaved edits: its tab closes here and the other window shows the file. A file with unsaved edits keeps its tab here with its edits and undo, since those cannot travel to another window.

**Fields in cards.** A press on a field inside any of the app's cards, such as the width and height in a browser pane's size card, focuses it.

**A cmd host's On row.** New session's On row reads `ssh in cmd` for a remote Windows host whose ssh shell is cmd.exe, where it read `PowerShell (through cmd)`, and its hover says the panes open PowerShell and that a command past 8191 characters is refused.

**A launch too early.** A second launch that arrives before the open window has connected to its daemon, or while that connection is down, lifts that window, and the log now says it was not connected yet rather than naming a level check that was never made.

## Fixes 1202 to 1219, 2026-12-06

Eighteen fixes: a browser page held at a size of its own, a file tab moved into a layout tab as a pane, mailto links opening your mail app, a mod's line under the chat box, the folder named on the Statistics and Activity views, a remote Windows host whose ssh shell is cmd.exe, and dictated text drawn where it lands. Look first at the size chip on a browser pane's toolbar, and drag a file tab onto a layout tab. The daemon goes to level 86; the update stops the old one, so nothing asks for a restart, and your sessions come back through Resume.

### Highlights

**A page at a phone's size.** A browser pane's page can be held at a size of its own: the size chip after the address picks Phone, Tablet, Laptop or a width and height you type, and the pane scrolls over a page bigger than itself. The size is kept with the pane across a restart, and Fit to the pane gives the page the pane again. A session can do the same with `emmer browser viewport 390x844`, so Claude checks a phone layout on the page itself; `emmer browser viewport fit` puts it back.

**A file tab into a layout tab.** Slide a file tab along the strip onto the middle of a layout tab, the one on show included, and the file moves there as a pane at its right; the ends of each tab still reorder as before. A file tab dropped as a pane anywhere in the window is now a move: its tab closes, and your unsaved edits and undo go with the file. The file tab's header picks the file up the same way, from anywhere outside its buttons and its path. The window stays on what it showed.

### Details

**Mail links.** A mailto link in a browser pane, a markdown file or a chat reply opens your mail app.

**A mod's line in the chat.** A line a mod pins under Claude's prompt in the terminal, such as Workflow Studio's `sent 10:36`, now shows under the chat view's box too: a line starting with ⚠ in the warning colour, any other dim.

**Which folder.** The Statistics panel's first row names its folder in full, in the rail and in the tab, so a screenshot says which project it counts. An Activity tab or pane says what it counts after its date, every session, a folder, on the panes or on a tab, and a folder's Activity tab carries the folder's name on the strip. An agent of a Claude conversation run outside Emerald now counts in its parent's folder, in the Statistics figures and under an Activity view's folder scope.

**A Windows host whose ssh shell is cmd.** A remote Windows host whose ssh server runs cmd.exe, Windows' own default, is set up and reached through PowerShell rather than refused with `answered neither probe`, and New session's On row names its shell, PowerShell (through cmd). More… on the empty pane now keeps the host you picked, where before it started the session on this PC.

**Dictation in a terminal.** Text you dictate with Win+H, or compose with an IME, in a terminal pane is drawn on the cell it will land on rather than half a cell to the right, and a short composition covers only itself, so the rest of the row still shows.

## Fixes 1186 to 1201, 2026-11-20

Sixteen fixes: the Statistics tab counting a project's whole life, its agents' requests and tokens among the figures, Allow once and Deny on a permission ask's notification, the page menu's Copy and the chat box's spelling suggestions, a page a session opens landing beside it, and a sparkle on the taskbar button while sessions work. The daemon goes to level 85; the update stops the old one, so nothing asks for a restart, and your sessions come back through Resume.

### Highlights

**A project's whole life in Statistics.** The tab now counts the sessions the daemon no longer remembers, by the folder their own log lines name, and a month that has rolled out of the log is kept in a ledger first, so a project's price no longer shrinks as it ages. When a project's commits go back further than its first activity in Emerald, the span counts from that activity and a note under it says on which day the figures start. After a checkout is renamed or moved, `emmer former add <folder> <old folder>` counts the old folder's history with it, and the tab names it.

**The agents count too.** The requests and tokens include the subagents' own from today, read from their transcripts at the end of each turn, and the last month's are recounted once from the transcripts still on disk; the tab says from which day the agents are counted. The price already included them.

**Allow once from the notification.** A permission ask's notification shows the command on its own line and two buttons, Allow once and Deny; a press answers Claude without bringing the window up, and the chat notes what was answered. The ask card in the chat and the sidebar's answer card now head with the tool, the exact command and the rule that asked, rather than an excerpt of the screen.

**Copy from a page's menu.** A browser page's right-click Copy, Cut and Paste reach your clipboard, and a picked spelling suggestion replaces the word; before, they did nothing. A right-click on a misspelt word in the chat box lists its spelling suggestions and Add to dictionary above Cut, Copy and Paste.

### Details

**A page beside its session.** A page a session opens with `emmer open <url>` or `--browser` lands beside that session's own pane, on its own tab, and the tab you are looking at stays in front.

**A refused Resume says so.** A Resume or a rename that is refused says why at the bottom of the window, `Could not resume: stub is unreachable`, where before it said nothing.

**Remote hosts after an update.** A host with nothing running on it gets its daemon restarted onto the new kit at the connect, without the banner's ask; a host with a live session keeps the row and its Restart. An old kit's removal that a held file blocks is tried again five seconds later.

**The taskbar button.** While sessions work and nobody wants you, the gem on the taskbar button sparkles once every ten seconds; a permission ask replaces it with the badge at once, which now breathes a little slower. It stays still when Windows' animation effects are off.

## Fixes 1171 to 1185, 2026-11-16

Fifteen fixes, fourteen of them shipped: a right-click menu in a browser pane's page, a chat that jumps to what you just sent, the chat's cards for a background agent's result, Clear exited for a remote host's sessions, `emmer kill --host` and `emmer rm --host`, and a first contact with a host that is not refused. The daemon goes to level 84; the update stops the old one, so nothing asks for a restart, and your sessions come back through Resume.

### Highlights

**Copy from a web page.** A right-click in a browser pane's page opens a menu with Copy, Paste, Select all, the link's or picture's address and spelling suggestions; before, it did nothing. In a text field it offers Cut, Copy, Paste and Select all; on a misspelt word in a field it lists the suggestions first. It opens nothing while Design Mode is on.

**The chat shows what you sent.** A prompt sent from the chat view moves the timeline to the end, so its Sending bubble is in view even when you were reading further up.

**A background agent's result, in the chat.** A skill run in the background now shows its launch line, `Running in the background as @code-review`, and any background agent's result opens under its line behind `Show result`. A background `/code-review` whose findings land after your next prompt still draws them as a card, in whatever turn they arrive.

**Clear exited works on a remote host.** Clear exited now clears a remote host's exited sessions, and they stay gone after the host reconnects. A clear, Resume all or sweep that fails says so at the bottom of the window with the count and the reason, `Could not clear 1 of 1 exited session: stub is unreachable`; a click dismisses it.

### Details

**Remote hosts from the command line.** `emmer kill --host <name> <session>` and `emmer rm --host <name> <session>` end and forget a remote host's session through the open window. A plain `emmer kill` that matches nothing here says a remote session needs `--host`. A host ask or an `emmer browser` step whose window closes before it answers now ends at once, `the window closed before it answered`, rather than at its timeout.

**First contact with a host.** The first command to reach a host after an update or a reboot of it no longer fails with `setup failed ... still has no kit after the copy`; the relay waits for the daemon it started to write its own token.

**Small ones.** A paste into a Claude in a narrow chat pane gets its chip even when Claude Code wraps the marker onto a second row. The ask card's buttons are the dialog's own options, never a plan's numbered steps drawn above them. The first launch after an update no longer asks you to install hooks that the update was installing itself.

## Fixes 1158 to 1170, 2026-11-12

Thirteen fixes: Explorer drags that reach a web page and say what a drop will do, a Restart for a remote host's old daemon, `emmer new --host` and `emmer ls --host`, a plan you can read and comment on before you approve it, and `/code-review` findings as a card. The daemon goes to level 83; the update stops the old one, so nothing asks for a restart, and your sessions come back through Resume.

### Highlights

**Upload a file to a web page by dragging it.** A file dragged from Explorer onto the page in a browser pane goes to the page, for an upload box, rather than replacing the page with the file. The pane's own title and toolbar rows take no drop at all.

**A drop says what it will do.** While you drag from Explorer or the Files tab over a pane, the lit part names what letting go there does: `Open here`, `Open beside`, `Type the path`, `Open the file here` and the rest. A folder or a file of no known type over a session's pane says `Open here, or type the path`, since its path is typed whatever part you drop on. Windows' own `Copy` beside the pointer is the system's word for the drag and stays.

**Read the plan before you approve it.** When a Claude session asks you to approve a plan, its ask card has `Open the plan`, which opens the plan as a document cut into its parts. Comment on any part as you would in a review, then `Send comments` types them into the dialog as your answer, and Claude keeps planning with them.

**`/code-review` findings as a card.** A `/code-review` reply draws as a card headed `Code review · N findings`. Each finding's place opens the code at that line, `Fix this one` asks Claude to fix that finding, and `Apply fixes` asks for every finding not sent yet.

**A remote host's old daemon gets a Restart.** When a host's daemon runs an older kit than this build ships, a row under the daemon banner says so, `emmerd on <name> runs the <old> kit, and this app ships <new>`, and its Restart brings the new kit's daemon up and removes the old kit, with no lost band in between. The kit's Node is now 24.22.3, a security release.

### Details

**Remote hosts from the command line.** `emmer new --host <name> <dir>` and `emmer shell --host <name> <dir>` start a session on a remote host through the open window, the folder an absolute path there or `~`; `emmer ls --host <name>` lists that host's sessions. Plain `emmer ls` stays local. With no window open they say `no window answered`.

**Small ones.** The shell an `/exit` drops into a pane while the New Claude session dialog is open now goes when you press Start, whether or not the Close box is ticked. A file opened from Explorer while emerald is closed stays open as a tab on a profile whose first window was closed in an earlier run; it used to vanish as the window came up. A detached HEAD reads `detached at <hash>` on every branch pill, and the graph puts a session on a detached HEAD beside its own commit. The copy note's Cancel button says in its tooltip that the action palette's `Cancel the copy` does the same.

## Fixes 1139 to 1157, 2026-11-11

Nineteen fixes: what the last install found, a model menu that keeps up with Claude Code, each subagent's row beside its own commit on the graph, a chat pane that fits a narrow column, and about 11 MB less for every terminal. The daemon stays at level 82, so nothing asks for a restart.

### Highlights

**The model menu keeps up with Claude Code.** The chat view's model menu names Fable 5.2, and when Claude Code moves Opus, Sonnet, Haiku or Fable to a newer model, that row takes the new name the first time you pick it. Fable 5.2, Sonnet 5.5 and Haiku 5.5 sessions are priced on the context card, and a model with no price says so there.

**Each row sits above its own commit.** On the commit graph a subagent's row sits right above the commit it is on rather than at the top, and a session or subagent whose commit is older than the graph shows sits at the bottom with a short stub.

**A narrow chat pane stays in its column.** Four chat panes side by side keep everything inside their own edges: under 450 px the chips shorten to a word, under 320 px they go, and under 200 px the paperclip and the hint go too. Send and Stop stay at any width, and the model chip's tooltip leads with its full name.

### Details

**Updating.** A click on Restart to update whose downloaded installer has gone missing downloads it again and waits for another click, instead of closing the window with nothing to install. A launch that finds an install marker whose installer is gone comes up at once rather than saying it is still installing.

**The release notes.** They open after an install again on a profile whose first window was closed in an earlier run; they used to open and vanish in the same second.

**The split offer comes sooner, and says where it lives.** A split you follow with a Claude start now counts if the start comes within 45 seconds, and the count runs over every day, so the next empty pane a split makes asks Always start a Claude on a split? after your third such split. The split buttons' tooltips now say a right-click sets what a split gives.

**Dragging files.** A drag over a folder in the Files tree says on the lit row what letting go will do: `Move here · Ctrl copies` on the same drive, `Copy here · Shift moves` across drives. A drop on the same drive moves; hold Ctrl as you let go to copy. A drag that ends anywhere but its own row no longer swallows your next click. A copy counted in bytes streams every file over 8 MB, and the action palette has `Cancel the copy`.

**Less memory for every terminal.** Every pane's output now drains through one shared worker in the daemon, where each used to start its own, about 11 MB apiece on this laptop and 16 on an x64 PC; a session that exited on its own also used to keep its worker until the daemon stopped. A remote Windows host's kit carries the same change.

**Small ones.** A subagent's commit made in a chained command (a `cd` after a `grep`) is credited to it. A replaced Claude that exits while the New Claude session dialog is up is forgotten by Start. A send typed after a paste chip no longer logs a stray message. A lane card on the graph opens on the first hover after the rows shift.

## Fixes 1115 to 1138, 2026-11-11

Twenty-four fixes: a folder's own icon found wherever it sits in the repository, a file dragged out of the window into another app, a Cancel on a long copy, New Claude session here that closes the Claude it replaces, a few less megabytes per session, and a run of small ones. The daemon goes to level 82; the update's restart starts the new daemon, so nothing asks for another.

### Highlights

**A folder heading draws its own icon, wherever the repository keeps it.** A folder whose favicon or icon sits outside the usual places (`src/app/favicon.ico`, `packages/app/build/icon.ico`) is now found by one search of the repository, kept ten minutes, so emerald's own heading draws its gem. A site whose root `index.html` links its icon from the site root also finds it under `public`. The design came from GitHub issue zacharykeeton/emerald#1.

**Drag a file out of the window into another app.** In the Files tab, drag a file, a picked set or a folder past the window's edge, with no Emerald window under the pointer, and it becomes an ordinary file drag: drop it on a browser's upload box, an email, or an Explorer folder. A row dropped outside every window no longer opens a new window holding the file; a pane by its title and a layout tab still do.

**Cancel a long copy.** A drop of a few big files counts its copy in bytes, so the corner note moves inside a large file rather than standing still, and the note now carries a Cancel. What finished before the click stays whole, the file being copied at that moment is taken back, and the rest are left where they were; the note says which.

### Details

**New Claude session here closes the Claude it replaces.** Over a live Claude, the dialog has a ticked `Close "<old name>"` box: leave it and the old session closes as Close does, its row counting down; untick it to keep both. A shell, a Claude that is working or asking, and a mirrored session are kept. Resume on the old row puts it back to the right of the new one.

**Always start a Claude on a split?** After three splits in a day that you followed with a Claude start within ten seconds, the next empty pane a split makes offers it once.

**The chat view.** A paste into a Claude on the chat face shows as a chip over the box, `Pasted text #2 · 40 lines`, when Claude Code folds it into a marker. A relative path or an `@` mention in your prompt bubble links when it names a file in the session's folder. The `/btw` side strip reads its answer in a narrow pane too, and closing it closes Claude Code's panel.

**Less memory a session.** A Claude in a pane no longer carries a 24 MB `emmer mod-channel` process of its own: the mod asks the daemon for prompts by a long poll instead. The daemon's load sweep holds near 64 MB where it grew to about 90. Panes on a tab not in front give up their graphics context once more than twelve are live, and take one back before their tab is shown, so a window with many tabs draws on less GPU memory.

**Small ones.** An uncaught error in the window leaves its stack in `main.log`. `emmer daemon stop --json` with nothing running says what it did with the left record (`none`, `removed` or `left`). The remote kit's Node is 24.22.2.

## Fixes 1091 to 1114, 2026-11-07

Twenty-four fixes: the remote panes' first follow-ups, a Ctrl+click that opens a link once, a path link across a broken line, the model menu without the 1M rows, and a run of small ones. The daemon goes to level 81; the update's restart starts the new daemon, so nothing asks for another.

### Highlights

**Sign in to Claude on another machine from here.** Pick a host with kind Claude and its button on the `on` row says `not signed in on <host>` or `login expired on <host>` before anything starts. In the Claude that asks for its login, `c` to copy now puts the link on this PC's clipboard, with the corner note, and a Ctrl+click on any row of the link opens it in a browser pane beside. Any program's own copy (OSC 52), in any pane, lands on this PC's clipboard the same way. The first daemon the new Emerald starts on a host carries what makes this work, so a host whose daemon is still the old one picks it up at its next start.

**A Ctrl+click on a link opens it once.** In a fullscreen Claude, a Ctrl+click on a URL used to open it twice, in a pane beside and in your browser. The press is now Emerald's alone, so it opens once, beside; a Ctrl+click anywhere else still reaches the program.

**A path Claude broke across lines is one link.** When Claude wraps a long path onto an indented next row, hover either row and the whole path underlines, and a Ctrl+click opens it beside. In the chat view an absolute path to a file links wherever it appears: in a code span, bare in the text, inside a fenced block and in your own prompt bubble.

### Details

**The model menu.** The three `(1M context)` rows are gone: Opus 5.5, Sonnet 5.5 and Fable 5.1 each run with a 1M window already, and Claude Code names such a pick by its plain name, so those rows could never tick. `/model opus[1m]` still works typed by hand.

**After a `/clear`.** The row's and the pane title's `cache cold in 48m` goes at a `/clear`, a resume or a start, and comes back with the new conversation's first reply. The Context tab's Recount now really counts (its ask never reached Claude before), and a conversation with no reply yet says `A new conversation; the breakdown comes with its first reply` rather than that Emerald did not start the Claude.

**Remote hosts.** A request to a host whose line is lost fails at once with `<host> is unreachable`, and Start waits, dimmed, while the host is lost. A remote folder's `+` menu offers New Claude session here alone, and its Copy path copies the host's own folder, with no Reveal in Explorer. Forgetting a host takes its sessions out of the window. An errored row names Claude Code's own error, and a turn that failed on a missing login reads `signed out: run /login`.

**Copy image on every picture.** GIF, WebP, BMP, ICO and SVG copy now: an SVG at the size it declares, an icon at its own size rather than 256 by 256, a paused GIF at the frame on show.

**Small ones.** The Skills group's button names the one skill it turns off (`Turn off ado ▾`) or says `these 2`. On a Mac the edit keys' hints say Cmd, and Cmd+Enter works where a hint names Ctrl+Enter. The File pick's path box shows a long path whole on hover. Two Emeralds sharing one Claude settings file (a host's own and the remote kit) share its status line rather than take it from each other or start each other in a loop. `emmer daemon stop` on the wrong pipe no longer deletes a running daemon's record, and a process whose start time cannot be read is never killed.

## Fixes 1079 to 1090, 2026-11-05

Twelve fixes, one feature: a pane whose session runs on another machine, reached over ssh. The daemon goes to level 80; the update's restart starts the new daemon, so nothing asks for another.

### Highlights

**A session on another machine.** Every `Host` in your `~/.ssh/config` (one with no wildcard) shows on a new `on` row in the empty pane, between the kinds and the folders: `This PC` first, then each host, then `Add a host…` for an ssh destination typed by hand. Pick one with a click or ← and →, and Start reads `Start shell in <folder> on <host>`. The host needs an ssh server you can reach with a key (Emerald runs `ssh` with batch mode, so a password prompt is a refusal) and `tar`; Windows 11 and macOS have both.

**Emerald copies itself there the first time.** On first use the empty pane says `Setting up <host>: copying emerald's daemon <version> there, the first time only`, with the size and the seconds and a Cancel: a daemon, its command line and a Node of their own, 32 to 36 MB, into `~/.emerald-remote` on the host. It never touches an Emerald installed there. After an update only the small part (under 2 MB) is copied again.

**Where it runs, at a glance.** With a remote session open, the sidebar splits into a section per machine, `this pc` first, and the pane's title carries a small chip with the host's name (its tooltip says how it is reached). If the line drops, the pane keeps its last screen dimmed under `Lost the line to <host> at 14:02. The session runs on there; trying again in 8s.` with a Try now, and its row reads `unreachable` until it is back. The session itself keeps running on the host.

### Details

**Refusals.** A host this PC has never reached says so and offers `Open a shell here to run it`, a local shell with `ssh <host>` typed, to read and accept its key yourself. A login ssh refuses quotes ssh's own last line with Try again. A host without Claude Code on its PATH offers `Start a shell on <host> instead`. A Linux host is refused for now: a pane there waits for a Linux build of Emerald.

**What stays this PC's.** The Files tab and the Timeline say a remote folder is on the host and offer a shell there; the files, the commit graph, the review tab and the Activity, Sessions and Stats tabs read this PC's disk and leave a remote session out for now. A path a remote session prints is not a link.

## Fixes 1048 to 1078, 2026-11-05

Thirty-one fixes, most of them the follow-through on the light theme, the Context tab and the Mac build: a layout tab that pulses on show, the Context tab's skills grouped by where they live, the question card's tick on a revisited tab, Cmd chords and a zsh row that reports on a Mac, and a run of small ones. The daemon stays at level 79, so nothing asks for a restart.

### Highlights

**A layout tab pulses while you are on it.** A session wanting you now pulses its layout tab whether that tab is on show or not, with its pane title and its row, so the flash is where your eye already is. Before, the tab on show kept still and only the pane title moved.

**The Context tab's skills by where they live.** The Skills section groups your skills as this folder's, yours (your own settings' and the claude.ai synced ones, the synced folded inside), then plugins and the built-in. A `/clear` drops the old breakdown with the dial, and the tab asks the new conversation for its own. The skill history is kept on disk, so after a launch only the transcripts that grew are read again.

**The question card on a revisited tab.** Go back to a tab of a multi-question card and the answer Claude Code ticked there is the one marked, its ✔ left out of the Type something box, and that box lets go of the keyboard when you change tabs.

**On a Mac: Cmd chords and a zsh row that reports.** Every Ctrl chord also answers to Cmd (Cmd+Shift+E splits a pane), and the hints print Cmd. A zsh or bash row now shows a running command and follows a `cd`, with your own prompt and history kept. The first launch shows the hooks strip first and the PATH strip after it.

### Details

**Chat view.** The `/btw` strip joins Claude's wrapped answer back into paragraphs, its × is a quiet one, and the turn's live word no longer shows on the panel's Answering row. A pick from the model or effort chip made while auto mode's "Teach auto mode" notice is up is refused on the hint line in the notice's own words. Text being moved into the chat box as the face flips now reaches the box.

**Keys.** The tab strip's prefixed chords print in upper case from the prefix you set (`Ctrl+B C` for a new layout tab), and the files rail's tooltips name their chords, the collapsed Files label included.

**Panes and rail.** Claude's theme band under a pane title keeps to one line and shows its whole words on hover. A drag held over a folder among the files rail's search hits or in the Changed list no longer opens it in the hidden tree.

**Skills and sessions.** A synced skill's listing switch reads its full name first, as Claude Code does. The Open claude.ai skills button goes to the skills you have rather than the marketplace. `emmer prompt` waits up to 2.5 s for the transcript to hold the whole reply. A session no longer inherits `CLAUDE_EFFORT`, `AI_AGENT` or `TRACEPARENT` from a Claude that started Emerald.

**Under the hood.** An uncaught error in the main process is logged and the window carries on, with a note in the corner naming the log. Off Windows there is no local update feed folder, and a home folder is compared without case only where the disk ignores case.

## Fixes 1030 to 1047, 2026-10-31

Eighteen fixes: a light theme for the whole app, the shells included, that follows Windows; a Context tab on the rail that shows what fills a Claude session's context window and lets you turn skills off; and five small ones in the chat view and the panes. The daemon goes from level 78 to 79; the update stops the old daemon, so nothing asks for a restart, and the sessions come back through Resume.

### Highlights

**A light theme.** The app menu has a `Theme:` item after the skin's, a submenu of Follow Windows, Light and Dark. Follow Windows is the default: the window is light or dark as Windows is, and follows a change of Windows' own setting with no restart. Both skins have a light form, Emerald's on a pale green-grey with the gem's green kept for what is filled, and under light the shells and the editor wear a light scheme too, `emerald light` or `emerald gem light`, unless you picked a scheme by hand, which holds in both themes. Claude Code draws in a theme of its own, so a Claude pane whose scheme and Claude Code's theme disagree says so in a band under its title, with the one command that switches it (`/theme` in the session); the band's × hides it until the pairing changes.

**The Context tab.** The rail's fifth tab shows what fills the focused Claude session's context window: the total against the window, a grid of squares by part (the system prompt, the system tools, the MCP tools and their instructions, custom agents, memory files, skills and messages, with what is free), and the parts as sections sorted by tokens, each opening to its items and lighting its squares. Recount counts every part again exactly, and ⤢ opens the same view in a pane. The Skills section groups your skills by what you can do about them and gives each its uses, when it was last used and its tokens over the last seven days, read off every Claude transcript on the machine (the first read takes some seconds). A skill row's switch turns that skill off in this folder or in every folder, written to Claude Code's own settings, with Undo; it takes effect for new sessions.

### Details

**Chat view.** A `/clear` puts the context dial and its card back at an empty conversation, 0 of the same window, while the session's running tokens and cost carry on. A chat-view pane dragged to another layout tab, onto the + or onto another pane keeps its face, its mode and its text size. The question card marks the row you chose, the Type something row included.

**Panes.** Every tooltip on a control that has a chord names the chord, the pane header's Unfocus first. The pane menu has a Copy row above Copy on select, greyed out with nothing selected; over a terminal the menu opens on Shift+right-click.

## Fixes 1015 to 1029, 2026-10-31

Fifteen fixes, one change: Emerald runs on a Mac with Apple silicon. Nothing changes on Windows; this build is the same app there, and the daemon needs no restart.

### Highlights

**Emerald on a Mac.** From this release on, each release carries `Emerald-<version>-arm64.dmg` for a Mac with Apple silicon (M1 and later, macOS 14 or newer), built and smoke-tested on a Mac by the release itself, 15 to 30 minutes after the Windows installers appear. Open the dmg, drag Emerald to Applications, and clear the quarantine once, since the app is not signed with an Apple Developer ID: `xattr -cr /Applications/Emerald.app`. The README's "On a Mac" section has the whole of it.

**`emmer` in a Mac terminal.** Until `emmer` is on your login shell's PATH, the window shows a banner with the one line that links it, `sudo mkdir -p /usr/local/bin && sudo ln -sf "/Applications/Emerald.app/Contents/Resources/bin/emmer" /usr/local/bin/emmer`, and a Copy button; **Not now** hides it until the next launch.

### Details

**What a Mac gets.** The three window buttons sit at the left of the title row, and the app menu has Quit on Cmd+Q; Cmd+C, Cmd+V and Cmd+W work as in any Mac app, while the app's own chords stay Ctrl, as on Windows, for now. The dock shows the count of sessions waiting for you and bounces when the chime would sound. A plain shell is your login shell, zsh, bash or sh (`emmer shell --shell` takes those three there), and a session started from an app opened in Finder still finds a `claude` from npm or Homebrew, since Emerald reads your login shell's PATH. The hooks install as shell scripts from the same banner as on Windows. A session's load reads as on Windows. A zsh or bash row does not yet show the command it is running or follow `cd`.

**Updates on a Mac.** macOS applies an update only to a signed app, so a Mac build does not update itself: when a release is out the badge reads **Update available** and opens the release page, and the new dmg goes over the old app as the first did. A release whose Mac files have not landed yet reads as no update.

## Fixes 997 to 1014, 2026-10-30

Eighteen fixes: a side question beside the chat view with `/btw`, Copy image on a picture's right-click, a large copy onto the Files rail that shows how far it has got, a set dragged where it cannot land that says so, `emmer prompt` printing Claude's whole reply, and a handful of small ones in the chat view, the empty pane, the usage band and the level banner. The daemon goes from level 77 to 78, so the app asks for a daemon restart once, as its banner offers; the sessions come back as exited and are resumed in place.

### Highlights

**Ask a side question with `/btw`.** Type `/btw` and a question in the chat view's box and send it: a strip opens at the view's top right with your question and Claude's answer, without adding a turn to the conversation. Escape, or the strip's ×, closes it.

**Copy a picture.** Right-click a picture in a file tab, a file pane or the Files rail and pick Copy image to put it on the clipboard. PNG, JPEG and ICO files copy; for GIF, WebP, BMP and SVG the item is there but greyed out, its tooltip saying why.

**A large copy shows its progress.** Drop a big folder from Explorer onto the Files rail and the corner note reads `Copying 120 of 400 files into <folder>`, counting up, until the final note says it is done.

**A drag that cannot land says so.** A folder, or several picked rows, dragged from the Files tree onto a pane or the tab strip's + shows a not-allowed cursor, and letting go puts a note in the corner: a pane takes one file at a time, so drop the set on a folder. The menu of a picked set now copies every path, or every relative path, one per line.

**`emmer prompt` prints the whole reply.** It used to print only the reply's first line; it now prints Claude's last reply whole, and `--json` carries it whole as `reply` with the first line beside it as `replyLine`.

### Details

**The chat view.** A draft sitting in Claude Code's input is carried into the box once each time you flip to the chat view, never twice, and a model or effort pick or a `/` command made while that carry is still reading waits for it and then goes alone. The switch confirmation drawn without numbers labels its buttons with what each one sends, and the sidebar's card for it offers Yes and No.

**Sending into a busy session.** When the session's mod queues your message behind a running turn, `emmer send` says queued rather than sent, and `emmer prompt` waits for its own turn's reply, not the one already running.

**The empty pane.** The File tile's row now shows `In a tab ⇧⏎` beside `Open file here ⏎`, so Shift+Enter is visible. Escape in the path box clears what you typed first, and closes the empty pane's pick only once the box is empty. The tab strip's + brings the panes forward with the new layout tab even when a file tab was in front.

**The usage band.** A warning you dismissed stays dismissed when the window's reset time shifts by a few minutes between readings.

**The level banner.** A reloaded window knows its daemon from its first paint, so the banner asking for a daemon restart no longer pops in a moment after the sidebar.

**The sidebar.** A folder heading's count of changed files no longer asks git for line counts, so the poll behind it runs two gits and never counts the lines of new files.

**Finding claude and the shells.** Claude, pwsh and the other shells are found whatever case the environment spells `PATH`, `PATHEXT`, `ProgramFiles`, `LOCALAPPDATA` and `ComSpec` in.

## Fixes 972 to 996, 2026-10-24

Twenty-five fixes: the chat view's model and effort picks that no longer send what sits in Claude Code's input, a warning when a usage window is nearly spent, Claude Code's switch confirmations as a card, a copy button on code and a time on replies, the Files tree's own drags and several rows picked at once, a right-click on a terminal that only pastes, an empty pane that opens a file from a path, the browser pane's zoom kept across a restart, and a new session that gets the machine's whole environment. The daemon goes from level 76 to 77, so the app asks for a daemon restart once, as its banner offers; the sessions come back as exited and are resumed in place.

### Highlights

**Pick a model or an effort without sending your draft.** A pick from the chat view's model chip, or a `/` command sent from the chat box, now reads Claude Code's own input first: anything typed there moves into the chat box, so the command goes alone. If the input holds something the box cannot take, the hint line says "Claude Code's input holds text; send or clear it in the terminal first".

**A warning before a usage window runs out.** When the five-hour or weekly window passes 75 or 95 percent, as Claude Code's own warning does, a band above the chat box says so and when it resets. Its × hides it until the next mark or the reset.

**Several rows at once in the Files tree.** Ctrl+click adds or takes out a row, Shift+click (or Shift with Up, Down, Home and End) picks a run of rows, and Escape clears the set. Drag the set onto a folder to move it there; Delete sends the whole set to the recycle bin. A single row dragged within the tree now moves into the folder under the mouse, and a folder held under a drag for a moment springs open.

**A right-click in a terminal pastes.** A right-click on a terminal copies the selection or pastes, with no pane menu on top; Shift+right-click opens the pane menu there.

**Open a file from an empty pane.** An empty pane has a fourth tile, File: paste or type a path (a relative one reads against the selected folder) and Enter fills the pane with the file, Shift+Enter opens it as a pinned tab, and Browse… puts the chosen path in the box.

### Details

**The chat view.** A code block in Claude's replies has a copy button at its top right, dim until you hover it. Hover a reply to see its time under the bubble; the tooltip gives the date. Claude Code's "Change effort level?" and "Switch model?" confirmations show as a card with their options, when Claude Code asks them. A `/rename` sent while Claude works draws its divider. A `/compact` is one prompt bubble however Claude Code writes it, and one typed at rest puts the row back at rest when it ends.

**Sending into a working session.** `emmer send` and `emmer prompt` into a Claude in a long turn say it is queued behind the turn; the message is typed and reaches Claude at its next tool round.

**The Files rail.** A repository nested in the folder is one row in the Changed list, marked as a repository; clicking it opens its own review.

**The commit graph.** The list view stacks a batch's seats above the lead's row, as Graph does. Hovering a square opens the session's card with a line naming the commit and who made it outside the session.

**The browser pane.** A page's zoom is kept across a quit and relaunch. When a frame inside a page tries to open a page from the disk, the error line says so. `emmer open <url>` and `--browser` record the session that opened the pane, so `emmer browser close` from that session puts it away.

**A new session sees the machine's environment.** A new shell or Claude session gets every variable the registry holds, as a new Windows Terminal tab does, not only PATH, and a shell installed since the daemon started is offered at the window's next connect.

## Fixes 944 to 971, 2026-10-21

Twenty-eight fixes: the commit graph through a batch (every seat on its own branch, stacked above main, squares for what someone else committed), the pane drop between windows made to work, a drop from Explorer that moves the file into the Files tree, the tree's last keys, the chat view's and the Sessions tab's small items, the shade's card, the browser pane and its CLI, and a new shell that sees a tool installed since the daemon started. The daemon goes from level 75 to 76, so the app asks for a daemon restart once, as its banner offers; the sessions come back as exited and are resumed in place.

### Highlights

**The commit graph through a batch.** Run a batch of subagents in worktrees and the graph now follows it from the plan to the merge. A session's line is its folder's branch, so a `cd` inside one command no longer moves its star, and each seat's star sits over its own branch's head, the lead's own fix-ups on a seat's branch drawn on that seat's line. The seats always stack above main's row, main first and the subagents on top, even once main has moved on past where they forked. A commit on a session's line that nobody in the session made, yours by hand or another session's, is a square in the line's colour, and the short head bar is gone. A seat that has finished and whose worktree is gone has no row; one still there rests, and a merged one moves to a lane beside its line so the merge line never runs through its star.

**Drag a pane into the other window.** With two windows open, press a pane's title and drag it into the other window: it lands where you let go, and that window comes to the front once it has. In 0.1.918 the drop lit the other window's zones and then moved nothing. A hit from the contents search dropped outside every window now opens its new window on the file at the hit's line, lit, and the sidebar's order, filter and folded groups follow from one window to the other while each keeps its own panel widths.

**Drop files from Explorer into the Files tree.** Drag a file or a folder from Explorer onto the Files rail and it goes into the folder under the mouse, lit as you hover: a folder row is that folder, a file row its folder, anywhere else the rail's own. It follows Explorer's rule, a move on the same drive and a copy to another, Shift forcing a move and Ctrl a copy, and a note in the corner says what went where; a tab open on a moved file follows it. A name already there asks once for the whole drop: Replace (what was there goes to the recycle bin), Skip or Cancel. The cursor shows a copy's plus even for a move, the safe answer until Explorer's own behaviour is read. Opening a file from Explorer is now the tab strip's drop alone.

**The Files tree's last keys.** With the tree holding the keyboard, Delete sends the selected file or folder to the recycle bin at once with a note in the corner, Space previews a file or opens a folder without leaving the tree, and typing the start of a name jumps to the next row that starts with it. Hiding the rail while it has the keyboard gives the keyboard back to the terminal, or to the file in front.

### Details

**The Sessions tab.** A row is titled by the name you gave the session with `/rename`, and a session never named by its first real ask rather than a `/model` or another setting command. A bash run is a row of its own marked `!` in the Turns tab and the rail's unfolded turns, and the turn before it keeps its own reply and length.

**The chat view.** A `/compact` typed in the box or the terminal draws one prompt bubble, its compaction note under it. The box is never squished shorter than its two rows, even after a reload with its tab behind another. A bash run's block shows its time and length at its head, as a prompt row does. The question card walks its tabs by Claude Code's own keys, Left and Shift+Tab back, Right and Tab on, on the chat card and the sidebar's.

**The shade.** The whole of a member's box keeps its card open, the padding, the border and the gaps between its lines included.

**Small reads.** A repository nested in the folder reads `repository` in the review tab, and selected it says what it is with `Review it ›` opening its own review. A statistics panel opened after a failed ask, or still loading when another panel's ask fails, shows the failure. The Files rail's Changed list lists a new folder's files one row each, and every untracked file carries its line count.

**The browser pane.** A page's own zoom is kept across a reload of the app's window, and a link onto a page from the disk that the app refuses says so on the pane's error line.

**`emmer browser`.** `emmer browser close` puts away the browser pane this session opened, and refuses one you or another session opened. `emmer browser upload --selector <css> <path>` sets a hidden file input the snapshot does not list. A drive script's helper that finds no row prints the snapshot it searched.

**A new shell sees the machine's PATH.** A new shell or Claude session reads PATH from the registry when it starts, as a new Windows Terminal tab does, so a tool installed after emerald's daemon started is found in the next pane without a restart.

## Fixes 918 to 943, 2026-10-20

Twenty-five fixes: the chat view's lines (the same corners on every bubble, a turn's length, the compaction note, bash mode, the question card's tabs and the remote control bar), the second window finished (tab names, the skin and the settings kept in step, a drag between windows), the Files tree on the keyboard as in VS Code, the commit graph's star over its branch's head, the browser pane's small items and its CLI at a point, and a few small reads. The daemon goes from level 74 to 75, so the app asks for a daemon restart once, as its banner offers; the sessions come back as exited and are resumed in place.

### Highlights

**The Files tree takes the keyboard.** Click any row in the Files rail, a file or a folder, and the tree has the keyboard, as VS Code's explorer does: Up and Down move the selection, Right opens a folder and steps into it, Left folds it or goes up, Home and End go to the ends, Enter opens a file with the keyboard in it, F2 renames the row and Escape hands the keyboard back to the terminal. A click on a folder no longer leaves your keys going to the terminal. F2 in a file's editor renames that file from the rail too.

**Drag between windows.** With a second window open, drag a pane's title, a sidebar row or a layout tab from one window onto the other: its drop zones light there as they do at home, and the drop lands where you let go. Drop a tab or a pane outside every window and it opens in a new window there. The windows also keep the skin and the settings in step: a skin, a scheme, the idle shade, copy on select, the chime and the notifications set in one window hold in every window, and a new tab is numbered past every window's tabs, so no two windows hold a `Panes 3`.

**Bash mode and compaction in the chat view.** A `!` command shows as Claude Code draws it, one block with the command after a pink `!`, the first three lines of its output and `… +N lines` to open the rest, with Claude's answer under it; while it runs the chat view shows it as a bubble marked Running. A compaction is a centred note with its size, `Conversation compacted automatically · 411k tokens`, and the summary under it a closed fold you can open, never your own prompt bubble.

**The star over its branch.** On the commit graph a session's star sits right above the head of the branch it is on and moves up with it, whoever commits there. A session's own commits on another branch, made from a worktree while its folder stays on `main`, draw on a side lane and no longer sit above its star.

### Details

**The chat bubbles.** Every bubble, yours and Claude's, keeps the same four rounded corners, including a reply split by a fold.

**A turn's length.** The length on a prompt row ends at the turn's last work: a queued message, an away summary or a hook's line after it no longer stretches it.

**The question card's tabs.** On an AskUserQuestion card in the chat view or the sidebar, another question's tab is a button that moves the dialog to that question, and the card keeps the tab it moved to as the current one.

**Remote control.** `/remote-control` from the chat view brings the bar whatever state the session is in, and the `rc` chip, when no link has been read yet, shows the terminal.

**A browser page's zoom.** A page zoomed with Ctrl+wheel keeps its zoom across a reload or a link on the same site, and the pane menu has `Reset page zoom`. Opening a page beside, `Open in browser` among them, keeps the Files rail's lifted folder, and Back onto a page from the disk no longer flashes a refusal on the error line.

**`emmer open --browser`.** `emmer open page.html --browser` renders a local page in a browser pane, from the Files rail's folder when the file is under it.

**Browser verbs at a point.** `emmer browser click <x>,<y>` and `hover <x>,<y>` act at a point on the page, as `drag` already starts at one, and `fill` reads the field back after its fallback and refuses a text the field did not keep, a date, a range or a colour the page dropped.

**The lane card's figure.** A lane forty or more behind says so on its card's base line, in the tone, and no longer draws a figure on the graph by its start.

**Small reads.** A hover on the graph waiting when a replay starts no longer opens its card. An agent's box in the shade keeps its activity line's room before its first tool call, so nothing moves under the pointer. A folder's statistics are asked at most once a minute however many panels show them. The review tab lists a new folder's files one row each, each with its line count.

## Fixes 888 to 917, 2026-10-19

Twenty-nine fixes, most of them what was asked for in 0.1.859: remote control in the chat face, the chat view as a phone chat, a subagent's card that says what it is doing now and a handle to call it by, Ctrl+wheel text size over any pane and the window zoom, and a pause and a slider on the replay. Beside them come sign in with Google inside a browser pane, an `.html` file rendered in a browser pane, one git runner for the app and the daemon, and a round of small fixes. The daemon goes from level 73 to 74, so the app asks for a daemon restart once, as its banner offers; the sessions come back as exited and are resumed in place.

### Highlights

**The chat view is a phone chat.** Open a Claude session's Chat face: your prompt is a bubble on the right in the accent's tint, the reply a bubble on the left, and the dotted rail with its dots is gone. A tool fold says its state in its text, in the working colour while it runs and in the error colour after a failed call. A pasted picture shows at twice its old size, and a prompt that is only pictures shows them bare.

**Remote control in the chat face.** Type `/remote-control` in the chat box, or pick it from the `/` menu, where it now sends at once. The connect line draws as a divider in the conversation with its link, and while remote control is on a small `rc` chip stands in the footer; click it to open the session's remote page.

**Text size over any pane, and the window zoom.** Ctrl+wheel now sizes the text of whatever a pane shows: a terminal, a chat face, a file tab, a shade, or the page in a browser pane. Ctrl+= and Ctrl+- zoom the whole window in VS Code's steps, with a note in the corner saying the percent, and Ctrl+0 puts it back. A pane's own text size keeps the prefix's `=`, `-` and `0` and the pane menu. The commit graph, the activity strip and a picture keep their own Ctrl+wheel zoom.

**What a subagent is doing now.** Hover a working subagent in the shade: its card ends on the agent's own latest words, with their age, and moves on while the card is open. Each subagent has a handle, `A3`, in the order they were sent out, on its box, its card and its `emmer ls --team` line, so you can ask about "A3" by name.

**Pause the replay.** `Replay from here` on a commit row now has a play and pause button and a slider at the front of its strip. Space pauses and plays, and dragging the slider holds the replay where you let go. A replay also shows the agents that made no commit, as rows on their session's line, and no row opens its card while it runs.

### Details

**Sign in with Google in a browser pane.** A sign-in popup from a page, Google's among them, opens as a small emerald window over the pane, in the pane's own cookie jar, and closes itself when the sign-in ends, so the page in the pane is signed in. Every other popup still goes to your browser. The browser panes also send Chrome's own user agent now. Whether Google accepts the pane is still to be seen on your machine.

**An `.html` file in a browser pane.** Right-click an `.html` file in the Files rail and pick `Open in browser`, or press the `Browser` button on its file tab: the page opens rendered in a browser pane, served from the folder the Files rail shows, and reloads itself whenever the file or its folder changes on disk. A web page cannot reach a page from the disk.

**A markdown file opened at a line.** A markdown file opened at a line, from a Ctrl+click in a terminal or a chat reply or from a tab, now opens on Rendered, scrolled to the block holding the line and lit for a moment. The Files rail's search hits still open Raw at the exact line.

**A scaled picture.** A picture scaled in a file tab keeps its exact width, and only a raster picture carries the pixel mark.

**The pane title's name.** A narrowing pane title keeps its session name whole for longer: the folder goes with the state word, and the name gives only after that, never below eight characters.

**The exited row's countdown.** An exited row's `removing in 10s` now sits right before its Resume button, on whichever line the button is, and the badge keeps the plain Exited word.

**The review card's Back.** The sidebar's question card draws Back with its `←` key cap, as the chat card does.

**A prompt to a waiting Claude.** A prompt from the chat box to a Claude at `waiting`, with background work still out, goes in through the emerald mod as `emmer send` does.

**A press on the scrollbar.** A press on a terminal's scrollbar now focuses its pane.

**The review tab's new files.** The review tab counts the lines of every untracked file with two git calls, however many there are, where it used to start one git per file. All the app's and the daemon's git reads now share one runner.

**Browser verbs.** `emmer browser drag <x>,<y> ...` starts a drag from a point on the page, for a canvas or a map, and `screenshot` prints the page's size in CSS pixels and how many device pixels make one. A snapshot's region row says how many rows it holds, `@r2 dialog "Edit step" (3 rows)`.

**A slash word from Git Bash.** `emmer send` and the emmer skill now say that Git Bash turns a word beginning with `/` into a Windows path, and the two ways round it: `MSYS_NO_PATHCONV=1` on the call, or the text piped to `--stdin`.

## Fixes 859 to 887, 2026-10-18

Twenty-nine fixes, most of them what was asked for in 0.1.825: the pane title's buttons, Close on the exited card, a Ctrl+click that opens beside, the usage record's switch, a Stats tab on the rail, a replay of the commit graph and a second window. Beside them come a second round of `emmer browser` verbs, a taskbar button that shows how busy the window is, and a second round for the answer cards. The daemon goes from level 71 to 73, so the app asks for a daemon restart once, as its banner offers; the sessions come back as exited and are resumed in place.

### Highlights

**A second window.** Click the emerald mark at the top left and pick `New window`, second on the menu, or right-click a layout tab and pick `Move to new window`. Each window has its own layout tabs and its own tab on show, and its sidebar and rail list every session, so a window can sit on each monitor. A second launch from the Start menu opens a window too. Closing a window that is not the last closes its tabs and keeps their sessions in the sidebar, and the next start opens every window again, at the default size for now.

**A Ctrl+click opens beside.** Ctrl+click a link a terminal prints, or a link in a chat reply or a rendered markdown file, and it opens in a browser pane beside the pane you clicked in; Ctrl+click a file path or a picture's path in a terminal or a chat face, and it opens in a file pane beside, at the line when the path names one. Drag the new pane anywhere after, onto a layout tab or the `+` included. A picture's path in a reply is a link wherever the file is, and `Open in a pane` on a path's right-click menu lands beside too.

**Replay from here.** Right-click a commit row in the Activity tab's graph and pick `Replay from here`: the later rows dim, then the graph draws itself again commit by commit as it happened, ten minutes of the record a second and every longer idle stretch squeezed to a second, the session's and its agents' marks working only while they did. Escape or a click on the graph puts the live graph back.

**Stats on the rail.** The rail has a fourth tab, Stats, beside Files, Activity and Sessions, showing the statistics of the folder the rail is on. The rail opens wider, at 330 px, so the four tab words fit. The figures are read at most once a minute and say when (`as of 14:05`), and `Statistics in a tab` is now on every folder's menu in the Files rail, not only its root's.

**The pane title and the exited card.** A narrowing pane title keeps both splits, Focus and the shade to its last levels: the chat button goes first, then hide and close, then the splits. Its state word shows whole or not at all, never cut, and the model's words go whole too. Narrow a pane by dragging its divider and watch. The card over a pane whose process has ended now offers Close beside Resume, which forgets the session and closes the pane as the title bar's × does.

### Details

**The taskbar button.** The window's taskbar button carries a progress bar filled to the share of sessions working, three of five reading 60 percent, and its tooltip names both counts, `3 working, 1 wants you`, or `Nothing running`.

**Shade chords leave the done badge.** Ctrl+Shift+K and Ctrl+Shift+U, plain or after the prefix, no longer acknowledge anything, so a done badge in the focused pane stays until you click it or press another key.

**A Claude that left a shell.** A status line that arrives after its Claude has left a shell no longer puts that Claude's figures back on the shell's row.

**The answer cards' review.** Claude Code's `Review your answers` tab draws on both cards as each question with its answer, `Submit answers` and `Cancel` as buttons, and a `Back` button that returns to the questions. A card whose dialog offers its own `Cancel` no longer shows a second one.

**An ask answered elsewhere.** An ask answered in the terminal or on the other card leaves both cards dimmed on what was asked, with no answer box opening under them.

**The trust card's text.** The folder trust card reads as the dialog's paragraphs, rewrapped to the card's width, rather than as the terminal's broken rows.

**A click in the conversation.** A click on the chat view's text keeps the keyboard in the view, so Escape and Ctrl+O still work after it.

**Background tasks in the Turns view.** A background task's end folds into its turn in a transcript's Turns view and the Sessions rail, rather than opening a turn of its own on raw XML.

**The statistics' figures.** The yield per $1,000 is written with thousands separators, the month table's credited column is headed `By sessions` with a tooltip saying what it counts, and when the span starts before the activity log does, the yield counts only the commits and releases from the log's first day.

**A tab from Explorer.** A tab opened by Explorer's Open in Emerald is named after the folder, the sidebar's label for it when it has one, `src 2` beside a tab already called `src`.

**The usage record's switch.** `Usage record: off` moved from the speaker button's right-click menu to the app menu under the emerald mark, after the skin and above Check for updates.

**`emmer` from Git Bash.** `emmer` now runs by its bare name in Git Bash, through a small script beside `emmer.cmd`, its arguments reaching it as typed; Git Bash still turns an argument that looks like a path, such as `/clear`, into a Windows one unless `MSYS_NO_PATHCONV=1` is set.

**Browser verbs.** `emmer browser drag <ref> <ref>`, or `<ref> <dx>,<dy>`, presses, moves in ten steps and releases, as a drag-and-drop list expects; `snapshot --name <text>` and `--within <ref>` print only the rows asked for, a dialog, a list or another region getting an `@r` ref of its own for `--within`; a driven page stays focused from one command to the next for a minute, so a menu a `click` opened is still open for the next `snapshot`; and `fill` picks a select's option by its value or its text, refusing a checkbox, a file input or a multiple select with the verb to use instead.

## Fixes 825 to 858, 2026-10-18

Thirty-four fixes, most of them what was met in 0.1.797: the pane title, the exited notice and row, the copy note and the agent card. Beside them come a Statistics tab for a project, Open in Emerald on Explorer's folder menu, two bugs from the last run and install, and `emmer` verbs that take their text from a file or a pipe. The daemon goes from level 67 to 71, so the app asks for a daemon restart once, as its banner offers; the sessions come back as exited and are resumed in place.

### Highlights

**A project's statistics.** Right-click the `+` on a folder heading in the sidebar, or the root of the Files rail, and pick `Statistics in a tab`. The tab counts the folder's commits and releases (its git tags, or the version bumps of its `package.json` when it has no tags, the tab saying which), the requests, tokens, price at API rates and agent time of every session started in it or under it, the span from the first commit or the first activity to today, the yield per release, per hundred commits and per $1,000, and a row per month. Enter your plan under it (Pro, Max 5x, Max 20x, Team or another, with a price and a start day) and it also shows what the plan cost over the span against the API price. While the daemon adds up the history it reads `Reading the totals…`.

**Open in Emerald from Explorer.** Right-click a folder in Explorer, or the empty space inside one, and on Windows 11 open **Show more options**: **Open in Emerald (Claude)** and **Open in Emerald (shell)** open a new tab in the running window with a Claude session or a shell started in that folder, and start the window if none is up. The installer writes the two items and the uninstaller takes them out.

**The pane title's buttons hold.** A narrowing pane title now gives up its words before its buttons: the roster, the tokens and the context, the state word, then the name and the folder go first, then the chat button and the splits, then hide and close. The focus button and the shade never go. Narrow a pane by dragging its divider and watch the buttons stay.

**The exited notice on a card.** Typing into a pane whose process has ended shows its `exited` notice and Resume on a solid card, drawn as a dialog is, on both faces, so it reads clearly over the kept screen.

**The agent card's name on its own line.** Under the shade, a hover on a team member's box opens a card whose name has a line of its own, with the role, the model, the state and the price under it. A subagent's card also shows the first three lines it was asked, its two calls before the latest, and its model from the start, before its first request names one.

### Details

**A quick next prompt.** A prompt sent a second or two after a reply keeps its row at working and the chat face's Stop drawn, where before the previous turn's late end put the row back to idle.

**An exited session survives a restart.** A session that exited without an exit code is kept across a daemon restart with its commits, spans, costs and screen, rather than dropped.

**The crash banner after a reload.** The banner that says the daemon crashed stays through a reload of the window, until Not now.

**A Claude typed into a shell.** A `claude` you type yourself into an Emerald shell pane loads the emerald mod too, so its row reads what Claude Code shows, and Keep whole while idle works on that row; the mark goes when that Claude leaves.

**Resume on an exited row.** An exited row's amber Resume sits at the right end of its agent line, where a live row shows its cpu meter, and after the badge when there is no agent line.

**Dropping to a shell and resuming beside it.** A pane dropped to a shell after `/exit` shows its plain ground until the shell is up, and a Claude resumed beside it starts from its own screen with nothing of the old process's left over.

**Shade chords.** Ctrl+Shift+U shades every pane of the tab, or lifts them all when every one is shaded, and Ctrl+Shift+K shades or lifts the focused pane; the prefix keys are `u` and `k`, and the Shade all menus show the chord.

**A multi-select question.** An AskUserQuestion that takes several answers can now be submitted from either card: tick the options with their digits or a click, then press the Submit button (Enter on the chat card). A typed answer goes in and ticks its row; Enter again submits. On the current Claude Code the button reads `Next` until the last question, and its own `Review your answers` step shows as a plain two-button card.

**The chat box.** After a Resume the box's placeholder names the session again, and an empty box no longer shows a scrollbar.

**The trust card.** Under a folder trust dialog the box reads `Answer the trust question above`, the card shows the folder on a line of its own, cut from the left so its name stays in view with the whole path in its tooltip, and an Escape in the view no longer answers the dialog with `No, exit`.

**The sidebar answer card.** Its last button reads `Cancel`, which sends Escape to the session, and an Escape on the card only closes it, reaching no terminal behind it.

**The copy note in its pane.** A copy out of a session pane shows its `Copied 3 lines` note in that pane's bottom right, above the box on the chat face, and Ctrl+C on a selection in the chat view copies and shows the note too.

**Pictures zoom further.** A picture zooms in its own steps from 10 to 800 percent, and its chip reads `100%` when the fitted picture is already at actual size.

**The Pretty view.** A key typed on a JSON file's Pretty view says `Pretty is a formatted copy and does not take edits. Switch to Raw to edit the file.`

**The activity strip's hover.** A span's hover names the model and the effort it ran at, such as `Opus 5.5 · high`, and `then medium` when the level changed.

**The browser pane's toolbar.** `Hide browser chrome` on a browser pane's menu hides its toolbar row and keeps it hidden across a link, a reload and a restart; `Show browser chrome` brings it back.

**Text from a file or a pipe.** `emmer browser fill` and `eval`, `emmer send`, `emmer prompt` and `emmer set --comment` take their text with `--stdin` or `--file <path>` (`--comment-stdin` and `--comment-file` for `set`), so a newline, a `%` or a double quote arrives as written; `fill --clear` empties a field.

**Smaller browser things.** `emmer browser wait` finds text in a field's value or an aria-label too and says which, and `emmer browser events` leaves out Electron's own sandbox console errors.

## Fixes 797 to 824, 2026-10-16

Twenty-eight fixes, most of them the chat view as it was met in 0.1.769: it now says what Claude is doing as the terminal does, shows what a command printed, answers questions and the folder trust dialog from its card, and keeps an exited conversation on screen. Beside it, the rows behave after an idle compaction and an `/exit`, the window says so when its daemon crashed, and a few small sweeps land. The daemon goes from level 66 to 67, so the app asks for a daemon restart once, as its banner offers; the sessions come back as exited and are resumed in place.

### Highlights

**What Claude is doing, in Claude Code's words.** On the chat face (Ctrl+Shift+M on a Claude pane), the short lines Claude writes between its calls read as replies in every view, each stretch of calls folds under the sentence Claude Code itself shows (`Searched for 1 pattern, listed 1 directory, ran 5 shell commands`, with the edits' `+6 −2` beside it), and a shell call with a description reads it on the row with the command dim under it. Ask a Claude to look around a repository and watch a turn build up.

**Command output in the conversation.** What a Claude Code command prints shows where it landed as a centred dim line: `/rename` from the chat box gives its `Session renamed to`, and a `/model` or `/effort` pick its confirmation. A dialog closed with no pick prints nothing.

**The effort beside the model.** The pane header, the shade and the sidebar row read `Opus 5.5 · high · ◔ 42%` once Claude Code's status line names the level, and the chat footer's model chip shows the effort from the session's first moment, before any answer, and again at once after a `/model` or an `/effort`. On a narrow row the model and the effort drop together.

**Answering from the card.** An AskUserQuestion's `Type something` row is a text box on the chat card and on the sidebar's answer card: type the answer and press Enter. A card takes one press per dialog, dimming once it has sent, so a second click no longer types a digit into the next prompt. The row reads `needs input: a question` rather than `permission`.

**`/exit` leaves a shell behind.** A Claude you leave with `/exit`, typed in the terminal, from the chat box or from the `/` menu, drops its pane to a shell in the folder it was started in, as a terminal would, and its Exited row counts down to its removal. Resume during the count opens the Claude again in a new pane beside the shell.

### Details

**A new folder's trust dialog.** A Claude started in a folder Claude Code has not seen shows its trust question as a card on the chat face and under the row's badge, with `Yes, I trust this folder` and `No, exit`; the row reads `needs input: folder trust` with its ring and chime, and until the dialog is drawn the view says `Starting Claude in <folder>…`.

**An exited conversation stays.** The chat face of a Claude whose process has ended keeps its conversation, dimmed, under the exited notice, also after a daemon restart, and Resume carries on in the same view with no blank.

**Background tasks and messages.** A background task's end, an agent's report and another session's message each show in the conversation as one readable line in the turn they arrive in, rather than as raw text in a bubble of yours or not at all; a failed task's line is red, and the whole message is in the tooltip.

**Copy on select in the chat view.** With Copy on select on (the pane menu), a selection in the conversation is copied as you let go of the mouse, and every copy out of a pane, on either face, shows a small note in the corner, `Copied 3 lines` or `Copied 142 characters`.

**The chat box.** Its placeholder names the session in quotes, `Message session: "<name>"`, with the `/` and `@` hints on a second line, a long name cut with an ellipsis. Claude Code's stock `Try "..."` placeholder is no longer offered as a one-word suggestion. In the `/` menu a long argument hint, such as `/mcp`'s, gives way before the description does. An image dropped on the pane the moment after you answer an ask now gets its chip.

**The mode chip.** While a pick presses Shift+Tab, the chip shows the mode it is going to, dimmed, with a turning ring for its chevron, and it reaches the mode sooner.

**Rows.** An idle compaction puts the row back at idle, waiting or done when it ends, rather than leaving it at working until it goes quiet; a done row stays unread and does not chime again. The Exited row's count always opens at `removing in 10s`, and a pointer already on the row holds it.

**A crashed daemon says so.** When the daemon the window started ends on a crash, a banner says `emmerd stopped unexpectedly and was restarted. The sessions it held have ended.` once the new one is up, with the crash code in its tooltip and Not now to put it away.

**Pictures zoom.** A picture's tab zooms by Ctrl+wheel about the pointer, through the commit graph's steps from 50 to 200 percent, and by `+`, `-` and `0`; a chip beside the size reads the zoom and goes back to fit, and the magnifier cursor shows only where a click changes the size.

**The shade's agent boxes.** A hover on a team member's box under the shade opens its card, the commit graph's agent card, with the name whole, the model's full name, the price, its commits and its checklist; a click still lifts the shade.

**Smaller things.** In a git worktree that has its own `.claude/skills`, the `/` menu no longer offers the main checkout's skills, which Claude Code there would not take. A narrow pane title with a cost but no tokens hides the dollars rather than cutting them, and the empty pane's `Claude session` tile keeps its name whole at 380 px. The emmer-cli skill now tells a session inside Emerald to drive a web page with `emmer browser` in a browser pane rather than reach for an outside Chrome; until the new copy is installed, the hooks banner offers the reinstall.

## Fixes 769 to 796, 2026-10-16

Twenty-eight fixes, and with them the chat view is complete: its last story has landed (the view fed by the emerald mod, a tail read for very long transcripts, and the idle pair), so the `Preview` chip is gone from the chat pane's title. The view now draws each row the moment Claude Code keeps it, the box takes Claude's suggestions, its full `/` menu and the text you typed in the terminal, and Stop gives you back the prompt it interrupted. Beside it, an idle Claude session counts down to Claude Code's idle compaction or to its cache going cold, and can be kept whole. The daemon goes to level 66, since it now carries the prompt cache, the keep-whole mark and the mod's rows; the update stops the old daemon with your screens kept and starts the new one, and every pane comes back by Resume.

### Highlights

**The view as Claude Code keeps it.** Where the emerald mod is loaded, each row of the conversation reaches the chat view the moment Claude Code keeps it, before the transcript file has it, and the live line's word is the spinner's own. The transcript stays the record, and each row is redrawn from it once its line lands.

**Long sessions stay on the chat face.** The view reads only what the transcript grew by since its last read. A transcript over 8 MB opens on its last 2 MB under the note `Earlier turns are in the terminal`, rather than showing `Too large`.

**The idle countdown.** An idle Claude session shows on its row and its pane title what Claude Code does next while nobody types: `compacts in 12m` when a conversation that size is due Claude Code's idle compaction, else `cache cold in 48m`, when its prompt cache expires and the next prompt sends the whole conversation again. On the row the count takes the age's place; the tooltip gives the clock time.

**Keep whole while idle.** On a Claude row's menu, or `emmer set --keep-whole on`, it tells the emerald mod to skip Claude Code's idle compaction for that session, so a long conversation you step away from is not summarised. The row reads `kept whole · 50m` and the pane title `kept whole · cache cold in 50m`. A `/compact` you type still runs.

**Questions drawn as the terminal draws them.** When Claude asks with AskUserQuestion, the chat view's card and the sidebar's answer card read `Claude has a question`, show the question itself, its tabs when it asks several (the current one marked), and each option's description under its label.

**Stop gives the prompt back.** Stop on a turn that had not started its reply moves the prompt you sent into the chat box and clears Claude's own input, so you can edit it and send again, and the next message goes alone. `emmer prompt` refuses a session whose input holds a prompt given back this way (exit 1, `--force` sends anyway); `emmer send` stays raw keys.

**Claude's suggestion and the full `/` menu.** With the box empty, Claude's suggested next prompt shows ghosted where the placeholder sits; Tab or Right puts it in the box, and Enter on the empty box still sends nothing. A `/` lists every Claude Code built-in that runs at the prompt, `/rename` among them, with its argument hint after the name; a command that takes an argument completes on Enter, Tab or a click with the caret ready for it.

**What you sent, at once.** A message sent from the box shows straight away at the end of the conversation, dimmed and marked Sending, until Claude Code takes it; after 15 quiet seconds it reads Not seen yet, and a refused one keeps the reason while its text goes back into the box.

**Text carried between the faces.** Text typed in Claude's own input on the terminal face moves into the chat box when you flip to chat, and the box's text goes back into Claude's input on the flip back, with no Enter. An input of more than one row, or one holding an image or a pasted block, stays in the terminal.

### Details

**Permission dialogs.** An Escape at a permission dialog puts the row at idle and frees the chat box. After you answer one, the row goes back to working within about two seconds, once Claude Code's spinner draws again, rather than when the call ends.

**Sends to a fresh session.** A send in the first seconds after an Emerald Claude session goes idle waits up to three seconds for the mod to be ready, rather than being typed.

**Two quick sends.** Two messages sent quickly from the chat box stay two messages, and a plain prompt to an idle Claude goes in through the mod with no pause before the Enter. Right after a Stop, when Claude Code will not take a prompt from the mod, the message is typed instead, so nothing you send after a Stop is lost; `emmer send --enter` does the same.

**The image chips' ×.** It waits a second and a half after a turn ends before it can be clicked, and shows a small turning ring while it clears the images.

**The footer.** The view chip shows only once the turns hold a tool call or a thinking step; Ctrl+O works before it does. A model the menu does not list shows first as `Current model`, ticked. The `+N -M` chip counts only edits under the session's folder and opens Review changes on the commit the session's conversation started on, and the review tab has a new `Since session start` chip beside HEAD and Since main.

**Closing a Claude pane.** A pane closed with its × leaves its Claude session on the Exited row with `removing in 10s` where the badge sits, and forgets it when the count ends. A hover holds the count, and Resume during it puts the session back where it was. A session that ends any other way, `/exit` typed inside Claude included, stays under Exited as before.

**The sidebar.** At a narrow sidebar a team member's line drops the word `agent` and then shortens the type, so its age is never cut off. A working row's band stops while its line is scrolled out of view and starts again in step when it comes back.

**Smaller things.** In a narrow empty pane the tile names stay whole and the shortcut hints give way first. The palette and the Ctrl+J picker have a × at their top right that closes them as Escape does. The usage cards in the activity view and the sidebar's strip open one at a time.

## Fixes 738 to 768, 2026-10-15

Thirty-one fixes, led by the Chat face's third story, which is the thing to look at first: the footer's mode and model chips open menus, a message sent mid-turn shows as queued, a turn's fold opens and closes without moving what you were reading, and the paperclip takes any file. Beside it, the emerald mod now tells Emerald what Claude Code itself shows: the spinner word, an interrupted turn, the usage, and a permission ask named on the row. The activity view shows the usage windows, and the palette reaches the empty pane's shells and the terminal colours. The chat view is still a preview: still to come are the view fed by the mod, a tail read for very long transcripts, and the idle pair. The daemon goes to level 65, since it now takes prompts and permission asks through the mod; the update stops the old daemon with your screens kept and starts the new one, and every pane comes back by Resume.

### Highlights

**The mode and model menus.** In the chat view's footer the mode chip opens Manual, Accept edits, Plan and Auto, each with Claude Code's own description, and a pick presses Shift+Tab until that mode is reached. The model chip opens the model list and a row of effort levels, low to max: a model pick sends `/model <alias>`, which Claude Code also saves as the default for new sessions, and an effort pick sends `/effort <level>`.

**Queued messages.** A message sent while the turn runs shows as a queued bubble, and the hint reads `N queued · Up to edit`. Up in an empty box pulls every queued message back into the box, joined by newlines, as Claude Code does in the terminal.

**The fold stays put.** Opening or closing a turn's fold keeps the reply you were reading in place, with a short tint that fades. The closed fold's dot is pending while a folded call runs, else the last call's tone.

**Any file through the paperclip.** An image goes in as an image, anything else as an `@` mention, relative inside the session's folder and absolute outside it; a folder dropped on the box becomes an `@folder/` mention. An image dropped anywhere on a Claude pane goes into the prompt, on either face, and the image chips have a × that takes them out again.

**Permission asks named on the row.** A permission ask sets the agent line to `Allow? <Tool>: <input>`, `Allow? Bash: npm publish` say, on the row, the answer card, `emmer ls` and `emmer explain`. It is read only for now: approving from Emerald is still ahead.

**The usage windows in the activity view.** A row under the activity view's controls shows the usage windows, with the strip's card on hover. It is on by default, and the ◔ button hides it per tab or pane.

**The palette's shells and colours.** In the action palette, typing after the `>` (`>shell`, `>colours`) lists the empty pane's shells and the terminal colour schemes, the keyboard's way to both.

### Details

**The mod's state.** The row's working word is Claude Code's own spinner word. A turn interrupted by Escape or Ctrl+C puts the row at idle, with no chime. The context dial and the usage strip's percents follow Claude's own measure between the strip's asks.

**`emmer send` and `emmer prompt`.** `send --enter` and `prompt` to an Emerald Claude session go in through the mod, with no pause before the Enter. Text that starts with `/`, `!` or `#`, or holds an `@` mention, is still typed, as is a send in the first second after Claude goes idle and anything to a session under `--safe-mode`. `send --interrupt` stays a typed Ctrl+C. A new `--if-idle` on both refuses a busy session with exit 1.

**The chat box, smaller things.** The × on the image chips is off while Claude works or asks, and waits two seconds between clicks, since Claude Code exits on two Ctrl+Cs close together. The commands list has `/usage` and `/btw` and no longer `/agents`, and a typed `/cost` or `/stats` brings the fallback bar. The `/` and `@` menus show one highlighted row, which the pointer moves. A mention lands relative to the session's folder however the path is spelled. The chips' carets are chevrons.

**The chat view's paths.** The `/` menu lists every `.claude/skills` from the session's folder up to the repository root (the main checkout's for a worktree) and enabled plugins' skills with their `<plugin>:` prefix. A reply's relative link that climbs out of the session's folder is plain text.

**The sidebar.** A team member's line gives up its activity before its task when space is short.

**Files.** A contents hit dropped on another layout tab or the + shows its line when that tab is shown.

**Smaller things.** The working marks step on one clock, which cut the renderer's share with twenty sessions working from 20 to 7 percent. The main log says how a daemon it started ended, and `EMERALD_KILL_TRACE=1` makes `emmerd.log` trace every kill the daemon makes.

## Fixes 713 to 737, 2026-10-15

Twenty-five fixes, led by the Chat face's second story, which is the thing to look at first: a footer that reads like Claude Code's own, a Normal view that folds each turn's tool calls, replies as Markdown with live paths, thumbnails for images, `/` and `@` menus in the box, and images pasted, attached or dropped into the prompt. The chat view is still a preview: its pane title carries a `Preview` chip, and the terminal face has everything. Still to come are the view fed by the mod, an image paste going in by Claude Code's own key, and a tail read for very long transcripts. Beside it, Emerald's own Claude sessions now post their hooks through an emerald mod, Design Mode reads whole in a narrow pane, and a pane close can no longer take the daemon down. The daemon stays at level 64, so no daemon restart is asked.

### Highlights

**Chat opens on Normal.** Each turn's tool calls fold into one row, `3 steps · Agent, Read, Edit +6 −2 ›`, and a click unfolds it. The view chip under the box, or Ctrl+O while the view has the keyboard, cycles Normal, Thinking (the thinking shown above the folded row) and Verbose (every step), and each pane keeps its own.

**The footer.** Under the box sit the permission mode as Claude Code names it (a click sends Shift+Tab), the model with its effort (a click types `/model`), the agents out and back (a click opens the roster card) and the session's lines added and removed (a click opens Review changes), with a paperclip at the left.

**Replies you can use.** Claude's replies are rendered Markdown: lists, bold, code, fenced blocks and tables. A link opens in the browser, and a file named in a reply, in a tool row or on an edit card is a link that opens it in a tab; a right-click gives the Files rail's menu and `Mention in the message`, which puts `@<path>` at the box's caret. An edit's permission card shows the hunk with its line numbers and `Open as a diff`.

**Images.** An image a tool read, and the images pasted into a prompt, show as thumbnails that open full size; Escape closes them. In the box, Ctrl+V or Paste with an image on the clipboard, the paperclip, or a drop of an image file puts it into Claude's prompt as `[Image #N]`, with a chip above the text until Send.

**`/` and `@`.** A `/` typed first lists the commands the box can send, your skills and the folder's, and the commands whose menus only the terminal draws; typing filters, Enter sends, Tab completes. An `@` lists the session folder's files and folders as you type a path; Tab or Enter adds it.

### Details

**Chat, smaller things.** The live line's glyph wears the skin's colour, and the wait overlay sits at the timeline's top right. The first turn now shows in a folder Claude Code has never used. More… on the empty pane honours the `opens on` pick, so a chat session can start with arguments and a first prompt. The chat button gives at the squeeze's third level with the splits, so the state word holds in a narrow title.

**The emerald mod.** Emerald's own Claude sessions load a small Claude Code plugin that posts every hook event from inside Claude, with no `cmd.exe` or `curl.exe` started per event. The hook file stays installed as the fallback, and the daemon folds the second copy of each event. `emmer hooks status` says whether the mod is shipped.

**Hooks.** `emmer hooks uninstall` takes out emerald's dead entries too, so removing Emerald leaves none of its own behind; another tool's stay.

**Design Mode in a narrow pane.** The title's chip takes an ellipsis before the buttons give, the tray's hint is shorter with the full sentence on hover, an empty tray says `Click an element on the page to add a note`, and the docked tray takes its own height up to 40 percent.

**The sidebar.** Under a zoom, a row whose pane the zoom hides reads `behind the Focus`, its name dimmed.

**The usage record.** A file dropped on the tab strip or the Files rail is recorded as `drop-file-tab`, and one dropped on a session's pane as `drop-path`.

**Smaller things.** A pane close can no longer take the daemon down: it refuses a kill of its own process. `emmerd.log` says when a SessionStart under another conversation is ignored, naming both conversations. The pulses keep in step with less work, synced only when a pulse starts or changes. An open folder that is not there yet, or was deleted, is tried again every 2 s and listed once it appears.

## Fixes 688 to 712, 2026-10-15

Twenty-five fixes, led by the Chat face of a Claude pane, which is the thing to look at first: the session drawn from its transcript as prompts, steps and replies, with a box to type into and the terminal one click away. Beside it, a question in the pane you are answering no longer chimes at you, a pane hidden by Focus pulses its tab, the empty pane gets a close button and a double-click to start, Design Mode's tray docks under a narrow page, dead hook entries are named and fixed, and the Emerald mark now rests on the filled gem `◆`. The daemon goes to level 64, since it now sends one load push a tick in place of a record per session, so the update restarts it as usual.

### Highlights

**Chat.** A Claude pane has a chat button in its title row, and Ctrl+Shift+M does the same: the pane turns from the terminal to a view drawn from the session's transcript, each prompt a bubble and each turn's steps (thinking, every tool call with what it ran and what came back, the reply) on a rail, with a box at the foot that sends to the session and a Stop while it works. A permission question comes as a card with its options as buttons and number keys; a menu the view cannot show, `/model` say, puts a bar over the box with `Show the terminal`. The terminal stays under it, so the same chord brings it straight back. The empty pane's Claude session tile has an `opens on Terminal / Chat` pair for the face a new session starts on, and it is remembered.

**A question where you are already looking stays quiet.** When the pane asking is the one you clicked or typed in during the last ten seconds, there is no chime, flash, notification or pulse; the badge still says needs input.

**Focus no longer hides a question.** A pane hidden by Focus that wants you pulses its layout tab, and a click on the tab undoes the Focus so you can see it.

**The empty pane.** A split's empty pane has a × in its top right corner to close it, which stays put however the pane scrolls. A double-click on the Shell or Claude session tile starts that kind at once in the folder picked below (the first row when none is). The tiles keep their names whole in narrow panes.

**The gem at rest.** Under the Emerald skin a resting Claude's mark is now `◆`, the filled gem the skin is named for, instead of the `✦` sparkle; it still cycles ◇ ◈ ◆ ✦ while working. The Claude tile, the rail's Sessions tab, the history rows and a review note wear it too.

### Details

**Design Mode.** The hint bar says when a comment box has the keys, and Escape or Ctrl+Enter there hands them back to the page without leaving the mode. With no Claude session in the tab the tray's button copies the notes instead. In a browser pane narrower than 600 px the tray sits under the page rather than squeezing it to a sliver. Crops and `emmer browser screenshot` files older than 14 days are cleared at launch.

**Hooks.** `emmer hooks status` names every hook or status line command in Claude's settings that points at a file no longer there, saying whose it is; `emmer hooks install` takes out emerald's own, and the hooks banner offers Fix for them. Another tool's are named and left alone.

**The browser pane.** A click into the address bar selects the whole address. `emmer browser hover` answers promptly and the page reads hovered. A pane opened a moment ago answers `emmer browser snapshot` without `has no page yet`. Closing a browser pane no longer logs an error.

**The usage record.** `emmer usage report` says when the record was on, and Never used covers only that span. A file opened by a double-click in Explorer is recorded apart from `emmer open`.

**Smaller things.** Reveal in Files says Not in the Files rail as soon as the folder's listing lands. A session's folder is kept in its real spelling rather than Windows' short 8.3 form. The daemon tries the sessions file again when Windows refuses the read for a moment.

## Fixes 666 to 687, 2026-10-14

Twenty-two fixes, most of them on the browser pane, which is the thing to look at first: a Browser tile in the empty pane, an address bar that takes a bare host or a search, the page kept across a split, the app's keys working from a page, Claude driving the page with `emmer browser`, and Design Mode sending an element of the page to a Claude session. Beside those, a usage record of how you use emerald, off until you turn it on, and a sweep of small fixes to Reveal in Files, the editor and mermaid diagrams. The app's icon is the gem alone now. The daemon goes to level 63, since it now relays `emmer browser` to the window; the update stops the old daemon with your screens kept and starts the new one, and every pane comes back by Resume.

### Highlights

**A Browser tile.** The empty pane has a third tile, Browser, beside Shell and Claude session: a click opens a browser pane at once with the address box ready. Tab walks the three tiles.

**An address bar that takes what you type.** `example.com` opens as https, `localhost:5173` as http, and words or a single word with no dot search DuckDuckGo. The address shows without `https://` while you are not typing in it. A link the page tries to open that is not a web page, a `file:` link, is said on the error line.

**The page stays put.** A browser pane keeps its page, scroll and form and history alike, when you split beside it, close a pane beside it or move it. And the app's keys work while the page has the keyboard: the prefix, the splits, Focus, the palette. Ctrl+R reloads the page; Ctrl+W and Ctrl+S are the page's.

**Claude drives the page.** `emmer browser` lets a Claude session open a browser pane beside it and work the page while you watch: `snapshot` lists the controls, then `click`, `fill`, `key`, `screenshot`, `wait`, `navigate` and the rest act on them, without taking your keyboard. A click or a key of yours in the page pauses it until you press the pane's Resume. `emmer help browser` lists the verbs.

**Design Mode.** The browser pane's cursor button, or Ctrl+Shift+D, lets you point at an element of the page and click: its HTML, styles, size and a crop go to the Claude session you used last in that tab as one block, ready to say what to change. C copies the block and S the crop instead. Open Notes to gather several picks with a comment each and send them together.

### Details

**A usage record.** The right-click menu of the sidebar's sound button has `Usage record: off`. Turned on, emerald writes a line for each action you run and each view you open to `logs/usage.jsonl` under its home, and never sends it anywhere; `emmer usage report` reads it into a markdown digest.

**Reveal in Files.** Reveal in Files lists the file's folders again before saying `Not in the Files rail`, so a file made a moment ago is found; a second reveal on a row still flashing flashes it again; and a file whose path differs in case from the disk is found.

**The editor.** Sticky scroll is off in every editor, whichever file opened first.

**Mermaid.** Each diagram draws on its own theme, and a draw pass that cannot finish stops rather than holding the next.

**The icon.** The app's icon is the gem alone on a clear ground; the dark rounded square under it, which the taskbar drew as a black plate, is gone. The installed build shows it after the update.

**When the window is slow to close.** The main log now says whether Electron reached its quit, which tells a slow Chromium shutdown from a hang in the app.

## Fixes 645 to 665, 2026-10-14

Twenty-one fixes, most of them your asks from the last week: a web page in a pane beside your shells, the empty pane's Shell tile picking which shell it starts, Reveal in Files, a pane dragged onto another layout tab, and mermaid diagrams drawn in rendered markdown. The rest are smaller: the pane menu's colours named by what they change, a folder path's Ctrl+click, the row's activity line on the shade, the editor's pop-ups on the Emerald skin, a Claude in a cmd row let go when cmd's prompt comes back, and the code itself now under the MIT licence. The daemon goes to level 62, since it now keeps a browser pane in a layout and lets go of a Claude in a cmd row; the update stops the old daemon with your screens kept and starts the new one, and every pane comes back by Resume.

### Highlights

**A web page in a pane.** An empty pane has a Web page button beside its tiles: it opens a browser pane with an address bar, Back, Forward and Reload, and the page you type. `emmer open http://localhost:3000` from a shell opens the page in a pane too. A link the page opens in a new window goes to your own browser, and a terminal's Ctrl+click on a link still does. The page loads again when its pane is split or moved.

**Pick the shell from the tile.** The empty pane's Shell tile has a caret: click it to choose which installed shell the tile starts, PowerShell, Git Bash or Command Prompt, and the tile remembers the pick while that shell is installed. The palette (Ctrl+Shift+P, then `>`) starts any installed shell by name as well.

**Reveal in Files.** A file tab's right-click and a file pane's menu have Reveal in Files after Reveal in Explorer: the Files rail opens on the file's row with its folders open, scrolls to it and flashes it once, or says `Not in the Files rail` when the file is outside it.

**Drag a pane to another tab.** Drag a pane's title, or a session's row in the sidebar, onto another layout tab and it lands there at the far right; drop it on the + and it gets a new tab of its own. The window stays on the tab you dragged from.

**Mermaid diagrams.** A `mermaid` fence in a rendered markdown file is drawn as its diagram, with a Code | Diagram toggle on each block that the app remembers while it runs. A `.mmd` file opens rendered. A block that does not parse shows its code and the error.

### Details

**Terminal colours.** The pane menu's colour section is now Terminal colours, with a row for This session and a row for The window, each opening its own list of schemes, so it says which one a pick changes.

**Ctrl+click on a path.** Ctrl+click on a folder path in a pane opens it in Explorer, and Ctrl+Shift+click on a file path shows the file selected in its folder.

**The activity line on the shade.** A row's shade shows the row's own activity line under its state word, and each agent's box shows its latest tool call; the sidebar's team line carries each member's phrase.

**The editor's pop-ups on the skin.** Under the Emerald skin the editor's suggestion box, find widget, hover and find highlights wear the skin's colours rather than the editor's stock grey and blue.

**A Claude in a cmd row.** When Claude exits in a Command Prompt row and cmd's prompt comes back, the row goes back to being a shell rather than staying a Claude row.

**A failed download.** If a newer build's download fails in the background, the badge reads `Retry <version>`; click it to try again.

**MIT.** Emerald's code is under the MIT licence, with the licences of the packages it ships listed beside it.

## Fixes 620 to 644, 2026-10-10

Twenty-five fixes, most of them your asks from the last week: New shell offers Git Bash and cmd beside PowerShell, a newer build downloads on its own and one click restarts into it, the Emerald skin is the default, the activity view keeps months of history in less room, and a dictation from Wispr Flow pastes into a pane. The rest are smaller: the marks re-measured, a layout tab's mark that says Claude or shell, word suggestions on a solid ground, a pause for an animated picture, and tidy-ups to the uninstaller and the test harness. The daemon goes to level 61, since it now finds the installed shells and starts the one you pick; the update stops the old daemon with your screens kept and starts the new one, and every pane comes back by Resume.

### Highlights

**Other shells.** New shell still starts PowerShell, the first shell found. To start another, use `Other shell here` on a pane's right-click menu or on a folder heading's + menu: it lists Windows PowerShell, Git Bash and Command Prompt when they are installed. A Git Bash row reports its folder and its commands as a PowerShell row does, running and then ok or failed; a cmd row reports its folder but not its commands. A resumed shell comes back as the same shell, and `emmer shell --shell gitbash` (or `pwsh`, `powershell`, `cmd`) does the same from the command line.

**Updates in one click.** From the next release on, a newer build downloads in the background with nothing to click, and the badge at the right of the title row reads `Restart to update` once it is ready. One click closes the window, installs it and opens it again. If the download fails, the badge reads `<version> available` and a click tries again. This update itself still took the old two clicks, since the build you had was the one that ran them.

**Emerald by default.** A fresh window opens on the Emerald skin, existing installs that never picked a skin included; Classic is one click away on the app menu.

**Dictation pastes.** A Ctrl+V that arrives with no key code, which is how Wispr Flow's dictation sends its paste, now pastes into a pane as a typed Ctrl+V does.

**More history, less room.** The hook log's older files keep only what the activity view reads, about a fifth of their old size, and up to 192 MB of them are kept rather than three files, so the activity view reaches back months. A full-size older file found at a start is slimmed in place once, which makes a backup copied into `~/.emerald/logs` as the oldest file history again.

### Details

**Marks.** The Emerald mark sits about 2px higher in a pane's title, a tab and a sidebar row, centred on its text's whole word at 100, 125 and 150 percent. A layout tab's mark now says what the tab holds: the Claude mark when it holds a Claude session, the shell mark when it holds only shells, and either one moving when anything in it is working or running.

**Word suggestions.** Typing in a code or JSON file offers the file's own words in a suggestion box on the editor's own ground under both skins. In a markdown or plain text file the box no longer opens as you type; Ctrl+Space still opens it.

**Find and the keyboard in rendered views.** Ctrl+F in a rendered file now finds a match that runs across bold, italic, code or a link's edge as one hit. A transcript's Turns view takes the keyboard when it opens, as a rendered markdown does, so Ctrl+F works at once.

**Pause a GIF.** A `.gif` or `.webp` tab has a Pause button in its header that holds the picture on a still frame, and Play runs it again; the click to zoom still works on it.

**The uninstaller takes the hooks out.** Removing Emerald in Settings now also takes its hooks out of Claude Code's settings and puts your previous status line back. An update leaves them in. An Emerald older than this one leaves them behind, so there run `emmer hooks uninstall` first.

**A steadier start.** A window that has just started the daemon waits for the daemon's record before it says hello, so the first connection is no longer refused and retried; a retry, when one happens, says why in the window's log.

## Fixes 608 to 619, 2026-10-07

Twelve fixes: Emerald gets ready to go public, with updates from GitHub releases, a licence and a short README for a person who installs, and beside that four asks from the last week: an image shown as the picture in its tab, arrows on the tab strip, Delete on the Files rail, and Ctrl+F in a rendered file. The daemon goes to level 60, since every client now shows a token when it connects; the update stops the old daemon with your screens kept and starts the new one, and every pane comes back by Resume.

### Highlights

**Images in a tab.** Open a `.png`, `.jpg`, `.gif`, `.webp`, `.bmp`, `.ico` or `.svg` from the Files rail and the tab shows the picture, scaled down to fit, with its size in the header. A click shows it at actual size with scrolling, and another fits it again; a rewrite on disk shows within a second. An SVG also has Raw, as a markdown file does.

**Arrows on the tab strip.** When the tabs do not fit, an arrow sits beside each faded edge, lit only on a side that hides something. A click pages the strip so the tab the edge cut shows whole; hold it and it keeps paging. The back and forward chevrons and the `+` now stay put while the tabs scroll.

**Delete on the Files rail.** A file's or folder's right-click menu ends with Delete, wherever Rename is. The first click asks `Delete, to the recycle bin?` and the second moves it there and closes its tabs. It is greyed, with the reason on the item, for a file with unsaved edits, a folder holding one, and a folder a session works in. Rename also works now from a names search hit and from a row of the Changed list.

**Find in a rendered file.** Ctrl+F, or Find on a file tab's right-click menu, opens a find bar over a rendered markdown file or a transcript's turns: the hits marked in place, Enter steps to the next, Escape closes it. In Raw and Pretty it opens the editor's own find, as before.

### Details

**Updates from GitHub.** An install checks the releases at github.com/zacharykeeton/emerald for updates. A PC that publishes its own local feed (`%LOCALAPPDATA%\emerald-feed`), which is this one, keeps checking it as before; the window's log says which it checks.

**A licence and a README.** The README is now a page for someone who installs: requirements, install, first launch, updates, uninstall, building from source and reporting a bug. Everything it used to hold is in `docs/HANDBOOK.md`. The licence lets you install and run the released builds; it does not allow redistribution or changes.

**A token on the pipe.** The daemon writes a token into `~/.emerald/daemon.json`, and the window, `emmer` and the tests show it when they connect; a connection without it is refused. A client from before this update cannot talk to the new daemon, so update the window and the command line together, which the installer does.

**Tidier hooks.** `emmer hooks install` no longer looks for the old zorca home's hook or the old `claude-hook.js`, and an install that would only reorder keys in Claude Code's settings now reports no change and writes nothing.

**Release and export tools.** `npm run release -w @emerald/app` builds both installers and drafts the GitHub release, and `node scripts/export-public.mjs` builds the fresh repository for the code's first push, with a scan for secrets. Neither runs on its own; both are yours to start.

## Fixes 588 to 607, 2026-10-01

Twenty fixes: a menu for the Files rail's own folder, the Activity graph on a folder with no repository, the Emerald mark sitting on its line, the app icon at full size, the hooks banner that follows Claude's settings with a Test, and the activity view saying how far back its history goes; beside them, the test suite no longer posts to your own daemon, and three verify reads and a stage rule are tightened. The daemon goes to level 59; the update stops the old daemon with your screens kept and starts the new one, and every pane comes back by Resume.

### Highlights

**A menu for the rail's own folder.** Right-click the folder's name in the Files rail's header, or the blank space below the last row, and the folder's menu opens: New file, New folder, Find in folder, Open in Explorer, Reveal in Explorer, Copy path and Insert path into pane; a row keeps its own menu. A folder with nothing in it says `Empty folder` in muted text instead of showing a blank list.

**The Activity graph on a folder with no repository.** A Claude started in a folder that is not a git repository, or a shell started there, now shows that folder in the Activity tab: `Not a git repository`, with Init. A Claude that steps out of a repository mid-session still keeps the repository's graph, as it has since fix 114.

**The Emerald mark sits on its line.** Under the Emerald skin the gem beside a pane title, a sidebar row and a tab sat about two pixels high; it now sits on its text's line at 100, 125 and 150 percent.

**The icon at full size.** The app's icon is the flush gem filling its cell, with no sparkle, so it stands as tall on the taskbar as its neighbours. Windows keeps an old icon in a cache for a while, so the taskbar may show the old one until it lets go.

**The hooks banner follows Claude's settings, and has a Test.** The banner rises the moment something removes emerald's hooks from Claude Code's settings and falls when they come back, without a restart. Its Test button sends one event through the installed hook to the daemon and says whether it arrived (`Test passed: the hook reached emerald.`); `emmer hooks status --test` does the same from a terminal. When another program keeps rewriting the settings, the banner says so instead of offering Install again.

### Details

**History from.** The activity view has one muted line under its header, `history from Sep 21`, the oldest moment the daemon's activity log still holds, and `emmer activity` prints the same date.

**Escape stops at a menu.** An Escape that closes a menu no longer goes on to the terminal or editor under it, so a half-typed line survives it.

**A file pane follows a rename.** Renaming a file in the Files rail moves a pane showing that file to its new path, unsaved edits included (the undo history starts fresh).

**Tidier tests and tools.** The CLI suite's status line runs post to a private home and never to your own daemon; the status line's unhosted post has its own script and the old `claude-hook.js` is gone; the stage ships only what runs; a verify launch sweeps fixture folders a dead run left behind; and `verify:m9` takes `-- --only <block>`.

## Fixes 569 to 587, 2026-10-01

Nineteen fixes: a second skin, Emerald, behind one menu item, and small asks beside it in the files rail, the empty pane, the show chooser, the hooks and the CLI. The daemon goes to level 58; the update stops the old daemon with your screens kept and starts the new one, and every pane comes back by Resume.

### Highlights

**Skin: Emerald.** The app menu (the Z at the top left) has a new item, `Skin: Classic` / `Skin: Emerald`. Classic is the default and looks as it did. Emerald changes every colour of the window at once, from the title bar's first frame on: a working Claude's mark cycles ◇ ◈ ◆ and rests at ✦, every other star the window draws for Claude becomes that ✦, the menu button becomes a gem that glints now and then while the sidebar is folded and a session works, and the terminal and editor wear the new `emerald gem` scheme unless you picked one by hand. Flip back the same way; a scheme you picked stays picked under both.

**The gem icon.** The app's icon is a gem now, under both skins. Windows keeps an exe's old icon in a cache for a while, so the taskbar may show the Z until it lets go.

**Rename from the Files rail.** A file's right-click menu has Rename after Open in a tab, and a folder's menu opens with it. F2 renames the selected row once the tree has the keyboard: right-click a row, or click a file that is already selected. A taken name keeps the box open, and a file open in a tab follows to its new name, unsaved edits and all.

### Details

**A double-click on an empty pane's folder row starts there.** It starts the chosen kind in that folder at once, as a digit does. An Escape now reaches only the empty pane it was pressed in, and at 320 px a session row keeps its kind whole.

**Open in a new tab.** The show chooser (and a sidebar row's menu) has `Open in a new tab`, right under Open beside: the session opens on a layout tab of its own, named after its folder heading. Remember my choice never remembers this one.

**The hooks banner fits one line.** Its hint is shorter: `Install edits Claude Code's settings so new sessions report their state.`

**A Claude outside emerald reports through curl.** The hook of a Claude started in another terminal posts with `curl` and the daemon's `daemon.json`, with no node started, about 80 ms a post where node took 170.

**`emmer open` says when nothing answered.** When the window gets the file but does not answer within 3 s, the command says `sent to the window; it did not answer within 3 s` and exits 75; `--json` carries `answered`.

**Tidier tests.** The unit suites remove every temp folder they make, and `verify:context` runs in a fixture repository of its own, so a long branch name no longer fails it.

## Fixes 542 to 568, 2026-09-29

zorca is now Emerald: the app and its Start menu entry are Emerald, the command is `emmer` (`emmer ls`, `emmer hooks install`), the daemon is `emmerd`, the home is `~/.emerald` and every variable is `EMERALD_*`; your sessions, layout and hooks moved over once, and the old `%LOCALAPPDATA%\zorca-feed`, `%LOCALAPPDATA%\zorca-updater` and `%APPDATA%\zorca` folders are yours to delete.

Twenty-seven fixes: the rename, an empty pane that asks what kind and which folder, and small ones in the daemon, the files rail, the Commits tab's git poll and the menus. This install was a one-time move by a script rather than the badge, and the new daemon started with it; the window's own settings (the colour scheme you picked, folded sections, open tabs) start fresh once, since the new app keeps them in a profile of its own.

### Highlights

**The empty pane asks what kind, then which folder.** An empty pane now shows two tiles, Shell and Claude session, over a numbered list of folders: the folder the pane was split from first, then the ones you used last. A bare Enter starts the chosen kind in the chosen folder, Tab flips the kind, a digit starts it in that row at once, and Another folder… opens the folder picker. Claude session's More… opens the full dialog for arguments and a first prompt. The kind you last started is the default next time. Type in the box below to show a running session there instead, as before; while you type, the list dims and Enter shows the highlighted session. Split any pane with Ctrl+Shift+E and press Enter to try it.

**Ctrl+J lists first, then offers a start beside.** The overlay over a running pane shows its sessions first, with `⏎ here` on the highlighted row, and at the bottom one line: Or start one beside, in `<folder>`, with a Shell button and a Claude session… button that opens the dialog for a session beside the pane.

**`emmer hooks install` follows `CLAUDE_CONFIG_DIR`.** When that variable is set, the hooks, the status line and the skill go into its `settings.json`, which is where Claude Code reads them.

### Details

**Menus draw headings as headings.** "Colour scheme", "Shade after idle" and "By default" are drawn as section headings in the pane, split and file menus, not as greyed-out items.

**Name boxes stop at the daemon's lengths.** A session's name, its checkpoint, a folder label and a saved prompt's name stop taking text at the length the daemon keeps; a longer paste is cut.

**`emmer daemon status` names a set-aside file.** When a store file could not be read and was moved aside, status prints `set aside: <name>` for it, with the daemon up or down.

**Quieter in the background.** A write inside a folder the files rail has open no longer relists it (only a new, renamed or removed name does); the Commits tab's poll runs two gits a tick where it ran five, reading the author and the worktree list only when they can have changed; a session with no history line counts its prompts off what the transcript appended; and `main.log` is moved aside to `main.1.log` past 8 MB at a start.

**Small repairs.** A repository in git's newer reftable format shows its branch name rather than `.invalid`; a hook log rotation over a generation another program holds open leaves every generation as it was; the feed serves only its manifest, installers and blockmaps; and an `emmer open` sent as the View menu's Reload begins is held and opened after the reload; and Escape in an empty pane's action box always empties it.

## Fixes 494 to 541, 2026-09-29

Forty-eight fixes: the second half of the hardening pass (the pipe, the terminals, the session records, the load sampler, the files rail and the editor's save), a working line that no longer costs the window a repaint per agent, a split that gives an empty pane, and a right-click in a Claude pane that pastes once. The daemon restarts as part of the update; it now listens on a pipe named for you (`\\.\pipe\zorcad-<user>`), so a script of your own that names `\\.\pipe\zorcad` sets `ZORCA_PIPE` or goes through `zorca`.

### Highlights

**A split gives an empty pane.** The split buttons on a pane's title bar, and the pane menu's Split items, now give an empty pane with its filter box focused, as the Ctrl+B chords always did: type a few letters to show a session there, or start a shell or a Claude from it. Right-click either split button for Split empty, Split with shell or Split with Claude for one split, and under By default pick what a plain click gives from then on.

**A right-click in a Claude pane pastes once.** Claude Code takes the mouse, so a right-click there used to reach it as well as zorca and paste twice. The right button's press and release now stop at zorca, so a right-click copies the selection or pastes once in every pane, and the pane menu opens as before.

**The working line is cheap to draw.** The band of light that travels along a working session's line moves on the graphics card now rather than being repainted each frame, so a dozen agents at work no longer slows typing. Look at a working row in the sidebar or a working lane in the Activity tab: the light should still sweep left to right.

**A save does not overwrite a change on disk.** If a file changed on disk since you opened it (another program, a Claude, a `git checkout`), Ctrl+S stops and shows the changed-on-disk line instead of writing over it, so you choose. A save also keeps a hard link or a symbolic link pointing where it did rather than replacing it with a plain file.

**`zorca update --check` always answers.** A check made in the same minute as the last one, with the same answer, used to wait thirty seconds and fail; it prints the answer now. `zorca update` with no window open exits 69 with the same words as `zorca open`, and `zorca explain` reads the hook log backward from the newest line, so it answers at once on a big log (`--all` reads every kept file for the exact total).

### Details

**The daemon you started is the one that stops.** A restart or `zorca daemon stop` kills only the daemon it said hello to, checked by the process's start time, never a process that took over a recycled number. The pipe is named per Windows user and per home, and a window that meets another home's daemon says so in a banner. The first autostart retry waits three seconds, a client that stops reading is dropped at 32 MB rather than holding the daemon's memory, a paste past a megabyte goes over in pieces, and `zorcad.log` keeps one old generation past 8 MB.

**Terminals are bounded.** A title or folder escape that never ends can no longer swallow screenfuls of output, a pane cannot ask for a terminal larger than 1000 by 1000, an exited session's hidden terminal is freed at exit (its last screen is kept for `zorca read`), the live reply under a row decodes a character split across two reads, and a Claude installed by npm runs as node rather than under `cmd.exe`. Your PowerShell profile's own Enter handler, if it has one, still runs after zorca's.

**Session records hold their shape.** A hook that lands after a session exited puts nothing back on its row, a subagent's hook refreshes its parent's clock, a malformed session id is refused, and a record's spans, tasks and team, a session's name, its checkpoint, a scheme's name and a saved prompt all have a length limit. A hook body past a megabyte is still read for its head fields.

**The load meter and the clock.** A recycled parent process id pulls nothing into a session's load, a hung sampler child is restarted, the process tree is walked once per sample, the pipe answers before the activity log has finished loading (a faster start on a big log), and the Activity view's hour and minute units step through the autumn clock change, the repeated hour marked as such.

**The files rail.** A contents search you moved on from is stopped, a folder of tens of thousands of files lists several times faster, a folder heading's icon is re-read after a minute, zorca honours `CLAUDE_CONFIG_DIR` wherever it reads Claude's home, the rail's root stays watched in a very big tree, and a second drag of a file out of a folder keeps the first one's row. A `zorca open` sent while the window reloads is held and opened after it.

**Transcripts are read as they grow.** The agents beat, the commit card and the History tab read only what a conversation appended since the last read, not the whole file again.

## Fixes 450 to 493, 2026-09-28

Forty-four fixes, most of them from the first hardening pass: the places where zorca could lose a file, a claim or its daemon when something went wrong underneath it, plus the file editor's usual keys, a quieter shaded lid and Copy on select moved onto the pane menu. The daemon restarts as part of the update; no banner asks for it.

### Highlights

**The file editor's usual keys.** Ctrl+Left and Ctrl+Right jump by word in a file tab, from the first file you open (before, only after a `.json` file had been opened), and the rest of the editing set you would expect from VS Code works there too: Alt+Up and Down move a line, Ctrl+Shift+K deletes one, Ctrl+/ toggles a comment, and Ctrl+D and Alt+click add cursors. Ctrl+S saves the file you are looking at, whichever pane or tab has the keyboard, every time.

**A preview tab stays when you want it.** Double-click a preview tab (the italic one a single click in the files rail opens) to keep it, or just start typing in it: an edit keeps it too, so a second click in the rail no longer replaces a file you have changed.

**The shaded lid says `done` once.** A shaded pane whose session finished shows the seconds since in the done colour without the word beside it, and its team line reads `worked alone` rather than `working alone`.

**Copy on select is on the pane menu.** The setting that copies a shell selection as you release the mouse moved from the shade button's menu to every pane's right-click menu, just above Colour scheme.

### Details

**A daemon that dies at start is started again.** If the window's daemon fails to come up it is started again on a backoff and the window says it is reconnecting rather than sitting on an empty layout; the reason is in `main.log`. A second daemon started by a race no longer empties the hook log before it gives way.

**Your sessions survive a bad write.** The session, layout, folder and prompt stores are written through a temp file, a store file that cannot be read is set aside beside it as `<name>.bad-<time>` instead of being overwritten with nothing, and a save refused by a busy file is retried. A session whose name or colour was stored oddly keeps the session and drops only the odd field.

**Prices and times on the activity view hold up better.** A conversation run outside zorca that goes quiet for an hour leaves the list, a turn cut off by a daemon restart ends at its last line rather than running on, a clock set back no longer draws a negative span, a resumed conversation is priced from its first request, and Opus 4.8 is priced.

**Commits are credited more carefully.** A branch switch, a fast-forward or a merge that brings in older commits credits nothing to the session that ran it, and a commit another session already holds is not taken by a long command that happened to span it.

**Revert, the review tab and the conflict forecast.** Revert on a file whose name has a `*` or `[` in it reverts that file alone; an untracked file's line count in the review tab is capped and no longer stalls the window; a conflicted path with a non-ASCII character is shown as written.

**Links open in your browser.** A link that would have opened an Electron window (a Ctrl+click on a URL in the editor, a middle-click on a link in a markdown file) opens in the browser instead, and a markdown image that points at another machine's share is not fetched.

**Notifications stay clickable.** A toast could stop answering its click after a while; it is kept until you click or close it.

**The files rail follows a deleted folder.** A folder the rail, the commits view or the history is watching can be deleted and made again without the watch going dead, and a repository's `index.html` cannot point the sidebar's icon outside its folder. A file that grows past the size cap while it is read is refused, and a save refused because another program has the file open says so.

**The Changed list shows the right status.** A file whose status changed while its line counts did not (staged to modified, say) now shows the new status.

**The update feed.** A bad request to the feed no longer stops the daemon, a publish writes through a temp file, and a daemon that found the feed's port taken tries again every two minutes.

**Hooks outside zorca.** A Claude run outside zorca with no daemon up no longer starts node on every hook, and zorca's own hook entries written with backslashes, or in a settings file with a byte order mark, are recognised and installed.

**An x64 installer on demand.** `npm run dist -w @zorca/app -- --x64` builds an x64 installer into `packages/app/release-x64` beside the usual arm64 build, for handing zorca to someone on an Intel or AMD machine.

## Fixes 426 to 449, 2026-09-26

Twenty-four fixes from one Saturday batch, run unattended while you were away: copying out of a shell pane at last, wider usage bars, a done row on the shaded lid, a file's own scheme colouring its syntax, a content hit dropped on a pane opening at its line, the tasks card saying whose each task is, the agent card with room for a long command, Opus 5.5 priced and named, and a flash on the pane New shell here makes. Behind them, the daemon's hook log now rotates while it runs and `zorca explain` reads all of it, and the test harness can run one block of its two longest scripts. The daemon's feature level stays 56, so no restart is asked beyond the install's own.

### Highlights

**Copy out of a shell pane.** Select text in any pane and press Ctrl+Shift+C, or right-click: a right-click with a selection copies it (and clears it, so a second right-click pastes), and a right-click with nothing selected pastes. Ctrl+C still sends ^C to the program, as it always did. If you would rather copy the moment you let go of a drag, turn on **Copy on select** on the shade button's menu in a pane's title; it is off by default. In a program that takes the mouse (a TUI with mouse reporting on), Shift+drag selects.

**The usage bars use the room they have.** In the sidebar's column form (5h, 7d and a model window one per line) each bar now grows into the space its row used to leave empty, and goes a little taller once it is past 88 px, so the fill and the pace mark read without leaning in. The ticks space themselves against the bar as drawn. The row form, with the windows on one line, keeps its 44 px bars, and which form the strip picks is unchanged.

**A shaded pane says when it is done.** Shade a pane, let its session finish in the background, and the lid shows a done row of its own, the seconds since in the done colour with the same hush button the waiting row has, instead of saying `done` only in its heading. It goes when you acknowledge the pane.

**A file's scheme colours its syntax too.** Giving a file its own colour scheme from the file menu used to change its background and plain text while strings, numbers and keys kept the dark theme's colours. They take the scheme's own now: strings its green, numbers its magenta, keywords and JSON keys its blue, comments its bright black. It matters most for a light scheme from your Windows Terminal settings, which used to leave dark-theme colours on a white page.

### Details

**A content hit dropped on a pane opens at its line.** Dragging a hit out of the files rail's contents search onto a pane opened the file at the top. It opens at the hit's line now, with the same whole-line flash a click on the hit gives in a tab.

**The rail's lift keeps the folder it came from.** In a folder with more than 2000 subfolders the rail lists the first 2000, and the up button could lift you into a listing that did not hold the folder you came from. The folder you lifted out of is kept in the listing, in its sorted place and open, and the `more not shown` note counts the rest.

**The History panel keeps the groups you opened across a reload.** A group opened by hand stays open after a reload while the same session is focused; focusing another session puts the folds back to the usual shape.

**The tasks card says whose each task is.** The checklist card on a session with subagents listed every task flat, the session's own mixed with each member's. The session's own come first, then each member's under its name, the same name its box on the lid uses.

**Room on the agent card.** Hovering a working subagent's row used to cut its command and session line at the card's fixed width. The card widens to fit, up to 320 px, and past that the lines wrap, up to three.

**Opus 5.5 is named and priced.** The rail's agent rows, the cards and the prices had no Opus 5.5 row, so an Opus 5.5 session or subagent showed no model word and no `~$` on its tokens. It has one now, at $4 and $20 per million. A model of a known family with a number the table does not know yet shows its family word alone and no price, rather than nothing.

**New shell here beside a view, with a flash.** New shell here (and Ctrl+Shift+N) over a view pane, such as a commits view, used to replace the view; it splits beside it now, as the sidebar's buttons already did, and the new shell starts in the view's folder. The empty sidebar's New shell takes the focused pane's folder. A pane made this way flashes once, the same ring focus gives, so you can see where it went.

**The context card's token line is named for what it holds.** The line that reads `sent N, received N` on the context card was called by a name that suggested dollars; it is `token totals` now, and the note that the dollars are an estimate sits on the line with the dollars.

**The hook log rotates while the daemon runs.** The daemon rotated `hooks.jsonl` only when it started, so a daemon left up for weeks grew the file without bound. It checks once an hour now and rotates past 64 MB without a restart.

**`zorca explain` reads the whole hook history.** It read only the newest two files, whole, and on a box with a large rotated file it failed outright with a stack overflow. It streams every generation the daemon keeps, parsing only the lines for the session asked about, and the `of N` total counts them all.

**The CLI's last two hellos have the deadline.** `zorca open` and `zorca update` now give up on a daemon that never answers, with the same one line every other command gives. `zorca open --beside` and `zorca focus` name the pane by its first eight characters, as sessions are named; `--json` keeps the full id.

**The install check reads the gap toast.** `install-check` now says whether the toast shown by a launch during an install was posted and shown, and reads each poster's log against the install it is checking, so an old line from an earlier install no longer reads as this one's.

## Fixes 394 to 425, 2026-09-22

Thirty-two fixes from one morning batch: the tail of the shade lid the last batch was cut at, with a checklist strip per subagent and the waiting counter moved onto the lid's own face; cents on every price in the window; two reads the commit graph had wrong; three checks that could not say no, now able to; the install path's toast and the two reads that judge it; the daemon's hook log kept three generations deep and its exit reaper taught not to kill a stranger; and a dozen small renderer asks. The tenth build to arrive through the updater. The daemon's feature level is 56, up from 55, so a window on the previous daemon shows the banner and offers Restart zorcad; take it (the daemon restarts with the install anyway, since the installer stops it).

### Highlights

**Every subagent on the lid carries its own checklist.** Shade a pane whose session has subagents out and each member's box on the lid now has a 2 px strip under its name and price, one segment per task on that member's own list, lit as the session's own rule is; hover the strip and that member's checklist opens. A member with no list has no strip. The daemon reads the owner off the `agent_id` every tool hook carries, so a task a subagent made is attributed to it rather than pooled into the parent's list; the session's own counts, its row, its title and `zorca ls` go on counting every task whatever its owner. Level 56.

**The waiting counter is part of the lid now.** A shaded pane at needs-input used to draw the big 48 px counter and its hush button over the lid's top right corner, where on a narrow pane it met the hero's name. The counter and the hush button are part of the lid's face now, beside the wait line, and there is one clock behind them rather than two a second apart. An unshaded pane keeps the overlay exactly as it was. Shade a pane that is waiting on you, in a narrow split, to see it.

**Dollars and cents everywhere.** Every price in the window was whole dollars past ten and cents below, so a lid saying `$61` meant 61.20 and a row saying `$125` meant anything from 125.00 to 125.99. Every figure is `$125.88` now, through the one formatter: the lid's spend and its per-member prices, the sidebar row, the pane title, the commit card and the block summary, the context card, the history row, the running-agents line, the sweep cards and the activity stats.

**The app's typecheck runs green, and it earned its keep the day it landed.** `npm run typecheck -w @zorca/app` had never passed: its first project swept every renderer test and model into a compiler with no DOM, so it failed with 181 errors and nothing ran it. It is three projects now, one for the main process and preload, one for the renderer, one for the renderer's tests, and all three pass. At this batch's own merge it caught two things no branch could have seen on its own: a hand-written typings file two fixes had outgrown, and a test indexing an array under a rule its project had never been checked by.

### Details

**A commit made before Claude started sits on the record's own line.** A commit the shell claimed before any conversation opened was drawn inside the first conversation's block, so after a `/clear` it appeared to belong to a conversation that did not exist when it was made. It sits on the record's own live block now, below the start bar, which reads as what it is: before Claude. The start bar stays where it is and the block's line runs past it.

**The cards price a working session as it works.** The context card and the agent card asked the usage figures once, keyed on the conversation, so a card opened on a session that then kept working never asked again and went on showing the older cache-write split. They follow the session now, re-asking when a hook moves it and asking nothing while it is quiet; the commit rows' own once-per-commit ask is unchanged.

**The sideways agent label says what a subagent is, not what it is doing.** The graph's sideways labels read `working · subagent · <name>` or `idle · subagent · <name>`, spending a word on a state the mark already shows by stepping. They read `subagent · fork · <name>` now, the same kind word the upright pill, the agent card and the write graph's author line already use.

**The lane card tells the two kinds of fork bar apart.** A bar on a lane can mean a fork landing on that line or a lane ending at the commit it came from, and the card folded both into one sentence. It draws a line for each now, landings first, when both are on the card.

**The CLI's hello has a deadline.** A daemon that accepted a connection and never answered held any `zorca` command for ever. The hello gives up after five seconds with `zorcad refused the connection: hello timed out after 5000 ms` and exit 1. `daemon status` and `daemon stop` now speak the same vocabulary as every other command: an absent daemon is still `zorcad is not running`, and a real failure is named rather than flattened into it.

**`zorca open --beside` says which pane it picked.** A session on several panes gave the command no way to say which one it opened beside. The usage and the summary say the rule (the pane on the tab in front, else the first in tab order) and the reply names the tab and the pane it chose; `--json` carries the pane id and the tab name. `zorca focus` says the same.

**The install-gap toast goes through a worker that outlives the installer.** The toast a launch during an install was meant to raise has never been seen, because the process raising it is the one the installer kills. It goes through the same detached worker shape the install poster uses, with files of its own so a gap launch never overwrites a poster still sleeping, and the app quits as soon as the worker is spawned rather than holding six seconds for a toast that was never going to show.

**The hook log keeps three rotated generations.** The daemon dropped the older generation whole at every rotation, so the history was whatever fit in 64 MB plus what had been written since. It keeps three now, up to 256 MB in four files, and the `activity log loaded` line counts each.

**The exit reaper knows which daemon it was sent for.** The daemon spawns a small process at exit to kill itself if node-pty hangs the shutdown, and one such was found alive thirteen hours later with its target long gone. Windows reuses process ids inside minutes, so a pending kill on a stale number can land on whatever took it. The reaper checks the target's start time against the one it was given and refuses if it differs, and its whole life is capped at thirty seconds.

**The History panel folds from every project, and keeps its folds.** With a search in the box narrowing the list to one project, collapsing and expanding the rail folded nothing and never tried again, so a window opened with text left in the search box folded nothing either. The folds are computed from the whole list now, and they survive a rail collapse the way the search text does.

**New shell here splits beside a live pane.** Ctrl+Shift+N, the pane menu's row and the empty pane's button all put the new shell over whatever the pane held, sending a live session back to the sidebar on no pane. When the pane holds a live session the shell is started in room made beside it, in the pane's folder; an empty pane or a view pane is still taken as it is.

**A file dropped on a pane's centre focuses that pane**, as a folder dropped there already did.

**Format the JSON selection.** `Format JSON selection` sits under `Format JSON` on a `.json` file's menu in the Raw view, disabled while nothing is selected; the header's Format button stays whole-file.

**The editor logs no errors on the first file open.** Opening a file used to write five uncaught `depends on UNKNOWN service` lines to the log, from editor contributions whose services are registered too late by Monaco's own lazily-loaded language workers. The app imports those modules itself, early, so the registrations land in time; Ctrl+F's find widget, bracket matching and word highlight came with them, and none of them worked before.

**A path wrapped across two terminal rows is one link.** A path long enough to wrap at the pane's edge was two half tokens, neither of them a link. The rows are joined before the paths are found, so the whole path is one link hovered from either row. A library's line in the app's log is marked `[lib]` so it can be told from zorca's own, and the hover's file check is remembered for five seconds rather than asking the main process on every pointer entry.

## Fixes 372 to 393, 2026-09-21

Twenty-two fixes from one evening batch: the two visuals the design passes decided (the shade as a lid, and the subagent row that read as an agent from nowhere), two forms of `zorca open` a Claude in a pane asked for, the daemon's start on a 489 MB hook log, the CLI's and the window's silent pipe failures, three misses from the last install (the installer's Open with entries, the updater's half-swept folder, the poster that never ran), a file dropped on an empty pane, the file header at a narrow width, a Reset text size item, and three verify-script smalls. The ninth build to arrive through the updater. The daemon's feature level is 55, up from 54, so a window on the previous daemon shows the banner and offers Restart zorcad; take it (the daemon restarts with the install anyway, since the installer stops it).

### Highlights

**The shade is a lid.** Shade a pane (the button on its title, `Shade all` on the tab menu) and the face is one hero and a team: the session's mark on a line of its own at a size the pane's width picks, the name stepped by its length and split at a colon or a leading id token into an identity line and a subject line, the state word, the spend large over `at API rates, subagents included`, and one small line for the context dial, sent, received, cached and the age. The session's checklist is the rule between the hero and the team, one segment per task with `1 of 3 tasks` above it and the list on hover (a plain line when there is no list). Under it one box per subagent in a grid, each its mark, its name, its state, its kind after the model word (`fork`, or the agent's own type, the same word the sidebar's team list wears) and its own price; `working alone` when there are none; a narrow pane shows four boxes and `and N more`. The roster units line and the member list are gone. Shade a session with a few subagents out to see it; a wide pane and a sliver give the two ends.

**A commit-less subagent sits beside its parent.** A subagent with no commit of its own used to take a lane past every other, its dashed fork a straight line along the row's bottom across every lane between, landing on the parent's bare line with no mark. Now its lane is the one right after its parent's line, so the fork is a short bend, and a bar marks where the fork lands on the parent's line. The rail's agent card and the write graph's author line say the subagent's kind in the role pill: `subagent · fork`.

**`zorca open` takes a scheme and a place.** `zorca open <file> --scheme <name>` opens the file with the named colour scheme as its own pick (the same pick the file menu offers), `--clear-scheme` puts the window's back, and an unknown name is kept as the pick with no colour and one line on stdout saying so. `zorca open <file> --beside <session>` puts the file beside that session's pane on that pane's tab, whichever tab is in front; a bare `--beside` from inside a pane means the session the command runs in; a session on no pane falls back to the focused pane and says so. Level 55; a run with either flag on an older daemon is refused with the usual line.

**The daemon starts fast on a big hook log.** The hooks every Claude posts are written trimmed (a tool's input and response cut to their first kilobyte with a `truncated` mark, a status line reduced to what the activity reads; `ZORCA_HOOKS_FULL=1` keeps whole payloads), the log is rotated to `hooks.1.jsonl` past 64 MB at the daemon's start, and the load streams both files line by line rather than reading the whole into memory; the `activity log loaded` line says the two files' line counts and the milliseconds. On a 489 MB log the last install's daemon took five seconds to answer; read the line at this one.

### Details

**A fresh shell's first conversation starts when Claude does.** A shell opened at nine whose person typed `claude` at eleven had its first conversation span drawn from nine, so every commit made in the shell before Claude existed sat inside the conversation's block on the graph. The span opens at Claude's `SessionStart` now, and its start commit is the folder's HEAD at that moment.

**No CLI command exits 1 in silence.** A pipe that drops mid-request settles the pending request with the error rather than throwing it out of a socket callback, an uncaught error is written as one `zorca: <message>` line on stderr, and a run about to exit 1 having printed nothing says `zorca: exiting 1 with nothing to say`, so the next occurrence names itself. The window's own pipe client destroys its socket on a write error and gives the hello five seconds, so a window that meets a dying daemon's pipe at a relaunch goes on to its reconnect instead of parking.

**The installer writes Open with entries and never the default.** The `.md` and `.json` registrations are written by the installer script itself: the ProgId, its icon and its open command, and an `OpenWithProgids` entry under each extension, never the extension's classic default, which the previous installer set and its uninstaller left dangling. The uninstall removes what it wrote and clears a classic default that names zorca, which repairs a box the earlier installer touched at its next uninstall. `verify:install -- --entries` reads a live install's files, PATH entry, ProgIds and defaults without touching it, and `npm run install:check` prints an install's first-launch record in one go (the installer run, the first launch's hooks install, the updater cache line, the poster, the daemon's start time, the stamps, the pending folder, the shipped What's New heading).

**The first launch finishes its sweep and shows its poster.** The updater's pending folder is swept file by file with the installer's exe first, read off the exe's own name when the info file is gone, behind the daemon's `connected` at every launch and once more five minutes on when the installer still holds the file (the last install left the 118 MB exe behind that way). The install poster runs from a detached node worker that runs PowerShell attached, so the toast's host has a console and outlives the app; `~/.zorca/install-poster.log` is the proof at this install. `verify:install` reads what the first launch's `zorca hooks install` wrote: every event's hook, the status line, the wrappers naming the packed exe, and `hooks status` complete through the shim.

**A file dropped on an empty pane opens there.** Over an empty pane a dragged file shows the same five zones a folder drop shows; the middle opens the file in that pane, an edge splits the pane and opens the file beside it. A file of an extension Windows has no registered type for (a `.md` on many boxes) lights both what a folder and what a file would take on the way in, and the drop opens it as before.

**The file header gives its parts up as the pane narrows.** The path's folder goes first (the file's name stays), then Open with Windows and Reveal (the right-click menu keeps them), then Wrap and Format together, then the name; Save while dirty, the Pretty/Raw switch and the close never give, so the close is never the first thing cut. Split a file pane down to a sliver to see the order.

**Reset text size, and Focus.** The pane menu has `Reset text size`, disabled at the default with `Already at 14 px`, the way back after the wheel enlarged a pane's text (Ctrl+0 still does it). The pane-alone feature is called Focus: `Focus` and `Unfocus` on the pane menu, `Focus, this pane alone in the tab` on the title button, `Focus pane` on the prefix `z` chord; the word zoom now means only Ctrl+wheel over a graph.

**Under the hood.** `verify:m9`'s roster-card hover waits for the layout to settle and tries twice; `verify:cli-claude`'s waits give a real Claude turn ninety seconds and its watchdog five minutes; `verify:history` reads the folds after a rail remount before opening them, and found the History fold effect narrowed by the search box at a remount (a backlog entry).

## Fixes 352 to 371, 2026-09-21

Twenty fixes from one midday batch, the performance batch: every performance entry the backlog held, which is the whole diagnosis of the typing lag of the morning of 2026-09-21, then the entries that fit beside them, the standing `/exit` miss among them. Run from a pane end to end and the eighth build to arrive through the updater. The daemon's feature level is 54, up from 53, so a window on the previous daemon shows the banner and offers Restart zorcad; take it (the daemon restarts with the install anyway, since the installer stops it).

### Highlights

**Typing no longer lags with the Timeline rail open.** The rail's commit graph asked the price of every conversation the records name on every five-second git poll, whether the log had changed or not, and each answer re-rendered its two hundred rows twice; with the rail on the Timeline tab the window's main thread sat at two thirds of a core in a five-second rhythm. Now the git poll hands the window nothing when the log, the status and the changes list are the same as last time; the usage store asks again only when a commit lands, publishes once per batch of answers and only on a change; each row remembers its slice and its price until its record or the store moves; the terminals' output rate goes to its own store so a pane's meter is the only thing that hears it; and every reader of the window's state names the fields it reads, so a push that changes one field renders only what reads it. `verify:graph` profiles the window for twelve seconds at the end of its run and prints the busy share with the frames that were busy.

**A file path in a pane is a link.** A path a pane prints (`packages/app/package.json:3`, `C:\Users\you\notes\lines.txt`, a relative one with a folder in it or a known extension, `:line` and `:column` allowed) underlines on hover with `Ctrl+click opens <path>` when the path is a file, resolved against the shell's folder, and Ctrl+click opens it in a pinned tab with the cursor on the line. A folder or a path that is not there says nothing and opens nothing.

**The usage card says how long a break puts a window back on pace.** Under a window whose runway is short (its pace runs out before the reset) the card adds `back on pace after a 2h 30m break`, the pause after which the average pace would reach the reset exactly; a window with room says nothing.

**A Claude that `/exit`s in a shell pane hands the pane back.** Since Claude Code 2.1.272 an interactive `/exit` posts no `SessionEnd`, so a shell that had run `claude` kept the Claude's name, title and transcript after the prompt came back, and the standing `verify:claude-resume` miss at every close-out was this. The daemon now reads the prompt's return as the leaving: a command that a hook of the still-open conversation landed in ends, and the row is a shell again the moment the prompt is back. A `SessionEnd` that does arrive still unbinds as before.

### Details

**The rail's folder name is the way back down.** After the up button lifts the tree above the folder it follows, the folder's name in the header is a button (`Back to the folder the rail follows`) that drops the lift; with no lift it looks as it did. The up button and the header name a drive root as a path (`Up to C:\`) rather than an empty name.

**The History search survives a rail collapse.** The History tab's search text is a setting now, kept with the rail's search mode and scope, so collapsing the rail and expanding it keeps the text in the box and the rows narrowed.

**The Pretty view rests while nobody is on it.** A `.json` file's Pretty view reformatted on every keystroke in Raw, two worker round trips over the whole file each time; now it holds its last text while no Pretty view is showing and reformats once, at once, when one comes back. Monaco's own context menu no longer shows under the app's file menu on a right-click in the editor.

**Tab smalls.** The panes tab's star steps in the idle tone while any subagent is out on an idle session, and stops when it returns; a new layout tab lands last on the strip on a fresh profile too, not only once the strip has an order of its own; and Ctrl+Shift+G opens a file through the same chooser as the app menu and the palette.

**Copy path everywhere goes through the app.** The tab strip's, the files rail's, the History panel's and the file header's Copy path all write through the app's own clipboard route, the one the sidebar's heading used already, so a copy works from any of them under any window state.

**A lost WebGL context is tried again.** A terminal whose WebGL context is lost (a GPU reset, a driver update, a long sleep) fell back to the DOM renderer for the pane's life; now it tries a new WebGL addon after 1 s, 2 s and 4 s and settles on the DOM renderer only after the third, each change a `terminal renderer:` line in the main log.

**The installed window can be profiled.** `ZORCA_INSPECT_PORT=<n>` in the environment puts the window's devtools server on that port, so the installed build can be attached over CDP the way a harness window is; the renderer's console warnings and errors reach the main log as `renderer: <level> <message>` lines, five a second at most.

**The updater's pending folder is swept.** The first launch of a new build removes `%LOCALAPPDATA%\zorca-updater\pending\` when the installer it holds is the one already installed (118 MB after every update), and says so in the main log; the cache root's installer and blockmap, which the next differential download reads, are never touched.

**Under the hood.** The demo skills and the shipped `zorca-cli` skill spell the checkpoint as the bare `zorca set --comment …`, and the daemon tests' folder teardowns retry for real (Node 24's `rmSync` ignores `maxRetries` on the `EPERM` a held folder gives).

## Fixes 329 to 351, 2026-09-20

Twenty-three fixes from one evening batch, run from a pane end to end and the seventh build to arrive through the updater; the first batch whose light fixes ran on the developer agent definition rather than a pasted brief. The daemon's feature level is 53, up from 52, so a window on the previous daemon shows the banner and offers Restart zorcad; take it, or `zorca open` answers `level 53 needed` until you do (the daemon restarts with the install anyway, since the installer stops it).

### Highlights

**A file opens from anywhere.** Open a file… on the app menu, the palette or prefix Shift+O opens the native chooser; a file dragged in from Explorer and dropped on the tab strip or the files rail opens too, the target lit while it hovers (a drop on a pane still types the path into it); `zorca open <path>` from any pane puts the file in the window, `--pane` beside the focused pane; and the installer registers zorca as an opener for `.md` and `.json`, so it appears in Windows' Open with list and a file opened that way lands as a pinned tab in the running window rather than a second one. Every one of them is a pinned tab.

**The file view grows up.** Long lines wrap at the width by default (Wrap in the header, Alt+Z, or the file menu; one setting per window). A `.json` opens in a Pretty view, formatted by Monaco's JSON worker with the keys in their order and the comments kept, on the file's own indent, with Raw beside it and a Format button on Raw that is one undo step; a file that does not parse says `Not valid JSON` and where. And a file can take a colour scheme of its own from the end of the file menu, kept per file, so a document stands out from the terminals around it while its header stays the window's.

**The files rail follows a file, and climbs.** A file tab in front, or a file pane focused, puts the tree on the file's repository (the nearest git root above it, the file's own folder outside any), so a commit's file or a search hit from another repository moves the tree and a file under the current root leaves it alone; an up-arrow before the folder's name lifts the tree one folder up, the old root left open in it, and the lift drops when the followed folder changes. A branch pill after the folder's name shows the checked-out branch.

### Details

**Split with a shell or a Claude.** A right-click on either split button of a pane title offers Split with shell, Split with Claude and a checked Claude by default; the plain click, the empty pane's buttons and the pane menu's Split items all give the default, and their titles say which.

**Three rail smalls.** A search hit drags onto a pane the way a tree row does; one new file no longer paints the tracked files beside it green (a folder git listed tints what is under it, a rolled-up folder tints itself alone); the History tab's search × sits inside its box, clear of the collapse button; and a file open in a pane with no tab hears a change on disk now, its folder watched for as long as the pane is up.

**Sidebar smalls.** The team chevron on a row reads as a button, with a hover ground and a title, and a click on the roster count unfolds and folds the team the same way; a folder heading's menu has Copy path and Reveal in Explorer before the sweeps; and a new layout tab lands at the far right of the strip, after the file tabs, once the strip has an order of its own.

**The usage strip measures its fit.** The four forms (the row, the row with the runways under, the column, the column with the runways stacked) are chosen by measuring the texts rather than by fixed widths, so the box's font smoothing no longer moves the break, and a window whose pace runs out before its reset wears a mark on its bar where the pace hits 100, on the strip, the card and the activity view's axis bar. The strip's reads say what asked in the main log (`asked on mount`), and a tab open asks nothing; the four reads seen around one were four page reloads.

**The demo reset is exact.** `npm run demo` drops the files the template no longer has, so a renamed skill's old command stops answering; a worktree folder a shell still holds is waited on for ten seconds before the reset says so; and the demo skills' checkpoint line reaches the daemon the demo runs under, `zorca set` with no session naming the one it runs in.

**Under the hood.** Every harness log says at its top what the box's animation and font smoothing settings were, and the batch's runner refuses a changed box; `verify:install`'s updater half runs on a private home and pipe with an updater cache of its own, so two runs at once no longer corrupt the shared cache; and a window that starts right after a killed one retries the single-instance lock for twenty seconds rather than opening beside a ghost.

## Fixes 319 to 328, 2026-09-19

Ten fixes from one evening batch, run from a pane end to end and the sixth build to arrive through the updater; the fourth batch with its light fixes on Sonnet agents beside the Opus forks. The daemon's feature level is 52, up from 51, so a window on the previous daemon shows the banner and offers Restart zorcad; take it, or the conflict forecast stays off until you do (the daemon restarts with the install anyway, since the installer stops it).

### Highlights

**The conflict forecast.** While two live sessions sit on branches of one repository that would not merge clean, zorca says so an hour before the merge: each session's sidebar row carries a small run of chevrons and a count in red after its load figure, one per other lane it is tangled with; the lane card reads `conflicts with <name> on <files>` under the branch, with the files cut to `and N more`, and a base line under that, `12 ahead, 40 behind main, forked 2d ago`; on the Commits graph a dashed run of chevrons ties the two lanes' newest nodes with a dotted ring on each end, and a lane forty or more commits behind the default branch wears the figure beside its fork mark. The daemon reads it every minute and on every credited commit through `git merge-tree`, so nothing is checked out and no index is touched. `zorca conflicts` prints the same per repository, every file named, and `zorca conflicts --json` gives the report. To see it, type `/collide` in the demo folder: two worktrees, two shells, two subagents rewriting the same paragraph, held open for a minute.

**A five-hour unit on the activity view.** The unit row gains `5h` between day and hour: the window is the account's current five-hour usage window, so the view shows what ran in the window being paid for, with the usage strip's pace bar drawn full width under the time axis. The current window only (the arrows are off on it, with the reason in their title), and the button is off with its reason when the strip has no reading.

**The install's word, posted from outside.** After the badge's second click the `Installing zorca 0.1.319` toast is raised by a PowerShell process the installer's sweep cannot reach, so it shows during the gap where the last two builds' toasts were killed with the app. This build's install is the first it can show on.

### Details

**The reset word in the window's tone.** On the usage strip a window whose bar reads red (past 90 percent, or the pace running out before the reset) says so in its text too, `resets 5d 18h · 100% in 4d 5h` in red; in a narrow sidebar the runway takes a line of its own under the reset.

**The dollars tick while a team is out.** A shaded pane whose session has a subagent running reads the forks' spend every three seconds rather than every thirty, so the row's `$99 ~` moves as the forks' requests land. Claude Code's own cost figure turned out to move with every status line, so the face's cost cell is as it was.

**A card on the subagent's row.** Hovering a subagent's row in the commit list opens the same card its marker on the graph does, and the card names the member's model beside its state and a line of its own tokens, `↑ 12.3k sent, ↓ 4.1k received, ~$0.42`.

**The downloading badge moves.** While the installer downloads, the title bar's `downloading 37%` badge carries the agent line's sheen, so a slow download reads as a download and not a stall; and the load spark's line form carries its words for a screen reader, `cpu 275% of one core, peak 275% over 5 min`, as the dash form already did.

**The demo's burn answers to `/burn`.** The skill's folder is `burn` now, so the command the docs name is the one Claude Code runs. `docs/design` has an index of every board and handoff and the boards open again on their own runtime.

**Under the hood.** The verify harness takes a free devtools port rather than failing on one a just-closed window still holds; the daemon tests' folder teardown retries on a held handle.

## Fixes 303 to 318, 2026-09-19

Sixteen fixes from one midday batch, run from a pane end to end and the fifth build to arrive through the updater; the third batch with its light fixes on Sonnet agents beside the Opus forks. The daemon's feature level stays 51, so no banner and no restart is asked; the daemon still restarts with the install, since the installer stops it.

### Highlights

**Pace bars on the usage strip.** Each window whose length is known draws a small bar in place of the dial and the percent: the window's span, filled with the share used, ticked at the hours or the days, and crossed by a mark at where the fill would end if the spending were even, so fill past the mark is ahead of pace and short of it behind; the fill goes red when the pace runs out before the reset or the share passes 90. The card's rows carry the same bar full width with the percent beside the name and the runway at the right of the reset line, `now` over the hovered row's mark, and the card sits under the row you hovered rather than at the window's corner.

**The graph tells cherry-picks apart, and dates them right.** A change that is on the graph more than once wears `×3` on the original and `picked` on each copy, the cards list the twins with the branch each sits on, and hovering a copy lights the others. Each row's age is the committer's now, so the column runs one way; the card says `authored 6:27 PM, picked 6:45 PM` when the two clocks differ.

**A batch's lanes told apart.** Under a run session with a dozen forks every member's lane is a tint of the block's colour and the session's own line is drawn heavier with an empty pitch after it, so the rail you look for stands apart from the members.

**New file, new folder, revert, from the Files rail.** A folder's menu heads with `New file` and `New folder`, and the `+` on the header makes one at the root, the name typed in place; a changed file's menu has `Revert changes` under `Show diff`, asking once (`Revert, are you sure?`) and then putting the committed version back, disabled with the reason on a file that has no committed version.

### Details

**Typing into an exited pane says so.** A key or a paste into a pane whose session has exited sends nothing and shows a notice over the kept screen, `exited`, `This session's process has ended; its last screen is kept.`, with a Resume button; it fades four seconds after the last key, and nothing shows from the exit itself.

**The load mark says what it measures.** A muted `cpu` word leads the row's spark, the card reads `cpu 300% of one core`, `memory 1.2 GB`, `peak 300% cpu · 5 min`, and a killed row shows no load at all rather than its last figure.

**The lane card's Show says what it does.** `Focus its pane` when a pane shows the session, `Show in a pane` when none does.

**The shade's running line goes.** The third line under the shade's dollar figure, `+ ~$4.06 running`, read as a second figure to add up; the row's `$99 ~` and its card already say it.

**Crediting under load.** A `git log`, `git rev-list` or another git read run by a member no longer takes the tech lead's fast-forward of `main` as its own when the head moves under it, and a member's head is read off the files before the hook is acked, so a one-commit cherry-pick under eleven forks is credited to the member that made it rather than missed by a spawned read landing late.

**The install-gap toast.** The exe launched by an icon click while an update is installing holds its quit until Windows has shown its `Still installing zorca` toast (six seconds at most), so the toast is no longer taken down with the process before it appears; the first time it can show is the update after this one.

**The demo's burn crosses the amber line.** `/burn` runs three workers rather than two, so its row turns amber past 200 percent of a core on a twelve-core box, and the skill drops its checkpoint comments so the spark stays on the row through the burn.

## Fixes 288 to 302, 2026-09-18

Fifteen fixes from one evening batch, run from a pane end to end and the fourth build to arrive through the updater; the second batch with its light fixes on Sonnet agents beside the Opus forks. The daemon's feature level is 51, up from 50, so a window on the previous daemon shows the banner and offers Restart zorcad; take it, or the load sparkline on the Sessions rows stays off until you do.

### Highlights

**A load sparkline on every working row.** The daemon samples each session's process tree every four seconds (one hidden PowerShell for its whole life, never a spawn per tick) and the Sessions row's agent line ends with five minutes of CPU as a 44 px line and the figure, `38%` in the row's ink, `319%` in amber past two cores; a row with fewer than three samples shows a dash and no figure. The ceiling is shared across the listed rows, so a session at 300 percent beside four idle ones clips at the top with a dashed rule and the four still show their shape. Hover the line for the memory (`640 MB`, `1.2 GB`), the peak over five minutes and the tree's process names. The demo repository gains `/burn [seconds]`, which pegs two cores from the session's own tree so the line climbs and falls back.

**The model on every member.** The Sessions row's team fold reads what the roster card reads, `agent fork · Opus · out 4m · Fix 275 fix-card-agents` with the model's word once the agent has made a request, and its chevron is a real disclosure now, a 16 px box in the row's colour that turns as it opens. The shade lists the subagents under the roster count, one line each with the mark, the model and `working` or `returned` (`running` and `finished` for a shell), twelve at most and `and N more`. On the graph a member's star says its family by size, 12 px for Fable, 10 for Opus, 8 for Sonnet and Haiku, 10 with no request yet, while the session's own star stays 14; and the family word matches its rates again, since `claude-fable-5-1` spells its decimal with a hyphen and the table with a dot, which had priced every Fable and Haiku request at nothing.

**Runway on the usage strip.** Each window's card row says where the average pace lands, `at this pace, about 20% at the reset` or `at this pace, 100% in 1h 30m, before the reset`, and a segment whose pace runs out before its reset goes to the meter's high colour on the strip before the dial does. The strip also shows the Fable window the endpoint sends as a scoped limit, `Fable 7%` with its own reset bar, when the per-model key is null.

**Resume all.** After a daemon stop the Exited heading offers `Resume all` beside `Clear exited`, and its menu `Resume all N` above `Remove all N`: every exited session comes back at once, each in the pane it kept, the ones no pane held as listed rows.

### Details

**The pane title bar's dollar figure carries the running part.** `$9.82 ~` on the bar as on the row, with the card's line as its tooltip, and the bare figure once the main thread's next request lands.

**The badge reads `downloading 0.1.288` until a progress event lands.** A differential download of a few megabytes fires none before it is done, so the badge no longer sits at `downloading 0%` through it, and `zorca update --download` prints `downloading` without a figure the same way.

**With days picked, the week's line prices the pick.** The tally, the tokens and the price after the head are the picked days' own, `22.5h` for two days against the week's `30.0h`; the debt and capped parts stay the window's, since they are the account's.

**Fold code in a file tab.** The gutter's chevron on hover folds a block, Ctrl+Shift+[ and ] fold and unfold at the cursor, and a fold survives a switch to another tab and back, which it never did: the editor's view state was saved after its model had been cleared, so the cursor and the scroll were lost on the way back too.

**The pane menu floats above the files rail.** A menu opened near the rail is no longer painted over by it (it renders from the document's body now), every menu closes on any key rather than Escape alone, so one left open does not float over a file tab brought forward by Ctrl+PageDown, and every menu reads at the chrome's 12 px.

## Fixes 274 to 287, 2026-09-18

Fourteen fixes from one afternoon batch, run from a pane end to end and the third build to arrive through the updater; the first batch whose light fixes ran on Sonnet agents beside the Opus forks, which is why some of these were cheap. The daemon's feature level is 50, up from 49, so a window on the previous daemon shows the banner and offers Restart zorcad; take it, or the capped bands on the activity view and the graph's `remotes` chip in a pane stay off until you do.

### Highlights

**The prices are right now.** Every request Claude Code makes on this box is a 1-hour cache write, which costs twice the input rate, and the rate table priced it at the 5-minute rate, so every `~$` estimate ran a tenth low and the context card blamed an older rate table; the table prices the 1-hour write at its own rate and the card says which rate it is on. The commit cards no longer count a forked agent's traffic twice (a conversation of $187 whose cards summed to $334): an agent with a commit of its own is priced on its line alone and the parent's card says so, `11 agents ran here, priced on their own commits: $155`. Commits credited at one instant, the fork's three that a merge brings in together, are one slice priced once and shown on each, `credited with 2 others at 18:47, priced together`, where every card but the first read `not known`. And the shade's and the row's dollars keep moving while the forks run: `$9.78 + ~$25 running` on the card, `$35 ~` on the row, the agents' spend since the main thread's last request read off their files, back to the bare figure at the next own request.

**Every branch and every person on the graph.** A `remotes` chip beside the draw chips puts the branches that exist only on the remote on the graph as grey blocks named after them, and commits by anyone who is not you draw on a block per person, their name on its pill and a head-and-shoulders glyph on each node, so the graph shows where the humans on the repository are working too; the cards say `fetched 2h ago` or `never fetched`, since zorca never fetches. The graph's agent rows lead with the model's family as one word, `Opus working`, `Sonnet idle · subagent · Read the log`, so a batch of forks on two models reads at a glance.

**Pick the days to compare on the week.** Click a day's label on the week's ridges and the picked days restack adjacent on a peak of their own, the head reads `2 of 7 days`, the off days wait in the gutter as a dimmed list, a double-click solos a day and a click on the head brings the seven back. The density button works on the week too, a condensed form with the names alone, half the scale and the crosshair's figures beside the dots. The week's stats line leads as the day's does, `38.2 agent-hours in 21.4 · 1.8× parallel`, each day's tooltip carrying its own figures, and the end marks at the day before's peak are in the text colour at 2 px so they can be found.

**Cut-off bands.** When a usage window hits 100 percent the activity view draws a faint band across the strip's whole height for as long as the account was cut off (`5-hour window spent, reset 15:00` on hover), the stats line gains ` · 2h capped`, and the waiting is docked by the band as by an away stretch, so the series says when the work was blocked by the plan rather than by anyone.

### Details

**A drag on one gutter moves that gutter alone.** With three stacked panes a drag on the lower seam used to move the upper one in proportion; every other divider keeps its pixels now and the pane against the gutter takes the whole change, columns and rows alike.

**The install's minute says what it is doing.** The badge's second click posts `Installing zorca 0.1.274`, `The window closes now and comes back on its own in about a minute`, and a zorca started by hand in that minute says `Still installing, about 40 s to go` and quits rather than coming up as the old build with the old daemon.

**The unfolded Sessions row shows its price.** The facts line wraps when the row is unfolded, so `~$0.54 (agents ~$0.03)` ends its last line rather than being cut at `mai…` at the rail's default width.

## Fixes 258 to 273, 2026-09-17

Sixteen fixes from one morning batch, run from a pane end to end and the second build to arrive through the updater. The daemon's feature level is 49, up from 48, so a window on the previous daemon shows the banner and offers Restart zorcad; take it, or the activity view's new `this tab` scope and `zorca update` from the command line wait until you do.

### Highlights

**The waiting figure is big now.** Leave a Claude session at a question and a `12s` at 48 px stands in the pane's top right corner over the output, with `waiting` under it and a hush beside it; nothing is washed over, the figure wears a halo in the terminal's own background so the lines under it still read. The sidebar row carries the same count at the row's whole height over its right half, the hush at the same scale, and both roll like an odometer's drum as the seconds tick. A click on the pane or the row takes them away, as before.

**What's New reads as a release note.** Each batch is now an opening line, Highlights (what to try first and how) and Details (a paragraph per change), and every heading in this tab, or in any markdown file you open, folds on a click: the older batches open folded, the newest open, and a fold you make is kept while the app runs.

**The week's ridges say more.** On the week unit each row carries a short dashed mark at either end at the height of the day before's peak (`prev 6` on the day's tooltip, a legend under the scale), the crosshair's dot on each day carries its figure beside it rather than leaving you to count along the readout, and the stats line ends with the week's tokens and price. The now line is blue on every unit, so it no longer reads as one more spike of the amber graph.

**`zorca update` makes the badge's two clicks from a pane.** `zorca update` prints the updater's state (`0.1.240 installed, 0.1.258 available`), `--check` asks for a check, `--download` fetches the build to `ready`, and `--install` does the restart, so a batch that runs unattended can install itself; the daemon relays the clicks to the window and keeps the state for the CLI to read. The updater's differential download works now too: the feed serves the many-range request `electron-updater` sends, so an update fetches the blocks that changed (about 2 percent) rather than the whole installer.

**Right-click a file for Copy.** A file tab or pane, in the editor or the rendered view, has a menu of its own: Copy, Select all, Paste (while the file takes edits), then Copy path, Reveal in Explorer and Open with Windows.

### Details

**A row reads `on Panes` under a file, commits or What's New tab too.** With one layout tab and a file tab in front, every row on that layout tab reads `on Panes` rather than `focused` or `on screen`, and its ground goes off, since no pane is visible; the panes tab brings the words back.

**The activity pane has a fourth scope, `this tab`.** The pill on an activity pane cycles `all`, `folder`, `panes` and `this tab`, the last being the sessions on the panes of the tab that holds the pane alone; the head reads `on <tab name>` and an empty strip `nothing on <tab name>`. The Activity tab in the strip keeps three, since `panes` is the whole-window reading there.

**The crosshair's card keeps off the tick row.** On a short strip the floating card flips above the pointer in the last rows, and on a strip of one lane, shorter than the card, no card is drawn: the lane's words join the axis readout when there is room, and the readout stands alone when there is not.

**The Sessions tab's estimate counts the subagents.** A past conversation's `~$390` prices the agent files beside its transcript too, the tooltip reads `subagents included`, and the unfolded row shows the split, `~$390 (agents ~$287)`; an agent file too large to read is skipped and said so.

**The row's pulse and the pane's wash beat as one.** Every attention pulse restarts on time zero the moment any of them starts, whatever brought it back, and the marker's breathing shares the 1.8 s period.

**A plain Claude under two hook sets posts each event once.** A hook post identical to one accepted within the last second from another hook file is folded, so a project settings file beside the user's, or a script's own hook beside the installed one, no longer doubles `hooks.jsonl`.

**Housekeeping.** A harness daemon stops over its pipe and its ptys' Claudes go with it, so a verify run leaves no `claude --resume` at a trust dialog; the updater test leaves your updater cache as it found it; a daemon whose exit hangs in node-pty reaps itself, and the app's daemon restart kills the old one whenever it is still alive at the grace.

## Fixes 240 to 257, 2026-09-17

Eighteen fixes from one overnight batch, run unattended, and the first build to arrive through the updater: your app saw `0.1.240 available` at the right of its title row, and two clicks did the rest. The daemon's feature level is 48, up from 45, so a window on the previous daemon shows the banner and offers Restart zorcad; take it, or a session's own colour scheme, the away time off the debt and the `panes` scope stay off until you do.

### Highlights

**Every commit now says what it cost.** Hover a commit on the Commits tab and its card reads the stretch of work up to it, `since 3eaf6db, 14:02 to 14:40`, with the cost, the tokens and the agent time, the agents' share as a note, and on a merge the branch's own run priced beside it rather than added in. In a wide pane each row carries its dollars after the subject. A commit no session claims has no price block, and a stretch whose transcript is gone reads `not known` rather than a zero.

**A file tab is an editor.** Open a text file from the rail and type: the tab and the header wear `●` until Ctrl+S saves it, with the file's line endings and BOM kept. A close under unsaved edits asks first, and when something else writes the file under your edits a `changed on disk` line offers Reload and Keep mine instead of overwriting them. Transcripts stay read-only.

**A counter climbs over the pane that needs you.** Leave a Claude session at a question and `waiting 12s` (or `done 40s`) counts up in the pane's top right corner while it pulses; the sidebar row's age takes the same tone and size, and both go at the click.

**A colour scheme for one session.** Right-click a terminal, turn on `This session only` at the head of the Colour scheme section and pick a scheme: that session's terminal alone takes it, background included, and the scheme follows the session to any pane it is shown in. `Window's scheme` puts it back, and `zorca set --scheme` does the same from the CLI.

**The activity view reads what is on screen.** Open the Activity tab and cycle the scope pill to `panes`, the sessions on the panes of every tab, so the strip can be read for what is in front of you. On a tall strip the crosshair's readout now floats beside the pointer at its height, a third line naming the lane under it and what it was doing, flipped to the left near the right edge.

### Details

**The Sessions tab's rows end with what the conversation cost.** `6 prompts · 3m ago · Opus 5 · ~$1.40`, an estimate from our rate table for a past conversation, or Claude Code's own bare figure for a live one.

**The Commits tab in a folder that is no repository.** Instead of one line and a blank panel, the sessions in the folder are drawn as lanes with one node per file they wrote, a ledger above them with each session's cost, tokens, state and writes, and `Initialise a repository` beside the note; press it and the panel becomes the commit graph as anywhere.

**A leader from every commit node to its row.** Every node on the upright graph has a faint dotted leader to its row, the hovered row's drawn at full strength, so a node on a far lane is easy to tie to its line.

**Away time is not attention debt.** A question or a finished turn left overnight while the app was closed, the screen locked, the box asleep or nobody at the keyboard for ten minutes is docked from the day's waiting figure, which now counts from your return; the stats line's tooltip reads `8h 12m away not counted`.

**The cost in the pane title.** The pane title's reading carries the session's dollars after the percent, as the sidebar row does, and gives it up before the dial when the pane narrows.

**The rows no pane shows.** A sidebar row reads `on <tab name>` when its session is on another tab and `on no pane`, dimmed, when it is on none; the folder heading counts them, an `unshown` chip filters to them, and Close all under a filter takes the filtered rows alone.

**A tick at the previous day's peak.** On the week's ridges each day carries a faint dashed line at the day before's peak, so a ridge crossing it means what it looks like.

**`Check for updates` says where the update stands.** The Z menu's item reads `no feed at 127.0.0.1:7420` on a box with no feed, `checked 18:43, up to date` after a check that found nothing newer, and `failed, try again` only when the feed answered badly.

**The daemon serves the update feed.** Nothing has to run `zorca feed serve` any more: the daemon serves `%LOCALAPPDATA%\zorca-feed` on port 7420 when the folder exists, `zorca daemon status` says so, and the daemon's version now agrees with the app's (`0.1.240`) instead of reading `0.1.0`.

**A missing Claude home is an empty scan.** An app pointed at a Claude home folder that is not there scans nothing and watches nothing, says so once in the log, and names what is still alive when its last window closes so a stuck exe can be read off the log.

## Fixes 228 to 239, 2026-09-16

Twelve fixes from one afternoon's batch. The daemon's feature level is 45, up from 43, so a window on the previous daemon shows the banner and offers Restart zorcad; take it, or attention debt and the outside sessions stay off the activity view until you do. This is the first build with a version number that says which batch it is (`0.1.228`) and the first with an updater, though this one still installs by hand; the next batch's build is the first to arrive through the feed.

### Highlights

**A week on the activity view.** Open the Activity tab and cycle the unit pill to the week: one ridge per day aligned on the hour of day, oldest at the top and today in front, all on one scale, each labelled with its peak and its agent-hours. The stats line reads the week's peak with its day and time, the busiest hour across the week and the week's agent-hours; the crosshair reads one hour down every day and gives the median. `zorca activity --week` prints the same seven profiles.

**Attention debt: the time the agents spent waiting on you.** Leave a Claude session at a question for a minute and look at the stats line: a question left at needs input, or a finished turn left unread for more than a minute, is time the agent could have been working, and the line reads the window's total, `1h 12m waiting on you`, in the teal that already means waiting. Under the load band a mirrored teal strip shows when it piled up, the lanes carry an asked stretch as a teal line and an unread one as a hairline, the name gutter has each session's figure, and while any session is asking the header carries a pulsing teal square and the longest current wait. `/demo-solo ask` shows it accrue.

**A stalled session says `quiet`.** A working session that has posted nothing for longer than its own turn's pace (three times its median gap between tool calls, ten minutes at least) pulses in the muted tone with `quiet 12m` on its badge, chimes and notifies like the other states, and can be hushed. `zorca wait --for stale` and the word in `zorca ls` let a supervising session catch it first; `/demo-solo quiet` hangs one tool call past the floor.

**A menu on the Z.** Click the mark at the top left: What's new (with the build's version as its hint), Key cheat sheet, Run an action, and Check for updates. The cheat sheet says where the palette is, and the empty pane's last line points at the Z.

**An updater, for the batch after this one.** The app checks a local feed (`zorca feed serve`, port 7420) at launch and every four hours and, when a newer build is there, shows `0.1.<N> available` at the right of the title row; a click downloads, a second click closes the window, stops the daemon with its screens kept, runs the installer silently and relaunches, and every pane comes back through Resume. Nothing installs on its own, and `ZORCA_NO_UPDATE=1` turns the check off. This build installs by hand as before, since the one it replaces has no updater.

### Details

**The load band and the token bars keep up with the agents.** The amber band runs to the now line while a session works instead of stopping wherever the last fetch landed, and the token bars are one second each, twenty-four seconds across, the newest bar growing as each status line lands and a long reply's tokens spread over the seconds it took, with a sharp rise and an eased fall.

**A Claude you started in a plain terminal counts.** Once `zorca hooks install` has run, a `claude` outside zorca posts its hooks to the running daemon too, so its hours are on the activity view under the folder it ran in, named from its transcript, with `outside zorca` in its tooltip. It is not a session: `zorca ls` does not list it, and one you later resume in a pane joins that pane's row.

**The shade's figures roll like an odometer.** Pull a pane's shade and watch: when a count on the face goes up, the digits that changed roll up together; the letters and the `$` stay still.

**The first lane's slab is whole.** On the Commits graph the first lane's ground slab is no longer cut at the graph's left edge, so a single lane's line stands in the middle of it.

**A narrow pane keeps its zoom and its shade to the last.** As a pane title narrows it now gives up the state word, then the name, then hide and close, so at about 75 px a pane still shows its mark, its zoom and its shade.

**Typing lag under real turns, measured.** The latency bench ran four real Claude turns on this box, hidden and shown: the keystroke round trip was p90 54 to 62 ms with them as without, with no long task in the renderer and both event loops under 41 ms, since a turn spends most of its life waiting on the API. The handbook's `bench:latency` line says how to run the same round on another box.

## Fixes 211 to 227, 2026-09-16

Seventeen fixes from one overnight batch, and the first build to open this tab. The daemon's feature level is 43, up from 41, so a window on the previous daemon shows the banner and offers Restart zorcad; take it, or the activity view's new figures and the graph's zoom stay off until you do.

### Highlights

**The focused session's tree stands on a slab.** Focus a pane whose session has commits on the Commits graph: its tree stands on a ground slab fitted to its own rows, its lanes wide, fading out over 22px at either open end, so another session's tree that reuses the same columns further down never stands on lit ground. Focus is carried by weight: the focused tree's lanes are heavier and its dots larger, every other tree thinner and at half opacity while one is focused, and everything back to the one weight when none is. The List view gets the same slab.

**Ctrl+wheel zooms the graph and the activity strip.** Over a commits graph, Ctrl+wheel steps the whole picture from half size to double in seven steps, the point under the pointer staying put the way a map does, and the plain wheel keeps scrolling; the zoom is kept with the orientation, so every pane and tab of the folder zoom together. Over the activity strip and the activity view the same chord stretches the time axis under a sideways scroll.

**The activity view's top line carries the window's numbers.** Open the Activity tab and read its top line: beside the agent time, the parallelism and the peak it now has the window's commits and merges (`14 commits, 3 merges`), its tokens up and down and its cost (`↑3.2M ↓84k · $12.40`, a `~` marking a figure priced from the rate table where Claude Code gave none), and a sparkline of 24 bars just before `7 running now`, two minutes of output tokens in five-second buckets. All of it moves as the work runs, on the tab, the pane and the rail's card alike, and `zorca activity` prints the same.

**Colour schemes for the terminal.** Right-click a pane and the menu ends in `Colour scheme`: zorca's own, Dracula, Solarized Dark, One Dark and Tokyo Night, then any scheme in your Windows Terminal `settings.json` under its own name. The pick is per window and remembered, applies to every terminal at once, and the pane's ground takes the scheme's background so a light scheme does not sit in a dark frame. The chrome around the terminals does not change.

**This tab.** A new build opens What's New once, pinned and active, on the section for the batch it carries; close it and it stays closed until the next build. Ctrl+Shift+P then `what` brings it back any time.

### Details

**A sideways graph with the rows off is only as long as its picture.** With the rows hidden, the scroll extent is the drawn commits and not the whole log, so the thumb covers what there is to see and a short graph sits centred with no empty run before it. Hiding a block or toggling the active filter moves the picture's start, and the scroll anchor holds the commit you were looking at in place.

**The commit rows say which branch they are on.** Each row of the Graph and List views leans its subject in by a step per branch off the trunk, behind a hairline in its session's colour running the row's height, so a run of one branch's commits reads as one bracket and a main commit between them sits flush left. A branch off a branch leans two steps, capped at three so a deep chain never eats the subject.

**The folder scope keeps sessions whose rows were closed.** On the Activity tab under `folder`, a session you removed from the sidebar still has its row and its hours, since the daemon now sends each track's folder, so a day's axis under a folder runs from the morning's first span and not from the sessions still open.

**Typing stays quick while several turns run.** Every git the app and the daemon run for the sidebar, the rail and the commit credits now runs on a worker thread, so a keystroke's trip no longer waits behind a `git status` spawned on the same loop; on the bench that took the wait at four loaded turns from a p90 of 88 ms to the idle round's 40 to 50, and the git stalls of a hundred milliseconds and more from the main process's log are gone. `npm run bench:latency` is the bench, in the acceptance scripts list.

**Small things.** The rail's two open buttons wear icons that say tab and pane instead of two glyphs you had to hover. A layout tab with no session in any pane draws no idle mark. The sidebar row shows the session's cost where its token split was, one short figure, with the tokens back as the sidebar widens; the split stays on the context card. A narrow pane title hides the context percent whole instead of slicing it. The empty pane's filter placeholder gives from the tail as the box narrows, so `> for actions` is not the first thing cut. The rail's commits section no longer reads `Not a git repository` while an Activity tab is active and the read is still in flight.

## Fixes 195 to 210, 2026-09-15

Sixteen fixes from two evening batches, installed together. The daemon's feature level is 41, up from 39, so a window on the previous daemon shows the banner and offers Restart zorcad; take it, or the shell marks and the touched-file dots below stay off until you do.

### Highlights

**Shells say what they are doing.** Run a command in a shell pane and watch its mark: it reads the command's state off the prompt itself, not off how much it prints, running while a command runs, even a silent one, and red with `failed (3)` in the tooltip when the last command exited non-zero, cleared by the next command that succeeds. `zorca ls` and `zorca explain` carry the same. A command that ran longer than a minute marks the row as wanting when it ends, the way a Claude turn's done does, so a long build finishing while you are elsewhere gets the pulse and the chime; short commands never do.

**The files rail marks what changed and who changed it.** Open a folder with uncommitted changes in the rail: a folded folder carries the summed `+55 −22` of every changed file under it, with the file count in its tooltip, and a file a session edited wears a dot in that session's colour after its counts, two dots when two sessions touched it, the tooltip naming each and when. The changed row's letter is a click target, `Show the diff`, and `Show diff` heads the row's menu: both open the Review tab on that file, and with no session focused the tab reviews the folder itself. The sidebar's folder heading gets a small dot while the tree has uncommitted changes, gone the moment the tree is clean.

**Two new keys, and a palette of actions.** Press Ctrl+Shift+P (or the prefix then `:`, or `>` typed first into the picker) for a palette of every action by its label with its chords at the right, Enter running it; the focused pane's menu items with no chord join under a `Pane` heading. Ctrl+Shift+A (or the prefix then `a`) jumps to the session that has waited longest for you, needs-input first, then done, then errored; a second press within four seconds takes the next, and comes round. The picker lists the waiting sessions first with how long each has waited.

**File tabs behave like an editor's.** A single click in the rail opens a file into one preview tab, drawn in italics, that the next single click reuses, so ten clicks are one tab and not ten; a double click pins it, and a drag, a menu's Open in a tab or any other opener pins too. Ctrl+click on a URL printed in a pane opens it in the browser; a plain click stays the terminal's.

### Details

**Commits made by scripts count.** A commit a session made through anything but a literal `git commit`, a `node tools/land.mjs` say, is credited to that session on the Commits graph, in its colour, rather than falling into the grey block of commits nobody made. The daemon reads HEAD off the repository's files before and after every tool call, so no extra git process is started for it.

**The shade's face is designed.** Under the mark and the name, the tokens read as two figures side by side, `↑113.4k` over `sent` and `↓2.7k` over `received`, with `94.8k cached` under the sent cell, then the cost as the largest figure in a cool green over `at API rates, subagents included`. The cost is Claude Code's own figure for everything the process paid for, forked agents included; the context card off a row's tokens keeps the estimate from the rate table beside the parts it is computed from, `this pane's requests: ~$0.23 cached, ~$0.63 uncached`, and says when Claude Code's total sits well above or below it.

**A pane wanting attention breathes over its whole ground.** Beside the ring and the title's pulse, the pane's ground washes to the state's colour at a fifth and back on the same clock, so the pane that needs you is the first thing the eye lands on among six; off under reduced motion.

**The activity view tells you what is running now.** The stats line ends in `7 running now`, the count at this instant beside the window's figures, on the tab, the pane and the rail's card alike, and the load band's now line carries `7×` at its head, falling as sessions stop.

**Narrow panes keep the zoom button.** A pane title that runs out of room now folds the roster, drops the tokens, hides the two split buttons, then the shade toggle, and never the zoom, hide and close, so a narrow pane can always be given the whole tab.

**The sideways graph stays where you put it.** A commits pane on its side with the rows off keeps the commit you scrolled to under your eye while the work grows: a commit landing, a subagent's track added or taken, the pane resized, none of them move the picture, where before every commit that landed slid it one column.
