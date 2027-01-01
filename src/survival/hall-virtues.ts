import type { CharmName, SlotName } from '../rules/charms';
import type { VirtueName } from '../rules/virtues';
import { HallClock } from './hall-clock';
import { HallSpace } from './hall-space';
import type { Body, Leant, Signature, SpellId } from './hall-types';

// What is done, as anybody can see it on the floor: one stands; or goes; or has foes close about one; or is not
// harmed.
type Deed = 'still' | 'goes' | 'near' | 'whole';
// A virtue as it is played (OR-14370), in the same few parts whichever it is (DR-592): what one is rewarded for doing;
// the conditions of the rules that this lays on one, each in place of the one before it, as it gathers; what comes with
// it as it is taken, where there is room; what is other about the signature; and whether, when it is full, the next
// blow is foreseen, and does nothing but to end that.
interface Leaning { does: Deed; gives: readonly string[]; begins: { slot: SlotName; spell: SpellId; charm?: CharmName }
  | { slot: SlotName; spell?: undefined; charm: CharmName }; signs: Partial<Signature>;
  foresees?: true }
// What they ask of the fight: whoever plays, and the foes there are; and to have a condition of the rules stand on
// whoever plays in place of another, or none.
interface Fight { player: Body; foes(): readonly Body[]; stands(gives?: string, instead?: string): void }

// The virtues of whoever plays, as the clock goes: each gathers while they do what it rewards, and goes faster than it
// came as they do not. No number of what it is worth is here: those are the conditions' own (DR-710).
export class HallVirtues {
  static readonly all: Readonly<Record<VirtueName, Leaning>> = {
    tree: { does: 'still', gives: ['taking_root', 'rooted'], begins: { slot: 'reaction', spell: 'force_shield' },
      signs: { near: 6, back: 6 } },
    moon: { does: 'goes', gives: ['veil_rising', 'veiled'], begins: { slot: 'aura', charm: 'fork' },
      signs: { fills: 4 } },
    sword: { does: 'near', gives: ['drawn', 'white_hot'], begins: { slot: 'area', spell: 'burning_hands' },
      signs: { spread: 1.1, reach: 15, here: true } },
    eye: { does: 'whole', gives: ['watching', 'seeing_through'],
      begins: { slot: 'primary', spell: 'magic_missile', charm: 'fork' }, signs: { seeks: true }, foresees: true },
  };
  // How many seconds it is in gathering, and how many in going.
  private static readonly comes: Readonly<Record<Deed, number>> = { still: 2.5, goes: 6, near: 4, whole: 5 };
  private static readonly lost = 1;
  private static readonly left = 0.25;
  // How near a foe is that is close, and of how many of them it gathers as fast as it can.
  private static readonly close = { far: 2.6, many: 5 } as const;
  // How far each has gathered, from 0 to 1; until which tick it is kept so; and the condition that stands for it.
  private readonly held = new Map<VirtueName, { part: number; until: number; gives?: string }>();
  private hp = 0;
  // Whether the next blow is foreseen now.
  private foresees = false;
  constructor(private readonly fight: Fight) {}
  holds(names: readonly VirtueName[] = []): void {
    for (const name of names) { if (!this.held.has(name)) { this.held.set(name, { part: 0, until: 0 }); } }
  }
  get leant(): readonly Leant[] { return [...this.held].map(([virtue, { part }]) => ({ virtue, part })); }
  // What the signature is with all of them: each changes its own parts of it.
  static signs(names: readonly VirtueName[] = []): Partial<Signature> {
    return Object.assign({}, ...names.map(n => this.all[n].signs)) as Partial<Signature>;
  }
  // goes: whether whoever plays has gone anywhere in this tick.
  on(tick: number, goes: boolean): void {
    const { player, player: { fighter: { hp } } } = this.fight, struck = this.foresees && !player.wards;
    const harmed = hp < this.hp || struck;
    this.hp = hp;
    if (struck) { this.foresees = false; }
    for (const [name, one] of this.held) {
      const { does, gives, foresees } = HallVirtues.all[name];
      const by = this.does(does, { goes, harmed }) / HallVirtues.comes[does];
      const part = one.part + (by || -1 / HallVirtues.lost) / HallClock.ticks;
      // Who has to be whole has little left of it once they are not.
      const most = does === 'whole' && harmed ? HallVirtues.left : 1;
      if (tick >= one.until) { one.part = Math.max(0, Math.min(most, part)); }
      // One step for each condition, and the last of them only when it is full.
      const now = gives[Math.floor(one.part * gives.length + 1e-6) - 1];
      if (foresees && one.part >= 1 && !player.wards) { [player.wards, this.foresees] = [1, true]; }
      if (now !== one.gives) { this.fight.stands(now, one.gives); one.gives = now; }
    }
  }
  // All of them full at once, and for so many seconds, whatever one does.
  fills(seconds: number, tick: number): void {
    for (const one of this.held.values()) { [one.part, one.until] = [1, tick + seconds * HallClock.ticks]; }
  }
  // How much of it is done, from 0 to 1.
  private does(deed: Deed, { goes, harmed }: { goes: boolean; harmed: boolean }): number {
    if (deed === 'still' || deed === 'goes') { return goes === (deed === 'goes') ? 1 : 0; }
    if (deed === 'whole') { return harmed ? 0 : 1; }
    const { close } = HallVirtues, { player: { at } } = this.fight;
    const near = this.fight.foes().filter(f => HallSpace.far(f.at, at) - f.round < close.far);
    return Math.min(1, near.length / close.many);
  }
}
