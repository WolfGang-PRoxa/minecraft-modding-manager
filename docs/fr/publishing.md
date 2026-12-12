# Publier et supprimer

Publier met les releases GitHub en accord avec le dossier des contenus : nouvelles versions, mises à jour et
suppressions, en une seule opération, validée après en avoir vu le détail.

## Publier sur GitHub

1. Cliquer sur **Publier sur GitHub** (ou **Voir et publier** dans l’encart des changements). Le Studio relit GitHub
   pour partir d’un état tout frais : « Comparaison du dossier avec GitHub… ».
2. L’aperçu liste les changements, regroupés en **Nouvelles versions**, **Mises à jour** et **Suppressions**, avec le
   détail de chacun et la quantité de données à envoyer.
3. Lire les avertissements, puis cliquer sur **Publier N changements**. Le bouton est rouge quand l’opération
   supprime des releases.
4. La fenêtre se ferme et la publication continue en arrière-plan : l’application reste utilisable pendant l’envoi
   (voir [Publication en arrière-plan](#publication-en-arrière-plan)).
5. Une notification annonce la fin : « Publication sur GitHub terminée », avec le nombre de changements appliqués. La
   Bibliothèque est rechargée aussitôt pour montrer le résultat, et les joueurs le verront à leur prochaine
   actualisation.

**Arrêter**, dans l’encart ou le suivi de la publication, l’interrompt proprement : l’étape en cours est annulée sans laisser de release incomplète,
et ce qui a déjà été fait est conservé. Relancer **Publier** pour terminer.

Si le dossier ou GitHub a changé entre l’aperçu et le clic, rien n’est fait : « Le dossier ou GitHub a changé depuis
l’aperçu : vérifie la nouvelle liste puis relance. »

L’aperçu peut afficher ces avertissements :

- des zips ne sont **pas encore rangés** : ils seront ignorés. Fermer l’aperçu et les ranger d’abord ;
- un modpack **en erreur** est ignoré tant que ses erreurs ne sont pas corrigées ;
- un modpack **n’aura plus aucune version** : il disparaîtra de l’application des joueurs ;
- une version contient des **fichiers exclus** dans les réglages du modpack : ils partiraient avec elle. Fermer
  l’aperçu et utiliser **Retirer du zip** sur la ligne de la version (voir
  [Un zip qui contient des fichiers exclus](version-settings.md#un-zip-qui-contient-des-fichiers-exclus)) ;
- une version **n’a pas été testée**, ou ses derniers tests ont échoué (voir
  [Tester un profil](studio.md#tester-un-profil)) ;
- le dossier **ne contient aucun modpack** alors que GitHub en a : publier supprimerait tout. Vérifier que le dossier
  choisi est le bon.

## Ce que contient une release

Pour chaque version, le Studio crée une release GitHub :

| Élément  | Valeur                                                                                                                           |
| -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Tag      | `pack-<id>-v<N>`, par exemple `pack-hardcore-endgame-v3`                                                                         |
| Titre    | `<Nom> v<N>`, par exemple « Hardcore Endgame v3 »                                                                                |
| Texte    | Les notes de la version, suivies de la version de Minecraft, du mod loader et du nombre de mods                                  |
| Fichiers | `<id>-<N>.zip` (le contenu de l’instance), `modpack.json` (sa description) et, s’il y en a une, `cover.png` (ou `.jpg`, `.webp`) |

La release n’est jamais marquée « Latest » sur GitHub : cette place revient à l’installeur de l’application. Le
détail de `modpack.json` est dans [Fichiers et dossiers](files.md#format-dune-release-de-modpack).

Une release n’est jamais visible à moitié : elle est créée en brouillon, ses fichiers sont envoyés, puis elle est
publiée d’un coup. Un fichier remplacé est d’abord envoyé sous un autre nom, puis échangé avec l’ancien. Un envoi
interrompu par le réseau est retenté, jusqu’à trois tentatives. Un brouillon laissé par une publication interrompue
est signalé (« Brouillon abandonné sur GitHub ») et supprimé à la publication suivante.

## Ce qui met à jour une release

Une version déjà publiée est mise à jour quand :

| Changement                                                                                                   | Ce qui est envoyé                        |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| Le contenu du zip a changé                                                                                   | Le zip, puis `modpack.json`              |
| Le zip manque ou est incomplet sur GitHub                                                                    | Le zip, puis `modpack.json`              |
| L’image a changé                                                                                             | L’image, puis `modpack.json`             |
| Le nom ou la description a changé                                                                            | `modpack.json` et le titre de la release |
| Les mods désactivés ou l’option des configurations ont changé ([réglages des versions](version-settings.md)) | `modpack.json`                           |
| Les notes ont changé                                                                                         | Le texte de la release                   |
| Des fichiers en trop sont sur la release                                                                     | Ils sont retirés                         |

Les versions publiées avant que l’application sache reconnaître un modpack à ses mods reçoivent aussi leur
« empreinte des mods » : seul leur `modpack.json` est renvoyé.

> [!WARNING]
> Remplacer le contenu d’un zip déjà publié met bien la release à jour, mais les joueurs qui ont déjà cette version
> **ne sont pas prévenus** : pour eux, rien n’a changé. Pour une mise à jour, mieux vaut déposer un nouveau zip : il
> deviendra une nouvelle version, proposée à tous.

## Supprimer une version ou un modpack

Le dossier fait foi : supprimer un zip dans l’Explorateur, puis publier, supprime sa release. Le Studio permet aussi
de supprimer tout de suite, après une confirmation qui dit exactement ce qui va se passer :

- **la corbeille au bout d’une version** : son zip part à la corbeille de Windows et sa release est retirée de
  GitHub, avec son tag. La fenêtre de confirmation indique quelle version redevient la dernière proposée aux
  joueurs, ou si le modpack disparaît de leur application ;
- **la corbeille de la carte d’un modpack** (« Supprimer le modpack ») : son dossier part à la corbeille (zips,
  image, notes, réglages) et toutes ses releases sont retirées ;
- **Retirer maintenant**, sur un modpack dont le dossier n’existe plus, ou **la corbeille** d’une version
  « Sera retirée » : ses releases sont retirées sans rien toucher sur le PC.

Une fois la suppression confirmée, la fenêtre se ferme et la suppression continue en arrière-plan : l’application
reste utilisable pendant ce temps. Comme une publication, elle est suivie dans l’encart en bas à droite de la
fenêtre (« Suppression », ce qui est supprimé et l’étape en cours), et sa fin est annoncée par une notification ; un
échec reste affiché avec son message jusqu’à ce qu’il soit fermé (voir
[Publication en arrière-plan](#publication-en-arrière-plan)).

Ce sont exactement les suppressions qu’une publication ferait. Elles demandent le rôle de publieur et un compte
GitHub connecté qui peut publier sur le dépôt : GitHub est vérifié avant de toucher au dossier. Si GitHub refuse la
suppression après coup, le dossier est déjà à jour : la release sera retirée à la publication suivante.

À savoir :

- **Les joueurs gardent ce qu’ils ont installé** : une version supprimée disparaît de leur liste, pas de leur
  CurseForge.
- **Un numéro n’est jamais réutilisé** : après la suppression de la v3, la prochaine version sera la v4.
- **Un zip restauré** depuis la corbeille de Windows est republié à la publication suivante, sous son numéro.

> [!CAUTION]
> Une suppression sur GitHub est définitive : la release et son tag disparaissent. Seul le zip, sur le PC, peut être
> récupéré dans la corbeille.

## Publication en arrière-plan

Une fois **Publier** cliqué, que ce soit vers GitHub, CurseForge, Modrinth ou Hangar, la fenêtre se ferme et l’envoi
continue en arrière-plan. Le Studio, la Bibliothèque, l’aide et les paramètres restent utilisables pendant ce temps.

Un encart en bas à droite de la fenêtre, au-dessus des notifications, suit l’envoi dans toutes les vues : sa
destination, ce qui part, l’étape en cours et, pour GitHub, l’avancement du fichier envoyé. Pour une publication sur
GitHub :

- **Détails** (ou **Suivre**, dans l’encart des changements du Studio, ou le bouton **Publication en cours…**) ouvre
  le suivi complet : chaque étape avec sa progression, son débit et son éventuelle erreur. **Masquer** le referme sans
  arrêter la publication ;
- **Arrêter** interrompt la publication proprement, comme depuis le suivi.

La fin de l’envoi est annoncée par une notification. Un échec reste affiché jusqu’à ce qu’il soit fermé, avec son
message d’erreur ; pour GitHub, **Voir le détail** rouvre le suivi pour voir quelle étape a échoué.

Tant qu’un envoi est en cours, le bouton **Publier** des autres fenêtres de publication est grisé (« Un envoi sur …
est en cours : publie une fois qu’il est terminé. »). De même pendant une suppression (« Une suppression est en
cours : … »), et le bouton de confirmation d’une suppression attend la fin d’un envoi : voir
[Une opération à la fois](#une-opération-à-la-fois).

## Une opération à la fois

Le rangement, la publication, une suppression, la création d’un zip et la copie de fichiers ne se font jamais en
même temps : une opération lancée pendant une autre est refusée (« Patiente : la publication est en cours. »). Elles
attendent aussi la fin d’une mise à jour de l’application, qui attend à son tour la leur.

Fermer la fenêtre pendant une publication, ou une autre opération du Studio, demande d’abord une confirmation
(« … est en cours. ») : **Continuer** la laisse se terminer, **Fermer quand même** l’interrompt proprement. Les
étapes terminées restent faites, la suite sera reprise à la publication suivante.

## Bonnes pratiques

- **Une mise à jour = un nouveau zip.** Ne jamais remplacer le contenu d’une version publiée.
- **Vérifier le contenu** avec le bouton **Contenu** avant de publier : pas de monde, de journaux ni de fichier
  personnel par erreur.
- **Tester la version** (**Tout tester**, dans le détail de son profil) avant de la publier.
- **Écrire les notes** avant de publier : c’est ce que les joueurs lisent en premier.
- **Essayer comme un joueur** : après la publication, installer la nouvelle version depuis la Bibliothèque.
- **Garder le dépôt public**, sinon les joueurs ne voient plus rien.

## Publier sur CurseForge

Un modpack peut être publié sur GitHub, sur CurseForge, ou les deux. Il faut d’abord créer son projet une fois sur le
site de CurseForge, et enregistrer le jeton d’auteur ([Compte CurseForge](settings.md#compte-curseforge)).

Sur la carte du modpack, la ligne **Publié sur…** dit où il est publié. **Publier aussi sur CurseForge** demande
l’adresse de la page du projet (ou son numéro) et le lie au modpack. Pour un projet qui a déjà des versions, la
numérotation continue après la plus haute (après `Mon Pack_V27.zip`, la prochaine version est la v28), et les fichiers
joints à l’export sont repris de sa dernière version.

Une fois le modpack lié, la ligne dit combien de versions sont sur le projet et laquelle est la dernière (« 28
versions, dernière : V27 »). Un clic dessus ouvre **Versions sur CurseForge** : toutes les versions du projet, de la
plus récente à la plus ancienne, qu’elles viennent de l’application ou du site. Chacune avec son numéro (le `_V<N>`
de son nom affiché ; `—` pour un nom sans numéro entier, comme `_V1.05`), sa date, son type, ses versions de
Minecraft, son état de modération et un lien vers sa page. Les packs serveur n’y figurent pas.

**Réglages**, sur cette ligne, règle :

- **Fichiers joints à l’export** : un chemin par ligne, depuis la racine du profil (jokers `*` et `?`), comme dans la
  fenêtre d’export de CurseForge (packs de textures, réglages des shaders…). Les mods n’y vont jamais : CurseForge les
  installe lui-même ;
- **Publier aussi sur GitHub** : désactivé, le modpack n’est publié que sur CurseForge. Les joueurs de l’application ne
  voient plus ses nouvelles versions, et ses releases GitHub ne sont plus jamais touchées ;
- **Retirer le lien** avec le projet.

Sur la ligne de la dernière version, si son numéro dépasse le plus haut du projet, **Publier sur CurseForge** montre
le nom affiché (`<nom>_V<N>.zip`), les fichiers joints, les notes de version et le bilan de ses tests, et demande le
type (version stable, bêta, alpha). La version est exportée au format de CurseForge (la liste des mods et des
fichiers, sans les mods eux-mêmes), puis envoyée en arrière-plan. Elle passe ensuite en modération : la ligne affiche **En
modération**, puis **Publiée sur CurseForge** une fois acceptée (ou **Refusée par CurseForge**). La pastille apparaît
aussi sur une version dont le numéro est déjà sur CurseForge, mise en ligne depuis le site : ce numéro ne s’y publie
plus. Une version envoyée ne se retire que depuis le site.

> [!NOTE]
> Un mod qui ne vient pas de CurseForge (posé à la main dans `mods`) bloque l’envoi : la modération de CurseForge le
> refuserait. Il faut l’installer depuis CurseForge, ou le retirer du profil. Le pack serveur se joint encore à la
> main sur le site.
