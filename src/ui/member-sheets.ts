import type { Campaign } from '../campaign/campaign';
import { CharacterSheets } from '../presentation/character-sheet';
import type { PlayerSnapshot } from '../presentation/player-view';
import type { Grouped } from '../presentation/grouping-types';
import type { Act, MemberRow } from '../presentation/screen-types';
import { Overlays } from '../overlays';
import { AbilityRows } from './ability-rows';
import type { Creature } from '../creature';

// A member's sheet, beside what they can be told to do: their abilities, the overlays they carry and their sheet
// (CharacterSheets). The whole screen lays it on each member (ScreenModel.party); a screen of its rows alone leaves it
// out, each part a field that throws when read (ScreenBeside.sheeted, OR-9570).
export class MemberSheets {
  // creature: the member as the readout has them (ScreenModel.party reads it for their likeness).
  static of(m: PlayerSnapshot['party'][number], campaign: Campaign, grouped: Grouped,
    at: { unlit: boolean; ref?: string; creature?: Creature }): Pick<MemberRow, 'abilities' | 'overlays'>
    & { sheeted: Pick<MemberRow, 'sheet' | 'development'> } {
    const { creature, ...rest } = at, offered = new Set(this.offered(grouped.members.get(at.ref ?? '') ?? []));
    return { abilities: AbilityRows.of(m), overlays: creature ? this.overlays(campaign, creature) : [],
      sheeted: CharacterSheets.of(campaign, m.id, { ...rest, offered }) };
  }
  private static offered(acts: Act[]): string[] {
    return acts.flatMap(a => [...a.command ? [a.command] : [], ...this.offered(a.children ?? [])]);
  }
  private static overlays(campaign: Campaign, c: Creature) {
    const all = Overlays.contributions(c);
    return Overlays.of(c).map(([oid, o]) => ({ id: oid, name: o.name, role: o.role,
      grants: all.filter(x => x.source === oid).map(x => x.kind === 'skill' ? `${this.named(campaign, x.value)} (skill)`
        : x.kind === 'gear' ? campaign.catalog.get(x.value).name : x.kind === 'gold' ? `+${x.value} coin` : x.value) }));
  }
  private static named(campaign: Campaign, id: string): string {
    return campaign.module.entities.find(e => e.id === id)?.name ?? id;
  }
}
