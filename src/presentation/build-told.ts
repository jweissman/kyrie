import { Charms, slotNames, type CharmName, type SlotName } from '../rules/charms';
import type { ItemInstance } from '../creature';
import { HallChoices, type Choice } from '../survival/hall-choices';
import { HallLessons } from '../survival/hall-lessons';
import { HallOffers } from '../survival/hall-offers';
import { HallPack } from '../survival/hall-pack';
import { HallPlaces } from '../survival/hall-places';
import type { ArmId, Offered, SpellId } from '../survival/hall-types';
import { PackTelling } from './pack-told';
import { Words } from './words';

// What a thing does in a place, in one line, and a line for each charm that is on it. Of whatever stands there now,
// comes: it, where it goes to the place that the other leaves; then: where it goes else, in words.
// offered: of what a level offers, which of all that could be asked for it is there; what its card says of it; and, of
// a charm, the name and the dots of the line that it would be on.
export interface BuildLine { says: string; charms: readonly string[]; then?: string; comes?: string;
  offered?: { n: number; card: string; name?: string; dots?: number } }
// One of the places (DR-759): by its cell, which is its own, and the slot that it is; when it goes off; what stands
// there, and what would if nothing does.
export interface BuildPlace { cell: string; slot: SlotName; when: string; thing?: string; wants: string }
// One of their things, wherever it is: how many charms are on it, and for how many more there is room where it
// stands (room); what it does in each place that it can go to; or, of
// one that is worn, what wearing it changes, or why it cannot be worn. put: what a press of it does, where it is worn;
// stays: it is moved by nobody. acts: a spell or a tool, which can be seen at work.
// first: the place that it goes to, where no other is chosen.
export interface BuildThing { id: string; name: string; dots: number; room?: number;
  at: Readonly<Record<string, BuildLine>>; says: readonly string[]; put?: 'on' | 'off'; not?: string; stays?: true;
  acts?: true; first?: string }
// The whole of it: the places, always in one order; what they have besides, in the order that it is drawn; and, at a
// level, what is offered.
export interface BuildTold { places: readonly BuildPlace[]; kept: readonly string[];
  things: Readonly<Record<string, BuildThing>>; offers?: readonly string[] }
// What a hand asks: a thing to a place, or out of it, or on or off the body.
export type BuildAsked = { puts: string; at: string } | { leaves: string } | { turns: string };

