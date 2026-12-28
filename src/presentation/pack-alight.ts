import type { Act, ItemRow, Screen } from './screen-types';
import type { Choice } from './choice-list';
import { FictionalTime } from '../time';

type Alight = NonNullable<Screen['expedition']['alight']>[number];
// A flame borne, shown in the pack of whoever carries it, with what it has left (OR-6187: a torch lit is spent from the
// pack, a lantern lit stood there as if cold, and the light was said only in the provisions). A lantern carried is said
// to be lit on its own row; a torch or a candle, spent as it is lit, has a row of its own. By day it is out, and kept
// for the dark. Putting it out for good is done there, with the light it is of (OR-12932): a row of the company's own,
// it had stood on two pages of three, wherever they were, for an act that spends the light and is seldom wanted.
export class PackAlight {
  static rows(screen: Screen, owner: string): Choice[] {
    return this.of(screen, owner).filter(a => !this.vessel(screen, a)).map((a, i) => ({
      id: `alight:${owner}:${a.kind}:${i}`, label: this.named(a),
      tone: 'item' as const, ...a.out === true ? this.left(a) && { note: this.left(a)! } : { note: this.note(a) } }));
  }
  // The commands that put a light out, each held in a pack here, and so no row of the place's.
  static held(screen: Screen): Set<string> {
    return new Set(this.owners(screen).filter(o => this.of(screen, o).length)
      .flatMap(o => this.doused(screen, o)).flatMap(a => a.command ?? []));
  }
  // The act that puts out the light one of them carries, among the company's own.
  static doused(screen: Screen, owner: string): Act[] {
    const ref = screen.party.find(m => m.id === owner)?.ref;
    return ref === undefined ? [] : [...screen.camp, ...screen.unplaced].flatMap(a => a.children ?? [a])
      .filter(a => a.does === 'douse_light' && a.binds?.carrier === ref);
  }
  // A lantern carried that burns: what it has left, in place of its own note.
  static lit(screen: Screen, item: ItemRow): string | undefined {
    const a = this.of(screen, item.owner).find(x => x.kind === item.kind);
    return a && this.vessel(screen, a) ? this.note(a) : undefined;
  }
  // Whose packs there are: those that hold things, and those that hold only a flame.
  static owners(screen: Screen): string[] {
    return [...new Set([...screen.items.map(i => i.owner), ...this.all(screen).map(a => a.owner)])];
  }
  static whose(screen: Screen, owner: string): string {
    const carrier = screen.items.find(i => i.owner === owner)?.ownerName;
    return carrier ?? screen.party.find(m => m.id === owner)?.name ?? owner;
  }
  // What one carries, a lantern that burns said to be lit, with what it has left.
  static carried(screen: Screen, owner: string): ItemRow[] {
    return screen.items.filter(i => i.owner === owner).map(i => {
      const lit = this.lit(screen, i);
      return lit ? { ...i, kept: lit, acts: [...i.acts, ...this.doused(screen, owner)] } : i;
    });
  }
  private static of(screen: Screen, owner: string): Alight[] {
    return this.all(screen).filter(a => a.owner === owner);
  }
  // A screen drawn without its provisions (a pack alone, in a spec) holds no flame.
  private static all(screen: Screen): Alight[] {
    return (screen.expedition as Screen['expedition'] | undefined)?.alight ?? [];
  }
  private static vessel(screen: Screen, a: Alight): boolean {
    return a.kind === 'lantern' && screen.items.some(i => i.owner === a.owner && i.kind === 'lantern');
  }
  private static note(a: Alight): string {
    const state = a.out === 'fallen' ? 'out: it fell with its bearer' : a.out ? 'ready for the dark' : 'alight';
    return [state, this.left(a)].filter(Boolean).join(' · ');
  }
  private static named(a: Alight): string {
    return a.out === 'fallen' ? `A fallen ${a.kind}` : a.out ? `A ${a.kind} kept for the dark` : `A lit ${a.kind}`;
  }
  private static left(a: Alight): string | undefined {
    return a.left === undefined ? undefined : `${FictionalTime.spoken(a.left / FictionalTime.minutesPerTick)} left`;
  }
}
