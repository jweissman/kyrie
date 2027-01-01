import type { Battle } from '../battle';
import { Content } from '../content';
import { ItemCatalog } from '../item-catalog';
import type { Creature } from '../creature';
import type { Command } from '../model';
import { HallDraws } from '../survival/hall-draws';
import { DiveDeeds } from './dive-deeds';
import { DiveFight } from './dive-fight';
import { DiveMoved } from './dive-moved';
import { DivePeril } from './dive-peril';
import { DiveRooms, type Find, type Foes } from './dive-rooms';
import { DiveTelling } from './dive-telling';
import type { Row, Said, Stands, Turn } from './dive-told';

// Two stones that were found: how the four were as they were, and what each bore already; and which was taken, and by
// whom, if any was.
export interface Found { two: readonly [Find, Find]; find?: Find; people: readonly Creature[]; bears: ReadonlyMap<string, readonly string[]>;
  stands: readonly Stands[]; to?: string }
// What was answered where a fight stopped: whose turn it was, who could fall, and what was done.
interface Order { room: number; of: string; command: Command }
// How a dive goes. asks: whether a fight stops and asks; dice: those of each room, where they are to be others than the
// key's own; after: that it is another dive over again, from where its stone of that number was found, which is now
// borne by another (to) or left lying, all else being as it was.
export interface Going { asks: boolean; dice?: (room: number) => string;
  after?: { run: DiveRun; find: number; to?: string } }

