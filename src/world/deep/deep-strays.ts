import { Draw } from '../land/draw';
import type { DeepContent } from './deep-pacing';
import type { DeepGroup, DeepPurpose } from './deep-purposes';
import type { DeepLayout, DeepLevel, DeepRoom } from './deep-layout';
import { DeepKnown } from './deep-known';
import { DeepSounds } from './deep-sounds';
import { DeepCarried } from './deep-carried';
import { DeepTime } from './deep-time';

// Who strays in by day (OR-10570). What follows the company's dead into a level comes at a dawn (DeepTime), so one that
// had cleared the first level by its second trip, unhurt, found nothing on any trip it made before the next: three in a
// day, each at a cost. By day, once what lived there is dealt with and no newcomers hold it, a lesser band of the
// level's own table may come in while the company is off the level: one after another, each by a die of its own thrown
// each watch (dice, DR-013), so that a third trip in a day may meet something and is never sure to, and no more than
// two in a day. They come to a room on the way through, and leave what little such a band carries.
interface Strays { layout: DeepLayout; level: DeepLevel; beyond: string; held: DeepContent[];
  purpose: DeepPurpose; key: string; pool: DeepGroup[]; bands: string[] }
export class DeepStrays {
  // How many wait beyond the level, one after another.
  static readonly count = 3;
  // In a hundred, each watch of the day the company is off the level.
  static readonly chance = 5;
  static readonly sign = 'Fresh tracks cross the dust at the way onto this level. They were not here this morning.';
  static lines(at: Strays): string[] {
    const ids = Array.from({ length: this.count }, (_, n) => `${at.level.id}_newcomers_by_day${n + 1}`);
    return ids.flatMap((id, n) => this.stray(at, { id, spent: this.spent(at, ids.slice(0, n)) }));
  }
  // The level spent: each room's dwellers dead, put to flight, or met there and left, one of them at least gone; no
  // newcomers in it; and the stray before this one dealt with, and the one before that on another day.
  private static spent(at: Strays, before: string[]): string {
    const homes = at.held.map(c => c.dwellers!.id);
    const last = before.at(-1), older = before.at(-2);
    return [`(${homes.map(id => this.gone(id)).join(' or ')})`,
      ...at.held.map((c, n) => `(${this.gone(homes[n]!)} or been(party, ${c.room.id}))`),
      ...at.bands.map(id => `(at(${id}, ${at.beyond}) or ${this.gone(id)})`),
      ...last ? [this.gone(last)] : [], ...older ? [`deepMoved(${older}) < day(clock)`] : []].join(' and ');
  }
  private static gone(id: string): string { return `(dead(${id}) or routed(${id}))`; }
  private static stray(at: Strays, { id, spent }: { id: string; spent: string }): string[] {
    const { layout, level, beyond, purpose } = at, draw = new Draw(`${at.key}:${id}`);
    const group = draw.pick(at.pool), room = draw.pick(this.rooms(at)), { who, kind } = DeepTime.kind(group);
    const entry = DeepKnown.entry(layout, level)?.id;
    return [...DeepTime.kyr('band', { id, label: group.label, beyond, role: group.role, who,
      count: String(this.lesser(group.count)), rank: '1', temperament: group.temperament }),
    ...entry ? DeepTime.kyr('sign', { id, entry, beyond, sign: this.sign }) : [],
    ...DeepTime.kyr('strays', { id, beyond, level: level.id, to: room, spent, chance: String(this.chance) }),
    ...DeepSounds.lines(layout, { id, room, temperament: group.temperament, ...kind ? { kind } : {} }),
    ...DeepCarried.lines({ id, beyond, purpose, key: `${at.key}:${id}`, kind: kind ?? 'humanoid', depth: level.index })];
  }
  // Half the band the table has, and two at the least where it has two.
  static lesser(count: number): number { return Math.max(Math.min(count, 2), Math.ceil(count / 2)); }
  // Where it may come: a room on the way through the level, else one whose dwellers were dealt with.
  private static rooms(at: Strays): string[] {
    const on: DeepRoom[] = DeepKnown.through(at.layout, at.level)?.rooms.slice(1, -1) ?? [];
    return (on.length ? on : at.held.map(c => c.room)).map(r => r.id);
  }
}
