import type { CampaignView } from '../campaign-view';
import { EntityIndex, ObservationText } from 'kyr-lang';
import { Words } from '../presentation/words';
import { Content } from '../content';
import { BandNoun } from '../rules/band-noun';

// What a creature is called in its fight and when it is told after it, as the company knew it: one of a band by its
// kind ("the beetle"), a band of one by the band ("the curious ooze"), anyone else by their own name. Never by its
// place in the band nor its number in the fight (the owner's play, 4 December: "weird to call things 'The First
// Beetle'… for most player-facing things we should avoid naming them"): only where the player must tell two of a kind
// apart, on a card, as a target, as whom a foe means to guard or strike, and in the round's order, is one "Beetle 2"
// (CombatModel.told; the presser of 24 December, P100: "Which beetle?").
export class BandNames {
  // whole: one named by the place it is met in called by all of its name, for words read somewhere else (Obituary).
  static of(campaign: CampaignView, whole = false): Map<string, string> {
    const party = new Set(campaign.readout.partyIds);
    const actors = (campaign as Partial<CampaignView>).live ?? [];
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
      if (!band || !label || !(BandNoun.counted(label) ? band.called : /^(the|a|an) /i.test(label))) {
        return [c.id, c.name ?? c.id];
      }
      if (band.members.length === 1) { return [c.id, whole ? label : this.there(campaign, label)]; }
      // A band all of one kind by the kind: "the great rat", not "one of the rats under the corn-store" (Mission 19's
      // play: the band's whole name on every line of the fight); a band of kinds, each by its own.
      if (!kinds.has(band.id)) { kinds.set(band.id, this.kind(campaign.catalog, creatures, band.members)); }
      // A band of persons by the role it was numbered by ("Footpad 2": the footpad, never the human), else by its kind.
      // One no word tells ("the gate-watch") is one of them.
      const person = Content.playableRaces.includes(c.raceId ?? '');
      const kind = person ? band.called ?? BandNoun.one(label)
        : kinds.get(band.id) ?? this.kind(campaign.catalog, creatures, [c.id]);
      return [c.id, kind ? `the ${kind}` : `one of ${label.replace(/^(a|an) /i, 'the ')}`];
    }));
  }
  // One named by the place the company stands in, without it: the page is headed "the bone-house", and "the dead cat of
  // the bone-house" had stood in each of six lines of its fight, and broken the row that aims at it (OR-13462).
  static there({ world, playerActor }: Pick<CampaignView, 'world' | 'playerActor'>, name: string): string {
    const here = playerActor && world.one('at', playerActor);
    return here ? name.replace(` of ${Words.definite(ObservationText.label(world, here))}`, '') : name;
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
