import { ReadoutReads } from '../campaign/readout-reads';
import { KeptParts } from '../presentation/kept-parts';
import type { CampaignView } from '../campaign-view';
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
  static of(m: PlayerSnapshot['party'][number], campaign: CampaignView, grouped: Grouped,
    at: { unlit: boolean; ref?: string; creature?: Creature }): Pick<MemberRow, 'abilities' | 'overlays'>
    & { sheeted: Pick<MemberRow, 'sheet' | 'development'> } {
    const { creature, ...rest } = at;
    // With a quality to raise the sheet reads the offers and what the skills open. Otherwise the creature,
    // its catalog, light and the facts of its persona suffice. Keep only that reading (OR-10282).
    const developing = !!creature?.state.advances?.qualities;
    const acts = developing ? grouped.members.get(at.ref ?? '') ?? [] : [];
    const key = JSON.stringify(['sheet', m.id, rest.ref, rest.unlit, KeptParts.token(campaign.catalog)]);
    const read = this.parts.bind(this, campaign, m.id, rest, acts);
    const keep = !developing && CharacterSheets.keeping && KeptParts.keeping;
    return { abilities: AbilityRows.of(m), ...keep ? ReadoutReads.memo(campaign, key, read) : read() };
  }
  private static parts(campaign: CampaignView, id: string, at: { ref?: string; unlit: boolean }, acts: Act[]) {
    const record = ReadoutReads.creature(campaign, id);
    const offered = new Set(this.offered(acts));
    return { overlays: record ? this.overlays(campaign, record) : [],
      sheeted: record ? CharacterSheets.of(campaign, record, { ...at, offered }) : {} };
  }
  private static offered(acts: Act[]): string[] {
    return acts.flatMap(a => [...a.command ? [a.command] : [], ...this.offered(a.children ?? [])]);
  }
  private static overlays(campaign: CampaignView, c: Creature) {
    const all = Overlays.contributions(c);
    return Overlays.of(c).map(([oid, o]) => ({ id: oid, name: o.name, role: o.role,
      grants: all.filter(x => x.source === oid).map(x => x.kind === 'skill' ? `${this.named(campaign, x.value)} (skill)`
        : x.kind === 'gear' ? campaign.catalog.get(x.value).name : x.kind === 'gold' ? `+${x.value} coin` : x.value) }));
  }
  private static named(campaign: CampaignView, id: string): string {
    return campaign.module.entities.find(e => e.id === id)?.name ?? id;
  }
}
