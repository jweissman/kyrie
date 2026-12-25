import { DungeonCrossed } from './dungeon-crossed';
import { ToldBodies } from './told-bodies';
import { ToldConsequences } from './told-consequences';
import { ToldRegard } from './told-regard';
import { Words } from './words';
import type { Exchange, ExchangeLine, Leaf, Told } from './narrator';

type Event = Told['event'];
type Come = NonNullable<ExchangeLine['consequences']>[number];
export type ToastKind = 'ground' | 'coin' | 'goods' | 'thing' | 'growth' | 'body' | 'person' | 'knowledge' | 'check';
// One thing an act came to that no line the player was shown told, in as few words as say it: id, stable for the act
// (its kind, and what or whom it is of), so that a client draws the same one as the same; of, the consequences it
// tells, for the telling's contract to read it as their witness (test/support/told-contract).
export interface Toast { id: string; kind: ToastKind; text: string; of: Come[] }
type Unit = { event: Event; of: Come[] };
// What an act came to, reported apart from the story (DR-320, OR-9681; the owner, 23 December: "separate fictional
// speech and narration from mechanical reporting"): coin and goods got or paid, things, experience, conditions, who
// came or went, who thinks better or less of the company, what was noted and what was rolled, from the command's
// closed result alone (its typed consequences, its record), one derivation and one wording for every client
// (Leaf.toasts). An update of the log's (coin, experience: the owner, 29 November) is said here and nowhere in the
// flow; what a line of the telling drawn carries already (ExchangeLine.consequences) is not said twice. Merged by kind:
// five things sold are one sum of coin, a journey's legs one act's.
export class Toasts {
  static readonly order: readonly ToastKind[] = ['ground', 'coin', 'goods', 'thing', 'growth', 'body', 'person', 'knowledge',
    'check'];
  // Between one and the next, for a client that says them in a line.
  static readonly between = ' · ';
  static of(campaign: Parameters<typeof ToldConsequences.of>[0], event: Event,
    leaf: Pick<Leaf, 'exchange' | 'glanced'>): Toast[] {
    const drawn = Toasts.drawn(leaf.exchange, leaf.glanced?.unsaid), party = campaign.readout.partyIds;
    const units = ToldConsequences.units(campaign, event).map((e): Unit => ({ event: e,
      of: ToldConsequences.all(e).filter(c => !drawn.has(JSON.stringify(c)) && !Toasts.fought(e, c)) }));
    const of = units.flatMap(u => u.of);
    const out = [...DungeonCrossed.of(campaign.module, units.map(u => u.event), e => campaign.changed(e)),
      ...this.held(of),
      ...this.things(of, drawn), ...this.grown(of, party), ...this.bodies(of, party), ...this.people(of),
      ...this.regard(of), ...this.noted(units), ...this.rolled(units)];
    return out.sort((a, b) => this.order.indexOf(a.kind) - this.order.indexOf(b.kind));
  }
  // As the leaf carries them: none, where there is nothing to say.
  static on(campaign: Parameters<typeof Toasts.of>[0], event: Event | undefined, leaf: Parameters<typeof Toasts.of>[2]):
    Pick<Leaf, 'toasts'> {
    const toasts = event ? Toasts.of(campaign, event, leaf) : [];
    return toasts.length ? { toasts } : {};
  }
  // What the lines a client draws tell: never an update, nor a line its glance leaves for a look.
  private static drawn(exchange: Exchange | undefined, unsaid: readonly string[] = []): Set<string> {
    const held = new Set(unsaid), lines = (exchange?.lines ?? []).filter(l => !l.update && !held.has(l.text));
    return new Set(lines.flatMap(l => [...(l.consequences ?? []).map(c => JSON.stringify(c)),
      ...l.item ? [`item:${l.item}`] : []]));
  }
  // What a fight's own page told as it was fought: its blows, and the conditions that came of them.
  private static fought(event: Event, c: Come): boolean {
    return c.handled === 'covered' && (c.kind === 'health' || c.kind === 'condition')
      && event.combat.some(e => e.type === 'initiative');
  }
  private static signed(n: number): string { return `${n < 0 ? '−' : '+'}${Math.abs(n)}`; }
  // Got and paid alike in one act comes to nothing, and is still said: it changed hands, and no line drawn has it.
  private static held(of: readonly Come[]): Toast[] {
    const by = new Map<string, { name: string; n: number; got: number; of: Come[] }>();
    for (const c of of) {
      if (!('of' in c)) { continue; }
      const was = by.get(c.of) ?? { name: c.name, n: 0, got: 0, of: [] };
      const got = c.kind === 'acquired' ? c.quantity : 0;
      by.set(c.of, { ...was, n: was.n + (got || -c.quantity), got: was.got + got, of: [...was.of, c] });
    }
    return [...by].map(([id, x]) => {
      const coin = /(^|__)gold$/.test(id), many = Math.abs(x.n) || x.got;
      const name = coin || many === 1 ? x.name : Words.plural(x.name);
      return { id: coin ? 'coin' : `goods:${id}`, kind: coin ? 'coin' : 'goods', of: x.of,
        text: x.n ? `${this.signed(x.n)} ${name}` : `${many} ${name} got and ${coin ? 'paid' : 'spent'}` };
    });
  }
  private static things(of: readonly Come[], drawn: ReadonlySet<string>): Toast[] {
    return (['acquired', 'spent'] as const).flatMap(kind => {
      const mine = of.flatMap(c => 'item' in c && c.kind === kind && !drawn.has(`item:${c.item}`) ? [c] : []);
      const names = new Map<string, number>();
      for (const c of mine) { names.set(c.name, (names.get(c.name) ?? 0) + 1); }
      const said = [...names].map(([name, n]) => n === 1 ? name : Words.many(n, Words.bare(name)));
      return mine.length ? [{ id: `thing:${kind}`, kind: 'thing' as const,
        text: `${kind === 'acquired' ? 'Got' : 'Gave up'} ${Words.listed(said)}`, of: mine }] : [];
    });
  }
  // Experience and mana, each by whom it came to, said once where all of the company had the same; and a level.
  private static grown(of: readonly Come[], party: readonly string[]): Toast[] {
    const measured = (['experience', 'mana'] as const).flatMap((kind): Toast[] => {
      const mine = of.flatMap(c => c.kind === kind ? [c] : []), by = new Map<string, { name: string; n: number }>();
      for (const c of mine) { by.set(c.who, { name: this.whom(party, c), n: (by.get(c.who)?.n ?? 0) + c.amount }); }
      const all = [...by.values()].filter(x => x.n), [first] = all;
      if (!first) {
        const back = mine.reduce((n, c) => n + Math.max(0, c.amount), 0);
        return back ? [{ id: kind, kind: 'growth', of: mine, text: `${back} ${kind} spent and regained` }] : [];
      }
      const alike = all.length === party.length && all.every(x => x.n === first.n);
      const text = alike ? `${this.signed(first.n)} ${kind}${all.length > 1 ? ' each' : ''}`
        : `${all.map(x => `${x.name} ${this.signed(x.n)}`).join(', ')} ${kind}`;
      return [{ id: kind, kind: 'growth', text, of: mine }];
    });
    return [...measured, ...of.flatMap((c): Toast[] => c.kind === 'level' || c.kind === 'level-ready'
      ? [{ id: `${c.kind}:${c.who}`, kind: 'growth', of: [c],
        text: this.risen(party, c) }] : [])];
  }
  // A level gained, or one to be taken up, as it would be said of them.
  private static risen(party: readonly string[], c: { kind: 'level' | 'level-ready'; who: string; name: string;
    level: number }): string {
    const you = c.who === party[0];
    return c.kind === 'level' ? `${you ? 'You\'ve' : `${c.name} has`} gained level ${c.level}`
      : `${you ? 'You\'re' : `${c.name} is`} ready for level ${c.level}`;
  }
  // The one who plays is said "You", anyone else by name.
  private static whom(party: readonly string[], c: { who: string; name: string }): string {
    return c.who === party[0] ? 'You' : c.name;
  }
  private static bodies(of: readonly Come[], party: readonly string[]): Toast[] {
    return of.flatMap((c): Toast[] => c.kind === 'health' ? [{ id: `health:${c.who}`, kind: 'body', of: [c],
      text: `${this.whom(party, c)} ${this.signed(c.amount)} hit point${Math.abs(c.amount) === 1 ? '' : 's'}, ${c.left} of ${c.most}` }]
      : c.kind === 'condition' ? [{ id: `condition:${c.who}:${c.condition}`, kind: 'body', of: [c],
        text: this.condition(c, party) }] : []);
  }
  // In the condition's own words (ToldBodies); the company's weariness and hunger, that it is so or no longer.
  private static condition(c: Parameters<typeof ToldBodies.condition>[0], party: readonly string[]): string {
    return ToldBodies.condition(c, party) ?? `${party.length === 1 ? 'You are' : 'The company is'} ${c.gained ? '' : 'no longer '}${c.condition}`;
  }
  private static people(of: readonly Come[]): Toast[] {
    return of.flatMap((c): Toast[] => c.kind === 'joined' || c.kind === 'parted' ? [{ id: `${c.kind}:${c.who}`,
      kind: 'person', of: [c], text: `${c.name} ${c.kind === 'joined' ? 'joined' : c.place ? 'left behind' : 'left'}` }] : []);
  }
  // Whose regard for the company moved, and which way (ToldRegard): those moved alike said together, once each.
  private static regard(of: readonly Come[]): Toast[] {
    return ToldRegard.of(of).map(r => ({ id: `regard:${r.way}`, kind: 'person', text: r.text, of: r.of }));
  }
  // What the Book has of it: that it was noted, the note itself the Book's (News); and a spell or art learned.
  private static noted(units: readonly Unit[]): Toast[] {
    const known = new Set(units.flatMap(u => (u.event.perceptions ?? []).filter(p => p.kind === 'discovery' && p.text)
      .map(p => p.id)));
    const of = units.flatMap(u => u.of).flatMap(c => c.kind === 'learned' ? [c] : []);
    const notes = of.filter(c => c.handled === 'covered' && c.witness.startsWith('note:') && known.has(c.what));
    const arts = of.filter(c => !(c.handled === 'covered' && c.witness.startsWith('note:')));
    return [...arts.map((c): Toast => ({ id: `learned:${c.who}:${c.what}`, kind: 'knowledge', of: [c],
      text: `Learned ${c.name ?? c.what.replaceAll('_', ' ')}` })), ...notes.length ? [{ id: 'noted', of: notes,
      kind: 'knowledge' as const, text: notes.length === 1 ? 'Noted in the Book' : `${notes.length} notes in the Book` }] : []];
  }
  // Each check rolled outside a fight, whose own page tells what brought it on (FightBegun).
  private static rolled(units: readonly Unit[]): Toast[] {
    return units.filter(u => !u.event.combat.some(e => e.type === 'initiative')).flatMap((u, n) => u.event.combat
      .flatMap((e, i): Toast[] => e.type === 'check' && e.die !== undefined ? [{ id: `check:${n}:${i}:${e.skill}`,
        kind: 'check', of: [], text: `${Words.upper(e.skill.replaceAll('_', ' '))} ${e.rolled} against ${e.difficulty}, ${
          e.success ? 'made' : 'missed'}` }] : []));
  }
  // The line a client says them in, where there are any.
  static line(leaf: Pick<Leaf, 'toasts'>): string {
    return (leaf.toasts ?? []).map(t => t.text).join(Toasts.between);
  }
}
