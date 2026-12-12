# Becoming a publisher

The publisher role gives access to the Studio, which publishes modpacks on a GitHub repository. This page explains
what you need, how to become a publisher and how to connect the GitHub account.

## What you need

- **A GitHub account** ([free sign-up](https://github.com/signup)).
- **A public GitHub repository** for the modpacks: this is where the Studio creates one release per version, and
  where the players’ app reads them. An empty repository is enough, to create on [github.com/new](https://github.com/new)
  by choosing **Public**.
- **The right to publish on this repository**: being its owner, or a collaborator with write access.

> [!IMPORTANT]
> The repository must be **public**: otherwise, the players’ app cannot read it and shows no modpack. The app warns if
> the chosen repository is private; on GitHub, its visibility is changed in
> **Settings → General → Danger Zone → Change visibility**.

## Becoming a publisher

At first launch, choose the **Publisher** card; later, open **Settings → Usage** and click the **Publisher** tab. The
form asks for two things:

1. **GitHub repository of the modpacks**: as `owner/repository`, or by pasting its `github.com` address. The owner’s
   avatar appears when the name is recognised.
2. **GitHub account**: the account allowed to publish on this repository (see below).

**Become a publisher** then checks on GitHub that the repository exists and that the account can publish on it: this
is what shows that the repository really belongs to the publisher. The app then shows the **Studio**.

At the top of the window, the **Library** and **Studio** tabs now let you switch from one to the other; the app
reopens the last view used.

## Connecting the GitHub account

The app uses the first connection it finds, in this order:

1. **the sign-in made in the app** (a token, encrypted by Windows);
2. **the `GITHUB_TOKEN` environment variable**, if it is set;
3. **this PC’s [GitHub CLI](https://cli.github.com/) session**, opened with `gh auth login`.

If a session already exists on the PC, it is used straight away: the **GitHub account** section shows the account and
where the connection comes from (“Connected via this PC’s GitHub CLI session”). **Use another account** lets you
connect another one.

### Creating a GitHub token

Without an existing session, the connection uses a _fine-grained_ access token, limited to the modpacks repository:

1. Open the [token creation](https://github.com/settings/personal-access-tokens/new) page (**create one** link in the
   app).
2. Give it a name (“Modding Manager”) and an expiration date.
3. In **Repository access**, choose **Only select repositories**, then the modpacks repository.
4. In **Permissions → Repository permissions**, set **Contents** to **Read and write**.
5. Click **Generate token** and copy the token (it starts with `github_pat_`).
6. In the app, paste it in the **Paste a GitHub token** field, then click **Sign in**.

The token is encrypted by Windows (DPAPI): only the current Windows session can read it again. It is only sent to
GitHub. **Sign out** deletes it from the PC.

> [!TIP]
> When the app offers the **Sign in with GitHub** button, it saves creating a token: the app shows a code, opens the
> GitHub page where to enter it, and the connection is made as soon as it is confirmed.

When the token expires, the app says so (“GitHub refuses the saved sign-in (token expired or revoked): sign in
again.”): just create a new one and paste it instead.

> [!NOTE]
> The same account is used to [report a problem](reporting.md): a token limited to the modpacks repository cannot
> create an issue on the app’s repository. The report then opens in the browser, already filled in.

## Players

Receivers follow the `WolfGang-PRoxa/minecraft-modding-manager` repository by default. For a publication on another
repository, players need to know its name: they choose it in **Settings → Usage → Modpacks from** (see
[Following another publisher’s modpacks](library.md#following-another-publishers-modpacks)).

After each publication, the players’ app finds what is new by itself (every 5 minutes by default, as long as it is
running), or straight away with **Refresh**. A new version of a modpack they installed then installs itself, unless
they turned off [automatic modpack updates](library.md#automatic-update).

## Changing repository or going back to receiver

- **Changing repository**: **Settings → Usage → Change**, on the repository line. The connected account must be able
  to publish on the new repository. The Studio then reads GitHub again: it compares the contents folder with the new
  repository.
- **Going back to receiver**: the **Receiver** tab of the same section. The Studio tab disappears; the modpacks
  folder, the GitHub connection and the releases are not touched.

Next: [The Studio](studio.md).
