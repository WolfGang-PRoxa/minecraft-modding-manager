// Mise en ligne sur CurseForge avec le jeton d'auteur du publieur (API de minecraft.curseforge.com) : un fichier de
// modpack sur un projet existant (sa modération se suit par l'API de lecture : projectVersions).
import { openAsBlob } from 'node:fs';
import { basename } from 'node:path';
import { curseForgeApis, curseForgeSecret } from './curseforgeAuth';
import { StudioError } from './studio/analyze';
import { t } from '../shared/i18n';

interface GameVersion {
  id: number;
  gameVersionTypeID: number;
  name: string;
}

/** États d'un fichier sur CurseForge (FileStatus de l'API), tels qu'on les dit au publieur. */
export const FILE_STATUS_LABELS: Record<number, string> = {
  get 1() {
    return t('cf.status.processing');
  },
  get 2() {
    return t('engine.changesRequested');
  },
  get 3() {
    return t('cf.status.underReview');
  },
  get 4() {
    return t('engine.approved');
  },
  get 5() {
    return t('engine.rejected');
  },
  get 6() {
    return t('engine.rejectedMalwareDetected');
  },
  get 7() {
    return t('engine.deleted');
  },
  get 8() {
    return t('engine.archived');
  },
  get 9() {
    return t('engine.testing');
  },
  get 10() {
    return t('engine.released');
  },
  get 11() {
    return t('engine.readyReview');
  },
  get 12() {
    return t('engine.deprecated');
  },
  get 13() {
    return t('cf.status.processing');
  },
  get 14() {
    return t('engine.awaitingPublishing');
  },
  get 15() {
    return t('engine.publishingFailed');
  },
  get 16() {
    return t('cf.status.processing');
  },
  get 17() {
    return t('cf.status.processing');
  },
  get 18() {
    return t('cf.status.underReview');
  },
  get 19() {
    return t('engine.antivirusScanProgress');
  },
  get 20() {
    return t('cf.status.processing');
  },
  get 21() {
    return t('engine.scheduledPublishing');
  },
  get 22() {
    return t('cf.status.processing');
  },
  get 23() {
    return t('cf.status.processing');
  },
};

/** Visible des joueurs (approuvé ou publié). */
export const isLiveStatus = (status: number) => status === 4 || status === 10;

export class CurseForgeUploader {
  private versions: Promise<{ versions: GameVersion[]; minecraftTypes: Set<number> }> | null = null;

  constructor(private readonly token: string) {}

  static async create(options: { dotenvDir?: string } = {}): Promise<CurseForgeUploader> {
    const token = await curseForgeSecret('uploadToken', options);
    if (!token) throw new StudioError(t('engine.noCurseforgeAuthorToken'));
    return new CurseForgeUploader(token.value);
  }

  private async get<T>(path: string): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${curseForgeApis().upload}/${path}`, {
        headers: { 'X-Api-Token': this.token },
        signal: AbortSignal.timeout(60_000),
      });
    } catch {
      throw new StudioError(t('engine.curseforgeUnreachable'));
    }
    if (res.status === 401 || res.status === 403) throw new StudioError(t('engine.curseforgeRefusesAuthorToken'));
    if (!res.ok) throw new StudioError(t('engine.curseforgeAnswered', { status: res.status, path }));
    return (await res.json()) as T;
  }

  /**
   * Identifiants de la version de Minecraft et du chargeur pour la mise en ligne. Une version de Minecraft existe en
   * plusieurs exemplaires (Minecraft, Bukkit, addons…) : on prend celle dont le type est un « minecraft-… ».
   */
  async gameVersionIds(
    minecraftVersion: string | string[],
    loader: string | string[] | null,
    environments: Array<'Client' | 'Server'> = [],
  ): Promise<number[]> {
    this.versions ??= Promise.all([
      this.get<GameVersion[]>('game/versions'),
      this.get<Array<{ id: number; slug: string }>>('game/version-types'),
    ]).then(([versions, types]) => ({
      versions,
      minecraftTypes: new Set(types.filter((t) => t.slug.startsWith('minecraft-')).map((t) => t.id)),
    }));
    const { versions, minecraftTypes } = await this.versions;
    const ids: number[] = [];
    for (const name of Array.isArray(minecraftVersion) ? minecraftVersion : [minecraftVersion]) {
      const game = versions.find((v) => v.name === name && minecraftTypes.has(v.gameVersionTypeID));
      if (!game) throw new StudioError(t('engine.curseforgeDoesnTKnow', { name }));
      ids.push(game.id);
    }
    for (const value of Array.isArray(loader) ? loader : [loader]) {
      const loaderName = { forge: 'Forge', neoforge: 'NeoForge', fabric: 'Fabric', quilt: 'Quilt' }[
        /^(neoforge|forge|fabric|quilt)/i.exec(value ?? '')?.[1].toLowerCase() ?? ''
      ];
      const loaderVersion = loaderName ? versions.find((v) => v.name === loaderName) : undefined;
      if (loaderVersion && !ids.includes(loaderVersion.id)) ids.push(loaderVersion.id);
    }
    // Côté où un mod fonctionne : « Client », « Server », comme sur les fichiers mis en ligne depuis le site.
    for (const name of environments) {
      const environment = versions.find((v) => v.name === name);
      if (environment) ids.push(environment.id);
    }
    return ids;
  }

  /** Met un fichier en ligne sur un projet ; renvoie l'identifiant du fichier créé (il passe ensuite en modération). */
  async upload(
    projectId: number,
    file: string,
    metadata: {
      displayName: string;
      changelog: string;
      releaseType: 'release' | 'beta' | 'alpha';
      gameVersions: number[];
      /** Dépendances : projets CurseForge par slug. */
      relations?: {
        projects: Array<{
          slug: string;
          type: 'requiredDependency' | 'optionalDependency' | 'embeddedLibrary' | 'incompatible' | 'tool';
        }>;
      };
    },
  ): Promise<number> {
    const form = new FormData();
    form.set('metadata', JSON.stringify({ ...metadata, changelogType: 'markdown' }));
    form.set('file', await openAsBlob(file), basename(file));
    let res: Response;
    try {
      res = await fetch(`${curseForgeApis().upload}/projects/${projectId}/upload-file`, {
        method: 'POST',
        headers: { 'X-Api-Token': this.token },
        body: form,
        signal: AbortSignal.timeout(600_000),
      });
    } catch {
      throw new StudioError(t('engine.sendingCurseforgeInterruptedCheck'));
    }
    const text = await res.text();
    if (!res.ok) {
      let detail = text.slice(0, 300);
      try {
        detail = (JSON.parse(text) as { errorMessage?: string }).errorMessage ?? detail;
      } catch {
        // réponse non JSON
      }
      if (res.status === 403 || res.status === 401)
        throw new StudioError(t('engine.curseforgeRefusesUploadToken', { detail }));
      if (res.status === 404) throw new StudioError(t('engine.curseforgeProjectCanT2', { projectId }));
      throw new StudioError(t('engine.curseforgeRefusedFile', { status: res.status, detail }));
    }
    const id = Number((JSON.parse(text) as { id?: unknown }).id);
    if (!Number.isInteger(id)) throw new StudioError(t('engine.curseforgeDidnTReturn'));
    return id;
  }
}