// How one fights and what one has, for the one page that there is of both (OR-14432, OR-14435). All that a hand could
// do is told with it, in the words of the table that the rules go by (HallPlaces).
export class BuildTelling {
  private readonly worn: PackTelling;
  private static readonly own = 'first';
  private static readonly when: Readonly<Record<SlotName, string>> = { primary: 'As you go', area: 'Every few seconds',
    aura: 'Always about you', reaction: 'When you are struck', signature: 'When you let it go' };
  private static readonly wants: Readonly<Record<SlotName, string>> = { primary: 'A spell to be cast again and again.',
    area: 'A spell for many of them.', aura: 'A ward, or a spell for whoever touches you.',
    reaction: 'A ward, or a spell that answers a blow.', signature: '' };
  constructor(readonly pack: HallPack) { this.worn = new PackTelling(pack); }
  // What a thing is, by its id on the page.
  kind(id: string): string { return id === BuildTelling.own ? HallPack.first : this.pack.kind(id); }
  // What a thing that is found does, in the words its card has for it.
  says(kind: string, here = false): string {
    const { pack } = this, n = pack.sockets.findIndex(s => s.thing && pack.kind(s.thing) === kind);
    if (!HallPlaces.tool(kind)) { return this.worn.says(kind, here); }
    const slot = n < 0 ? HallPlaces.all(kind)[0]! : HallPack.slot(n);
    return `${BuildTelling.when[slot]}: ${HallPlaces.of(kind, slot)!.says}`;
  }
  // What a level offers, at the head of the same page (DR-773): nothing else is moved meanwhile. into: to which place a
  // spell would go that was learned now.
  offered(offers: Offered, into: (spell: SpellId) => number): BuildTold {
    const { places, things } = this.told, all = HallChoices.told(offers);
    const mine = HallOffers.heads(offers).map((n, i): BuildThing => ({ id: `offer-${i}`, dots: 0,
      ...this.offer(offers, n, all), ...!offers.masteries && this.fits(HallOffers.chosen(offers, n).spell, n, into) }));
    return { places, kept: [], offers: mine.map(t => t.id), things: Object.fromEntries([
      ...Object.values(things).map((t): BuildThing => ({ ...t, stays: true })), ...mine].map(t => [t.id, t])) };
  }
  // A spell, with each place that it can go to.
  private fits(id: SpellId | ArmId | undefined, n: number, into: (spell: SpellId) => number): Partial<BuildThing> {
    if (!id || !HallLessons.has(id)) { return {}; }
    const first = into(id), at = this.cells.filter(c => HallPlaces.of(id, c.slot)).map(c => {
      const line = this.line(id, c);
      return [`place-${c.n}`, { ...line, offered: { n, card: line.says } }];
    });
    return { at: Object.fromEntries(at) as BuildThing['at'], first: `place-${first}` };
  }
  // One of them by its name and its words; and a charm with each place that it can go to.
  private offer({ charm, slots = [] }: Offered, n: number, all: readonly Choice[]): Pick<BuildThing, 'name' | 'says' | 'at' | 'first'> {
    const { name, says } = all[n]!, own = slots[n]?.charm;
    if (!charm || !slots[n]) { return { name, says: [says], at: {} }; }
    const sign = !slots[n].spell && !HallLessons.charms[own!]?.alone[slots[n].slot];
    const at = slots.flatMap((s, i) => s.charm === own ? [this.grafted(s, i, all[i]!.says)] : []);
    return { name: sign ? name : HallLessons.charms[own!]!.name, says: [], first: at[0]![0],
      at: Object.fromEntries(at) };
  }
  // What a place would be with a charm more on what stands there, or with the charm alone.
  private grafted({ slot, spell, charm }: NonNullable<Offered['slots']>[number], n: number, says: string): [string, BuildLine] {
    const { pack } = this, signs = slot === 'signature';
    const own = signs ? HallPack.signature : slotNames.indexOf(slot);
    const of = spell ?? (signs ? pack.stood(own) ?? HallPack.first : undefined);
    const here = spell && !signs ? pack.at(spell) : own, name = spell && HallLessons.all[spell].name;
    // The first spell is one in both of its places, and so is what is put on it.
    const both = spell === HallPack.first && !pack.stood(HallPack.signature) && pack.at(spell) >= 0 ? ' In both its places.' : '';
    const cell = `place-${here < 0 ? own : here}`, named = HallLessons.charms[charm!]?.named[slot];
    return [cell, of ? { says: HallPlaces.of(of, slot)!.says,
      charms: [...this.on(of, slot), spell ? BuildTelling.charm(charm!, says) : says],
      offered: { n, card: name ? `${name}: ${BuildTelling.lower(says)}${both}` : says, name: HallLessons.all[of as SpellId].name,
        dots: this.charms(of).length + (signs ? this.ways : 0) + 1 } }
      : { says, charms: [], offered: { n, card: `An empty place: ${BuildTelling.lower(says)}`, name: named ?? '', dots: 0 } }];
  }
  private static lower(says: string): string { return says.charAt(0).toLowerCase() + says.slice(1); }
  // A charm by its name, and what it does.
  private static charm(charm: CharmName, says: string): string {
    return `${HallLessons.charms[charm]?.name ?? HallLessons.signature[charm]?.name ?? Words.upper(charm)}: ${BuildTelling.lower(says)}`;
  }
  // What it asked done, by the game's own acts: why not, where it could not be.
  does(asked: BuildAsked): string | undefined {
    const { pack } = this;
    if ('turns' in asked) {
      if (!pack.thing(asked.turns)?.equipped) { return pack.wears(asked.turns); }
      pack.doffs(asked.turns);
      return undefined;
    }
    if ('leaves' in asked) { pack.leaves(asked.leaves); return undefined; }
    const n = BuildTelling.number(asked.at);
    return this.socket(asked.puts) ? pack.sets(asked.puts, n) : pack.puts(asked.puts, n);
  }
  static number(cell: string): number { return Number(cell.split('-')[1]); }
  // The places in the order that they are told in, a second in one slot being after the first.
  private get cells(): { n: number; slot: SlotName }[] {
    const all = this.pack.sockets.map((_, n) => ({ n, slot: HallPack.slot(n) }));
    return [...all.slice(0, 2), ...all.slice(HallPack.second), ...all.slice(2, HallPack.second),
      { n: HallPack.signature, slot: 'signature' }];
  }
  get told(): BuildTold {
    const { pack, pack: { armed } } = this, places = armed ? [] : this.cells.map(c => this.place(c));
    const standing = new Set(places.map(p => p.thing)), set = new Set(pack.sockets.map(s => s.charm));
    const spells = armed ? [] : pack.known.filter(id => !standing.has(id));
    const all = pack.things.filter(i => !standing.has(i.id) && !set.has(i.id)), order = all.map(i => this.rank(i));
    const mine = all.map((i, n) => ({ i, by: order[n]! })).filter(({ by }) => by < 9).sort((a, b) => a.by - b.by);
    const things = [...pack.known.filter(() => !armed), ...pack.things.map(i => i.id)].map(id => this.thing(id));
    const lone = armed ? [] : this.cells.flatMap(({ n, slot }) => this.alone(n, slot) ?? []);
    return { places, kept: [...spells, ...mine.map(({ i }) => i.id)],
    things: Object.fromEntries([...things, ...lone, ...armed ? [] : [this.first]].map(t => [t.id, t])) };
  }
  // Tools, then charms, then what could be put on, and what is worn last; and 9, for what is only carried.
  private rank(i: ItemInstance): number {
    const { catalog } = this.pack, { slot, socket } = catalog.get(i.definition);
    return HallPlaces.kind(i.definition) !== 'worn' ? 0 : socket ? 1 : i.equipped ? 3 : slot ? 2 : 9;
  }
  private socket(id: string): boolean {
    const item = this.pack.thing(id);
    return !!item && !!this.pack.catalog.get(item.definition).socket;
  }
  private place({ n, slot }: { n: number; slot: SlotName }): BuildPlace {
    const alone = this.pack.creature.state.charms?.slots?.[slot];
    const of = this.pack.stood(n) ?? (n === HallPack.signature ? BuildTelling.own : alone && n < HallPack.second ? `alone:${slot}` : undefined);
    return { cell: `place-${n}`, slot, when: BuildTelling.when[slot], ...of && { thing: of },
      wants: BuildTelling.wants[slot] };
  }
  // A charm that stands in a place by itself is a thing of its own.
  private alone(n: number, slot: SlotName): BuildThing | undefined {
    const charm = this.pack.creature.state.charms?.slots?.[slot], of = charm && HallLessons.charms[charm];
    const says = of?.alone[slot];
    if (n >= HallPack.second || !says) { return undefined; }
    return { id: `alone:${slot}`, name: of.named[slot] ?? of.name, dots: 0, says: [], stays: true,
      at: { [`place-${n}`]: { says, charms: [] } } };
  }
  // The first spell of all where nothing else is in the signature's place: it stands there as well as where it is, and
  // is not taken from there.
  private get first(): BuildThing {
    const { pack } = this, id = HallPack.first;
    return { id: BuildTelling.own, name: pack.name(id), dots: this.charms(id).length + this.ways, says: [], stays: true,
      acts: true,
      room: this.room(id, pack.at(id) < 0 ? 'signature' : HallPack.slot(pack.at(id))),
      at: { [`place-${HallPack.signature}`]: { says: HallPlaces.of(id, 'signature')!.says,
        charms: this.on(id, 'signature') } } };
  }
  // A way that the signature goes off by is a charm of its place, and is seen on whatever stands there.
  private get ways(): number { return this.pack.creature.state.charms?.slots?.signature ? 1 : 0; }
  // For how many more charms there is room on a spell in a place: of those alone that do something there.
  private room(id: string, slot: SlotName): number {
    const { base: { level }, state: { charms } } = this.pack.creature, sign = charms?.slots?.signature;
    if (!HallLessons.has(id)) { return 0; }
    const had = [...this.charms(id)], own = had.length, most = Charms.room(charms, level);
    for (const c of Object.keys(HallLessons.charms) as CharmName[]) {
      if (had.length < most && HallPlaces.takes(id, slot, c, { had, sign })) { had.push(c); }
    }
    return had.length - own;
  }
  private charms(id: string): readonly CharmName[] {
    return (this.pack.creature.state.charms?.grafts?.[this.pack.kind(id)] ?? []) as readonly CharmName[];
  }
  // What is on a thing, in a place: each charm by its name, and what it does there.
  private on(id: string, slot: SlotName): string[] {
    const { pack } = this, set = pack.sockets[pack.at(id)]?.charm, own = pack.creature.state.charms?.slots?.signature;
    const sign = slot === 'signature' && own && (HallLessons.signature[own]?.says ?? HallLessons.charms[own]?.alone[slot]);
    return [...sign ? [sign] : [], ...this.charms(id).flatMap(c => {
      const says = HallPlaces.charm(pack.kind(id), slot, c);
      return says ? [BuildTelling.charm(c, says)] : [];
    }), ...set ? [`${pack.name(set)}: ${PackTelling.socketed(pack.catalog.get(pack.kind(set)).socket!)}`] : []];
  }
  private thing(id: string): BuildThing {
    const { pack } = this, item = pack.thing(id), kind = HallPlaces.kind(pack.kind(id));
    const name = Words.upper(pack.name(id)), at = pack.at(id);
    const dots = this.charms(id).length + (pack.sockets[at]?.charm ? 1 : 0)
      + (at === HallPack.signature ? this.ways : 0);
    if (this.socket(id)) { return { id, name, dots, says: [this.worn.says(item!.definition)], at: this.sets(id) }; }
    if (kind !== 'worn') {
      // The first spell is let go by the hand whenever no other is, and so it goes there only in place of another.
      const cells = this.cells.filter(c => HallPlaces.of(pack.kind(id), c.slot)
        && (id !== HallPack.first || c.n !== HallPack.signature || pack.stood(c.n)));
      return { id, name, dots, ...at >= 0 && { room: this.room(id, HallPack.slot(at)) }, says: [], acts: true,
        at: Object.fromEntries(cells.map(c => [`place-${c.n}`, this.line(id, c)])) };
    }
    return { id, name: item?.equipped ? `${name}, worn` : name, dots, at: {}, ...this.wears(id) };
  }
  private line(id: string, { n, slot }: { n: number; slot: SlotName }): BuildLine {
    const { pack } = this, from = pack.at(id), same = from === n, swaps = !same && pack.swaps(id, n);
    const comes = swaps ? pack.stood(n) : !same && from === HallPack.signature ? BuildTelling.own : undefined;
    const then = same || swaps ? undefined : this.then(n, pack.makesRoom(id, n));
    return { says: HallPlaces.of(pack.kind(id), slot)!.says, charms: this.on(id, slot), ...then && { then },
      ...comes && { comes } };
  }
  // What becomes of whatever stands where a thing would come to.
  private then(n: number, room: number): string | undefined {
    const { pack } = this, other = pack.stood(n), slot = HallPack.slot(n);
    const alone = pack.creature.state.charms?.slots?.[slot];
    if (other && room >= 0) { return `${Words.upper(pack.name(other))} moves to "${BuildTelling.when[HallPack.slot(room)]}".`; }
    if (other) { return `${Words.upper(pack.name(other))} goes back among your things.`; }
    if (n === HallPack.signature) { return `${pack.name(HallPack.first)} is not let go by hand.`; }
    const of = alone && HallLessons.charms[alone];
    return of && n < HallPack.second ? `${of.named[slot] ?? of.name} is given up for it.` : undefined;
  }
  // A charm that was found, on each thing that it does something to.
  private sets(id: string): Record<string, BuildLine> {
    const { pack } = this, { socket } = pack.catalog.get(pack.kind(id));
    return Object.fromEntries(pack.sockets.flatMap(({ spell, charm }, n) => {
      if (!spell || pack.another().sets(id, n)) { return []; }
      const then = charm ? `${Words.upper(pack.name(charm))} goes back among your things.` : undefined;
      return [[`place-${n}`, { says: `${pack.name(spell)} ${PackTelling.socketed(socket!)}`, charms: [],
        ...then && { then } }]];
    }));
  }
  private wears(id: string): Pick<BuildThing, 'says' | 'put' | 'not'> {
    const { pack } = this, of = this.worn.told.things[id]!, would = of.would[of.off[0] ?? ''] ?? {};
    const numbers = this.worn.told.numbers.filter(x => would[x.id]).map(x => `${x.label} ${x.value} → ${would[x.id]}`);
    return { says: [of.does, ...numbers].filter(Boolean), ...of.not ? { not: of.not }
      : { put: pack.thing(id)?.equipped ? 'off' as const : 'on' as const } };
  }
  static mage(): BuildTelling { return new BuildTelling(HallPack.mage()); }
}
