# Paramètres

Les paramètres s’ouvrent avec le bouton en forme d’engrenage, à droite de la barre de titre. `Échap`, la croix ou un
clic à côté de la fenêtre les referment. Chaque réglage est enregistré dès qu’il est modifié.

Les sections **Dossier des contenus**, **Compte CurseForge**, **Compte Modrinth**, **Compte Hangar**, **Mises à jour
automatiques** et **Claude Code et terminal** n’apparaissent qu’en mode publieur.

Les sections sont rangées en colonnes qui suivent la largeur de la fenêtre, sans paliers : une ou deux dans une petite
fenêtre, jusqu’à quatre sur un grand écran. Elles se suivent de haut en bas, colonne après colonne, dans cet ordre :
l’application (utilisation, langue, apparence, démarrage et mises à jour, fenêtre à l’ouverture, raccourci, à propos),
CurseForge (installation, dossier des instances), puis le Studio (dossier des contenus, mises à jour automatiques,
Claude Code, comptes CurseForge, Modrinth et Hangar). Les colonnes sont équilibrées pour finir à la même hauteur. Seul
le contenu défile : le titre **Paramètres** et son bouton de fermeture restent visibles. `Ctrl` + `,` ouvre ou ferme
les paramètres de partout dans l’application.

## Utilisation

Le rôle et le dépôt suivi. Deux onglets, **Récepteur** et **Publieur**, indiquent le rôle actuel.

