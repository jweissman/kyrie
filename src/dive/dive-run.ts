import type { Battle } from '../battle';
import { Content } from '../content';
import { ItemCatalog } from '../item-catalog';
import type { Creature } from '../creature';
import type { Command } from '../model';
import { HallDraws } from '../survival/hall-draws';
import { DiveDeeds } from './dive-deeds';
import { DiveFight } from './dive-fight';
import { DivePeril } from './dive-peril';
import { DiveRooms, type Find, type Foes } from './dive-rooms';
import { DiveTelling } from './dive-telling';
import type { Row, Said, Stands } from './dive-told';

// A thing that was found: how the four were as it was, what each bore already, and who took it, if anybody did.
export interface Found { find: Find; people: readonly Creature[]; bears: ReadonlyMap<string, readonly string[]>;
  stands: readonly Stands[]; to?: string }
// What was answered where a fight stopped: whose turn it was, who could fall, and what was done.
interface Order { room: number; of: string; command: Command }
// How a dive goes. asks: whether a fight stops and asks; dice: those of each room, where they are to be others than the
// key's own; after: that it is another dive over again, from where its stone of that number was found, which is now
// borne by another (to) or left lying, all else being as it was.
export interface Going { asks: boolean; dice?: (room: number) => string;
  after?: { run: DiveRun; find: number; to?: string } }

// A dive of four people down one floor (OR-14300, DR-711), with nothing drawn: a fight in each room, which goes on by
// itself and stops only where one of them could fall; a thing found between two, which one of them takes and which
// changes what they do; and the stair, or the end of them. The same key and the same answers make the same dive.
export class DiveRun {
  static readonly four = ['warrior', 'cleric', 'thief', 'mage'] as const;
  // What they have learned before they come here; and how often a fight may stop.
  static readonly level = 4;
  private static readonly stops = 2;
  private static readonly binds = 0.5;
  readonly bears = new Map<string, readonly string[]>();
  readonly rooms: readonly Foes[];
  readonly found: Found[] = [];
  deeds = DiveDeeds.none();
  // Whether any of them came to the stair, once it is over.
  down?: boolean;
  private readonly finds: readonly Find[];
  private readonly orders: Order[] = [];
  private people: Creature[];
  private at = 0;
  private stops = 0;
  private fought?: DiveFight;
  private get battle(): Battle { return this.fought!.battle; }
  // What an answer to the question that stands would do.
  private answers = new Map<string, () => void>();
  constructor(readonly key: string, private readonly say: (said: Said) => void,
    private readonly going: Going = { asks: true }) {
    const draws = new HallDraws(key);
    [this.rooms, this.finds] = [DiveRooms.rooms(draws), DiveRooms.finds(draws)];
    this.people = DiveRun.four.map(c => new Content(`dive:one:${c}`).createCreature(ItemCatalog.canon, c,
      { raceId: 'human', classId: c, level: DiveRun.level }));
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
    this.gives(to);
  }
  takes(id: string): void {
    const does = this.answers.get(id);
    if (!does) { return; }
    this.answers.clear();
    does();
  }
  private get telling(): DiveTelling { return new DiveTelling(this.rooms[this.at]!.one, this.bears); }
  private enters(): void {
    const { at, rooms, key } = this, { name, wants, who } = rooms[at]!;
    const theirs = who.map((raceId, i) => new Content(`dive:${key}:${at}:${i}`)
      .createCreature(ItemCatalog.canon, `foe-${at}-${i}`, { raceId }));
    this.stops = DiveRun.stops;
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
      this.does(this.ordered(battle) ?? battle.chosen());
    }
    this.people = this.people.map(c => c.state.hp > 0 ? DiveRun.bound(this.fought!.left(c.id)) : c);
    this.passes(battle.view.outcome === 'fighters');
  }
  private does(command: Command): void {
    const { battle, at } = this, events = this.fought!.step(command), turn = this.telling.turn(battle, command, events);
    if (turn) { this.deeds.saw(at, turn); this.say({ turn }); }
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
    const find = this.finds[this.at]!, next = this.rooms[this.at + 1]!, { after } = this.going;
    this.found.push({ find, people: this.people, bears: new Map(this.bears), stands: this.standing(this.battle) });
    if (after) { this.gives(after.run.found[this.at]?.to); return; }
    const free = this.up.filter(c => !this.bears.has(c.id));
    if (!free.length) { this.gives(); return; }
    for (const { id } of free) { this.answers.set(id, this.gives.bind(this, id)); }
    this.say({ asked: { of: 'find', title: find.name, says: [`Whoever bears it ${find.does}.`,
      `Beyond the next door: ${next.name}. ${next.wants}.`, 'They bind their wounds. Who bears it?'],
    rows: free.map(({ id, name }): Row => ({ id, label: name, aside: id })), stands: this.standing(this.battle) } });
  }
  // The stone goes to one of them, where they are up, or is left lying; and they go on.
  private gives(to?: string): void {
    const bearer = this.up.some(c => c.id === to) ? to : undefined, find = this.finds[this.at]!;
    const had = this.found[this.at] ?? this.going.after!.run.found[this.at]!;
    this.found[this.at] = { ...had, to: bearer };
    if (bearer) { this.bears.set(bearer, [...this.bears.get(bearer) ?? [], find.virtue]); }
    this.at++;
    this.enters();
  }
  // The four as they are once their wounds are bound.
  private standing(battle: Battle): Stands[] {
    return this.telling.stands(battle).filter(s => s.ours)
      .map(s => ({ ...s, hp: this.people.find(c => c.id === s.id)!.state.hp }));
  }
  // Between two fights whoever is still up binds their wounds, and has back a part of what they have lost.
  private static bound(one: Creature): Creature {
    const { state: { hp }, base: { maxHp } } = one;
    return hp > 0 ? { ...one, state: { ...one.state, hp: hp + Math.floor((maxHp - hp) * DiveRun.binds) } } : one;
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
