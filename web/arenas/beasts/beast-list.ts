import { Beasts } from './beasts';
import type { Beast } from './kinds';
import { Peoples, type Member } from './peoples';
import { BeastRule, type Creature, type Ruled } from './rule';

// A creature, and how it is made; own: it is one of the game's own.
export interface Made extends Ruled { name: string; own: boolean }
// What one of them is drawn from: a beast's measures, or a people and what one of it holds and wears.
export interface Model { beast?: Beast; people?: string; member?: Member }
// A body that is told by its own measures, and every creature that is made as it is.
export interface Form extends Model { id: string; name: string; made: readonly Made[] }
export interface Kind { name: string; forms: readonly Form[] }
type Listed = Creature & { own?: true };

// Every body there is in the round, under its kind; and the creatures that have none yet (DR-714).
export class BeastList {
  private static readonly kinds = [['four', 'On four legs'], ['two', 'On two legs'], ['bird', 'Birds and bats'],
    ['snake', 'Serpents and worms']] as const;
  // Those who are met by their trade, and are of no people of their own.
  private static readonly trades = ['villager', 'guard', 'bandit'];
  // Those who are in the hall, or about a town, though no creature is made as they are.
  private static readonly hall = ['slinger', 'pigeon', 'gull'];
  readonly kinds: readonly Kind[];
  readonly made: readonly Made[];
  constructor(all: readonly Listed[]) {
    this.made = all.map(c => ({ ...BeastRule.of(c), name: c.name, own: !!c.own }));
    const beasts = Object.entries(Beasts.all).map(([id, beast]) => ({ ...this.form(id), beast }))
      .filter(f => f.made.length || BeastList.hall.includes(f.id));
    const people = Peoples.names.map((id): Form => ({ ...this.form(id), people: id })).filter(f => f.made.length);
    const trades = BeastList.trades.map((id): Form =>
      ({ id, name: BeastList.titled(id), made: [], people: Peoples.met[id]!.people, member: Peoples.met[id] }));
    this.kinds = [...BeastList.kinds.map(([kind, name]): Kind =>
      ({ name, forms: beasts.filter(f => f.beast.kind === kind) })), { name: 'People', forms: [...people, ...trades] }];
  }
  private form(id: string): Form {
    return { id, name: BeastList.titled(id), made: this.made.filter(m => m.as === id && m.how !== 'not') };
  }
  static titled(id: string): string {
    const plain = id.replaceAll('_', ' ');
    return plain[0]!.toUpperCase() + plain.slice(1);
  }
  get forms(): readonly Form[] { return this.kinds.flatMap(k => k.forms); }
  // How one creature is drawn, which has the size, the colours and the arms that its own name and type give it.
  static model({ beast, as, arms }: Made): Model {
    return beast ? { beast } : { people: as, member: { arms, soldier: !!arms } };
  }
  // How many of the books' creatures, or of the game's own, have a body; and how many there are.
  count(own: boolean): readonly [drawn: number, all: number] {
    const all = this.made.filter(m => m.own === own);
    return [all.filter(m => m.how !== 'not').length, all.length];
  }
  // Those with none, by what it is that has to be made for them, the most wanted first.
  get wanting(): readonly (readonly [what: string, names: readonly string[]])[] {
    const all: Record<string, string[]> = {};
    for (const { how, body, lacks, name } of this.made) {
      if (how === 'not') { (all[lacks.join(', ') || BeastList.bodies[body] || body] ??= []).push(name); }
    }
    return Object.entries(all).sort(([, a], [, b]) => b.length - a.length);
  }
  private static readonly bodies: Readonly<Record<string, string>> = { shapeless: 'a body of no shape',
    armed: 'a body of many arms', insect: 'an insect’s body', spider: 'a spider’s body', swimmer: 'a fish’s body',
    swarm: 'a swarm', dragon: 'a dragon’s body' };
}
