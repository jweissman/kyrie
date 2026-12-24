import { readFileSync } from 'node:fs';
import { EntityIndex, ModuleWriter, Spatial } from 'kyr-lang';
import { Bestiary } from '../../src/ports/bestiary';
import type { PlaySession } from '../../src/session/play-session';

// What a company holds of each of the five colours, and what an act changed of it (OR-11050): the week's reading's
// count (scripts/five-loops.ts), apart from the lives it plays so that a small spec may hold it.
// What stands for each in the world as it is:
//   red      rations. gold: coin. green: what a plant yields, carried (its potions and poultices are not green)
//   blue     a fact known that leads to a place not yet been to; gone there, it is spent. Nobody takes one in payment
//   violet   a coin of the old makers', carried. wonders: the magic things carried, said beside it
export const Colours = ['red', 'gold', 'green', 'blue', 'violet'] as const;
export type Colour = typeof Colours[number];
export type Holdings = Record<Colour, Set<string>>
  & { rations: number; coin: number; wonders: number; draughts: number };
type Thing = readonly [id: string, kind: string];

export class ColourHoldings {
  private static readonly wondrous = new Set(Object.keys(JSON.parse(
    readFileSync(`${import.meta.dir}/../../data/catalog/items/wonders.json`, 'utf8')) as object));
  private static readonly mending = /^(bandages|yarrow_poultice)$/;
  private static greens?: Set<string>;
  private static green(kind: string): boolean {
    this.greens ??= new Set(Object.values(Bestiary.plants).flatMap(p => p.yields && !this.mending.test(p.yields)
      ? [p.yields] : []));
    return this.greens.has(kind);
  }
  static here(s: PlaySession): string { return s.campaign.world.one('at', 'party') ?? ''; }
  // Away from the town: at no room of a settlement's own, a site of its (the old woods) being away.
  static out(s: PlaySession, at: string): boolean {
    const up = Spatial.ancestry(EntityIndex.of(s.campaign.module.entities).byId, at);
    const seat = up.find(e => ['settlement', 'site'].includes(e.space?.kind ?? ''));
    return seat?.space?.kind !== 'settlement';
  }
  // Whoever goes with the company owns its things (its creatures' own ids own nothing: read by them, every herb and
  // draught a life carried had been read as none; held by test/small/woods-go-on).
  static holdings(s: Pick<PlaySession, 'campaign'>): Holdings {
    const w = s.campaign.world, ours = new Set(['party', ...w.related('memberOf').filter(r => r.args[1] === 'party')
      .map(r => r.args[0]!)]);
    const things = w.related('ownedItem').filter(r => ours.has(r.args[1]!))
      .map((r): Thing => [r.args[0]!, w.one('itemKind', r.args[0]!) ?? '']);
    const been = new Set(w.related('been', 'party').map(r => r.args[1]!));
    const known = new Set(w.related('knows', 'party').map(r => r.args[1]!));
    const leads = w.related('leadsTo').filter(r => known.has(r.args[0]!) && !been.has(r.args[1]!));
    return { rations: w.number(ModuleWriter.call('quantity', 'party', 'rations')),
      coin: w.number(ModuleWriter.call('quantity', 'party', 'gold')), red: new Set(), gold: new Set(),
      green: this.of(things, k => this.green(k)), blue: new Set(leads.map(r => r.args[1]!)),
      violet: this.of(things, k => /(^|_)coin(_|$)/.test(k)), wonders: this.of(things, k => this.wondrous.has(k)).size,
      draughts: this.of(things, k => /healing_potion$/.test(k)).size };
  }
  private static of(things: Thing[], like: (kind: string) => boolean): Set<string> {
    return new Set(things.filter(([, kind]) => like(kind)).map(([id]) => id));
  }
  static held(h: Holdings, c: Colour): number { return c === 'red' ? h.rations : c === 'gold' ? h.coin : h[c].size; }
  // What an act changed of each colour: the gains and the losses apart, for herbs given and herbs got in one act.
  static moved(a: Holdings, b: Holdings): [Colour, number][] {
    return Colours.flatMap((c): [Colour, number][] => {
      if (c === 'red' || c === 'gold') { const d = this.held(b, c) - this.held(a, c); return d ? [[c, d]] : []; }
      const got = [...b[c]].filter(x => !a[c].has(x)).length, lost = [...a[c]].filter(x => !b[c].has(x)).length;
      return [...got ? [[c, got] as [Colour, number]] : [], ...lost ? [[c, -lost] as [Colour, number]] : []];
    });
  }
  // The colours an act offered would take: by its own effects, or by a thing of that colour it is done with.
  static asks(s: PlaySession, act: string, h: Holdings): Colour[] {
    const at = act.indexOf('('), name = at < 0 ? act : act.slice(0, at);
    const args = at < 0 ? [] : act.slice(at + 1, -1).split(',');
    const takes = this.takes(s).get(name) ?? [], bought = name === 'buy_item' ? ['gold' as Colour] : [];
    const given = /^(put|drop|give|equip|look)_/.test(name) ? [] : (['green', 'violet'] as Colour[])
      .filter(c => args.some(x => h[c].has(x)));
    return [...new Set([...takes, ...bought, ...given])];
  }
  private static readonly taking = new WeakMap<object, Map<string, Colour[]>>();
  private static takes(s: PlaySession): Map<string, Colour[]> {
    const acts = s.campaign.module.actions, kept = this.taking.get(acts);
    if (kept) { return kept; }
    const made = new Map(acts.map(a => [a.id, (['red', 'gold'] as Colour[]).filter(c => a.success.some(e =>
      e.kind === 'decrease' && e.call.name === 'quantity' && e.call.args[0] === 'actor'
      && e.call.args[1] === (c === 'red' ? 'rations' : 'gold')))]));
    this.taking.set(acts, made);
    return made;
  }
}
