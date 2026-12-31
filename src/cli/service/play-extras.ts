import type { Campaign } from '../../campaign/campaign';
import type { Sharing } from './play-shares';
import { PlaySheets } from './play-sheets';
import { PlayImages } from './play-images';

export class PlayExtras {
  shares?: Sharing;
  async sheet(operation: string, campaign: Campaign, input: Record<string, unknown>,
    at: { sessionId: string; revision: number }) {
    const memberId = typeof input.memberId === 'string' ? input.memberId : undefined;
    const sheet = PlaySheets.read(campaign, memberId);
    if (operation === 'character_sheet') { return { ...at, ...sheet }; }
    if (!this.shares) { throw new Error('Sharing is not configured on this table'); }
    return { ...at, ...await this.shares.create(at.sessionId,
      PlaySheets.html(sheet, at.revision, await PlaySheets.face(campaign, sheet.character.id))) };
  }
  image(operation: string, campaign: Campaign, input: Record<string, unknown>,
    at: { sessionId: string; revision: number; pending: boolean }) {
    if (at.pending) { throw new Error('Finish the fight before sharing the scene'); }
    if (operation === 'visible_images') { return { ...at, images: PlayImages.list(campaign) }; }
    if (!this.shares) { throw new Error('Sharing is not configured on this table'); }
    if (input.kind !== 'scene' && input.kind !== 'person') { throw new Error('Choose scene or person'); }
    const subjectId = typeof input.subjectId === 'string' ? input.subjectId : undefined;
    return PlayImages.share(campaign, this.shares, at, { kind: input.kind, subjectId });
  }
}
