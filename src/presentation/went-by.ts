import type { Call, Changed, Observation, Predicate, Value } from 'kyr-lang';
import { RuleWords } from '../narrative/rule-words';
import { ToldWitness } from '../record';
import { FictionalTime } from '../time';
import { CompanySenses } from './company-senses';
import { Knowing } from './knowing';
import type { ExchangeLine, Told } from './narrator';
import type { PlayerRevision } from './player-revision';

type Read = Pick<PlayerRevision, 'campaign'>;
// A fact come, as whatever reads it asks for it.
type Fact = Pick<Changed, 'name' | 'args'>;

// What went by while the company was about something where it stayed, told once each and in its turn: how the act
// ended first; then what happened, in the order it came. A happening the company was told of (somebody come, a rule's
// words) leaves the place seen otherwise, and the line that says so had told it over again under it: a night kept by a
// sick child told of a pedlar's cart twice, of the dead on the green twice and of barefoot walkers four times, and in
// the midst of them that the child was well (OR-12522). Whoever has just been told of as come is there for whoever
// looks; how they stand is said with it only where it will show no more, being now known (a crier's paper, once read).
// What else a happening changed is told beside it (the words of a book carried into the Stacks have drifted, and then
// what they now say).
// What the act itself did is told as before by what came of it and then by how it is now (the water going down, the
// well dry), as is whatever an act of less than an hour sets off, but for somebody's coming.
export class WentBy {
  private static readonly hour = 60 / FictionalTime.minutesPerTick;
  static told({ campaign }: Read, told: Told, lines: ExchangeLine[]): ExchangeLine[] {
    if (!lines.some(l => this.sight(l))) { return lines; }
    const { own, of, held } = this.signs({ campaign }, told);
    const perceived = new Map(this.seen(told).map(p => [FictionalTime.prose(p.text), p.id]));
    const outcome: ExchangeLine[] = [], after = new Map<string, ExchangeLine[]>();
    const left = lines.filter(l => {
      const id = this.sight(l) ? perceived.get(l.text) ?? '' : '', source = of.get(id);
      if (own.has(id)) { outcome.push(l); }
      if (source && !held.has(id)) { after.set(source, [...after.get(source) ?? [], l]); }
      return !own.has(id) && !source;
    });
    return left.length < lines.length ? this.placed(left, outcome, after) : lines;
  }
  // What was seen after the act: what it did itself (own); what stands because of a happening told, by the words it was
  // told in (of); and which of those are there for whoever looks (held).
  static signs({ campaign }: Read, told: Told): { own: Set<string>; of: Map<string, string>; held: Set<string> } {
    const { event } = told, own = new Set<string>(), of = new Map<string, string>(), held = new Set<string>();
    const seen = told.moved ? [] : this.seen(told);
    if (!seen.length) { return { own, of, held }; }
    const { changes } = campaign.changed(event), act = campaign.operator(event.action);
    const before = campaign.history.findLast(e => e !== event && e.elapsed <= event.elapsed)?.elapsed ?? 0;
    const long = event.elapsed - before >= this.hour, defs = CompanySenses.observations(campaign);
    const did = long ? this.come([...act?.success ?? [], ...act?.failure ?? []].map(c => c.call), changes) : [];
    const happened = RuleWords.said(event).map(p => p.id.split('@')[0]!).map(id => ({ source: `rule:${id}`,
      brought: this.brought({ campaign }, id, { changes, did, long }) })).filter(h => h.brought.length);
    for (const p of did.length || happened.length ? seen : []) {
      const [id, near] = p.id.split('@'), def = defs.get(id!), reads = def ? this.reads(def, near) : [];
      if (this.meet(reads, did)) { own.add(p.id); continue; }
      const from = happened.find(h => this.meet(reads, h.brought));
      if (!from) { continue; }
      of.set(p.id, from.source);
      if (this.meet(reads, from.brought.filter(f => f.name === 'at')) && !this.passing(def!)) { held.add(p.id); }
    }
    return { own, of, held };
  }
  private static sight(l: ExchangeLine): boolean { return ToldWitness.kind(l.source) === 'observation'; }
  private static seen(told: Told) { return (told.event.perceptions ?? []).filter(p => p.kind === 'observation'); }
  // The act's own outcome after its words, and what is said with a happening after it.
  private static placed(lines: ExchangeLine[], own: ExchangeLine[], after: Map<string, ExchangeLine[]>) {
    const ended = lines.findLastIndex(l => ToldWitness.kind(l.source) === 'act');
    return [...ended < 0 ? own : [], ...lines.flatMap((l, i) => [l, ...i === ended ? own : [],
      ...l.source && lines.findLastIndex(x => x.source === l.source) === i ? after.get(l.source) ?? [] : []])];
  }
  // What a happening told brought: whoever came, here; what a rule wrote, where it is not what the act set off.
  private static brought({ campaign }: Read, id: string,
    { changes, did, long }: { changes: readonly Changed[]; did: Fact[]; long: boolean }): Fact[] {
    const who = CompanySenses.arrived(campaign, id), here = Knowing.here(campaign);
    if (who) { return here ? [{ name: 'at', args: [who, here] }] : []; }
    const rule = long ? CompanySenses.rule(campaign, id) : undefined;
    return !rule || this.meet(this.calls(rule.when), did) ? [] : this.come(rule.effects.filter(c => c.kind !== 'retract')
      .map(c => c.call), changes);
  }
  // Of what came, the facts these write.
  private static come(calls: readonly Call[], changes: readonly Changed[]): Fact[] {
    return changes.filter(c => c.sign === '+' && c.name !== 'knows' && this.meet(calls, [c]));
  }
  // What a line of the place is there by: what it asks for, and whoever or whatever it is told near being here.
  private static reads(def: Observation, near?: string): Fact[] {
    const beside = near ?? (def.anchor === 'near' && !def.place.startsWith('?') ? def.place : undefined);
    const calls = this.calls(def.when);
    return [...near ? calls.map(c => ({ ...c, args: c.args.map(a => a === def.place ? near : a) })) : calls,
      ...beside ? [{ name: 'at', args: [beside, '?here'] }] : []];
  }
  // A line that shows no more once what it teaches is known.
  private static passing(def: Observation): boolean {
    return !!def.teaches && this.unknown(def.when, def.teaches);
  }
  private static unknown(p: Predicate, fact: string): boolean {
    return p.kind === 'and' ? this.unknown(p.left, fact) || this.unknown(p.right, fact)
      : p.kind === 'not' && p.value.kind === 'call' && p.value.name === 'knows' && p.value.args[1] === fact;
  }
  private static meet(reads: readonly Fact[], facts: readonly Fact[]): boolean {
    return reads.some(r => facts.some(f => f.name === r.name && f.args.length === r.args.length
      && r.args.every((a, i) => a === f.args[i] || a.startsWith('?'))));
  }
  // The facts and measures a condition asks for, not those it asks to be wanting.
  private static calls(p: Predicate | Value): Call[] {
    switch (p.kind) {
      case 'call': return [p];
      case 'and': case 'or': case 'compare': case 'arith': return [...this.calls(p.left), ...this.calls(p.right)];
      default: return [];
    }
  }
}
