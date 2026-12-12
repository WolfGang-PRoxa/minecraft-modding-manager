# Glossary

The terms used in the app and in this documentation, in alphabetical order.

**Contents folder**\
The publisher’s folder, with one subfolder per content (modpack, mod, resource pack, shader, plugin), which the Studio
publishes. It is the reference: GitHub is its mirror.

**CurseForge**\
The app that manages modded Minecraft profiles and launches the game. It exists as an Overwolf version and as a
standalone app. See [CurseForge](curseforge.md).

**Disabled mod**\
A mod installed in the profile but that the game does not load: its file ends with `.jar.disabled`. The publisher can
ship a disabled mod, as an option; the player enables it in CurseForge. See
[Disabling mods for players](version-settings.md#disabling-mods-for-players).

**Exclusion**\
A file or folder of the instance that the publisher never publishes, chosen in the modpack’s settings. See
[Excluding files](version-settings.md#excluding-files).

**Fingerprint (SHA-256)**\
A 64-character summary computed from the content of a file: the slightest change alters the fingerprint. The app uses
it to check each download.

**Identifier** (of a modpack)\
The technical name of a modpack (`hardcore-endgame`), used in GitHub tags and in players’ profiles. It never changes.

**Instance**\
The folder of a CurseForge profile: its mods, its configurations, its worlds and its `minecraftinstance.json` file.

**Instances folder** (or `Instances` folder)\
The folder where CurseForge keeps its profiles, one subfolder per profile. The app installs modpacks there.

**Issue**\
A public discussion topic on GitHub, opened to report a problem or suggest an idea.

**Library**\
The view of the modpacks published on the followed repository, from which they are installed. See
[The Library](library.md).

**Marker**\
The `.modding-manager.json` file the app puts in each profile it installs, to recognise it and update it.

**Mod loader**\
The loader of an instance’s mods: Forge, NeoForge, Fabric or Quilt, with its version.

**Modpack**\
A set of mods, configurations and settings designed to be played together, distributed as a CurseForge instance.

**modpack.json**\
The file that describes a modpack version in its release: name, version, fingerprints… See
[Format of a modpack release](files.md#format-of-a-modpack-release).

**Mods fingerprint**\
A fingerprint computed from the name and size of the mods of a profile or a zip. It lets a version be recognised in a
profile the app did not install. See [The mods fingerprint](files.md#the-mods-fingerprint).

**Organise**\
Give a version number to the zips dropped in a modpack’s folder. See [Organising the zips](versions.md#organising-the-zips).

**pack.json**\
The file of a modpack folder where the Studio keeps its identifier, its name, its description, its notes and the last
number given. See [The pack.json file](studio.md#the-packjson-file).

**Profile**\
A modpack installed in CurseForge, which appears in its Minecraft tab. Each profile is an instance.

**Publish**\
Bring the GitHub releases in line with the contents folder. See [Publishing and deleting](publishing.md).

**Publisher**\
The role of modpack authors: the Library and the Studio. See [Becoming a publisher](publisher.md).

**Receiver**\
The players’ role, the default one: the Library only.

**Release**\
A publication on GitHub, attached to a tag, with a text and files. Each version of a modpack is a release, like each
version of the app.

**Repository**\
A project hosted on GitHub, referred to as `owner/name`. The modpacks repository contains their releases; the app’s
repository (`WolfGang-PRoxa/minecraft-modding-manager`) also contains its code and its versions.

**Studio**\
The publisher’s view, which organises the zips and publishes the releases. See [The Studio](studio.md).

**Tag**\
A name attached to a GitHub release: `pack-<id>-v<N>` for a modpack version, `app-v<version>` for a version of the app.

**Token** (GitHub)\
An access key created on GitHub, which lets the app publish on behalf of an account on a specific repository. See
[Creating a GitHub token](publisher.md#creating-a-github-token).

**Version**\
A numbered step of a modpack (v1, v2, v3…), published as a release. A number is never reused.

**Version notes**\
The text that presents the changes of a modpack version, written by the publisher in the Studio.

**Version settings**\
A publisher’s choices for a modpack: excluded files, mods disabled for players, kept configurations. See
[Version settings](version-settings.md).

**What’s new**\
The app’s version history, in the help. See [What’s new](../CHANGELOG.md).
