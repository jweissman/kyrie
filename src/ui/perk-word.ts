import { VoiceWords } from 'kyr-lang';
import { Traits } from '../ports/traits';
import { Persona } from '../ports/persona';
import { TraitPerks } from '../rules/trait-perks';
import { CampaignReading } from '../presentation/campaign-reading';
import { CompanySenses } from '../presentation/company-senses';
import { QualityWords } from '../presentation/quality-words';
import type { CampaignView } from '../campaign-view';

// What a perk open to a member says of itself, before it is taken: the one sentence of what it lets them do (its
// `says`); and, of a perk that comes of a trait of theirs (TraitPerks, OR-11094), the word on their page it comes
// from: "Being crafty, you could take Back Way: you can lead the company quietly past a watcher."
export class PerkWord {
  // What an act's rule says it tells of (GroupingContext.tell): a perk, of whoever would take it; anything else as told
  // otherwise.
  static tell(campaign: CampaignView, otherwise: (id: string) => string | undefined, id: string, member?: string):
    string | undefined {
    return otherwise(id) ?? (member && this.of(campaign, member, id));
  }
  static of(campaign: CampaignView, member: string, perk: string): string | undefined {
    const t = Traits.declared(perk);
    if (t?.category !== 'perk') { return undefined; }
    const word = this.word(campaign, member, perk), says = t.description ?? '';
    if (!word) { return says || undefined; }
    const then = `${says.charAt(0).toLowerCase()}${says.slice(1)}`;
    if (member === CampaignReading.player(campaign)?.you) { return `Being ${word}, you could take ${t.name}: ${then}`; }
    // A companion's is said of the company they go with, as a skill of anyone's is the company's; but one that is
    // theirs alone, of them (TraitPerks.own).
    const actor = campaign.module.entities.find(e => e.id === member)?.name ?? 'your companion';
    const can = TraitPerks.own(t) ? `: ${then.replace(/^you\b/, '{they}')}` : `. With {them} along, ${then}`;
    return VoiceWords.render(`Being ${word}, {actor} could take ${t.name}${can}`,
      { actor, pronoun: CampaignReading.pronoun(campaign, member) ?? 'they' });
  }
  // The word it comes from, as their page says it: a quality's from the score, any other as the world holds it.
  static word(campaign: CampaignView, member: string, perk: string): string | undefined {
    const name = TraitPerks.of(Traits.declared(perk))?.values[0], quality = name && TraitPerks.quality(name);
    if (!name) { return undefined; }
    if (quality) {
      const score = CampaignReading.scores(campaign, member)?.[quality];
      return score === undefined ? undefined : QualityWords.of(quality, score);
    }
    const held = CompanySenses.persona(campaign, member, [name])?.[name];
    return held === undefined ? undefined : Persona.word(name, held);
  }
}