**En récepteur**, la ligne **Modpacks de** montre le dépôt dont la Bibliothèque affiche les modpacks. **Changer**
permet d’en suivre un autre (voir
[Suivre les modpacks d’un autre publieur](library.md#suivre-les-modpacks-dun-autre-publieur)).

**En publieur**, la section montre :

- **Dépôt GitHub des modpacks**, avec **Changer** pour en choisir un autre (le compte connecté doit pouvoir y
  publier) ;
- **Compte GitHub** : le compte utilisé pour publier, et d’où vient la connexion (voir
  [Connecter le compte GitHub](publisher.md#connecter-le-compte-github)) ;
- **Aller au Studio**.

Pour **passer en publieur**, cliquer sur l’onglet **Publieur** : le formulaire demande le dépôt et le compte GitHub
(voir [Devenir publieur](publisher.md)). Pour **revenir en récepteur**, cliquer sur l’onglet **Récepteur** : l’onglet
Studio disparaît, la Bibliothèque s’affiche. Le dossier des contenus, la connexion GitHub et les releases ne sont pas
touchés : repasser en publieur les retrouve.

## Langue

**Langue de l’interface** : anglais ou français. Le changement s’applique tout de suite, à la fenêtre, au menu de la
zone de notification et à la ligne de commande (`mpm`), ainsi qu’à cette aide et aux réponses de Claude. Les dates
suivent la langue (format britannique en anglais : jour/mois/année).

La langue se choisit au premier lancement d’une nouvelle installation (voir
[Installation et premier lancement](installation.md#le-premier-lancement)). Le contenu publié (noms, descriptions et
notes des modpacks) n’est jamais traduit.

## Apparence

Le style de couleurs de l’application et la taille de son interface. Tout s’applique aussitôt, à toute la fenêtre.

**Style** : chaque vignette montre un style avec ses propres couleurs ; un clic l’applique. Six styles sont fournis :
**Herbe** (le style d’origine), **Océan**, **Améthyste**, **Nether**, **Contraste élevé** et **Neige**, un style clair.

**Selon Windows**, la première vignette (et le choix d’une nouvelle installation), suit le mode clair ou sombre de
Windows : deux menus choisissent le style employé en mode clair (**Neige** au départ) et celui employé en mode sombre
(**Herbe** au départ), styles personnalisés compris. L’application change d’elle-même dès que Windows change de mode.
Avec **Selon Windows**, personnaliser un style remplace le style du mode affiché à ce moment.

Un **style personnalisé** se crée avec **Nouveau style** (à partir du style en cours) ou **Personnaliser** sous un
style fourni. Sa fenêtre règle, avec un aperçu à côté :

- son **nom** ;
- trois **couleurs** : le **fond**, le **texte** et l’**accent** (boutons principaux, liens, interrupteurs). Les
  autres nuances de l’interface en sont tirées. Une couleur se choisit dans la palette de Windows ou s’écrit en
  hexadécimal (`#3a8a22`). Un avertissement signale un texte trop proche du fond ;
- l’**aspect** : les **angles** (carrés, légers, arrondis, très arrondis), la **police des titres** (Space Grotesk,
  Inter ou Segoe UI), les **animations** et les **effets de flou** (arrière-plan flouté derrière les fenêtres, lueurs).

**Enregistrer** l’ajoute aux vignettes et l’applique. Un style personnalisé sélectionné se **modifie**, se
**duplique** ou se **supprime** (un second clic confirme la suppression) ; supprimé, il laisse la place au style
**Herbe**. Les styles personnalisés restent sur ce PC, dans les réglages de l’application (24 au plus).

**Taille de l’interface** : de 80 % à 150 %. Tous les éléments, textes compris, grandissent ou rapetissent ensemble.
`Ctrl` + `+` et `Ctrl` + `-` passent au palier suivant ou précédent depuis n’importe quelle vue, `Ctrl` + `0` revient à
100 %. La taille minimale de la fenêtre grandit avec l’interface, sans dépasser l’écran.

## Dossier des contenus

Réservé aux publieurs : le dossier où le Studio range les contenus (modpacks, mods, packs de ressources, shaders,
plugins), un sous-dossier par contenu. **Changer…** en choisit un autre, **Ouvrir** l’affiche dans l’Explorateur.
Voir [Le Studio](studio.md#choisir-le-dossier-des-contenus).

## CurseForge

L’état de CurseForge : installé (version Overwolf ou application autonome), ou introuvable avec un bouton
**Télécharger**.

- **Relancer CurseForge** ferme puis rouvre CurseForge, pour qu’il affiche un modpack installé pendant qu’il était
  ouvert (voir [Quand CurseForge était déjà ouvert](curseforge.md#quand-curseforge-était-déjà-ouvert)).
- **Ouvrir CurseForge après une installation** (activé par défaut) lance CurseForge à la fin de chaque installation.
  S’il était déjà ouvert, l’application propose plutôt de le relancer.

## Dossier des instances

Le dossier `Instances` de CurseForge, où les modpacks sont installés, et la façon dont il a été trouvé :
**Choisi manuellement**, **Détecté automatiquement depuis CurseForge** ou **Emplacement par défaut de CurseForge**.

- **Modifier…** choisit un autre dossier ;
- **Ouvrir** l’affiche dans l’Explorateur ;
- **Détection automatique** (après un choix manuel) revient à la détection.

À ne modifier que si le dossier d’installation a été changé dans les paramètres Minecraft de CurseForge et que
l’application ne trouve pas les profils. Voir [Le dossier des instances](curseforge.md#le-dossier-des-instances).

## Démarrage et mises à jour

- **Lancer avec Windows** (activé par défaut) : au démarrage du PC, l’application se lance d’elle-même. Elle
  s’inscrit pour cela dans les applications de démarrage de Windows, où elle se désactive aussi (Gestionnaire des
  tâches, onglet **Applications de démarrage**). Désactivé, l’application retire son inscription.
  - **Ouvrir la fenêtre au démarrage** (désactivé par défaut) : la fenêtre s’ouvre réduite dans la barre des tâches,
    et en grand d’un clic sur son icône. Désactivé, l’application démarre en arrière-plan : seule son icône apparaît
    dans la zone de notification, en bas à droite de l’écran, et un clic dessus ouvre la fenêtre aussitôt.

Fermer la fenêtre ne quitte pas l’application : elle continue en arrière-plan, son icône dans la zone de
notification, et se rouvre aussitôt (clic sur l’icône, menu Démarrer, raccourci, épingle de la barre des tâches). La
première fois, une bulle le rappelle. Pour la quitter vraiment : clic droit sur son icône, puis **Quitter Modding
Manager**. Un publieur y trouve aussi **Ouvrir la Bibliothèque** et **Ouvrir le Studio**. Si une publication est en
cours, quitter demande d’abord une confirmation.

- **Mettre à jour les modpacks automatiquement** (activé par défaut) : une nouvelle version d’un modpack installé
  par l’application s’installe d’elle-même, fenêtre ouverte ou fermée, sauf pendant une partie lancée avec ce
  modpack. Désactivé, la mise à jour reste proposée par le bouton **Mettre à jour**. Voir
  [Mise à jour automatique des modpacks](library.md#mise-à-jour-automatique).
  - **Vérifier les modpacks publiés** : intervalle entre deux vérifications, de chaque minute à toutes les 6 heures
    (toutes les 5 minutes par défaut). Il vaut même quand la mise à jour automatique est désactivée : les nouvelles
    versions apparaissent dans la Bibliothèque.
- **Mettre l’application à jour automatiquement** (activé par défaut) : quand une nouvelle version est sortie,
  l’application l’installe d’elle-même au lancement, ou pendant qu’elle tourne en arrière-plan (fenêtre ouverte, elle
  attend sa fermeture), puis redémarre. Désactivé, la mise à jour reste proposée en haut de la fenêtre et s’installe
  en un clic. Voir [Mises à jour de l’application](app-updates.md#mise-à-jour-automatique).
  - **Vérifier les nouvelles versions de l’application** : intervalle entre deux vérifications, de chaque minute à
    toutes les 6 heures (toutes les 10 minutes par défaut). Le réveil du PC déclenche aussi une vérification.

## Fenêtre à l’ouverture

Où et à quelle taille la fenêtre s’ouvre : au lancement, et chaque fois qu’on la rouvre alors qu’elle tournait en
arrière-plan (clic sur l’icône de la zone de notification, menu Démarrer, raccourci). Une fenêtre déjà affichée ou
seulement réduite dans la barre des tâches revient simplement devant, sans bouger.

- **Grande fenêtre** (par défaut) : agrandie sur l’écran principal.
- **Taille et position choisies** : un plan des écrans montre la future fenêtre en vert. La faire glisser choisit sa
  position, tirer ses bords ou ses coins choisit sa taille ; au clavier, les flèches la déplacent (`Maj` : par pas de
  50 pixels) et `Alt` + flèches la redimensionnent. **Largeur**, **Hauteur**, **Position X** et **Position Y** se
  saisissent aussi, en pixels Windows (mise à l’échelle comprise). **Reprendre la fenêtre actuelle** enregistre la
  taille et la position qu’elle a en ce moment. Si cet emplacement n’est plus assez visible (écran débranché), la
  fenêtre s’ouvre en grand.

## Raccourci

Indique si Modding Manager a un raccourci sur le bureau.

- **Ajouter au bureau** (ou **Recréer sur le bureau**) crée le raccourci sur le bureau, ou le remplace. Le recréer
  répare aussi une icône restée vide.
- **Autre emplacement…** crée un raccourci à l’endroit choisi.

## Compte CurseForge

Réservé aux publieurs : ce qu’il faut pour travailler avec CurseForge.

- **Clé de l’API CurseForge** : sert à chercher les mises à jour des mods, packs de textures et shaders. Elle se crée
  sur [console.curseforge.com](https://console.curseforge.com/) (**Profile API key**).
- **Jeton d’auteur** : sert à mettre les modpacks en ligne sur les projets CurseForge du publieur. Il se crée sur
  [authors.curseforge.com](https://authors.curseforge.com/account/api-tokens) (**API Tokens**).

Coller la clé ou le jeton dans son champ, puis cliquer sur **Vérifier et enregistrer** : CurseForge doit l’accepter,
sinon rien n’est enregistré. L’état indique s’il est enregistré et accepté. **Retirer** le supprime de
l’application. Les deux sont chiffrés par Windows pour le compte en cours (comme la connexion GitHub) ; ni
l’application, ni le terminal, ni Claude ne les affichent.

## Compte Modrinth

Réservé aux publieurs : le **jeton d’accès personnel** qui met les [mods](studio.md#les-mods) en ligne sur leur projet
Modrinth. Il se crée sur [modrinth.com/settings/pats](https://modrinth.com/settings/pats), avec les droits **Read user
data**, **Read projects**, **Read versions** et **Create versions**.

Le coller, puis cliquer sur **Vérifier et enregistrer** : Modrinth doit l’accepter, sinon rien n’est enregistré.
L’état indique le compte Modrinth du jeton. **Retirer** le supprime. Il est chiffré par Windows comme la connexion
GitHub ; ni l’application, ni le terminal, ni Claude ne l’affichent.

## Compte Hangar

Réservé aux publieurs : la **clé d’API** qui met les [plugins](studio.md#les-plugins) en ligne sur Hangar
(hangar.papermc.io). Elle se crée dans les réglages du compte Hangar (**Clés d’API**), avec le droit
`create_version`. Comme le jeton Modrinth : **Vérifier et enregistrer** la fait accepter par Hangar (l’état indique le
compte), **Retirer** la supprime, et elle est chiffrée par Windows sans jamais être affichée.

## Mises à jour automatiques

Réservé aux publieurs. **Activer** crée la tâche planifiée de Windows qui fait, aux heures des calendriers des
modpacks, les passages dont le tour est venu ; la section dit à quelles heures elle passe. Les heures se règlent dans
le calendrier de chaque modpack, et la tâche les suit d’elle-même. **Réveiller le PC en veille** le sort de veille
pour cela. **Enregistrer** change le réveil, **Retirer la tâche** la supprime. **Confier les échecs à Claude Code**
fait analyser par Claude Code une mise à jour qui échoue aux tests. Voir [Mises à jour automatiques](automatic-updates.md).

## Claude Code et terminal

Réservé aux publieurs. Indique si [Claude Code](https://claude.com/claude-code) est installé sur ce PC et s’il est
connecté aux modpacks. **Connecter** (ou **Reconnecter**) inscrit l’application dans Claude Code : il peut alors
créer, régler et publier les modpacks à la demande du publieur. La section rappelle aussi que les mêmes opérations
existent dans un terminal (`mpm.cmd`). Voir [Claude Code et commandes](commands.md).

## À propos

Le numéro de la version installée et sa date de publication.

- **Rechercher une mise à jour** interroge GitHub tout de suite. Une mise à jour disponible est proposée en haut de
  la fenêtre ; sinon, une notification confirme que l’application est à jour.
- **Nouveautés** ouvre l’historique des versions de l’application.
- **Documentation** ouvre cette aide.
- **Signaler un problème** ouvre le formulaire de signalement (voir [Signaler un problème](reporting.md)).
- **Ouvrir le journal** ouvre le journal d’erreurs (`logs\modding-manager.log`, voir
  [Fichiers et dossiers](files.md#sur-le-pc)) dans le Bloc-notes.
- **Dépôt GitHub** ouvre la page du projet dans le navigateur.

## Soutien

Affiché seulement pour le propriétaire des applications WolfGang-PRoxa, quand le compte GitHub connecté dans
l’application est le sien (GitHub le confirme). **Masquer le bouton « Offrir un café »** retire le bouton de la barre
de titre, dans cette application et dans toutes les applications WolfGang-PRoxa de ce PC qui ont ce bouton. Pour tous
les autres, le bouton reste toujours affiché.

## La fenêtre

- La fenêtre s’ouvre en grand, la barre des tâches restant visible, ou à l’emplacement choisi dans
  [Fenêtre à l’ouverture](#fenêtre-à-louverture). Sa taille minimale est de 960 × 640 pixels, plus si l’interface est
  agrandie (voir [Apparence](#apparence)).
- La barre de titre se fait glisser pour déplacer la fenêtre ; un double-clic l’agrandit ou la ramène à sa taille.
- Les boutons de droite **réduisent**, **agrandissent** (ou ramènent au **niveau inférieur**) et **ferment** la
  fenêtre. En plein écran, le bouton du milieu en fait sortir.
- `F11` passe en plein écran, et en fait sortir en retrouvant la taille d’avant.
- Fermer la fenêtre la cache : l’application continue en arrière-plan (voir
  [Démarrage et mises à jour](#démarrage-et-mises-à-jour)). La quitter pendant une publication (ou une autre
  opération du Studio) demande d’abord une confirmation : **Continuer** la laisse se terminer, **Fermer quand même**
  l’interrompt, et ce qui n’était pas terminé sera repris à la publication suivante (voir
  [Une opération à la fois](publishing.md#une-opération-à-la-fois)).

## Raccourcis clavier

| Touche                      | Action                                                                  |
| --------------------------- | ----------------------------------------------------------------------- |
| `F1`                        | Ouvrir ou fermer l’aide                                                 |
| `Ctrl` + `,`                | Ouvrir ou fermer les paramètres                                         |
| `Ctrl` + `W`                | Fermer la fenêtre (l’application continue en arrière-plan)              |
| `F11`                       | Passer en plein écran, ou en sortir                                     |
| `Échap`                     | Fermer la fenêtre de dialogue, le panneau de détails ou l’aide          |
| `Ctrl` + `+` / `Ctrl` + `-` | Agrandir ou réduire l’interface (voir [Apparence](#apparence))          |
| `Ctrl` + `0`                | Revenir à la taille normale de l’interface                              |
| `Entrée`                    | Valider le formulaire en cours (dépôt, jeton GitHub, nom d’un modpack…) |
| `Ctrl` + `K`                | Dans l’aide, rechercher dans toutes les pages                           |
| `Alt` + `←`                 | Dans l’aide, revenir à la page précédente                               |
