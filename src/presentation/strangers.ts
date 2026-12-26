import { CharacterFacts } from '../rules/character-facts';
import { CompanyRecall } from './company-recall';
import { Knowing } from './knowing';
import { PlayerRevision } from './player-revision';
import { PlayerView } from './player-view';
import { Presence } from './presence';
import { Stakes } from './stakes';

// Someone close by in the dark whom the company does not know by name: heard, and no more, till a light shows them or
// they are spoken to ("In the dark you can hear Beatrix close by" had named a woman nobody had met, seen or told of:
// careful-reader-v3-11, P90). Known: spoken with, seen by some light, the company's own family, named by an aim it
// holds or by something it knows. Whoever goes by what they are ("the miller", "the rats") is told by it.
// Read of the player's revision of the game (PlayerRevision), which whoever asks holds the campaign of.
type Of = Pick<PlayerRevision, 'campaign'>;
export class Strangers {
  static readonly word = 'someone';
  private static readonly none: ReadonlySet<string> = new Set();
  static of({ campaign }: Of): ReadonlySet<string> {
    return PlayerRevision.of(campaign).reading('strangers', () => {
      const view = PlayerView.observe(campaign);
      if (!view.observations.some(o => o.id === Presence.darkness.id)) { return this.none; }
      const recall = CompanyRecall.of(campaign), stake = Stakes.of(campaign), knowing = Knowing.of(campaign);
      return new Set(view.present.filter(p => !p.state && p.members?.length === 1 && this.person(p.members[0]!.raceId)
        && this.own(p.name) && !recall.talkedTo(p.id) && !recall.sighted(p.id) && !stake.has(p.id)
        && !knowing.acquainted(p.id) && !view.knowledge.some(k => k.text.includes(this.short(p.name)))).map(p => p.id));
    });
  }
  // What they are called in the dark: by what they are, or by name where the company knows it.
  static called(at: Of, p: { id: string; name: string }): string {
    return this.of(at).has(p.id) ? this.word : this.short(p.name);
  }
  // Whoever is heard close by, all in one; whoever is not known, a breath and nobody's name.
  static heard(people: readonly { name: string; companion?: boolean; state?: string }[]): string[] {
    const near = people.filter(p => !p.companion && !p.state).map(p => this.short(p.name));
    const known = near.filter(n => n !== this.word), strange = near.length - known.length;
    const all = [...known, ...strange ? [`${strange > 1 ? 'people' : this.word} breathing`] : []];
    return all.length > 1 ? [`${all.slice(0, -1).join(', ')} and ${all.at(-1)}`] : all;
  }
  private static person(race: string): boolean { return !!CharacterFacts.given.ancestries()[race]; }
  private static short(name: string): string { return name.split(', ')[0]!; }
  // Whether a name is someone's own, and not what they are.
  private static own(name: string): boolean { return /^\p{Lu}/u.test(name) && !/^(The|An?|Some) /.test(name); }
}
