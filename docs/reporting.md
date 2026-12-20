# Reporting a problem

A problem, an idea for an improvement? The **Report a problem** form sends them to the app’s maintainer, as a public
GitHub issue that they follow and answer.

## Opening the form

- the bug-shaped button, on the right of the title bar;
- or **Settings → About → Report a problem**.

## Filling in the form

1. **A problem** or **A suggestion**: the type of report.
2. **Title**: a sentence that sums it up, from 5 to 120 characters. For example: “Installation stops at 85%”.
3. **Description**: from 10 to 5,000 characters. For a problem, describe what was in progress, what happened, and what
   was expected instead; copy the error message if there is one. For a suggestion, say what you would like and what it
   would be useful for.
4. **Modpack concerned** (optional): already filled in if a modpack’s details panel was open.
5. **Attach technical information** (ticked by default): **View** shows exactly what will be attached.
6. **Attach the end of the log** (ticked by default): the last 50 lines of the
   [error log](files.md#on-the-pc), folded under “End of the log” in the issue. Tokens and the name of the Windows user
   folder are removed before anything is written to it. **Open the log** shows it in Notepad. When the report is opened
   in the browser, only the most recent lines that fit in the link are kept.

Technical information helps to understand a problem, without anything personal (no folder path, no account name):

- the version of the app, and of Windows;
- the chosen role and the followed modpacks repository;
- the state of CurseForge (detected, Overwolf or standalone app) and of its `Instances` folder (present or not,
  detected or chosen by hand);
- the modpacks installed by the app, with their version;
- the app’s language.

The headings of the issue are in English; the title and the description stay as written, in any language.

> [!WARNING]
> A report is **public**: it must not contain anything personal (address, password, token…).

## Sending

**With a connected GitHub account** (in the app, or a GitHub CLI session on the PC), the bottom of the form says
“Sent with the account …”. **Send** creates the issue directly: the app shows its number (“It has number #12 on
GitHub”), and **View on GitHub** opens it in the browser.

**Without a connected account**, **Open on GitHub** opens the browser on the issue creation page, already filled in:
sign in to GitHub if needed, then click **Create**. A very long description is shortened there.

If GitHub refuses the direct sending (token expired, or limited to another repository), the app offers **Open the
report on GitHub instead**.

Reports always arrive on the app’s repository
([WolfGang-PRoxa/minecraft-modding-manager](https://github.com/WolfGang-PRoxa/minecraft-modding-manager/issues)),
whatever the followed modpacks repository. For a problem specific to the content of a modpack published by someone
else (a mod that crashes, a stuck quest), it is best to also let its publisher know.

## After sending

The maintainer is notified as soon as the issue is created, with an automatic assessment of its content by Claude (see
[Privacy](privacy.md#reports)). They can ask questions in the issue: GitHub sends a notification to the issue’s author,
if it was created with their account. A validated fix is published in a future version of the app, and appears in
[What’s new](../CHANGELOG.md).
