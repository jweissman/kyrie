import { ModuleWriter } from 'kyr-lang';
import { ReadoutReads } from '../campaign/readout-reads';
import { KeptParts } from '../presentation/kept-parts';
import type { CampaignView } from '../campaign-view';
import { CharacterSheets, type Development } from '../presentation/character-sheet';
import { Developments } from '../presentation/developments';
import { Openings } from '../presentation/openings';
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
    & { sheeted: Pick<MemberRow, 'sheet' | 'development' | 'made'> } {
    const { creature, ...rest } = at;
    // With a quality to raise the sheet reads the offers and what the skills open. Otherwise the creature,
    // its catalog, light and the facts of its persona suffice. Keep only that reading (OR-10282).
    const developing = !!creature?.state.advances?.qualities;
    const acts = developing ? grouped.members.get(at.ref ?? '') ?? [] : [];
    const key = JSON.stringify(['sheet', m.id, rest.ref, rest.unlit, KeptParts.token(campaign.catalog)]);
    const read = this.parts.bind(this, campaign, m.id, rest, acts);
    const keep = !developing && CharacterSheets.keeping && KeptParts.keeping;
    const { overlays, sheeted } = keep ? ReadoutReads.memo(campaign, key, read) : read();
    // Of the last thing done, and so never kept with the rest.
    const last = campaign.history.at(-1), done = last && campaign.operator(last.action);
    const made = creature && done && Developments.made(campaign.catalog, creature, at.ref, done);
    return { abilities: AbilityRows.of(m), overlays, sheeted: made ? { ...sheeted, made } : sheeted };
  }
  private static parts(campaign: CampaignView, id: string, at: { ref?: string; unlit: boolean }, acts: Act[]) {
    const record = ReadoutReads.creature(campaign, id);
    const offered = new Set(this.offered(acts));
    return { overlays: record ? this.overlays(campaign, record) : [],
      sheeted: record ? { ...CharacterSheets.of(campaign, record, at),
        ...this.development(campaign, record, { ...at, offered }) } : {} };
  }
  private static readonly taught = new WeakMap<CampaignView['module']['entities'],
    { length: number; ids: ReadonlySet<string> }>();
  // A level's development, with what the world offers of it now.
  private static development(campaign: CampaignView, c: Creature, at: { ref?: string; offered: Set<string> }):
    { development?: Development } {
    const world = campaign.world;
    const named = this.capabilities(campaign.module.entities);
    const asleep = !!at.ref && world.relates('awake') && !world.test(ModuleWriter.call('awake', at.ref));
    const catalog = campaign.catalog;
    // What a skill would open is asked only of a member with a development to make (OR-861): every member's sheet on
    // every page had read it, most with none to make.
    const developing = !!c.state.advances?.qualities && c.state.hp > 0;
    const development = Developments.development(catalog, c, {
      ...at, ...developing ? { opens: Openings.of(campaign) } : {}, named,
      why: asleep ? `Not while ${c.name} sleeps` : 'Not just now' });
    return development ? { development } : {};
  }
  // The module's skills, found once for its entities (again where they grow), not by going through every entity for
  // every member's sheet on every page (OR-863).
  private static capabilities(entities: CampaignView['module']['entities']): ReadonlySet<string> {
    const had = this.taught.get(entities);
    if (had?.length === entities.length) { return had.ids; }
    const ids = new Set(entities.filter(e => e.type === 'capability').map(e => e.id));
    this.taught.set(entities, { length: entities.length, ids });
    return ids;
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
