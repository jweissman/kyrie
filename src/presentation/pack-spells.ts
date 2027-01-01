import { Content } from '../content';
import type { Effect } from 'kyr-lang';
import type { Shot, Socket } from '../rules/shots';
import type { HallPack } from '../survival/hall-pack';
import { HallCast } from '../survival/hall-cast';
import { DrawnEmblems } from './drawn-emblems';
import { EffectSummary } from './effect-summary';
import { MechanicsText } from './mechanics-text';
import type { PackPlace, PackSpell, PackThing } from './pack-told';
import { Words } from './words';

// How many missiles the signature has at the most, and how many of the spell's each of them is worth.
export interface Volley { many: number; times: number }
type Goes = Pick<PackThing, 'at' | 'first' | 'not'>;
// The slots for spells and the sockets of their charms, told for the pack's page (OR-14297): what stands in each and
// what it does now; and of each spell and charm, what it would do in every place, or why it cannot go there.
export class PackSpells {
  constructor(private readonly pack: HallPack, private readonly volley: Volley) {}
  static readonly spell = 'spell:';
  // The spell that a thing of the page is, if it is one.
  static of({ known }: HallPack, id: string): string | undefined { return known.find(k => this.spell + k === id); }
  // No spell has a picture of its own: what is drawn already that is the likest to each (a flame, a ball of fire).
  private static readonly pictures: Readonly<Record<string, string>> = { burning_hands: 'paintings/gear/torch.webp',
    flaming_sphere: 'paintings/gems/fire_opal.webp' };
  // Of the signature, its ring and its missiles in the hall (HallNova); of any other, its harm, or else the first thing
  // the book says of it.
  private does(id: string): string {
    const { name, description = '', effects, area } = Content.ability(id)!, { ability } = HallCast.spells().signature;
    const harm = effects.find((e): e is Extract<Effect, { kind: 'damage' }> => e.kind === 'damage');
    if (!harm) { return description.split(/(?<=\.) /)[0] ?? name; }
    const does = `${MechanicsText.amount(harm.amount).replace(/ \(.*$/, '')} ${EffectSummary.damageType(harm)}`;
    const { many, times } = this.volley, each = times > 1 ? `${times} times ${does}` : does;
    if (id === ability) { return `Throws them back, and a missile comes down on each, up to ${many}: ${each}.`; }
    return Words.upper(`${does}${area ? ', to all it reaches' : ''}.`);
  }
  // What a charm does to a spell, a line to each of its values.
  static says({ back, through, springs }: Shot): string[] {
    return [...back ? ['Throws back whoever it harms.'] : [],
      ...through ? [`Goes on through to ${this.next(through)} behind.`] : [],
      ...springs ? [`Springs on to ${springs === 1 ? 'another' : `${springs} others`}, for half the harm.`] : []];
  }
  private static next(n: number): string { return n === 1 ? 'the next' : `the next ${n}`; }
  private line({ spell, charm }: Socket, pack: HallPack): string {
    const item = charm && pack.thing(charm), shot = item ? pack.catalog.get(item.definition).socket : undefined;
    return spell ? [this.does(spell), ...shot ? PackSpells.says(shot) : []].join(' ') : '';
  }
  // Whoever fights with arms has no spell, nor a place for one.
  get told(): PackSpell[] {
    return this.pack.armed ? [] : this.pack.sockets.map((at, n) => ({ cell: `spell-${n}`, socket: `socket-${n}`,
      does: this.line(at, this.pack), ...at.charm && { charm: at.charm },
      ...at.spell && { name: Content.ability(at.spell)!.name, thing: PackSpells.spell + at.spell },
      ...!n && { signature: true as const } }));
  }
  // The spells that stand nowhere, which are kept with what is in the pack.
  get kept(): string[] {
    return this.pack.known.filter(id => !this.pack.sockets.some(s => s.spell === id)).map(id => PackSpells.spell + id);
  }
  get things(): [string, PackThing][] {
    return this.pack.known.map(id => {
      const { name, description = '' } = Content.ability(id)!, at = this.pack.sockets.findIndex(s => s.spell === id);
      const of = PackSpells.spell + id, goes = this.goes('spell', n => this.tried(p => p.stands(id, n), n));
      const not = at === 0 ? this.pack.stands(id) : undefined;
      const picture = PackSpells.pictures[id], mark = id === 'force_shield' && DrawnEmblems.of('items:shield')?.src;
      return [of, { id: of, name, says: description, does: '', off: [], would: {}, ...goes, ...not && { not },
        ...picture && { picture }, ...mark && { mark } }];
    });
  }
  charm(id: string): Goes { return this.goes('socket', n => this.tried(p => p.sets(id, n), n)); }
  // Tried by another as they stand: what the spell there would do then, or why it may not be.
  private tried(act: (pack: HallPack) => string | undefined, n: number): PackPlace {
    const other = this.pack.another(), not = act(other), at = other.sockets[n]!;
    return not ? { not } : { does: `${Content.ability(at.spell!)!.name}: ${this.line(at, other)}` };
  }
  // first: where it goes when it is only pressed twice: to an empty place, and a charm to a spell before none.
  private goes(kind: 'spell' | 'socket', tried: (n: number) => PackPlace): Goes {
    const all = this.pack.sockets.map((s, n) => ({ s, n, place: tried(n) })), can = all.filter(x => !x.place.not);
    const first = can.find(x => kind === 'spell' ? !x.s.spell : x.s.spell && !x.s.charm)
      ?? can.find(x => !x.s.charm) ?? can[0];
    return { at: Object.fromEntries(all.map(({ n, place }) => [`${kind}-${n}`, place])),
      ...first ? { first: `${kind}-${first.n}` } : { not: all[0]!.place.not! } };
  }
}
