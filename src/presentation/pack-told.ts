import type { ArenaAbility } from 'kyr-lang';
import { Content } from '../content';
import type { ItemInstance } from '../creature';
import { PresentationResources } from '../ports/presentation-resources';
import { Amounts, type Die } from '../rules/amounts';
import type { SlotName } from '../rules/charms';
import { Spellcasting } from '../rules/spellcasting';
import { HallCast } from '../survival/hall-cast';
import { HallPack, type Made, type Reading, type Readings } from '../survival/hall-pack';
import type { Word } from '../survival/hall-sentence';
import { HallSignature } from '../survival/hall-signature';
import type { HallWork } from '../survival/hall-work';
import { DrawnEmblems } from './drawn-emblems';
import { EmblemCategories } from './emblem-categories';
import { MechanicsText } from './mechanics-text';
import { PackSpells } from './pack-spells';
import type { PackDid, PackJoin } from './pack-work';
import { Words } from './words';
import { WornSlots } from './worn-slots';
import { WearTold } from './wear-told';

// A number as the page has it: what it is called, what it is, a word beside it, and what made it, in a line.
export interface PackNumber { id: Reading; label: string; value: string; note: string; made: string }
// What the numbers would be with a thing put on, or taken off: those that it would change.
export type PackWould = Partial<Record<Reading, string>>;
// A thing worn or carried: its picture, or the mark of its kind where none is cut; what it is and does; the slot it
// fits; and why it may not be worn, if it may not. would: what its being put on would change, by what comes off for it
// ('' where nothing has to, or where that is left to the rules); of a thing that is worn, its being taken off.
export interface PackThing { id: string; name: string; picture?: string; mark?: string; says: string; does: string;
  slot?: string; not?: string; off: readonly string[]; would: Readonly<Record<string, PackWould>>;
  at?: Readonly<Record<string, PackPlace>>; first?: string }
// Of a spell, or a charm for one: what the spell in a place would do with it there, or why it cannot go there. Each
// tells it of every place (PackThing.at), and the place it goes to when none is pointed at (first).
export interface PackPlace { does?: string; not?: string }
// A place of the body: the catalogue's slot, the cell it is drawn in, and the thing there.
export interface PackCell { slot: string; cell: string; label: string; thing?: string }
// A slot of theirs, in the words of a level's card (HallLessons): which it is (slot, label; key: on the page);
// the sentence of what stands there, in its parts (HallSentence), and what it did of late; the spell there, by its
// own name (of) and how it is called, or what a charm alone is called; what it does; how many of it go off at once, in
// words; every charm on it; and for how many more there is room. Where things can be put in it, the cells of it and of
// its socket, and the thing in each: the signature is the missiles', and has none.
export interface PackSpell { slot: SlotName; key: string; words: readonly Word[]; did?: PackDid; label: string;
  of?: string; name?: string; says: string; many?: string;
  charms: readonly PackCharm[]; room: number; cell?: string; socket?: string; thing?: string; charm?: string }
export interface PackCharm { of: string; name: string; says: string }
export interface PackTold { numbers: readonly PackNumber[]; cells: readonly PackCell[]; pack: readonly string[];
  things: Readonly<Record<string, PackThing>>; spells: readonly PackSpell[]; load: string;
  joins: readonly PackJoin[]; fell: string }
// What a hand asks of the pack. off: what is to come off for it, where one of two was pointed at; at: the cell, for a
// spell or a charm.
export type PackAsked = { wears: string; off?: string; at?: string } | { doffs: string };

