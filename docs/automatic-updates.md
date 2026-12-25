# Automatic updates

The Studio can keep modpacks up to date on its own: on the days and at the times of its calendar, each modpack
receives the new versions of its mods, texture packs and shaders, tried on a copy of its profile and tested, then a
new version ready to approve, or published directly if the modpack is set up that way.

## What a run does

A run handles one modpack at a time, based on the **CurseForge profile** its versions come from (linked by **Create
vN from CurseForge**, or **Link** in [CurseForge profiles](studio.md#curseforge-profiles)):

1. it looks for the profile’s updates on CurseForge, for the same Minecraft version and the same loader (see
   [Updating mods](studio.md#updating-mods)); with nothing new, it stops there;
2. it creates the trial copy `<profile> (essai)` with these updates; the original profile is not touched;
3. it tests the trial: **file check**, then **game with players**: a server and two real players who join it (see
   [Testing a profile](studio.md#testing-a-profile)). If the game is not possible on this PC (not enough memory, game
   never launched from CurseForge), only the server is tested, and this is flagged. The same goes if the game also
   fails on the original profile: the updates are not to blame, only the server decides between them;
4. it compares the trial’s logs with those of the original profile (also tested, once, if it has not been yet): an
   error that only appears with the updates is flagged;
5. if the tests pass, the update is **ready, to approve**; if they fail, the trial stays in place to be examined.

With **Publish by itself when the tests pass**, the run carries on: the trial is copied into the profile, the next
version is created with its notes (the list of updates), then published on GitHub and on CurseForge according to the
modpack’s targets. A new error in the logs, or a game with players that could not be played, holds this publication
back: the update then waits for an approval, with **To look at before publishing**. If the trial could not be copied
(CurseForge that does not close, Minecraft launched from the profile…), the update, which passed the tests, also waits
for an approval, with the reason.

The test game is played in the background, the game windows hidden, unless **In the background** is turned off for this
modpack ([Testing a profile](studio.md#testing-a-profile)): they then open behind the others. The night’s scheduled
task follows the same choice (the PC must be on or woken up, its session open or locked).

The CurseForge API key is needed (see [CurseForge account](settings.md#curseforge-account)), and the author token to
publish on CurseForge. A file the mod’s author reserves for download from CurseForge is taken from the CurseForge
website, as from a browser: its download page is opened in a hidden window, and the file received is only kept if its
fingerprint is the published one. If the website does not send it, the update has to be done in CurseForge, and an
update that needs this file (required dependency) is not done either: the game would not start without it.

## Setting up a modpack

On the modpack’s card, the **Updates…** line gives its pace and the date of the next run (or **waiting since…** for a
missed run, PC off, which the task will do as soon as possible). The calendar only says when the modpack should run:
the [scheduled task](#the-scheduled-task) is what starts the runs. As long as it does not exist, the line gives no date
but **No scheduled task: nothing will start by itself.**, with **Enable the task**, which opens its setting.
**Calendar** opens the [calendar of all modpacks](#the-update-calendar). **Settings** opens:

- **Calendar**: **On a schedule**, **On demand** (default setting: only on explicit request, and at runs added one by
  one) or **Never** (no run, not even when all modpacks are updated at once). The calendar is fully configurable:
  - the repetition: every N days, every N weeks (on the chosen days, from Monday to Sunday) or every N months (a day of
    the month, from the 1st to the last day: a day missing from a shorter month becomes its last day);
  - the time of the run, in the PC’s time;
  - the period: from a first day, from which the “every N” are also counted, and until a last day, or without limit;
  - the month shown below shows the planned runs: a click on a run removes it that day (a second click restores it),
    a click on an empty day adds a run there; **Add a run on** adds one on a precise day and time. The added runs and
    the removed days to come are listed, each with a way to cancel it;
- **Accept beta versions of mods**: otherwise, only stable versions;
- **Publish by itself when the tests pass**: off by default. A version sent to CurseForge can only be removed from the
  website;
- **Pinned mods**: mods kept on purpose in their version, never updated. They are searched by name among the mods of
  the latest version.

A missed run (PC off, session closed) happens at the task’s next run, only once even if several were missed. A modpack
that never ran only catches up the runs of the last day.

The paces of previous versions become calendars: every week becomes every Monday, every two weeks one Monday out of
two, every month the 1st of the month, at 04:00.

**Search now** starts a run for this modpack straight away, whatever its calendar. **Stop** interrupts it.

## The update calendar

**Calendar**, at the top of **My content** (or on a modpack’s card), shows month by month all the planned runs, one
colour per modpack, as well as the last run of each modpack on its day (in red if it failed). A run added one by one
bears a “+”; a removed run stays visible, struck through, as long as **Removed runs** is on. Everything can be set
there:

- dragging a run to another day moves it, at the same time;
- a click on a day shows its runs on the right: **Move** (another day, another time), **Remove** or **Restore**; **Add
  a run that day** adds one for the chosen modpack and time (in addition to its rule, or alone for an on-demand
  modpack);
- a click on a modpack in the list opens its calendar on the right (pace, repetition, days, time, period), saved with
  **Save**.

Each change is saved at once, and the scheduled task follows the calendars’ times by itself. A modpack set to
**Never** receives no run.

## Approving an update

A ready update is shown in green on the card, with the list of updated mods. The trial is in CurseForge after it
restarts: a game on it lets you check before deciding.

- **Create vN and publish** copies the trial into the profile (CurseForge is closed while writing, then reopened;
  close Minecraft first), creates the version with its notes, then publishes it on GitHub and on CurseForge according
  to the modpack’s targets;
- **Create without publishing** does the same without publishing: its notes can then be read again before a usual
  publication;
- **Discard** puts the trial in the Recycle Bin without changing anything in the profile.

An update that fails the tests is shown in red, with the reason. **See the trial** opens its folder, **Approve anyway**
creates the version without publishing it (after a check by hand), **Discard** removes the trial.

As long as a trial waits for a decision, the next runs leave this modpack aside, and the notification of each run
reminds you of it.

A trial kept or discarded elsewhere (from the profile’s updates, in a terminal or by Claude) also removes the pending
update from the card. If the trial’s folder disappeared another way, the card stops showing it, and **Discard**
removes it.

## The scheduled task

For runs to happen by themselves, turn on the scheduled task in
[Settings → Automatic updates](settings.md#automatic-updates): every day, at the times of the modpacks’ calendars (and
of the added runs to come), Windows launches the app without a window, which runs the modpacks whose turn has come.
The task follows the calendars by itself: a calendar changed in the app, in a terminal or by Claude changes its times,
without registering anything again. A notification then sums up what changed; a click on it opens the Studio.

- The task runs under the publisher’s Windows account, only when their session is open (locked is enough): it needs
  the GitHub and CurseForge connections, and the means to close and reopen CurseForge.
- **Wake the PC from sleep**: Windows wakes the PC from sleep for the run. “Allow wake timers” also needs to be on in
  Windows’ power options (Control Panel → Power Options → Change plan settings → Change advanced power settings →
  Sleep).
- PC off at the planned time: the run happens at the next startup.
- A run does not start if another one is already running (from the window, a terminal or Claude). The modpacks whose
  turn comes during a run of the task are run straight after.

## Claude in the loop

With **Hand failures over to Claude Code** (same section of the settings), an update that fails the tests is handed
over to Claude Code, if it is installed on the PC. It reads the test reports and the release notes of the mods
involved, then writes on the card the likely cause and what it suggests (pinning a mod, waiting for a fixed
version…). It only has access to read operations: it changes nothing. Each analysis uses the publisher’s Claude
subscription. If Claude Code does not answer (not found, sign-in expired, usage limit, 10-minute timeout exceeded),
the card shows **Analysis failed** with the reason, also recorded in the operations log.

In a Claude Code session connected to the modpacks (see [Claude Code and commands](commands.md)), you can also simply
ask it “update all my modpacks” or “why does the update of X fail?”: it uses the same `maintenance` commands.
