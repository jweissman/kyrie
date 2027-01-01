import type { Battle } from '../../../src/battle';
import { Content } from '../../../src/content';
import { ItemCatalog } from '../../../src/item-catalog';
import type { Creature } from '../../../src/creature';
import type { Command } from '../../../src/model';
import { HallDraws } from '../../../src/survival/hall-draws';
import { DiveDeeds } from './dive-deeds';
import { DiveFight } from './dive-fight';
import { DivePeril } from './dive-peril';
import { DiveRooms, type Find, type Foes } from './dive-rooms';
import { DiveTelling } from './dive-telling';
import type { Row, Said, Stands } from './dive-told';

// A dive of four people down one floor (OR-14300, DR-711), with nothing drawn: a fight in each room, which goes on by
// itself and stops only where one of them could fall; a thing found between two, which one of them takes and which
// changes what they do; and the stair, or the end of them. The same key and the same answers make the same dive.
export class DiveRun {
  static readonly four = ['warrior', 'cleric', 'thief', 'mage'] as const;
  // What they have learned before they come here; and how often a fight may stop.
  static readonly level = 4;
  private static readonly stops = 2;
  private static readonly binds = 0.5;
  readonly bears = new Map<string, string[]>();
  private readonly rooms: readonly Foes[];
  private readonly finds: readonly Find[];
  private readonly deeds = new DiveDeeds();
  private people: Creature[];
  private at = 0;
  private stops = 0;
  private fought?: DiveFight;
  private get battle(): Battle { return this.fought!.battle; }
  // What an answer to the question that stands would do.
  private answers = new Map<string, () => void>();
  // how: whether a fight stops and asks; and the dice of each room, where they are to be others than the key's own.
  constructor(readonly key: string, private readonly say: (said: Said) => void,
    private readonly how: { asks: boolean; dice?: (room: number) => string } = { asks: true }) {
    const draws = new HallDraws(key);
    [this.rooms, this.finds] = [DiveRooms.rooms(draws), DiveRooms.finds(draws)];
    this.people = DiveRun.four.map(c => new Content(`dive:one:${c}`).createCreature(ItemCatalog.canon, c,
      { raceId: 'human', classId: c, level: DiveRun.level }));
  }
  get up(): readonly Creature[] { return this.people.filter(c => c.state.hp > 0); }
  begins(): void { this.enters(); }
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
      seed: `dive:${key}:${at}:${this.how.dice?.(at) ?? ''}` });
    this.say({ room: { n: at, name, says: `${name.charAt(0).toUpperCase()}${name.slice(1)}. ${wants}.`,
      stands: this.telling.stands(this.battle) } });
    this.goes();
  }
  private goes(): void {
    const { battle } = this;
    while (!battle.view.outcome) {
      if (this.stopped(battle)) { return; }
      this.does(battle.chosen());
    }
    this.people = this.people.map(c => c.state.hp > 0 ? DiveRun.bound(this.fought!.left(c.id)) : c);
    this.passes(battle.view.outcome === 'fighters');
  }
  private does(command: Command): void {
    const { battle } = this, events = this.fought!.step(command), turn = this.telling.turn(battle, command, events);
    if (turn) { this.deeds.saw(turn); this.say({ turn }); }
  }
  private stopped(battle: Battle): boolean {
    if (!this.how.asks || !this.stops) { return false; }
    const fought = this.fought!, asks = DivePeril.asked(battle, fought.again.bind(fought));
    if (!asks) { return false; }
    this.stops--;
    for (const [i, command] of asks.acts.entries()) {
      this.answers.set(String(i), () => { this.does(command); this.goes(); });
    }
    this.say({ asked: asks.asked });
    return true;
  }
  private passes(won: boolean): void {
    if (!won || this.at === this.rooms.length - 1) { this.ends(won); return; }
    const find = this.finds[this.at]!, next = this.rooms[this.at + 1]!;
    for (const { id } of this.up) {
      this.answers.set(id, () => {
        this.bears.set(id, [...this.bears.get(id) ?? [], find.virtue]);
        this.at++;
        this.enters();
      });
    }
    this.say({ asked: { of: 'find', title: find.name, says: [`Whoever bears it ${find.does}.`,
      `Beyond the next door: ${next.name}. ${next.wants}.`, 'They bind their wounds. Who bears it?'],
    rows: this.up.map(c => this.row(c)), stands: this.standing(this.battle) } });
  }
  private row({ id, name }: Creature): Row {
    const has = this.bears.get(id) ?? [];
    return { id, label: name, aside: `${id}${has.length ? `, bears the ${has.join(' and the ')}` : ''}` };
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
  private ends(down: boolean): void {
    const says = this.people.map(({ id, name, state: { hp } }) => `${name} ${this.deeds.told(id)}${hp > 0 ? '' : ', and fell'}.`);
    const all = this.up.length === this.people.length;
    this.say({ ended: { down, title: !down ? 'None of them comes to the stair.'
      : all ? 'All four come to the stair.' : `${this.up.map(c => c.name).join(' and ')} come to the stair.`, says } });
  }
}
