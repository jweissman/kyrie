// The ways a spell is come by and matters, read once for every spell (spell-pipeline's columns): the hands offered
// it, the callings, things, teachers and foes that have it, the placed creatures weak to its harm, and the code of the
// world that asks for it. A spell's id is often a common word too (ward, charm, sleep, flood), so a file names a spell
// only where an ability stands: a list of abilities, a thing's casting, or a relation whose argument is an ability.
import type { ArenaAbility } from 'kyr-lang';
import { Canon } from '../../src/canon/canon';
import { SpellSelection } from '../../src/rules/spell-selection';
import { Exposure } from '../../src/campaign/exposure';
import { QuantityBestiary } from '../quantity/bestiary';
import { Corpus, type CorpusCall, type CorpusText } from './corpus';
import { ItemPipeline } from './item-pipeline';

interface Read {
  first: Set<string>; top: number; given: Set<string>; thing: Set<string>; taught: Set<string>; foe: Set<string>;
  weak: Set<string>; byName: Set<string>; capabilities: Set<string>; verbs: Map<string, string[]>; tried: Set<string>;
  exposed: Set<string>; named: Map<string, Set<string>>;
}
export class SpellWays {
  // The relations of the world's Kyr whose argument is an ability: a teacher's, and a condition's. A new one is added
  // here when the rules gain it.
  static readonly teaching = ['teaches', 'teach', 'canTrain', 'train'];
  static readonly asking = ['canCast', 'invoke', 'learned', 'treatable'];
  // The files that define or list a spell while nobody has it: the catalog's own, and tables written out from it.
  static readonly own = [/^catalog\/abilities\.json$/, /\.generated\.json$/];
  private constructor(private readonly at: Read) {}
  static read(things = ItemPipeline.read()): SpellWays {
    const texts = Corpus.texts(this.own), kinds = [...QuantityBestiary.placed()];
    const calls = Corpus.calls(texts, [...this.teaching, ...this.asking, 'capable', 'brings', 'tried', 'exposedTo',
      'elementVerb']);
    const placed = new Set(things.filter(r => r.stages.includes('placed')).map(r => r.id));
    const ways = Object.values(Canon.traits).filter(t => t.spellAccess).map(t => SpellSelection.plan(t));
    const verbs = new Map<string, string[]>();
    for (const c of this.of(calls, ['elementVerb'])) { verbs.set(c.args[0]!, [...verbs.get(c.args[0]!) ?? [], c.args[1]!]); }
    return new SpellWays({
      first: new Set(ways.flatMap(p => [...p.cantrips, ...p.levels.flatMap(l => l.open)])),
      top: Math.max(...Object.values(Canon.classes).map(c => c.spellcasting?.slots.at(-1)?.length ?? 0)),
      given: new Set([...Object.values(Canon.classes).flatMap(c => c.abilities),
        ...Object.values(Canon.traits).flatMap(t => t.grants?.abilities ?? [])]),
      thing: new Set(Object.entries(Canon.items).filter(([id]) => placed.has(id)).flatMap(([, i]) => this.cast(i))),
      taught: new Set(this.of(calls, this.teaching).flatMap(c => c.args)),
      foe: new Set(kinds.flatMap(k => Canon.creature(k).abilities ?? [])),
      weak: new Set(kinds.flatMap(k => this.weaknesses(k))),
      byName: new Set(this.of(calls, this.asking).flatMap(c => c.args)),
      capabilities: new Set(this.of(calls, ['capable', 'brings']).flatMap(c => c.args.slice(1))),
      verbs, tried: new Set(this.of(calls, ['tried'], true).flatMap(c => c.args.slice(1))),
      exposed: new Set(this.of(calls, ['exposedTo'], true).flatMap(c => c.args.slice(1))),
      named: this.namings(texts, this.of(calls, [...this.teaching, ...this.asking])) });
  }
  // The calls of these relations; written: those outside the rules' own files, which give a try its effect everywhere.
  private static of(calls: CorpusCall[], names: readonly string[], written = false): CorpusCall[] {
    return calls.filter(c => names.includes(c.name) && !(written && c.path.startsWith('rules/')));
  }
  // The abilities a thing casts when used, or grants while worn.
  private static cast(item: { use?: string; grants?: { ability?: string } }): string[] {
    return [...[...(item.use ?? '').matchAll(/\bCast (\w+) on\b/g)].map(m => m[1]!),
      ...item.grants?.ability ? [item.grants.ability] : []];
  }
  // The kinds of harm a kind of creature is weak to: its own defenses and its traits' summed below nothing (Orsino's
  // fractions, as Defenses.fraction sums them), and the harm that stops its regeneration.
  static weaknesses(kind: string): string[] {
    const s = Canon.creature(kind), sum: Record<string, number> = {}, out: string[] = [];
    for (const d of s.defenses ?? []) {
      if (d.kind === 'regeneration') { out.push(...d.stoppedBy ?? []); }
      if (d.kind !== 'resistance' || d.mode !== 'fraction') { continue; }
      for (const t of d.to) { sum[t] = (sum[t] ?? 0) + Number(d.amount); }
    }
    const borne = (s.traits ?? []).flatMap(t => Object.entries(Canon.traits[t]?.modifiers?.resistances ?? {}));
    for (const [type, n] of borne) { sum[type] = (sum[type] ?? 0) + n; }
    return [...out, ...Object.entries(sum).filter(([, n]) => n < 0).map(([type]) => type)];
  }
  // Every file that names an ability where an ability stands, by the ability.
  private static namings(texts: CorpusText[], calls: CorpusCall[]): Map<string, Set<string>> {
    const named = new Map<string, Set<string>>();
    for (const c of calls) { for (const a of c.args) { Corpus.note(named, a, c.path); } }
    for (const t of texts) {
      for (const m of t.text.matchAll(/\bCast (\w+) on\b|"ability"\s*:\s*"(\w+)"/g)) {
        Corpus.note(named, (m[1] ?? m[2])!, t.path);
      }
      if (!t.path.endsWith('.json') || !t.text.includes('"abilities"')) { continue; }
      for (const m of t.text.matchAll(/"abilities"\s*:\s*\[([^\]]*)\]/g)) {
        for (const a of m[1]!.matchAll(/"(\w+)"/g)) { Corpus.note(named, a[1]!, t.path); }
      }
      // A table keyed by ability (the telegraphs' own lines).
      if (/"abilities"\s*:\s*\{/.test(t.text)) {
        const keyed = (JSON.parse(t.text) as { abilities?: Record<string, unknown> }).abilities ?? {};
        for (const a of Object.keys(keyed)) { Corpus.note(named, a, t.path); }
      }
    }
    return named;
  }
  // The kinds of harm an ability does, however deep its effects are nested.
  static harm(ability: ArenaAbility): string[] {
    return [...new Set([...JSON.stringify(ability.effects).matchAll(/"damageType":"(\w+)"/g)].map(m => m[1]!))]
      .filter(t => t !== 'untyped');
  }
  reach(id: string, ability: ArenaAbility): string[] {
    const level = ability.spell?.level ?? 0, at = this.at;
    return [...at.first.has(id) ? ['first'] : [], ...level >= 1 && level <= at.top ? ['learned'] : [],
      ...at.given.has(id) ? ['given'] : [], ...at.thing.has(id) ? ['thing'] : [],
      ...at.taught.has(id) ? ['taught'] : [], ...at.foe.has(id) ? ['foe'] : []];
  }
  weak(ability: ArenaAbility): boolean {
    const physical = Canon.rules.physicalDamage as readonly string[];
    return SpellWays.harm(ability).some(t => this.at.weak.has(t) || this.at.weak.has(Canon.elementOf(t) ?? t)
      || (physical.includes(t) && this.at.weak.has('physical')));
  }
  // The tries it makes at a thing outside a fight: its harm's element's (fire burns), and a verb of its own (Knock's).
  loosed(ability: ArenaAbility): string[] {
    const elements = SpellWays.harm(ability).flatMap(t => Canon.elementOf(t) ?? []);
    return [...new Set([...elements.flatMap(e => this.at.verbs.get(e) ?? []),
      ...ability.effects.flatMap(e => Exposure.tried(e) ?? [])])];
  }
  asked(id: string, ability: ArenaAbility): boolean {
    const grants = ability.effects.flatMap(e => e.kind === 'apply' ? Canon.conditionOf(e.status)?.grants ?? [] : []);
    const elements = SpellWays.harm(ability).flatMap(t => Canon.elementOf(t) ?? []).filter(e => this.at.verbs.has(e));
    return this.at.byName.has(id) || grants.some(g => this.at.capabilities.has(g))
      || this.loosed(ability).some(v => this.at.tried.has(v)) || elements.some(e => this.at.exposed.has(e));
  }
  named(id: string): string[] { return [...this.at.named.get(id) ?? []]; }
}