// A dive of four people down one floor (OR-14300, DR-711), with nothing drawn: a fight in each room, which goes on by
// itself and stops only where one of them could fall; two stones found between two fights, of which one is taken by
// one of them who bears none yet, and changes what they do; and the stair, or the end of them. The same key and the same answers make the same dive.
export class DiveRun {
  static readonly four = DiveTelling.four;
  // What they have learned before they come here; and how often a fight may stop.
  static readonly level = 4;
  private static readonly stops = 2;
  private static readonly binds = 0.8;
  readonly bears = new Map<string, readonly string[]>();
  readonly rooms: readonly Foes[];
  readonly found: Found[] = [];
  deeds = DiveDeeds.none();
  // Whether any of them came to the stair, once it is over.
  down?: boolean;
  private readonly finds: readonly (readonly [Find, Find])[];
  // The four as they come to the first door.
  private readonly fresh: readonly Creature[];
  private readonly orders: Order[] = [];
  private people: Creature[];
  private at = 0;
  private stops = 0;
  private fought?: DiveFight;
  private moved?: DiveMoved;
  private get battle(): Battle { return this.fought!.battle; }
  // What an answer to the question that stands would do.
  private answers = new Map<string, () => void>();
  constructor(readonly key: string, private readonly say: (said: Said) => void,
    private readonly going: Going = { asks: true }) {
    const draws = new HallDraws(key);
    [this.rooms, this.finds] = [DiveRooms.rooms(draws), DiveRooms.finds(draws)];
    this.fresh = DiveRun.four.map(c => new Content(`dive:one:${c}`).createCreature(ItemCatalog.canon, c,
      { raceId: 'human', classId: c, level: DiveRun.level }));
    this.people = [...this.fresh];
  }
  get up(): readonly Creature[] { return this.people.filter(c => c.state.hp > 0); }
  // Everybody by name, and whether they are still up.
  get all(): readonly { id: string; name: string; up: boolean; hp: number }[] {
    return this.people.map(({ id, name, state: { hp } }) => ({ id, name, up: hp > 0, hp }));
  }
  begins(): void {
    const { after } = this.going;
    if (!after) { this.enters(); return; }
    const { run, find, to } = after, { people, bears } = run.found[find]!;
    this.people = [...people];
    for (const [id, has] of bears) { this.bears.set(id, has); }
    this.found.push(...run.found.slice(0, find));
    this.at = find;
    this.deeds = run.deeds.upTo(find + 1);
    this.orders.push(...run.orders.filter(o => o.room > find));
    this.gives(run.found[find]!.find, to);
  }
  takes(id: string): void {
    const does = this.answers.get(id);
    if (!does) { return; }
    this.answers.clear();
    does();
  }
  // Those who fell in a room before this one.
  private fell: readonly Stands[] = [];
  private get telling(): DiveTelling { return new DiveTelling(new Map(this.rooms[this.at]!.who.map(({ one }, i) => [this.foe(i), one])), this.bears,
      this.fell); }
  private foe(n: number): string { return `foe-${this.at}-${n}`; }
  private enters(): void {
    const { at, rooms, key } = this, { name, wants, who } = rooms[at]!;
    const theirs = who.map(({ kind, varies }, i) => new Content(`dive:${key}:${at}:${i}`)
      .createCreature(ItemCatalog.canon, this.foe(i), { raceId: kind, ...varies && { variations: [varies] } }));
    this.fell = this.people.filter(c => c.state.hp <= 0).map(({ id, name, base: { maxHp } }) => ({ id, name, of: id,
      ours: true, hp: 0, most: maxHp, front: false, bears: this.bears.get(id) ?? [] }));
    this.stops = DiveRun.stops;
    this.moved = new DiveMoved(this.bears);
    this.fought = new DiveFight({ ours: this.up, theirs, bears: this.bears,
      seed: `dive:${key}:${at}:${this.going.dice?.(at) ?? ''}` });
    this.say({ room: { n: at, name, says: `${name.charAt(0).toUpperCase()}${name.slice(1)}. ${wants}.`,
      stands: this.telling.stands(this.battle) } });
    this.goes();
  }
  private goes(): void {
    const { battle } = this;
    while (!battle.view.outcome) {
      if (this.stopped(battle)) { return; }
      const ordered = this.ordered(battle), command = ordered ?? battle.chosen();
      this.does(command, ordered || this.going.dice ? undefined : this.moved!.of(battle, command));
    }
    this.people = this.people.map(c => c.state.hp > 0 ? this.bound(this.fought!.left(c.id)) : c);
    this.passes(battle.view.outcome === 'fighters');
  }
  private does(command: Command, stone?: Turn['stone']): void {
    const { battle, at } = this, events = this.fought!.step(command), turn = this.telling.turn(battle, command, events);
    if (turn) { this.deeds.saw(at, turn); this.say({ turn: { ...turn, ...stone && { stone } } }); }
  }
  // What was answered in the dive that this one is over again, done once more where the same is asked: on the same
  // one's turn, of the same one in danger. With other dice nothing is ordered.
  private ordered(battle: Battle): Command | undefined {
    const { orders, at, going: { after, dice } } = this, { actor } = battle.view;
    if (!after || dice || !orders.some(o => o.room === at && o.command.actor === actor)) { return undefined; }
    const fought = this.fought!, asks = DivePeril.asked(battle, fought.again.bind(fought));
    const n = asks ? orders.findIndex(({ room, of, command: c }) => room === at && of === asks.of
      && asks.acts.some(a => a.actor === c.actor && a.ability === c.ability && a.target === c.target)) : -1;
    return n < 0 ? undefined : orders.splice(n, 1)[0]!.command;
  }
  private stopped(battle: Battle): boolean {
    if (!this.going.asks || !this.stops) { return false; }
    const fought = this.fought!, asks = DivePeril.asked(battle, fought.again.bind(fought));
    if (!asks) { return false; }
    this.stops--;
    for (const [i, command] of asks.acts.entries()) {
      this.answers.set(String(i), () => {
        this.orders.push({ room: this.at, of: asks.of, command });
        this.does(command);
        this.goes();
      });
    }
    this.say({ asked: asks.asked });
    return true;
  }
  private passes(won: boolean): void {
    if (!won || this.at === this.rooms.length - 1) { this.ends(won); return; }
    const two = this.finds[this.at]!, { after } = this.going;
    this.found.push({ two, people: this.people, bears: new Map(this.bears), stands: this.standing(this.battle) });
    if (after) { const { find, to } = after.run.found[this.at] ?? {}; this.gives(find, to); return; }
    if (!this.free.length) { this.gives(); return; }
    for (const find of two) { this.answers.set(find.virtue, this.offers.bind(this, find)); }
    this.say({ asked: { of: 'find', title: 'Two stones lie together',
      says: ['They rest, and bind their wounds. One of the two may be taken.', this.beyond],
      rows: two.map(({ virtue, name, does }): Row => ({ id: virtue, label: name, aside: does })),
      stands: this.standing(this.battle) } });
  }
  // Nobody bears two of them.
  private get free(): readonly Creature[] { return this.up.filter(c => !this.bears.has(c.id)); }
  private get beyond(): string {
    const { name, wants } = this.rooms[this.at + 1]!;
    return `Beyond the next door: ${name}. ${wants}.`;
  }
  private offers(find: Find): void {
    for (const { id } of this.free) { this.answers.set(id, this.gives.bind(this, find, id)); }
    this.say({ asked: { of: 'find', title: find.name, says: [`Whoever bears it ${find.does}.`, this.beyond,
      'Who bears it?'], rows: this.free.map(({ id, name }): Row => ({ id, label: name, aside: id })),
    stands: this.standing(this.battle) } });
  }
  // One of them takes the stone, where they are up, or both are left lying; and they go on.
  private gives(find?: Find, to?: string): void {
    const bearer = find && this.up.some(c => c.id === to) ? to : undefined;
    const { two, people, bears, stands } = this.found[this.at] ?? this.going.after!.run.found[this.at]!;
    this.found[this.at] = { two, people, bears, stands, ...bearer && { find, to: bearer } };
    if (bearer) { this.bears.set(bearer, [find!.virtue]); }
    this.at++;
    this.enters();
  }
  // The four as they are once their wounds are bound.
  private standing(battle: Battle): Stands[] {
    return this.telling.stands(battle).filter(s => s.ours)
      .map(s => ({ ...s, hp: this.people.find(c => c.id === s.id)!.state.hp }));
  }
  // Between two fights whoever is still up rests: they have their strength again, and most of the life that they lost.
  private bound({ id, state: { hp }, base: { maxHp } }: Creature): Creature {
    const fresh = this.fresh.find(c => c.id === id)!;
    return { ...fresh, state: { ...fresh.state, hp: hp > 0 ? hp + Math.floor((maxHp - hp) * DiveRun.binds) : 0 } };
  }
  // Who came to the stair, as it is said.
  get came(): string {
    const { up, people } = this;
    return !this.down ? 'None of them comes to the stair.' : up.length === people.length ? 'All four come to the stair.'
      : `${DiveTelling.list(up.map(c => c.name))} ${up.length === 1 ? 'comes' : 'come'} to the stair.`;
  }
  private ends(down: boolean): void {
    this.down = down;
    const says = this.all.map(({ id, name, up }) => `${name} ${this.deeds.told(id)}${up ? '' : ', and fell'}.`);
    this.say({ ended: { down, title: this.came, says, rows: [] } });
  }
}
