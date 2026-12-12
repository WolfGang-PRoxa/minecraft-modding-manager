# The Library

The Library lists the modpacks published on the followed repository. It installs them into CurseForge, updates them,
and shows those already present on the PC.

## What the Library shows

**The large banner** presents the most recently updated modpack: the date of its latest release, its name, its
version, its description and its features (Minecraft version, mod loader, number of mods, size). On a large screen, a
**What’s new in vN** box shows the start of its version notes; **Read all** opens the details panel.

**Other modpacks** lists the next ones, from the most recently updated to the oldest. Each card shows the modpack’s
image, its version number, its publication date, the start of its description, its features, the install button and
a **Details** button (ⓘ).

Banners appear at the top of the list when useful:

- **CurseForge is not installed**: it is needed to play (see [CurseForge](curseforge.md));
- **List not refreshed**: GitHub could not be reached, the list shown is the last one known (see
  [Refreshing the list](#refreshing-the-list));
- **Add a shortcut?**: offered as long as no answer has been given (see
  [Installation](installation.md#the-desktop-shortcut)).

## Badges

The badges on a modpack sum up what is already installed:

| Badge                         | Meaning                                                                                                                                                                                                                                      |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Version on CurseForge: v2** | CurseForge contains v2 of this modpack. It is green if it is the latest version, blue otherwise. With several profiles, every version is listed (“Versions on CurseForge: v1 and v3”). Hovering over the badge shows the profiles concerned. |
| **Update available**          | The profile installed by the app has an older version than the latest published one.                                                                                                                                                         |
| **v2 installed**              | The app installed v2, but this version is no longer published on GitHub.                                                                                                                                                                     |

In the version history, other badges mark the **Latest** version, a **Beta** version (published as a pre-release on
GitHub) and each **Version on CurseForge**.

## Installing a modpack

1. Click **Install**, on the modpack’s card or in its details panel.
2. The button becomes a progress bar: **Preparing…**, **Downloading** (with the percentage and the speed),
   **Checking…**, **Extracting**, then **Adding to CurseForge…**
3. A notification confirms the installation, and CurseForge opens (unless this setting is turned off): the modpack is
   in the Minecraft tab.

The cross at the end of the bar cancels the installation during preparation, download and extraction; the last step
cannot be interrupted, so that a profile is never left half in place. Only one installation runs at a time.

What happens during installation:

- the zip is downloaded to a temporary folder, then its **SHA-256 fingerprint** is compared with the one published
  with the version: a damaged or modified file is refused;
- its content is extracted to a work folder on the same drive as the instances, then moved in one go into
  CurseForge’s `Instances` folder: CurseForge never sees a half-extracted modpack;
- the profile takes the modpack’s name (“Hardcore Endgame (2)” if a folder already has this name), and the paths in
  its `minecraftinstance.json` file are adapted to the PC;
- the modpack’s image becomes the profile’s image in CurseForge;
- the mods the publisher offers as options are installed **disabled**: CurseForge shows them in the profile, and each
  one is enabled with a click;
- a small `.modding-manager.json` file is added to the profile: this is what lets the app recognise it and update it
  later.

> [!TIP]
> If CurseForge was already open, it may not show the new modpack straight away: the notification then stays on
> screen and offers **Restart CurseForge**. See
> [When CurseForge was already open](curseforge.md#when-curseforge-was-already-open).

## Updating a modpack

When a new version of an installed modpack is published, the **Update available** badge appears and the button
becomes **Update**. The update is done **in place**, in the same CurseForge profile: worlds and settings are kept.

| What is kept as is                                                                                                                                                                                                                                                        | What is merged                                                                                                                                                                                                                                                                                          | What is replaced                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Game options (`options.txt`, `optionsof.txt`, `optionsshaders.txt`), servers (`servers.dat`), command history, logs (`logs`, `crash-reports`), JourneyMap and Xaero’s maps, the `local` folder, and the state of the mods enabled or disabled by the player in CurseForge | **Worlds** (`saves`), screenshots, schematics and backups (`backups`): nothing is lost, the player’s version wins in case of a duplicate. Resource packs and shader packs: the player’s additions stay, the modpack’s win in case of a duplicate. Configurations, if the publisher chose so: see below. | Everything else the modpack provides: mods, configurations, scripts… |

The profile’s settings are kept too: allocated memory, Java arguments, number of plays, last played date and profile
image. Files and folders added by hand at the root of the profile stay in place; those the old version of the
modpack provided and the new one no longer has are removed.

**Enabled or disabled mods**: a mod enabled or disabled by the player in CurseForge keeps this choice in the new
version, even when its file changes. A mod whose state was not changed follows the publisher’s choice.

**Configurations**: if the publisher chose to keep the configurations modified by players, a file of the `config`
folder modified by the player is kept as is; the others follow the new version. The update notification says how many
files were kept. Otherwise, the `config` folder is replaced like the others (see
[Keeping players’ configurations](version-settings.md#keeping-players-configurations)).

> [!WARNING]
> A folder provided by the modpack, such as `mods`, is replaced **entirely** by the one of the new version: a mod
> added by hand to `mods` does not survive the update (a mod added from the Library does: see
> [Mods, resource packs and shaders](#mods-resource-packs-and-shaders)), and neither does a modified configuration
> when the publisher did not choose to keep them. It is best to keep a copy of what was changed, or to ask the
> publisher to include it in the modpack.

The update is safe: the old version is set aside in a single move before the new one takes its place. If something
fails, nothing is deleted and the message gives the folder where the files are.

> [!IMPORTANT]
> Close Minecraft before updating a modpack: the app refuses to touch a profile while a game is running with it.

### Automatic update

With **Settings → Startup and updates → Update modpacks automatically** (on by default), a new version of an
installed modpack installs itself as soon as the app finds it, without a click: every 5 minutes by default (from every
minute to every 6 hours, depending on **Check published modpacks**), whether the window is open or closed. The update
is the same as with the **Update** button: worlds, settings and the player’s choices are kept.

- During a game launched with this modpack, the update waits until the game is closed.
- With the window open, the progress is shown on the modpack’s card, and a notification announces the new version.
  With the window closed, a Windows notification announces it; a click on it opens the app.
- CurseForge only reads its profiles again when it starts: if it was open, the notification offers **Restart
  CurseForge** so that it shows the new version. The app never opens it by itself for an automatic update.
- A failed update is announced once, then retried an hour later. Cancelled (button of the progress bar), it also
  waits an hour.
- A player who goes back to an earlier version (see [Installing another version](#installing-another-version)) keeps
  it: only a version published afterwards installs itself.
- Only the profiles installed by the app are updated, never a profile created in CurseForge or by hand.

## Installing another version

In the modpack’s details panel, the **Version history** section lists every published version. A click on a version
shows it, then **Install vN** installs it.

The app manages **one profile per modpack**: if the modpack is already installed by the app, its profile switches to
the chosen version, keeping the player’s data as for an update. This is useful to go back to an earlier version.
When a newer version comes out, the **Update available** badge appears again.

## Mods, resource packs and shaders

Below the modpacks, the Library also shows the **mods**, **resource packs** and **shaders** published in the same
repository, each in its own section. Each card gives its name, its latest version, its Minecraft versions and, for a
mod, its loader (Fabric, Forge…); **In N profiles** shows where it is already added.

A click opens its page: description, choice of version, version notes, and the list of **profiles installed by the
app**. Only those: a profile created in CurseForge or by hand is never modified. For each profile:

- **Add** downloads the file of the chosen version, checks its fingerprint, then puts it in the right folder
  (`mods`, `resourcepacks` or `shaderpacks`). A mod is loaded the next time the profile is launched; a resource pack
  or a shader is then chosen in the game’s options (a shader requires Iris or OptiFine);
- **Install this version** replaces the version already added with the chosen one;
- **Remove** deletes the file from the profile.

A profile that does not fit is flagged, without a button: different Minecraft version, or another mod loader (a Quilt
profile accepts Fabric mods). Adding is also refused when a file with the same name is already in the profile without
coming from the Library (provided by the modpack, or put there by hand).

Additions are recorded in the profile’s marker (see [In an installed profile](files.md#in-an-installed-profile)):
when the modpack updates, they are put back into the new version, unless it provides a file with the same name
itself.

## The details panel

The panel opens with **Details and versions** (large banner), the **Details** button of a card, or a click on a
card’s image. It shows:

- the image, the badges, the name and the description of the modpack;
- the install button for the version shown, **Open folder** (the profile’s folder, if it is installed) and **GitHub**
  (the release page);
- the version’s features: number, Minecraft version, mod loader, number of mods, size, publication date;
- the CurseForge profiles that contain a version of this modpack, and their location;
- the **notes** of the version shown;
- the **version history**.

`Esc` or a click next to the panel closes it.

## Profiles created by hand

The app also recognises profiles it did not install: a zip imported by hand into CurseForge, or the publisher’s
original profile. It compares their mods (the name and size of each `.jar` file of the `mods` folder) with those of
each published version: a profile that has exactly the same mods as a version **is** this version, and the
**Version on CurseForge** badge says so.

Such a profile is never modified by the app: **Install** creates a separate profile, which the app will then manage.
The existing profile stays intact.

> [!NOTE]
> Recognition is based on mods only: a profile whose configurations alone have changed is still recognised as the
> same version.

## Refreshing the list

The list updates by itself:

- when the app starts;
- regularly while the app is running, window open or closed: every 5 minutes by default, from every minute to every
  6 hours depending on **Settings → Startup and updates → Check published modpacks**, and when the PC wakes up;
- after a publication from the Studio.

The **Refresh** button (the two arrows in the title bar) reads GitHub again straight away. CurseForge profiles are
read again every time you come back to the window: a profile deleted in CurseForge disappears from the app at once.

**Offline**, the app shows the last list known, with the **List not refreshed** banner and a **Try again** button.
Installing a modpack does require a connection.

> [!NOTE]
> Without an account, GitHub allows 60 reads of its API per hour from the same IP address. A regular check therefore
> first reads the repository’s release feed (`releases.atom`, outside this limit), and the API only when it has
> changed, when a release has just been published and is still waiting for its files, or every 30 minutes. If the
> limit is reached (several PCs behind the same router refreshing often…), the app gives the time at which to try
> again.

## Following another publisher’s modpacks

By default, the Library shows the modpacks of the `WolfGang-PRoxa/minecraft-modding-manager` repository. To follow
another publisher’s:

1. Open **Settings → Usage**.
2. On the **Modpacks from** line, click **Change**.
3. Enter the publisher’s repository, as `owner/repository` or by pasting its `github.com` address.
4. Click **Save**: the app checks that the repository exists and is public, then reloads the list.

> [!WARNING]
> A modpack contains mods, that is code that runs on the PC during a game. The app checks that the files received
> are indeed those the publisher put online, not what they do: following a repository means trusting its author. A
> warning says so as soon as a repository other than the default one is entered.

**Go back to WolfGang-PRoxa/minecraft-modding-manager** restores the default repository. Modpacks already installed
stay in CurseForge whatever the followed repository.
