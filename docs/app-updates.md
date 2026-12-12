# App updates

Modding Manager keeps itself up to date: when a new version comes out, it installs it by itself at startup, or offers
it and installs it in one click; it downloads and checks it, without losing anything.

## Being notified

The app checks whether a new version exists:

- at each launch;
- regularly while it is running, window open or closed: every 10 minutes by default, from every minute to every
  6 hours depending on **Settings → Startup and updates → Check for new versions of the application**;
- when the PC wakes up;
- on demand, with **Settings → About → Check for updates**, which also confirms when the app is already up to date.

A new version is announced by a bar **at the top of the window**, below the title bar, whatever the view: “New
version available: 1.1.0 · you are using 1.0.3”, with the size of the download.

- **Update** starts the update.
- **What’s new** shows what the new version brings, before installing it, in the app’s language.
- **Later** folds the bar into a small **Update** reminder in the title bar, until the next launch. A click on the
  reminder reopens the offer.

## Automatic update

With **Settings → Startup and updates → Update the application automatically** (on by default), a new version found
when the app starts installs itself: the **Automatic update** notification announces it, then the installation follows
the steps below, without a click. The app restarts in the new version. Launched with Windows, it updates the same way
and goes back to the background (or minimised in the taskbar, depending on the **Open the window at startup**
setting).

Closing the window does not quit the app, which can run for days in the background: it therefore keeps checking for
new versions, at the set interval and when the PC wakes up. A new version then installs itself as long as the window
is hidden and nothing is in progress (installing a modpack, publishing…), then the app goes back to the background in
the new version. With the window open, nothing is forced: the version is offered at the top of the window, and will
install itself shortly after it is closed. Right after an update, the app does not start another one at launch. If it
fails, the **Update failed** notification gives the reason, as for an update started by hand.

## Installing the update

1. **Update** downloads the new installer; the bar shows the progress, and **Cancel** interrupts it. Only the parts of
   the installer that changed since the installed version are downloaded: see [Differential download](#differential-download).
2. The SHA-256 fingerprint of the downloaded file is compared with the one GitHub publishes for this installer: a
   damaged or modified file is never run.
3. The app closes. The installer’s **Update** window shows the progress, with the installed version and the new one
   (`1.0.3 → 1.0.4`): it replaces the files without asking anything, then restarts the app (in the background or
   minimised if it was, for example launched with Windows).
4. A notification confirms the new version and offers **See what’s new**.

Settings, the GitHub connection, the desktop shortcut and installed modpacks do not move.

### Differential download

Two versions of the app have most of their installer in common. The app therefore keeps the installer of the
installed version (in `%LOCALAPPDATA%\Modding Manager\mises-a-jour`) and, at the next update, copies from it everything
that did not change: only the rest is downloaded, often a few megabytes instead of the whole installer. For this, each
release publishes, next to the installer, its map cut into blocks (`.blockmap` file).

The whole installer is downloaded, as before, when this is not possible: first update after a manual installation (no
installer kept), kept installer deleted or damaged, release without a `.blockmap` (versions up to 2.3.1), or too many
changes. In all cases, the file obtained is checked by its SHA-256 fingerprint before being run; if it does not match,
the whole installer is downloaded in turn.

> [!IMPORTANT]
> So as not to interrupt anything, the update does not start while a modpack is being installed or during a Studio
> operation (publishing, deleting, organising, creating a zip): “Update postponed”. The current operation has to finish
> first. Conversely, as long as the update is in progress, these operations wait.

## Seeing what’s new

The app’s version history is in the help, on the [What’s new](../CHANGELOG.md) page, and also opens from
**Settings → About → What’s new**. For each version: its date and its changes, arranged into **Added**, **Changed**,
**Fixed**, **Security** and **Removed**.

- The installed version is marked **Your version**.
- Right after an update, the versions just received are marked **New**.
- When an update is available, its changes are shown first, with the **Update** button.

## Which versions are offered

- Only the **stable** versions published on the app’s repository
  ([WolfGang-PRoxa/minecraft-modding-manager](https://github.com/WolfGang-PRoxa/minecraft-modding-manager/releases))
  are offered, whatever the followed modpacks repository.
- A version is only offered once its installer is online, and only if it is **newer** than the installed version: the
  app never goes back by itself.

## Moving to 2.0.0

The app was called **Modpack Manager** up to 1.9 (and kept, before 1.9.0, names from the time it was called **Modpack
Downloader**). It now also manages mods, resource packs, shaders and plugins: 2.0.0 takes the name **Modding Manager**
everywhere, and its repository becomes `WolfGang-PRoxa/minecraft-modding-manager` (GitHub redirects the old address).
The update takes care of it, without asking anything, from 1.9 as from an older version:

- the installer removes the old app (`Programs\minecraft-modpack-manager`, or `Programs\minecraft-modpack-downloader`)
  and installs the new one in `%LOCALAPPDATA%\Programs\minecraft-modding-manager`;
- at the first launch, settings, connections (GitHub, CurseForge, Modrinth, Hangar) and history move from
  `%APPDATA%\Modpack Manager` (or `%APPDATA%\Modpack Downloader`) to `%APPDATA%\Modding Manager`, and test results from
  `%LOCALAPPDATA%\Modpack Manager` to `%LOCALAPPDATA%\Modding Manager`;
- the desktop shortcut takes the new name; it, those of the Start menu and the taskbar pins launch the new app; for a
  publisher, the scheduled task of automatic updates (now “Modding Manager - mises a jour des modpacks”) and the
  connection to Claude Code (MCP server `modding-manager`) too;
- each installed modpack keeps its link with the app: its marker becomes `.modding-manager.json` the first time it
  reads it;
- a modpacks repository followed under the old address of the app’s repository takes the new one.

> [!NOTE]
> A shortcut created elsewhere than on the desktop (with **Other location…**) is not found: it can be recreated from
> [Settings → Shortcut](settings.md#shortcut). If a taskbar pin no longer opens, unpin it then pin the app again.

## If something goes wrong

If the update fails, the **Update failed** notification gives the reason and offers **Download from GitHub**: just
download the installer of the new version and run it. It updates the app; if it is still open, it first offers to
close it (see [Running the installer again](installation.md#running-the-installer-again)).

The possible messages are detailed in [Troubleshooting](troubleshooting.md#app-update).
