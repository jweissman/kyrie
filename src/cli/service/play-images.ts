import { constants } from 'node:fs';
import { open, realpath } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import type { Campaign } from '../../campaign/campaign';
import { Likeness } from '../../paintings/likeness';
import { SceneModel } from '../../presentation/scene';
import { Scenery } from '../../ui/scenery';
import { ScreenModel } from '../../ui/screen-model';
import { PlayShares, type Sharing } from './play-shares';

interface Image {
  kind: 'scene' | 'person'; subjectId?: string; title: string; credit?: string; path: string;
}

export class PlayImages {
  private static readonly root = resolve(import.meta.dir, '../../../web/reader/paintings');
  private static visible(campaign: Campaign): Image[] {
    const screen = ScreenModel.build(campaign), scene = SceneModel.build(screen);
    const view = !screen.dark && Scenery.of(screen);
    const place: Image[] = view ? [{ kind: 'scene', title: screen.place.name,
      path: `paintings/large/${view}.webp`, credit: Likeness.credits[view] }] : [];
    const people: Image[] = scene.subjects.flatMap(s => s.portrait && ['person', 'companion', 'creature'].includes(s.kind)
      ? [{ kind: 'person' as const, subjectId: s.id, title: s.name, path: s.portrait.large,
        credit: s.portrait.credit }] : []);
    return [...place, ...people];
  }
  static list(campaign: Campaign) {
    return this.visible(campaign).map(({ path: _path, ...shown }) => shown);
  }
  static async share(campaign: Campaign, shares: Sharing, at: { sessionId: string; revision: number },
    input: { kind: 'scene' | 'person'; subjectId?: string }) {
    if ((input.kind === 'person') !== !!input.subjectId) { throw new Error('Choose a visible person or the scene'); }
    const image = this.visible(campaign).find(i => i.kind === input.kind && i.subjectId === input.subjectId);
    if (!image) { throw new Error('No image in the current player scene'); }
    const bytes = await this.read(image.path);
    const title = PlayShares.escape(image.title), credit = image.credit ? PlayShares.escape(image.credit) : '';
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" '
      + `content="width=device-width,initial-scale=1"><title>${title}</title>`
      + '<style>body{font:16px/1.5 system-ui,sans-serif;max-width:60rem;margin:2rem auto;padding:0 1rem}'
      + 'img{max-width:100%;height:auto}</style></head><body><main>'
      + `<h1>${title}</h1><figure><img alt="${title}" src="data:image/webp;base64,${bytes.toString('base64')}">`
      + `${credit ? `<figcaption>${credit}</figcaption>` : ''}</figure>`
      + `<p>Snapshot at revision ${at.revision}.</p></main></body></html>`;
    return { ...at, kind: image.kind, ...image.subjectId ? { subjectId: image.subjectId } : {},
      ...await shares.create(at.sessionId, html) };
  }
  // A painting as an address that holds it, for a page that may call for nothing.
  static async address(path: string): Promise<string> {
    return `data:image/webp;base64,${(await this.read(path)).toString('base64')}`;
  }
  private static async read(path: string): Promise<Buffer> {
    if (!/^paintings\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.webp$/.test(path)) {
      throw new Error('Unsupported painting path');
    }
    const root = await realpath(this.root), file = await realpath(resolve(root, path.slice('paintings/'.length)));
    if (!file.startsWith(root + sep)) { throw new Error('Painting is outside the asset directory'); }
    const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.size < 1 || info.size > 2_000_000) {
        throw new Error('Painting is not a supported image');
      }
      const bytes = Buffer.alloc(info.size + 1), { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
      if (bytesRead !== info.size) { throw new Error('Painting changed while it was read'); }
      return bytes.subarray(0, bytesRead);
    } finally { await handle.close(); }
  }
}
