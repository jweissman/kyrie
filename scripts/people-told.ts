#!/usr/bin/env bun
// How alike people are told (OR-11310, DR-415; the owner, 25 December: "how repetitious the character descriptions
// are"). Everybody with a persona in the worlds named is told as their page tells them, and every two people of one
// world are laid side by side:
// - words: the share of the words of either that both use, names and pronouns aside;
// - sentences: the share of one's sentences built as one of the other's is: the small words in their places, the
//   rest left out, a list of any length one thing, "and", "but" and "though" one join;
// - said most: the graded words that the most people are told by, with the share of people told so;
// - middle: how many of a person's graded words are at the middle of their scale (3 or 4 of six), next to an end, at
//   an end.
//   bun scripts/people-told.ts [s0 s1 …] [--told]    --told: each telling as well
import '../src/boot/preload';
import { PlayTool } from '../src/cli/play-tool';
import { CampaignReading } from '../src/presentation/campaign-reading';
import { CharacterSheets } from '../src/presentation/character-sheet';
import { PersonaStory } from '../src/presentation/persona-story';
import { Persona } from '../src/ports/persona';
import { Sentences } from '../src/presentation/sentences';

export interface Person { name: string; told: string }
export interface Alike { people: number; pairs: number; words: number; sentences: number }
type Held = Record<string, number>;
export class PeopleTold {
  static readonly worlds = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'];
  // The words that build a sentence, which its shape keeps; any other is a gap.
  private static readonly small = new Set(('a an the or of in on at to with for from by is are was were be has have can '
    + 'cannot will would not no than that who as also once before after any every most own appears they them their '
    + 'theirs').split(' '));
  private static readonly pronouns: Record<string, string> = { he: 'they', she: 'they', him: 'them', her: 'their',
    his: 'their', hers: 'theirs' };
  static words({ name, told }: Person): string[] {
    return told.replaceAll(name, ' ').toLowerCase().match(/[a-z'’-]+/g)?.map(w => this.pronouns[w] ?? w) ?? [];
  }
  // A sentence with everything but its small words left out: "_ appears _ & they are _; their _ is _".
  static shape({ name, told }: Person): string[] {
    return Sentences.split(told).map(s => s.replaceAll(name, '_').toLowerCase().replace(/[a-z'’-]+/g, w => {
      const plain = this.pronouns[w] ?? w;
      return /^(and|but|though)$/.test(plain) ? '&' : this.small.has(plain) ? plain : '_';
    }).replace(/_(?:(?:,|,? &)? _)+/g, '_'));
  }
  static alike(people: readonly Person[]): Alike {
    const all = people.map(p => ({ words: new Set(this.words(p)), shapes: this.shape(p) }));
    let pairs = 0, words = 0, sentences = 0;
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) {
        const both = [...a.words].filter(w => b.words.has(w)).length;
        pairs++;
        words += both / (a.words.size + b.words.size - both);
        sentences += a.shapes.filter(s => b.shapes.includes(s)).length / a.shapes.length;
      }
    });
    return { people: people.length, pairs, words: words / Math.max(1, pairs),
      sentences: sentences / Math.max(1, pairs) };
  }
  // Everybody of a world just begun who has a persona, told as their page tells them.
  static async world(seed: string): Promise<{ told: Person[]; held: Held[] }> {
    const { journey } = await PlayTool.start(PlayTool.parse(['--world', seed, '--as', 'human/warrior/Oswin']));
    const c = journey.session.campaign, people = c.readout.creatures.filter(x => x.persona);
    return { held: people.map(x => Persona.unpack(x.persona!)), told: people.map(x => {
      const ref = c.module.entities.find(e => e.creatureId === x.id)?.id;
      return { name: x.name, told: CharacterSheets.told(c.catalog, x, Persona.unpack(x.persona!),
        { pronouns: ref ? CampaignReading.pronoun(c, ref) : undefined }).told };
    }) };
  }
  // The graded words that the most people are told by.
  static most(people: readonly Person[]): string {
    const by = new Map<string, number>(), graded = new Set(Object.values(Persona.of.words).flat());
    for (const p of people) {
      for (const w of new Set(this.words(p))) { if (graded.has(w)) { by.set(w, (by.get(w) ?? 0) + 1); } }
    }
    return [...by].sort((a, b) => b[1] - a[1]).slice(0, 12)
      .map(([w, n]) => `${w} ${Math.round(100 * n / people.length)}%`).join(', ') || 'none';
  }
  // How many of a person's words stand at these values, on the mean.
  static at(held: readonly Held[], ...values: number[]): string {
    const all = held.flatMap(h => PersonaStory.said.map(a => h[a]!));
    return (all.filter(v => values.includes(v)).length / held.length).toFixed(1);
  }
  static mean(rows: readonly Alike[], of: 'words' | 'sentences'): string {
    return (rows.reduce((n, r) => n + r[of] * r.pairs, 0) / rows.reduce((n, r) => n + r.pairs, 0)).toFixed(3);
  }
  static async run(args: string[]) {
    const named = args.filter(a => !a.startsWith('--'));
    const rows: Alike[] = [], held: Held[] = [], everybody: Person[] = [];
    for (const seed of named.length ? named : this.worlds) {
      const world = await this.world(seed), a = this.alike(world.told);
      rows.push(a); held.push(...world.held); everybody.push(...world.told);
      console.log(`${seed}: ${a.people} people; words shared ${this.mean([a], 'words')}, sentences built alike ${
        this.mean([a], 'sentences')}`);
      if (args.includes('--told')) { world.told.forEach(p => { console.log(`  ${p.told}`); }); }
    }
    console.log(`all: ${everybody.length} people; words shared ${this.mean(rows, 'words')}, sentences built alike ${
      this.mean(rows, 'sentences')}`);
    console.log(`graded words said most: ${this.most(everybody)}`);
    console.log(`of ${PersonaStory.said.length} graded words, a person has ${this.at(held, 3, 4)} at the middle, ${
      this.at(held, 2, 5)} next to an end, ${this.at(held, 1, 6)} at an end`);
  }
}
if (import.meta.main) { await PeopleTold.run(process.argv.slice(2)); process.exit(0); }
