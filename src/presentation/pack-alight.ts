import type { ItemRow, Screen } from './screen-types';
import type { Choice } from './choice-list';
import { FictionalTime } from '../campaign/fictional-time';

type Alight = NonNullable<Screen['expedition']['alight']>[number];
// A flame burning in the dark, shown in the pack of whoever carries it, with what it has left (OR-6187: a torch lit is
// spent from the pack, a lantern lit stood there as if cold, and the light was said only in the provisions). A lantern
// carried is said to be lit on its own row; a torch or a candle, spent as it is lit, has a row of its own. Neither is
// a thing to do anything with here: putting a light out is the company's own act.
export class PackAlight {
  static rows(screen: Screen, owner: string): Choice[] {
    return this.of(screen, owner).filter(a => !this.vessel(screen, a)).map((a, i) => ({
      id: `alight:${owner}:${a.kind}:${i}`, label: `A lit ${a.kind}`, tone: 'item' as const, note: this.note(a) }));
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
      return lit ? { ...i, kept: lit } : i;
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
    return a.left === undefined ? 'alight' : `alight · ${FictionalTime.spoken(a.left / FictionalTime.minutesPerTick)} left`;
  }
}
