import type { CampaignView } from '../campaign-view';
import { EntityIndex } from 'kyr-lang';
import { Content } from '../content';

// What a creature is called in its fight and when it is told after it, as the company knew it: one of a band by its
// kind ("the beetle"), a band of one by the band ("the curious ooze"), anyone else by their own name. Never by its
// place in the band nor its number in the fight (the owner's play, 4 December: "weird to call things 'The First
// Beetle'… for most player-facing things we should avoid naming them"): only where the player must tell two of a kind
// apart, choosing whom to strike, is one "Beetle 2" (CombatModel.told, its targets).
export class BandNames {
  static of(campaign: CampaignView): Map<string, string> {
    const party = new Set(campaign.readout.partyIds);
    const actors = (campaign as Partial<CampaignView>).tickState?.definition.actors ?? [];
    // Each creature's band, the first that has it among its members; each band's name, by the entities' index.
    const bands = new Map<string, { id: string; members: string[]; called?: string }>();
    const entities = EntityIndex.of(campaign.module.entities);
    for (const a of actors) { for (const id of a.members) { if (!bands.has(id)) { bands.set(id, a); } } }
    // Each creature by its id, and each band's kind, once (every creature had searched every other: a waited hour's
    // telling had spent a seventh of its time here, Mission 21's validation profile).
    const creatures = new Map(campaign.readout.creatures.map(c => [c.id, c]));
    const kinds = new Map<string, string | undefined>();
    return new Map(campaign.readout.creatures.map(c => {
      const band = !party.has(c.id) && bands.get(c.id);
      const label = band && entities.byId.get(band.id)?.name.split(', ')[0];
      if (!band || !label || !/^(the|a|an) /i.test(label)) { return [c.id, c.name ?? c.id]; }
      if (band.members.length === 1) { return [c.id, label]; }
      // A band all of one kind by the kind: "the great rat", not "one of the rats under the corn-store" (Mission 19's
      // play: the band's whole name on every line of the fight); a band of kinds, each by its own.
      if (!kinds.has(band.id)) { kinds.set(band.id, this.kind(campaign.catalog, creatures, band.members)); }
      // A band of persons by the role it was numbered by ("Footpad 2": the footpad, never the human), else by its kind.
      const person = Content.playableRaces.includes(c.raceId ?? '');
      const numbered = person ? band.called : undefined;
      // Numbered by its people where its role named the whole band ("cask-haulers"): one of them, by the band's name.
      const race = Content.race(campaign.catalog, c.raceId ?? '')?.name.toLowerCase();
      const role = numbered && numbered === race ? this.one(label) ?? numbered : numbered;
      const kind = role ?? kinds.get(band.id) ?? this.kind(campaign.catalog, creatures, [c.id]);
      return [c.id, kind ? `the ${kind}` : `one of ${label.replace(/^(a|an) /i, 'the ')}`];
    }));
  }
  // One of a band by its name: "the three Ebb cask-haulers" → "Ebb cask-hauler"; none where it names no plural.
  private static one(label: string): string | undefined {
    const words = label.replace(/^(the|a|an) /i, '').replace(/^(two|three|four|five|six|seven|eight|nine|ten|\d+) /i, '')
      .replace(/ (of|from|on|in|at|under|by) .*$/, '').split(' '), last = words.at(-1) ?? '';
    const single = /men$/.test(last) ? last.replace(/men$/, 'man') : /ies$/.test(last) ? last.replace(/ies$/, 'y')
      : /(ches|shes|sses|xes)$/.test(last) ? last.slice(0, -2) : /[^s]s$/.test(last) ? last.slice(0, -1) : undefined;
    return single ? [...words.slice(0, -1), single].join(' ') : undefined;
  }
  private static kind(catalog: CampaignView['catalog'], creatures: Map<string, { raceId?: string }>,
    members: string[]): string | undefined {
    const kinds = new Set(members.map(id => creatures.get(id)?.raceId));
    const [race] = kinds;
    // Without the article its author named it with ("an umber wolf": "The an umber wolf hits Tamsin").
    const name = kinds.size === 1 && race ? Content.race(catalog, race)?.name.toLowerCase() : undefined;
    return name?.replace(/^(a|an|the) /, '');
  }
}
