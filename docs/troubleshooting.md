# Troubleshooting

This page lists the messages the app can show, with their cause and what to do. The help’s search (`Ctrl` + `K`)
finds a message from a few of its words.

## Installing the app

**“Windows protected your PC”**\
The installer is not signed for now, and SmartScreen does not know it. Click **More info**, then **Run anyway**.
Always download the installer from the
[official releases page](https://github.com/WolfGang-PRoxa/minecraft-modding-manager/releases).

**The installer shows “Newer version installed”**\
The installer run is older than the installed version. **Open …** opens the installed version; **Install …** goes back
to the installer’s version, keeping settings and modpacks.

**The installer shows “App is open”**\
The app is still running: it has to be closed to be replaced. First finish a modpack installation or a publication in
progress, then click **Close and continue**; it is reopened at the end.

**“Modding Manager cannot be closed”**\
The installer could not close the app, probably launched as administrator. Close it by hand, then click **Retry**.

**The app does not open**\
It may already be open, in the background (icon in the notification area, at the bottom right of the screen),
minimised or behind another window: launching it again, or clicking this icon, brings its window to the front.
Otherwise, run the installer again: it reinstalls a damaged installation.

## CurseForge

**“CurseForge not found”** or **“CurseForge is not installed.”**\
The app finds neither the Overwolf version nor the standalone app of CurseForge.
[Install CurseForge](https://www.curseforge.com/download/app), then come back to the app’s window.

**The installed modpack does not appear in CurseForge, or CurseForge shows “404”**\
CurseForge was open during the installation or the update: it only reads its profiles again at startup. Click
**Restart CurseForge** in the notification, or in **Settings → CurseForge**. See
[When CurseForge was already open](curseforge.md#when-curseforge-was-already-open).

**The modpack still does not appear after restarting**\
The app may be installing into another folder than CurseForge’s. Compare the folder of **Settings → Instances folder**
with the one in CurseForge’s Minecraft settings; the **Change…** button lets you choose the right one.

**“Minecraft was started from CurseForge: close the game, then restart CurseForge.”**\
Restarting is refused during a game. Quit Minecraft, then try again.

**“CurseForge didn’t close: close it by hand, then try again.”**\
CurseForge did not respond to the request to close. Close it from its window or from the notification area icon (at
the bottom right of the screen), then reopen it. In Overwolf, CurseForge launched with Windows without a window is
restarted at once by Overwolf when it is stopped: quit Overwolf from the notification area icon, then try again.
During an automatic run, the tested update then stays to approve (see
[Automatic updates](automatic-updates.md#approving-an-update)).

## Installing a modpack

**“Minecraft is running with this modpack. Close the game, then try again.”**\
Updating a profile is refused while a game is running with it. Quit the game, then try again.

**“The downloaded file is corrupted (different SHA-256 hash). Try again.”**\
The zip received does not match the published one: damaged download, or file replaced on GitHub in the meantime.
Refresh the list, then try again.

**“The download was interrupted before the end.”** or **“Can’t connect to GitHub. Check your internet connection.”**\
The connection was cut during the download. Check the connection, then try again: the installation starts over,
without leaving anything behind.

**“This modpack cannot be verified (hash missing from its release): installation refused. Report it to its
publisher.”**\
Neither the version’s `modpack.json` nor GitHub give the zip’s fingerprint: nothing would prove that the file received
is the published one. The publisher has to publish the version again from the Studio, which always writes this
fingerprint.

**“Download failed (HTTP 404).”**\
The version was removed or replaced on GitHub since the list was last read. Click **Refresh**, then try again.

**“Not enough disk space to install this modpack.”**\
Free up space on the drive of the `Instances` folder and on Windows’ drive (the zip is first downloaded to Windows’
temporary folder).

**“A modpack file is used by another program. Close Minecraft and try again.”**\
A file of the profile is open elsewhere: Minecraft, a File Explorer window, an editor, or an antivirus scanning it.
Close what may be using it, then try again.

**“The update failed (…). No data was deleted: …”**\
The update stopped half-way. The profile was put back in place if possible, and the folder given at the end of the
message contains everything that had been moved, including worlds (in `old` and `new`). Recover what is useful, then
delete this folder.

**“Invalid archive: minecraftinstance.json can’t be found.”** or **“… can’t be read.”**\
The published zip does not contain a valid CurseForge instance. The publisher has to fix their version:
[report it](reporting.md).

**“Invalid path in the archive: …”**\
The zip contains a path that would go outside the profile’s folder: installation is refused for safety. Report it to
the publisher.

**“An installation is already in progress.”**\
Only one installation runs at a time: wait for the previous one to finish.

**“Please wait: the app update is in progress.”**\
The app is going to restart to update itself: start the installation again after it restarts.

**A mod of the modpack is disabled in CurseForge**\
The publisher offers it as an option: it is installed, but disabled. It is enabled in CurseForge, in the profile’s
list of mods; this choice is kept across updates (see [Updating a modpack](library.md#updating-a-modpack)).

**A modified configuration was replaced by the update**\
The `config` folder is replaced at each update, unless the publisher chose to keep the configurations modified by
players (see [Keeping players’ configurations](version-settings.md#keeping-players-configurations)). Ask them, or keep
a copy of the modified files before each update.

## Modpack list

**“GitHub request limit reached. Try again after 14:05.”**\
Without an account, GitHub limits the number of reads per hour from the same IP address to 60 (all the apps and all
the PCs of the same internet connection count). Wait for the time given: meanwhile, the last list known stays on
screen.

**“Can’t reach GitHub. Check your internet connection.”**\
No connection, or GitHub is unavailable. The last list known stays on screen, with **Try again**.

**“Repository … not found (it must be public).”**\
The followed repository no longer exists, was renamed or became private. Check its name in **Settings → Usage**, or go
back to the default repository.

**“GitHub answered 502 Bad Gateway.”** (or another code)\
GitHub is having a temporary problem. Try again in a few minutes.

**“No modpacks yet”**\
The followed repository does not contain any published modpack yet. Check that it is the right repository.

## App update

**“Update postponed — Please wait: … is in progress.”**\
A modpack installation or a Studio operation is in progress. Wait for it to finish, then click **Update** again.

**“The downloaded installer doesn’t match the one published on GitHub. Try again.”**\
The download was damaged: the installer is not run. Try again.

**“This update cannot be verified (hash missing on GitHub)…”**\
GitHub does not give the fingerprint of the published installer: it is not downloaded. **Download from GitHub** opens
the version’s page, from which the installer can be run by hand.

**“Not enough disk space to download the update.”**\
Free up space on Windows’ drive, then try again.

**“Connection to GitHub interrupted. Check your internet connection.”**\
The download was cut. Try again once the connection is back.

**“The installer could not be started (…).”**\
An antivirus may have blocked the installer. Use **Download from GitHub**, then run the installer by hand.

## GitHub account

**“GitHub refuses the saved sign-in (token expired or revoked): sign in again.”**\
The token expired or was deleted on GitHub. Create a new one and paste it in **Settings → Usage → GitHub account** (see
[Creating a GitHub token](publisher.md#creating-a-github-token)).

**“The account … isn’t allowed to publish to …”** or **“This GitHub account cannot publish to …”**\
The connected account is neither the owner nor a collaborator of the repository, or its token does not have the
**Contents: Read and write** access to this repository. Connect the right account, or create a token with this access.

**“Repository … not found for the account …”**\
The repository’s name is mistyped, or the connected account has no access to it. Check the name, or sign in with the
owner account.

**“Sign in to GitHub to prove that you can publish to this repository.”**\
No GitHub connection was found: connect an account in the form.

## Studio and publishing

**“The folder or GitHub changed since the preview: check the new list, then start again.”**\
A file changed in the folder, or someone modified the releases, while the preview was open. Nothing was published:
read the updated list again and start again.

**“Please wait: … is in progress.”**\
Another Studio operation (publishing, organising, deleting, creating a zip) or the app update is in progress. Wait for
it to finish.

**“A file is used by another program (copy in progress?). Try again in a moment.”**\
A zip is still being copied or is open in another program. Wait for the copy to finish.

**“Zip unreadable or incomplete (copy still in progress?).”** and the other zip rejections\
See [What a zip must contain](versions.md#what-a-zip-must-contain).

**“The zip is larger than 2 GB, GitHub’s limit.”**\
Remove from the profile the heavy files players do not need (shaders, resource packs, worlds…), or exclude them in the
[modpack’s settings](version-settings.md#excluding-files), then create the version again. This limit only applies to a
modpack published on GitHub.

**““file.jar” is used by another program (CurseForge, Minecraft, antivirus?): carrying over cancelled…”**\
While copying a trial into the profile, a file of the profile stayed open in another program for more than a few
seconds. Nothing was changed in the profile: close Minecraft (and CurseForge if it was not closed), then keep the
trial again.

**“… doesn’t match the published hash: installation refused.”** (server test)\
The Forge or NeoForge installer received differs from the one its website publishes: damaged download, or file
modified on the way. Run the test again; if the message comes back, wait before trying again.

**“… has no hash on CurseForge: update it in CurseForge.”**\
CurseForge gives no fingerprint for this file: the Studio cannot check what it would receive, and leaves it out. This
mod is updated in CurseForge.

**“Contains N files excluded in the settings (…): they will be published with this version.”**\
This zip was made before the exclusion, or prepared by hand. **Remove from the zip** cleans it (see
[A zip that contains excluded files](version-settings.md#a-zip-that-contains-excluded-files)).

**“This zip contains no excluded file.”** or **“No file is excluded in this modpack’s settings.”**\
The zip or the settings changed since they were shown: there is nothing left to remove.

**“pack.json can’t be read (invalid JSON): fix it or delete it.”**\
The modpack’s `pack.json` file was damaged. Fix it, or delete it: the Studio creates a new one, with an identifier taken
from the folder’s name (check that it is identical to the old one if the modpack is already published).

**“Invalid ID “…” in pack.json”** or **“ID “…” already used by …”**\
The identifier must be made of lowercase letters, digits and hyphens, and belong to a single folder. Fix the `id` field
of `pack.json`.

**“Unknown type “…” in pack.json”**\
The `type` field of `pack.json` refers to no known type (`mod`, `resourcepack`, `shader`, `plugin`). Remove it for a
modpack (see [The pack.json file](studio.md#the-packjson-file)).

**“Two jars for version 1.2.0 (…): keep only one.”** or **“…: unreadable or not a mod (nor a plugin).”**\
The folder of a [mod](studio.md#mods) contains two files of the same version, or a file that is not a mod jar. As long
as this is not fixed, nothing of this mod is published or removed from GitHub.

**“Several zips for v3 (…): keep only one.”**\
Two files bear the same version number. Delete or rename one of them.

**“The folder contains no modpack: publishing would delete everything from GitHub.”**\
The chosen folder is empty (wrong folder, drive unplugged?). Check **Settings → Content folder** before publishing.

## Reporting

**“The signed-in account isn’t allowed to create an issue on this repository (token limited to another
repository?).”**\
The connected token is limited to the modpacks repository. **Open the report on GitHub instead** opens it in the
browser, already filled in.

## Still stuck?

[Report the problem](reporting.md) keeping the technical information attached, and copy the exact message in the
description: this is what lets it be fixed fastest.
