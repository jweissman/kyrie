// The kinds of creature of the catalog through their pipeline (the owner, 17 December: "a content pipeline … for
// spells, monsters, gear etc"; OR-9865), as the things are read (item-pipeline): each kind of the bestiary read stage
// by stage, without a world.
//   defined    in the catalog (data/catalog/animals.json, monsters.json);
//   usable     it can fight: statistics, a weapon and natural attacks that are weapons of the catalog, every ability it
//              lists one Kyr can play, and a measured challenge (data/catalog/challenge.json);
//   distinct   something of its own (creature-likeness, OR-9726): it tells no other kind's abilities and traits, and
//              it has an ability or trait, a bearing (temperament) or a defence;
//   placed     a life can meet it: a deep site, a den or open ground fields it (quantity/bestiary), or a story, a place
//              or a table names it as a species (Species wolf; "species": "wolf"; a table's key);
//   shown      told and pictured: a blow told in a line written for it, its kind of creature or an ability it has, and
//              not its natural weapon's alone (data/catalog/telegraphs.json); a portrait, its looks, and a description
//              that is not the generator's;
//   integrated placed, and named as a species by three or more files of stories, places or tables.
// Not read: a led life's meeting it (the night's met: met-night's foes).
// Each count is held by a ratchet that only rises (ratchets.json's creature-pipeline.<stage>;
// test/small/creature-pipeline).
//   bun scripts/census/creature-pipeline.ts [--kinds] [--stuck <stage>]
import '../../src/boot/preload';
import telegraphs from '../../data/catalog/telegraphs.json';
import { Canon } from '../../src/canon/canon';
import { CanonRuntime } from '../../src/canon/canon-runtime';
import { CreaturePortraits } from '../../src/paintings/creature-portraits';
import type { Species } from '../../src/rules/catalog-schema';
import { CreatureLikeness, type Kind } from '../creature-likeness';
import { QuantityBestiary } from '../quantity/bestiary';
import { Corpus } from './corpus';
import { Pipeline, type Flow, type Staged } from './pipeline';