// The pack in the words and the pictures of the game, for whatever page draws it (OR-14294). All that a drag could
// change is told with it, so that a page asks for nothing while the hand moves.
export class PackTelling {
  // Which cell each thing worn was in: of two rings, one stays on its hand as the other comes off.
  private readonly was = new Map<string, string>();
  // How many missiles the signature has at the most, at the level that they are, and how many of the spell's each of
  // them is worth.
  private get volley(): { many: number; times: number } {
    const { base: { level } } = this.pack.creature;
    return { many: HallSignature.many(level), times: HallCast.missiles(level) };
  }
  // work: what each of their slots did of late, where there is a run to tell it.
  constructor(readonly pack: HallPack, private readonly work?: HallWork) {}
  // What it asked done, by the game's own acts: why not, where it could not be.
  does(asked: PackAsked): string | undefined {
    const { pack } = this, id = 'doffs' in asked ? asked.doffs : asked.wears, spell = PackSpells.of(pack, id);
    if (spell || this.charm(id)) {
      const cell = 'doffs' in asked ? undefined : asked.at ?? this.told.things[id]?.first;
      if (!cell && 'wears' in asked) { return this.told.things[id]?.not; }
      const at = cell === undefined ? undefined : Number(cell.slice(-1));
      return spell ? pack.stands(spell, at) : pack.sets(id, at);
    }
    if ('doffs' in asked) { pack.doffs(id); return undefined; }
    return pack.wears(id, asked.off);
  }
  private charm(id: string): boolean {
    const item = this.pack.thing(id);
    return !!item && !!this.pack.catalog.get(item.definition).socket;
  }
  get told(): PackTold {
    const { pack } = this, now = pack.readings, { made } = pack;
    const spells = new PackSpells(pack, this.work), set = pack.sockets.map(s => s.charm);
    return { numbers: HallPack.all.map(id => ({ id, label: this.called(id), ...this.figure(id, now),
      made: this.made(id, now, made[id]) })),
    cells: this.cells(), ...spells.told,
    pack: [...pack.things.filter(i => !i.equipped && !set.includes(i.id)).map(i => i.id), ...spells.kept],
    things: Object.fromEntries([...pack.things.map(i => [i.id, this.thing(i, now, spells)] as const),
      ...spells.things]),
    load: WornSlots.load(pack.catalog, pack.creature).said };
  }
  private called(id: Reading): string {
    return { hits: 'Hit points', armour: 'Armour class', pace: 'Pace',
      harm: this.pack.armed ? 'Stroke' : 'Signature' }[id];
  }
  // What they strike with: its name, as the catalogue has it, and what the rules have of it.
  private get held(): { name: string; dice: string; kind: string } {
    const { pack: { things, catalog, fighter: { equipment } } } = this,
      { damage = '1d2', type = 'blunt' } = equipment?.weapon ?? {};
    const thing = things.find(i => i.equipped && catalog.get(i.definition).slot === 'weapon');
    return { name: thing ? Words.upper(catalog.get(thing.definition).name) : 'Bare hands', dice: `${damage}`,
      kind: type };
  }
  private static signature(): { name: string; dice: string; thrown: readonly Die[]; kind: string } {
    const { signature: { ability } } = HallCast.spells(), spell = Content.abilities.find(a => a.id === ability)!;
    const does = spell.effects.find(e => e.kind === 'damage');
    if (does?.kind !== 'damage') { throw new Error(`${ability} does no harm`); }
    return { name: spell.name, dice: MechanicsText.amount(does.amount).replace(/ \(.*$/, ''),
      thrown: Amounts.dice(does.amount), kind: does.damageType ?? '' };
  }
  // What one bolt throws, and what is added to it: all that its harm comes to past the middle of its dice.
  private bolt(harm: number): string {
    if (this.pack.armed) {
      const { dice } = this.held, more = harm - Amounts.mean(dice);
      return more ? `${dice}+${PackTelling.number(more)}` : dice;
    }
    const { thrown } = PackTelling.signature(), dice = thrown.map(d => `${d.count}d${d.sides}`).join('+');
    const more = harm - thrown.reduce((n, d) => n + d.count * (d.sides + 1) / 2, 0);
    return more ? `${dice}+${more}` : dice;
  }
  private figure(id: Reading, now: Readings): { value: string; note: string } {
    if (id === 'hits') { return { value: `${now.hits}`, note: 'at the most' }; }
    if (id === 'armour') { return { value: `${now.armour}`, note: 'lower is harder to hit' }; }
    if (id === 'pace') { return { value: `${PackTelling.number(now.pace)}%`, note: 'of an ordinary run' }; }
    const { name, kind } = this.pack.armed ? this.held : PackTelling.signature(), bolt = this.bolt(now.harm);
    if (this.pack.armed) { return { value: bolt, note: `${name}, ${kind}` }; }
    const { many, times } = this.volley;
    return { value: times > 1 ? `${times} × ${bolt}` : bolt, note: `${name}, ${kind}, on each of up to ${many}` };
  }
  private static number(n: number): string { return `${Math.round(n * 100) / 100}`; }
  private static signed(n: number): string { return n < 0 ? `−${this.number(-n)}` : `+${this.number(n)}`; }
  private made(id: Reading, now: Readings, of: readonly Made[]): string {
    const parts = of.map((m, i) => this.part(id, m, i === 0));
    return `${this.called(id)} ${this.figure(id, now).value}: ${parts.join(', ')}.`;
  }
  private part(id: Reading, { by, item, own }: Made, first: boolean): string {
    if (item) { return `${this.pack.catalog.get(this.pack.thing(item)!.definition).name} ${PackTelling.signed(by)}`; }
    if (first) {
      const { armed, creature: { classId, base: { level } } } = this.pack;
      return { hits: `${by}, a ${classId} of the ${Spellcasting.ordinal(level)} level`, armour: `${by}`, pace: `${by}`,
        harm: armed ? this.bolt(by) : `each ${this.bolt(by)}` }[id];
    }
    const { carried, most } = this.pack.load;
    if (own === 'laden') { return `and half of that, carrying ${carried} of ${most}`; }
    return `${own === 'dexterity' ? 'Dexterity' : own === 'level' ? 'levels' : 'what they are'} ${PackTelling.signed(by)}`;
  }
  private cells(): PackCell[] {
    const { pack, was } = this, all = WornSlots.of(pack.catalog, pack.creature), out: PackCell[] = [];
    for (const slot of new Set(all.map(c => c.slot))) {
      const of = all.filter(c => c.slot === slot), worn = of.flatMap(c => c.item?.id ?? []);
      const stays = new Map(of.map(c => [c.cell, worn.find(id => was.get(id) === c.cell)]));
      const comes = worn.filter(id => ![...stays.values()].includes(id));
      for (const { cell } of of) {
        const thing = stays.get(cell) ?? comes.shift();
        out.push({ slot, cell, label: PackTelling.place[slot] ?? Words.upper(slot), ...thing && { thing } });
      }
    }
    was.clear();
    for (const { cell, thing } of out) { if (thing) { was.set(thing, cell); } }
    return out;
  }
  private static readonly place: Readonly<Record<string, string>> = { weapon: 'In hand', ring: 'Ring' };
  private thing(i: ItemInstance, now: Readings, spells: PackSpells): PackThing {
    const { catalog } = this.pack, of = catalog.get(i.definition), kind = catalog.definition(i.definition);
    const plate = PresentationResources.itemPlates().kind(i.definition, catalog)?.src;
    const mark = plate ? undefined : DrawnEmblems.of(of.socket ? 'items:charm' : EmblemCategories.thing(of.name))?.src;
    const off = i.equipped ? [] : this.pack.instead(i.id).map(o => o.id);
    const tries = of.slot ? (off.length ? off : ['']).map(o => [o, this.tried(i, o, now)] as const) : [];
    const not = of.slot ? tries.find(t => typeof t[1] === 'string')?.[1] as string | undefined : PackTelling.unworn;
    const set = of.socket ? spells.charm(i.id) : not ? { not } : {};
    return { id: i.id, name: Words.upper(of.name), says: kind?.description ?? '', off,
      does: [this.says(i.definition), WearTold.says(of, i)].filter(Boolean).join('. '),
      ...plate && { picture: plate }, ...mark && { mark }, ...of.slot && { slot: of.slot }, ...set,
      would: not ? {} : Object.fromEntries(tries) as PackThing['would'] };
  }
  private static readonly unworn = 'It is not a thing to be worn.';
  // Tried on by another as they stand: what the numbers would be, or why it may not be.
  private tried(i: ItemInstance, off: string, now: Readings): PackWould | string {
    const other = this.pack.another();
    if (i.equipped) { other.doffs(i.id); }
    const not = i.equipped ? undefined : other.wears(i.id, off || undefined);
    if (not) { return not; }
    const then = other.readings;
    return Object.fromEntries(HallPack.all.filter(id => then[id] !== now[id])
      .map(id => [id, this.figure(id, then).value]));
  }
  // In the hall there is nobody to use it on but whoever plays.
  private static used(use: ArenaAbility, here: boolean): string {
    const all = MechanicsText.full(use);
    return here ? all.replace(/^Heal one ally for/, 'heals') : all;
  }
  // What a thing does, in the words its card has for it; and its pace, which no card of the main game says, for nothing
  // there goes by it yet (OR-14305). here: only what it does in the hall, where no fight begins.
  says(kind: string, here = false): string {
    const { catalog } = this.pack, { modifiers = {}, hooks, armor, weapon, socket, spares } = catalog.get(kind);
    const use = catalog.use(kind);
    const all = [...armor?.ac ? [`armour of ${armor.ac}`] : [], ...weapon ? [`${weapon.damage} ${weapon.type}`] : [],
      ...modifiers.pace ? [`goes ${modifiers.pace}% faster on foot`] : [], ...MechanicsText.modifiers(modifiers),
      ...spares ? ['takes one blow whole, and flies apart'] : [],
      ...here ? [] : MechanicsText.hooks(hooks), ...use ? [PackTelling.used(use, here)] : []];
    if (socket) {
      const says = PackSpells.says(socket).join(' ');
      return `In a spell's socket: ${says.charAt(0).toLowerCase()}${says.slice(1)}`;
    }
    return Words.upper(all.join('; '));
  }
}
