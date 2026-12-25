import { EntityIndex, ModuleWriter, type Predicate, type World } from 'kyr-lang';
import type { Campaign } from '../../src/campaign/campaign';
import type { ActConsequence } from '../../src/record/act-consequence';
import type { ExchangeLine } from '../../src/presentation/narrator';
import type { Screen } from '../../src/presentation/screen-types';
import { Typography } from '../../src/presentation/typography';
import type { ToldBreach } from './told-contract';

// What the page before had and this one has not is accounted for (OR-11382, DR-428: Gilbert Thorne never spoken of
// again, a small book found and then gone, an aim followed that stood on no page after). Read where the company stayed
// where it was, no fight between, from the two pages and the world:
// - a person or a thing on the page before, and not on this one, that the world has here still: gone from the page
//   alone (hidden);
// - one that the world has elsewhere, or nowhere: gone, and no line drawn accounts for it (unsaid). A line does that is
//   made from an act or a rule that writes of it (ExchangeLine.source), that carries a consequence of it, or that names
//   it; and so does the act itself, where it is what the company acted on;
// - an aim held on the page before and on none after, with no consequence that says it is met and no line of its own,
//   ended by something no line drawn is made from: what the act itself did to what the aim waits on, its own telling
//   says (the grating lifted, a price heard and refused), as a rule's line says what its rule did (the bolt drawn).
export class GoneContract {
  private last?: Screen;
  before(screen: Screen): void { this.last = screen; }
  turn(c: Campaign, screen: Screen, told: readonly ExchangeLine[], fought: boolean): ToldBreach[] {
    const was = this.last, act = c.history.at(-1)?.action ?? 'look', telling = told.map(l => l.text);
    this.last = screen;
    if (!was || was.place.id !== screen.place.id || fought || this.blind(c)) { return []; }
    const breach = (change: string): ToldBreach => ({ kind: 'untold', act, change, telling });
    return [...this.rows(c, was, screen, told).map(breach), ...this.aims(c, was, screen, told).map(breach)];
  }
  // Nothing is seen in the dark: a light put out hides what is here, and the page says so.
  private blind(c: Campaign): boolean {
    const w = c.world, company = c.playerActor ?? '';
    return w.module.queries.some(q => q.name === 'benighted') && w.test(ModuleWriter.call('benighted', company));
  }
  private rows(c: Campaign, was: Screen, now: Screen, told: readonly ExchangeLine[]): string[] {
    const here = now.place.id, w = c.world, shown = new Set([...now.people, ...now.things].map(p => p.id));
    const company = c.playerActor ?? '', args = this.args(c);
    return [...was.people, ...was.things].filter(p => !shown.has(p.id) && !this.ours(w, p.id, company))
      .filter(p => !args.has(p.id) && !this.said(c, p, told)).map(p => {
        const at = w.relates('at') ? w.one('at', p.id) : undefined;
        return at === here ? `${p.id} was on the page and is not, though the world has it here`
          : `${p.id} was here and is not, unsaid; the world has it ${at ? `at ${at}` : 'nowhere'}`;
      });
  }
  private aims(c: Campaign, was: Screen, now: Screen, told: readonly ExchangeLine[]): string[] {
    const held = new Set((now.aims ?? []).flatMap(a => [a.id, ...a.folds ?? []])), args = this.args(c);
    const met = new Set((c.history.at(-1)?.consequences ?? []).flatMap(o => o.kind === 'aim' ? [o.aim] : []));
    return (was.aims ?? []).filter(a => a.followed && !held.has(a.id) && !met.has(a.id) && !args.has(a.id))
      .filter(a => !this.done(c, a.id, told))
      .filter(a => !told.some(l => this.names(l.text, a.text)))
      .map(a => `the aim followed, ${a.id} ("${a.text}"), is held no longer, unsaid`);
  }
  // Whether the act just taken, or a rule whose line is drawn, writes what the aim waits on.
  private done(c: Campaign, aim: string, told: readonly ExchangeLine[]): boolean {
    const act = /^\w+/.exec(c.history.at(-1)?.action ?? '')?.[0], entities = EntityIndex.of(c.module.entities).byId;
    const rules = (c.module.rules ?? []).filter(r => told.some(l => l.source === `rule:${r.id}`));
    const writes = [...rules.flatMap(r => r.effects),
      ...c.module.actions.filter(a => a.id === act).flatMap(a => [...a.success, ...a.failure])];
    const waits = (c.module.objectives ?? []).filter(o => o.id === aim).flatMap(o => this.calls(o.when));
    // (A state written takes the place of the one before it, whichever that was.)
    return waits.some(w => writes.some(({ call }) => call.name === w.name
      && call.args.every((x, i) => !entities.has(x) || x === w.args[i] || (i > 0 && call.name === 'state'))));
  }
  private calls(p: Predicate): { name: string; args: string[] }[] {
    return p.kind === 'and' || p.kind === 'or' ? [...this.calls(p.left), ...this.calls(p.right)]
      : p.kind === 'not' ? this.calls(p.value) : p.kind === 'call' ? [p] : [];
  }
  // Whatever the act just taken was done to, or with.
  private args(c: Campaign): Set<string> {
    return new Set(/\((.*)\)$/.exec(c.history.at(-1)?.action ?? '')?.[1]?.split(',') ?? []);
  }
  // Carried by the company, or one of it.
  private ours(w: World, id: string, company: string): boolean {
    const by = w.relates('ownedItem') ? w.related('ownedItem', id).map(r => r.args[1]!) : [];
    return ['travelsWith', 'memberOf'].some(r => w.relates(r) && w.related(r, id).some(f => f.args[1] === company))
      || by.some(who => who === company || (w.relates('memberOf') && w.related('memberOf', who).some(f => f.args[1] === company)));
  }
  private said(c: Campaign, p: { id: string; name: string }, told: readonly ExchangeLine[]): boolean {
    const wrote = new Set(told.flatMap(l => l.source ? [l.source] : []));
    const vars = (id?: string) => !EntityIndex.of(c.module.entities).byId.has(id ?? '');
    const writes = (x: { call: { args: string[] } }) => x.call.args.includes(p.id);
    const moves = (x: { call: { name: string; args: string[] } }) => writes(x)
      || (x.call.name === 'at' && vars(x.call.args[0]));
    const of = (o: ActConsequence) => ('who' in o && o.who === p.id) || ('item' in o && o.item === p.id)
      || ('thing' in o && o.thing === p.id);
    return told.some(l => l.item === p.id || l.consequences?.some(of) || this.names(l.text, p.name))
      || (c.module.rules ?? []).some(r => wrote.has(`rule:${r.id}`) && r.effects.some(moves))
      || c.module.actions.some(a => wrote.has(`act:${a.id}`) && [...a.success, ...a.failure].some(moves));
  }
  // The line has its name, or the last word of it ("Thorne", "the hound").
  private names(text: string, name: string): boolean {
    const line = Typography.curl(text).toLowerCase(), whole = Typography.curl(name).toLowerCase();
    const words = whole.split(/[^\p{L}’]+/u).filter(x => x.length > 3);
    return line.includes(whole) || words.some(x => line.includes(x));
  }
}