export type CreatureStage = 'defined' | 'usable' | 'distinct' | 'placed' | 'shown' | 'integrated';
export interface CreatureReading extends Staged<CreatureStage> { fielded: boolean; named: string[]; marks: string[] }
export class CreaturePipeline {
  static readonly stages: CreatureStage[] = ['defined', 'usable', 'distinct', 'placed', 'shown', 'integrated'];
  static readonly flow: Flow<CreatureStage> = { stages: CreaturePipeline.stages, after: { integrated: 'placed' } };
  // The files that name a kind while no life meets it: the catalog, and the voice's tables (a pet's name, a greeting).
  static readonly own = [/^catalog\//, /^voice\//];
  // The moves every body has, which are nothing of a kind's own.
  static readonly common = ['flee', 'defend', 'melee', 'ranged'];
  private static readonly book = telegraphs as unknown as {
    kinds: Record<string, unknown>; types: Record<string, unknown>; abilities: Record<string, unknown> };
  static read(): CreatureReading[] {
    const fielded = QuantityBestiary.placed(), named = this.namings();
    const likeness = CreatureLikeness.kinds(), alike = new Map(likeness.map(k => [k.id, k]));
    return this.ordered(named).map(id => {
      const s = Canon.creature(id), like = alike.get(id) ?? alike.get(s.variantOf ?? '');
      const cannot = this.cannot(id, s), blurred = this.blurred(s, like, likeness), unseen = this.unseen(id, s);
      const files = [...named.get(id) ?? []], placed = fielded.has(id) || files.length > 0;
      const flags = { usable: !cannot, distinct: !blurred, placed, shown: !unseen,
        integrated: placed && files.length >= 3 };
      return { id, name: s.name, group: s.type ?? 'monster', fielded: fielded.has(id), named: files,
        marks: like?.marks ?? [], stages: this.stages.filter(stage => stage === 'defined' || flags[stage]),
        why: { usable: cannot, distinct: blurred, shown: unseen,
          placed: 'no deep site, den or open ground fields it, and no story names it',
          integrated: `named as a species in ${files.length} file${files.length === 1 ? '' : 's'}, not three` } };
    });
  }
  // The bestiary's kinds, those most written of first (a kind ten stories field and none can picture is the first to
  // mend), then the least dangerous (a first hour meets those), an unmeasured kind last.
  private static ordered(named: Map<string, Set<string>>): string[] {
    return [...Canon.catalogued].sort((a, b) => (named.get(b)?.size ?? 0) - (named.get(a)?.size ?? 0)
      || this.danger(a) - this.danger(b) || a.localeCompare(b));
  }
  private static danger(id: string): number {
    return (Canon.rules.advancement.challenge as Record<string, number[] | undefined>)[id]?.[0] ?? Infinity;
  }
  // The reason a kind cannot fight, if any.
  private static cannot(id: string, s: Species): string | undefined {
    const st = s.statistics, challenge = Canon.rules.advancement.challenge as Record<string, unknown>;
    if (!st) { return 'no statistics'; }
    const arms = [st.weapon, ...st.attacks ?? []].filter(w => !Canon.item(w)?.weapon);
    const moves = (s.abilities ?? []).filter(a => !CanonRuntime.playable(a));
    // A kind never made bare (an elemental is always of an element) is measured by its kinds.
    const measured = challenge[id] ?? (s.requires && Object.keys(challenge).some(k => k.startsWith(`${id}/`)));
    return [...arms.map(w => `${w} is no weapon of the catalog`), ...moves.map(a => `Kyr cannot play ${a}`),
      ...measured ? [] : ['no measured challenge']].join('; ') || undefined;
  }
  // The reason a kind is not its own, if any: it tells another's abilities and traits, or nothing at all.
  private static blurred(s: Species, like: Kind | undefined, all: readonly Kind[]): string | undefined {
    if (like?.marks.includes('alike')) {
      const others = all.filter(k => k.signature === like.signature && k.id !== like.id).map(k => k.name);
      return `tells the abilities and traits of ${others.join(', ')}: ${like.signature}`;
    }
    const own = !!like?.signature || !!s.temperament || !!s.defenses?.length;
    return own ? undefined : 'no ability, trait, bearing or defence of its own';
  }
  // The reason a kind is not shown, if any.
  private static unseen(id: string, s: Species): string | undefined {
    const told = this.book.kinds[id] ?? this.book.types[s.type ?? '']
      ?? (s.abilities ?? []).find(a => !this.common.includes(a) && this.book.abilities[a]);
    return [...told ? [] : ['its blows are told by its natural weapon\'s line alone'],
      ...CreaturePortraits.canonicalPainting(id) ? [] : ['no portrait'], ...s.looks ? [] : ['no looks written'],
      ...CreatureLikeness.templated(s.description) ? ['its description is the generator\'s'] : []].join('; ') || undefined;
  }
  // Every file that names a kind as a species, by the kind (its base: a cave spider is a spider).
  static namings(texts = Corpus.texts(this.own)): Map<string, Set<string>> {
    const named = new Map<string, Set<string>>();
    const kind = new RegExp(String.raw`\bSpecies ([a-z_/]+)(?: "(?:[^"\\]|\\.)*" like ([a-z_/]+))?`
      + String.raw`|"(?:species|_key|__value)"\s*:\s*"([a-z_/]+)"`, 'g');
    for (const t of texts) {
      for (const m of t.text.matchAll(kind)) {
        for (const id of [m[1], m[2], m[3]].flatMap(x => x ? [QuantityBestiary.base(x)] : [])) {
          if (Object.hasOwn(Canon.species, id)) { Corpus.note(named, id, t.path); }
        }
      }
    }
    return named;
  }
  static counts(readings = this.read()): Record<CreatureStage, number> {
    return Pipeline.counts(this.stages, readings);
  }
  // Each stage's count, as ratchets that only rise (ratchets.json's creature-pipeline.<stage>).
  static rising(): Record<string, { direction: 'max'; value: number }> {
    return Pipeline.rising('creature-pipeline', this.counts());
  }
  static table(readings: CreatureReading[]): string {
    const sorted = [...readings].sort((a, b) => a.group.localeCompare(b.group));
    return Pipeline.table(sorted, this.stages, [], (r, stage) => r.stages.includes(stage as CreatureStage));
  }
  static main(args: string[]): void {
    const readings = this.read(), at = args.indexOf('--stuck'), stuck = at >= 0 ? args[at + 1] : undefined;
    console.log(this.table(readings));
    if (!args.includes('--kinds') && !stuck) { return; }
    for (const r of readings) {
      const lacks = Pipeline.stuck(this.flow, r);
      if (stuck && !lacks.includes(stuck as CreatureStage)) { continue; }
      console.log(`${r.group.padEnd(11)} ${r.id.padEnd(22)} ${r.stages.slice(1).join(' ').padEnd(46)}`
        + ` named ${String(r.named.length).padStart(2)}`
        + lacks.map(stage => `\n    not ${stage}: ${r.why[stage]}`).join(''));
    }
  }
}

if (import.meta.main) { CreaturePipeline.main(process.argv.slice(2)); }
