import { Content } from '../content';
import type { Effect } from 'kyr-lang';
import type { CharmName } from '../rules/charms';
import type { Shot, Socket } from '../rules/shots';
import type { HallPack } from '../survival/hall-pack';
import { HallHeld, type Held } from '../survival/hall-held';
import { HallLessons } from '../survival/hall-lessons';
import { HallSentence, type Word } from '../survival/hall-sentence';
import { HallWork } from '../survival/hall-work';
import { DrawnEmblems } from './drawn-emblems';
import { EffectSummary } from './effect-summary';
import { MechanicsText } from './mechanics-text';
import type { PackCharm, PackPlace, PackSpell, PackThing, PackTold } from './pack-told';
import { PackWork } from './pack-work';
import { Words } from './words';

// How many missiles the signature has at the most, and how many of the spell's each of them is worth.
export interface Volley { many: number; times: number }
type Goes = Pick<PackThing, 'at' | 'first' | 'not'>;
// The slots and the sockets of their charms, told for the pack's page (OR-14297, OR-14389): what stands in each, how
// many of it go off at once and every charm on it, by the rules' own numbers (HallHeld) and in the words of a level's
// card; and of each spell and charm, what it would do in every place, or why it cannot go there.
export class PackSpells {
  // volley: of the signature. work: what each slot did of late.
  constructor(private readonly pack: HallPack, private readonly volley: Volley,
    private readonly work = new HallWork()) {}
  static readonly spell = 'spell:';
  // The spell that a thing of the page is, if it is one.
  static of({ known }: HallPack, id: string): string | undefined { return known.find(k => this.spell + k === id); }
  // No spell has a picture of its own: what is drawn already that is the likest to each (a flame, a ball of fire).
  private static readonly pictures: Readonly<Record<string, string>> = { burning_hands: 'paintings/gear/torch.webp',
    flaming_sphere: 'paintings/gems/fire_opal.webp' };
  // Its harm, and of how many at once where there are more, or else the first thing the book says of it.
  private static does(id: string, pack: HallPack): string {
    const { name, description = '', effects, area } = Content.ability(id)!;
    const many = HallHeld.of(pack).find(h => h.spell === id)?.many ?? 1;
    const harm = effects.find((e): e is Extract<Effect, { kind: 'damage' }> => e.kind === 'damage');
    if (!harm) { return description.split(/(?<=\.) /)[0] ?? name; }
    const does = `${MechanicsText.amount(harm.amount).replace(/ \(.*$/, '')} ${EffectSummary.damageType(harm)}`;
    return many > 1 ? `${many} at once, each ${does}.` : Words.upper(`${does}${area ? ', to all it reaches' : ''}.`);
  }
  // What a charm does to a spell, a line to each of its values.
  static says({ back, through, springs }: Shot): string[] {
    return [...back ? ['Throws back whoever it harms.'] : [],
      ...through ? [`Goes on through to ${this.next(through)} behind.`] : [],
      ...springs ? [`Springs on to ${springs === 1 ? 'another' : `${springs} others`}, for half the harm.`] : []];
  }
  private static next(n: number): string { return n === 1 ? 'the next' : `the next ${n}`; }
  private static line({ spell, charm }: Socket, pack: HallPack): string {
    const item = charm && pack.thing(charm), shot = item ? pack.catalog.get(item.definition).socket : undefined;
    return spell ? [PackSpells.does(spell, pack), ...shot ? PackSpells.says(shot) : []].join(' ') : '';
  }
  // All that they have, each slot in its sentence, and what each of them did of late.
  private get lanes(): (Held & { words: Word[] })[] {
    return HallHeld.of(this.pack).map(held => ({ ...held, words: HallSentence.of(held, this.shot(held)) }));
  }
  private shot({ place }: Held): Shot | undefined {
    const charm = place === undefined ? undefined : this.pack.sockets[place]?.charm;
    return charm ? this.pack.catalog.get(this.pack.thing(charm)!.definition).socket : undefined;
  }
  get told(): Pick<PackTold, 'spells' | 'joins' | 'fell'> {
    const { lanes } = this, work = new PackWork(this.work, lanes);
    return { spells: lanes.map(l => this.held(l, work)), joins: work.joins, fell: work.says };
  }
  private held(lane: Held & { words: Word[] }, work: PackWork): PackSpell {
    const { slot, place, spell, many, charms, alone, room, words } = lane, did = work.of(lane);
    // A charm in the missile's socket changes each of the signature's too, which has none of its own.
    const { sockets } = this.pack, { charm } = sockets[place ?? sockets.findIndex(s => s.spell === spell)] ?? {};
    const signs = slot === 'signature', of = spell && HallLessons.all[spell], on = alone && HallLessons.charms[alone];
    return { slot, key: PackWork.lane(lane), label: HallLessons.slots[slot], room, words, ...did && { did },
      ...spell && { of: signs ? slot : spell, many: signs ? this.most : PackSpells.count(many) },
      ...of ? { name: of.name, says: signs ? PackSpells.signed : of.says } : { says: on ? '' : PackWork.could(slot) },
      charms: [...charms.map(c => PackSpells.grafted(c, HallLessons.charms[c]?.on[spell!])),
        ...on ? [PackSpells.grafted(alone, on.alone[slot])] : [], ...charm ? [this.set(charm)] : []],
      ...place !== undefined && { cell: `spell-${place}`, socket: `socket-${place}`, ...charm && { charm },
        ...spell && { thing: PackSpells.spell + spell } } };
  }
  // What the signature is, which no card of a level offers; the key that lets it go is told in the hall.
  private static readonly signed = 'A ring throws them back, and then one comes down on each.';
  private get most(): string {
    const { many, times } = this.volley;
    return `Up to ${many}${times > 1 ? `, each worth ${times}` : ''}`;
  }
  private static count(many: number): string { return many > 1 ? `${many} at once` : 'One at a time'; }
  private static grafted(of: CharmName, says = ''): PackCharm {
    return { of, name: HallLessons.charms[of]?.name ?? Words.upper(of), says };
  }
  // A charm that was found, in the socket.
  private set(id: string): PackCharm {
    const { catalog } = this.pack, { name, socket } = catalog.get(this.pack.thing(id)!.definition);
    return { of: 'set', name: Words.upper(name), says: PackSpells.says(socket!).join(' ') };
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
    return not ? { not } : { does: `${Content.ability(at.spell!)!.name}: ${PackSpells.line(at, other)}` };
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
