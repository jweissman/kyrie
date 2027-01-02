import type { Charmed, SlotName } from '../rules/charms';
import { HallNames } from './hall-names';
import type { HallRun } from './hall-run';
import type { FoeKind, Place, SpellId } from './hall-types';

// A foe as it stood: its kind, whether it is a great one, its number, where it was, and its hit points.
export type KeptFoe = readonly [kind: FoeKind, great: boolean, n: number, x: number, y: number, hp: number];
// How a run stood at a moment of it, in plain values: when it was, and where whoever played was; what they had come to,
// learned and found; who was there; and what lay on the floor. Another run is taken up from it (HallRun.resumes), by
// whoever looks at the hall late in a run or measures it there (scripts/survival/hall-late.ts).
// charms: what was grafted on each spell, and what stands alone in a slot.
// places: where each of the spells and the tools stands.
// primary: the spell that has taken the missile's place, and goes off as often as that slot has it.
// holds: what the signature lets go is ready.
// left: how much there is yet in each vessel, where that is not all of it.
// whole: no blow brings whoever plays down, for a run that is to be looked at for long.
export interface Kept { tick: number; at: Place; level: number; got: number; spells: readonly string[];
  found: readonly string[]; foes: readonly KeptFoe[]; gold: readonly Place[];
  things: readonly (readonly [of: string, x: number, y: number])[]; whole?: true;
  places?: Readonly<Record<string, SlotName>>; charms?: Charmed; primary?: SpellId; holds?: true;
  left?: Readonly<Record<string, number>> }

export class HallKept {
  private static round(n: number): number { return Math.round(n * 100) / 100; }
  private static place([x, y]: Place): [number, number] { return [this.round(x), this.round(y)]; }
  static of({ fight, fight: { tick, player, foes }, level, got, pack, arms, sparks, things, stands }: HallRun): Kept {
    const { charms } = pack.creature.state;
    return { tick, at: this.place(player.at), level, got,
      spells: [...pack.sockets.flatMap(s => s.spell && s.spell !== 'magic_missile' ? s.spell : []),
        ...charms?.signs ? [charms.signs] : [], ...arms],
      places: Object.fromEntries(stands.map(s => [s.of, s.slot])), charms, left: fight.slots.left,
      found: pack.things.filter(i => i.id.startsWith('found-')).map(i => i.definition),
      foes: foes.filter(f => f.fighter.hp > 0 && !fight.over).map(({ kind = 'rat', great = false, at, fighter }) =>
        [kind, great, this.number(fighter.id), ...this.place(at), fighter.hp]),
      gold: sparks.lying.filter(s => !s.comes).map(s => this.place(s.at)),
      things: things.lying.map(({ of, at }) => [of, ...this.place(at)]) };
  }
  // The number of a foe, which is at the end of its name.
  private static number(id: string): number { return id === HallNames.you ? 0 : Number(id.split('-').at(-1)); }
}
