import type { Campaign } from '../../campaign/campaign';
import type { Sharing } from './play-shares';
import { PlaySheets } from './play-sheets';
import { PlayImages } from './play-images';
import { PlayMaps, type MapNote } from './play-maps';

export class PlayExtras {
  shares?: Sharing;
  // A room closes whether or not its links could be taken back: the sweep has them when their week is up.
  async closed(sessionId: string): Promise<void> {
    try { await this.shares?.revoke(sessionId); } catch { /* the store cannot be reached */ }
  }
  // What is read of a sheet, a picture or a map, and what is handed over of it.
  answer(operation: string, campaign: Campaign, input: Record<string, unknown>,
    at: { sessionId: string; revision: number; pending: boolean }): unknown {
    if (operation.endsWith('_map')) { return this.map(operation, campaign, input, at); }
    if (operation.endsWith('_sheet')) { return this.sheet(operation, campaign, input, at); }
    return this.image(operation, campaign, input, at);
  }
  private async sheet(operation: string, campaign: Campaign, input: Record<string, unknown>,
    at: { sessionId: string; revision: number }) {
    const memberId = typeof input.memberId === 'string' ? input.memberId : undefined;
    const sheet = PlaySheets.read(campaign, memberId);
    if (operation === 'character_sheet') { return { ...at, ...sheet }; }
    if (!this.shares) { throw new Error('Sharing is not configured on this table'); }
    return { ...at, ...await this.shares.create(at.sessionId,
      PlaySheets.html(sheet, at.revision, await PlaySheets.face(campaign, sheet.character.id))) };
  }
  // The map as the company has it: what is on it, and, asked to be handed over, a link to it with the notes written.
  private async map(operation: string, campaign: Campaign, input: Record<string, unknown>,
    at: { sessionId: string; revision: number; pending: boolean }) {
    const drawn = PlayMaps.of(campaign), places = PlayMaps.places(drawn);
    if (operation === 'known_map') { return { ...at, here: PlayMaps.here(drawn), places }; }
    if (!this.shares) { throw new Error('Sharing is not configured on this table'); }
    const html = await PlayMaps.html(drawn, input.notes as MapNote[] | undefined ?? []);
    return { ...at, places, ...await this.shares.create(at.sessionId, html) };
  }
  private image(operation: string, campaign: Campaign, input: Record<string, unknown>,
    at: { sessionId: string; revision: number; pending: boolean }) {
    if (at.pending) { throw new Error('Finish the fight before sharing the scene'); }
    if (operation === 'visible_images') { return { ...at, images: PlayImages.list(campaign) }; }
    if (!this.shares) { throw new Error('Sharing is not configured on this table'); }
    if (input.kind !== 'scene' && input.kind !== 'person') { throw new Error('Choose scene or person'); }
    const subjectId = typeof input.subjectId === 'string' ? input.subjectId : undefined;
    return PlayImages.share(campaign, this.shares, at, { kind: input.kind, subjectId });
  }
}
