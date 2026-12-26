import type { CampaignSave } from '../../campaign/campaign-types';
import { RoomCountry, type RoomSave } from './room-country';

// A room's life to be written: told apart from the country (on), which is a new one, its text to be written first,
// where something was installed since the last.
export interface RoomPart { save: RoomSave; on: RoomCountry; text?: string }

// What one room's life is told apart from: the country it was opened in, which other rooms may share, and that country
// as it has grown for this room, where anything was installed in it there (OR-12121).
export class RoomGround {
  constructor(readonly country: RoomCountry, private grown?: RoomCountry) {}
  whole(save: RoomSave): CampaignSave { return (this.grown ?? this.country).whole(save); }
  apart(save: CampaignSave): RoomPart {
    const known = [this.grown, this.country].find(c => c?.installs(save));
    if (known) { return { save: known.apart(save), on: known }; }
    const { country: on, text } = RoomCountry.of(save, this.country);
    return { save: on.apart(save), on, text };
  }
  // The digest of the grown country a part is told apart from, and none for the country itself.
  names({ on }: RoomPart): string | undefined { return on === this.country ? undefined : on.digest; }
  // The room's file has been written with this part, whether that moved it on to another country.
  moved(part: RoomPart): boolean {
    const now = part.on === this.country ? undefined : part.on, moved = now !== this.grown;
    this.grown = now;
    return moved;
  }
}
