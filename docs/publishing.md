# Publishing and deleting

Publishing brings the GitHub releases in line with the contents folder: new versions, updates and deletions, in a
single operation, approved after seeing its details.

## Publishing to GitHub

1. Click **Publish to GitHub** (or **View and publish** in the changes box). The Studio reads GitHub again to start
   from a fresh state: “Comparing the folder with GitHub…”.
2. The preview lists the changes, grouped into **New versions**, **Updates** and **Deletions**, with the details of
   each and the amount of data to send.
3. Read the warnings, then click **Publish N changes**. The button is red when the operation deletes releases.
4. The window closes and publishing carries on in the background: the app stays usable during the upload (see
   [Publishing in the background](#publishing-in-the-background)).
5. A notification announces the end: “Publishing to GitHub finished”, with the number of changes applied. The Library
   is reloaded at once to show the result, and players will see it at their next refresh.

**Stop**, in the box or the publishing progress, interrupts it cleanly: the current step is cancelled without leaving
an incomplete release, and what has already been done is kept. Run **Publish** again to finish.

If the folder or GitHub changed between the preview and the click, nothing is done: “The folder or GitHub changed
since the preview: check the new list, then start again.”

The preview can show these warnings:

- zips are **not organised yet**: they will be ignored. Close the preview and organise them first;
- a modpack **in error** is ignored until its errors are fixed;
- a modpack **will have no version left**: it will disappear from the players’ app;
- a version contains **excluded files** in the modpack’s settings: they would go with it. Close the preview and use
  **Remove from the zip** on the version’s line (see
  [A zip that contains excluded files](version-settings.md#a-zip-that-contains-excluded-files));
- a version **was not tested**, or its last tests failed (see [Testing a profile](studio.md#testing-a-profile));
- the folder **contains no modpack** while GitHub has some: publishing would delete everything. Check that the chosen
  folder is the right one.

## What a release contains

For each version, the Studio creates a GitHub release:

| Element | Value                                                                                                                            |
| ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Tag     | `pack-<id>-v<N>`, for example `pack-hardcore-endgame-v3`                                                                         |
| Title   | `<Name> v<N>`, for example “Hardcore Endgame v3”                                                                                 |
| Text    | The version’s notes, followed by the Minecraft version, the mod loader and the number of mods                                    |
| Files   | `<id>-<N>.zip` (the instance’s content), `modpack.json` (its description) and, if there is one, `cover.png` (or `.jpg`, `.webp`) |

The release is never marked “Latest” on GitHub: this place goes to the app’s installer. The details of `modpack.json`
are in [Files and folders](files.md#format-of-a-modpack-release).

A release is never visible half-way: it is created as a draft, its files are uploaded, then it is published in one
go. A replaced file is first uploaded under another name, then swapped with the old one. An upload interrupted by the
network is retried, up to three attempts. A draft left by an interrupted publication is flagged (“Abandoned draft on
GitHub”) and deleted at the next publication.

## What updates a release

A version already published is updated when:

| Change                                                                                           | What is sent                           |
| ------------------------------------------------------------------------------------------------ | -------------------------------------- |
| The zip’s content changed                                                                        | The zip, then `modpack.json`           |
| The zip is missing or incomplete on GitHub                                                       | The zip, then `modpack.json`           |
| The image changed                                                                                | The image, then `modpack.json`         |
| The name or description changed                                                                  | `modpack.json` and the release’s title |
| The disabled mods or the configurations option changed ([version settings](version-settings.md)) | `modpack.json`                         |
| The notes changed                                                                                | The release’s text                     |
| Extra files are on the release                                                                   | They are removed                       |

The versions published before the app could recognise a modpack by its mods also receive their “mods fingerprint”:
only their `modpack.json` is sent again.

> [!WARNING]
> Replacing the content of a zip already published does update the release, but players who already have this
> version **are not notified**: for them, nothing has changed. For an update, it is better to drop a new zip: it will
> become a new version, offered to everyone.

## Deleting a version or a modpack

The folder is the reference: deleting a zip in File Explorer, then publishing, deletes its release. The Studio also
lets you delete straight away, after a confirmation that says exactly what is going to happen:

- **the bin at the end of a version**: its zip goes to the Windows Recycle Bin and its release is removed from GitHub,
  with its tag. The confirmation window says which version becomes again the latest offered to players, or whether
  the modpack disappears from their app;
- **the bin on a modpack’s card** (“Delete the modpack”): its folder goes to the Recycle Bin (zips, image, notes,
  settings) and all its releases are removed;
- **Remove now**, on a modpack whose folder no longer exists, or **the bin** of a “Will be removed” version: its
  releases are removed without touching anything on the PC.

Once the deletion is confirmed, the window closes and the deletion carries on in the background: the app stays usable
meanwhile. Like a publication, it is followed in the box at the bottom right of the window (“Deletion”, what is
deleted and the current step), and its end is announced by a notification; a failure stays on screen with its message
until it is closed (see [Publishing in the background](#publishing-in-the-background)).

These are exactly the deletions a publication would make. They require the publisher role and a connected GitHub
account that can publish on the repository: GitHub is checked before touching the folder. If GitHub refuses the
deletion afterwards, the folder is already up to date: the release will be removed at the next publication.

Good to know:

- **Players keep what they installed**: a deleted version disappears from their list, not from their CurseForge.
- **A number is never reused**: after deleting v3, the next version will be v4.
- **A zip restored** from the Windows Recycle Bin is published again at the next publication, under its number.

> [!CAUTION]
> A deletion on GitHub is final: the release and its tag disappear. Only the zip, on the PC, can be recovered from the
> Recycle Bin.

## Publishing in the background

Once **Publish** is clicked, whether to GitHub, CurseForge, Modrinth or Hangar, the window closes and the upload
carries on in the background. The Studio, the Library, the help and the settings stay usable meanwhile.

A box at the bottom right of the window, above the notifications, follows the upload in every view: its destination,
what is being sent, the current step and, for GitHub, the progress of the file being uploaded. For a publication to
GitHub:

- **Details** (or **Follow**, in the Studio’s changes box, or the **Publishing in progress…** button) opens the full
  progress: each step with its progress, its speed and its error if any. **Hide** closes it without stopping the
  publication;
- **Stop** interrupts the publication cleanly, as from the progress window.

The end of the upload is announced by a notification. A failure stays on screen until it is closed, with its error
message; for GitHub, **See details** reopens the progress window to see which step failed.

While an upload is in progress, the **Publish** button of the other publishing windows is greyed out (“An upload to …
is in progress: publish once it is finished.”). The same goes during a deletion (“A deletion is in progress: …”), and
the confirmation button of a deletion waits for the end of an upload: see [One operation at a time](#one-operation-at-a-time).

## One operation at a time

Organising, publishing, a deletion, creating a zip and copying files never happen at the same time: an operation
started during another one is refused (“Please wait: publishing is in progress.”). They also wait for the end of an
app update, which in turn waits for theirs.

Closing the window during a publication, or another Studio operation, first asks for confirmation (“… is in
progress.”): **Continue** lets it finish, **Close anyway** interrupts it cleanly. The finished steps stay done, the
rest will be picked up at the next publication.

## Good practices

- **One update = one new zip.** Never replace the content of a published version.
- **Check the content** with the **Contents** button before publishing: no world, logs or personal file by mistake.
- **Test the version** (**Test everything**, in its profile’s details) before publishing it.
- **Write the notes** before publishing: it is what players read first.
- **Try it as a player**: after publishing, install the new version from the Library.
- **Keep the repository public**, otherwise players no longer see anything.

## Publishing on CurseForge

A modpack can be published on GitHub, on CurseForge, or both. Its project first needs to be created once on the
CurseForge website, and the author token saved ([CurseForge account](settings.md#curseforge-account)).

On the modpack’s card, the **Published on…** line says where it is published. **Also publish on CurseForge** asks for
the address of the project’s page (or its number) and links it to the modpack. For a project that already has
versions, numbering continues after the highest one (after `My Pack_V27.zip`, the next version is v28), and the files
attached to the export are taken from its latest version.

Once the modpack is linked, the line says how many versions are on the project and which one is the latest (“28
versions, latest: V27”). A click on it opens **Versions on CurseForge**: all the project’s versions, from the newest
to the oldest, whether they come from the app or from the website. Each one with its number (the `_V<N>` of its
display name; `—` for a name without a whole number, such as `_V1.05`), its date, its type, its Minecraft versions,
its moderation state and a link to its page. Server packs are not listed there.

**Settings**, on this line, sets:

- **Files attached to the export**: one path per line, from the root of the profile (`*` and `?` wildcards), as in
  CurseForge’s export window (texture packs, shader settings…). Mods never go there: CurseForge installs them itself;
- **Also publish on GitHub**: turned off, the modpack is only published on CurseForge. The app’s players no longer see
  its new versions, and its GitHub releases are never touched again;
- **Remove the link** with the project.

On the latest version’s line, if its number is higher than the project’s highest, **Publish on CurseForge** shows the
display name (`<name>_V<N>.zip`), the attached files, the version notes and the outcome of its tests, and asks for the
type (release, beta, alpha). The version is exported in CurseForge’s format (the list of mods and files, without the
mods themselves), then sent in the background. It then goes through moderation: the line shows **Under moderation**,
then **Published on CurseForge** once accepted (or **Rejected by CurseForge**). The badge also appears on a version
whose number is already on CurseForge, uploaded from the website: this number is no longer published there. A version
sent can only be removed from the website.

> [!NOTE]
> A mod that does not come from CurseForge (put by hand in `mods`) blocks the upload: CurseForge’s moderation would
> refuse it. It has to be installed from CurseForge, or removed from the profile. The server pack is still attached by
> hand on the website.
