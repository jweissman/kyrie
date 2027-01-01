import { CampaignReading } from './campaign-reading';
import { CharacterFacts } from '../rules/character-facts';
import { CompanyRecall } from './company-recall';
import { Knowing } from './knowing';
import { PlayerRevision } from './player-revision';
import { PlayerView } from './player-view';
import { Presence } from './presence';
import { Stakes } from './stakes';
import { Words } from './words';

// Someone close by in the dark whom the company does not know by name: heard, and no more, till a light shows them or
// they are spoken to ("In the dark you can hear Beatrix close by" had named a woman nobody had met, seen or told of:
// careful-reader-v3-11, P90). Known: spoken with, seen by some light, the company's own family, named by an aim it
// holds, by something it knows or by what is told of the place ("says Wenna, through the bars", in the pit); and
// whoever warns it off, who has stood up and said so. Beasts and the like are told by what they are, as they sound
// ("the rats"), and so is whatever is called "it" (a book that talks).
// Read of the player's revision of the game (PlayerRevision), which whoever asks holds the campaign of.
type Of = Pick<PlayerRevision, 'campaign'>;
export class Strangers {
  static readonly word = 'someone';
  // Told apart where there are more than one ("Talk to someone", "Talk to someone else").
  private static readonly words = new Set([this.word, 'someone else', 'another']);
  static nameless(who: string | undefined): boolean { return !!who && this.words.has(who); }
  // Each of them by the word they are called by.
  static of({ campaign }: Of): ReadonlyMap<string, string> {
    return PlayerRevision.of(campaign).reading('strangers', () => {
      const view = PlayerView.observe(campaign);
      if (!this.dark(view)) { return new Map<string, string>(); }
      const strange = view.present.filter(p => !p.state && p.members?.length === 1 && this.person(p.members[0]!.raceId)
        && CampaignReading.pronoun(campaign, p.id) !== 'it' && this.unmet({ campaign }, p));
      const words = [...this.words];
      return new Map(strange.map((p, i) => [p.id, words[i] ?? words.at(-1)!]));
    });
  }
  private static dark(view: { observations: readonly { id: string }[] }): boolean {
    return view.observations.some(o => o.id === Presence.darkness.id);
  }
  // Whether the company knows no name for them, wherever they are: they have been heard at most, and do not stand
  // before it in the light.
  static unmet({ campaign }: Of, p: { id: string; name: string }): boolean {
    const view = PlayerView.observe(campaign), recall = CompanyRecall.of(campaign), knowing = Knowing.of(campaign);
    if (!this.dark(view) && view.present.some(x => x.id === p.id)) { return false; }
    return !recall.talkedTo(p.id) && !recall.sighted(p.id) && !Stakes.of(campaign).has(p.id)
      && !knowing.acquainted(p.id) && !Knowing.warns(campaign, p.id)
      && !this.told([...view.knowledge, ...view.observations], p.name);
  }
  // What they are called in the dark: by what they are, or by name where the company knows it.
  static called(at: Of, p: { id: string; name: string }): string {
    return this.of(at).get(p.id) ?? this.short(p.name);
  }
  // Whoever is heard close by, all in one; whoever is not known, a breath and nobody's name.
  static heard(people: readonly { name: string; companion?: boolean; state?: string }[]): string[] {
    const near = people.filter(p => !p.companion && !p.state).map(p => this.short(p.name));
    const known = near.filter(n => !this.words.has(n)), strange = near.length - known.length;
    const all = [...known, ...strange ? [`${strange > 1 ? 'people' : this.word} breathing`] : []];
    return all.length > 1 ? [`${all.slice(0, -1).join(', ')} and ${all.at(-1)}`] : all;
  }
  // Who and what is about, as the page's budget is given it: in the dark one line, of whoever is heard
  // (Narrator.presence), told whatever the room where somebody not known is among them (SceneBudget.always, OR-14228).
  static close(lines: readonly string[],
    of: { dark?: unknown; people: readonly { name: string; companion?: boolean }[] }) {
    const strange = !!of.dark && of.people.some(p => !p.companion && this.nameless(p.name));
    return lines.map(text => strange ? { text, heard: true as const } : { text });
  }
  private static person(race: string): boolean { return !!CharacterFacts.given.ancestries()[race]; }
  private static short(name: string): string { return name.split(', ')[0]!; }
  // The first thing the company knows that names someone, by the first word of what they are called, the article aside
  // ("the" of "the miller" had found him in every fact told).
  static told<K extends { text: string }>(knowledge: readonly K[], name: string): K | undefined {
    const first = Words.bare(name).split(/[ ,]/)[0]!.replace(/[^\p{L}'’-]/gu, '');
    const named = new RegExp(`(^|[^\\p{L}])${first}([^\\p{L}]|$)`, 'u');
    return first.length > 2 ? knowledge.find(x => named.test(x.text)) : undefined;
  }
}
