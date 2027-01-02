import { Coats } from '../rules/coats';
import type { Held } from '../survival/hall-held';
import { HallJoins, type Join } from '../survival/hall-joins';
import { HallLessons } from '../survival/hall-lessons';
import { HallSentence, type Word } from '../survival/hall-sentence';
import type { Term } from '../survival/hall-terms';
import type { Did, HallWork } from '../survival/hall-work';

// What a slot has done in the last minute, by what it is for: how many or how much of that (most, says), and what else
// there is to say of it (more); and how much of the greatest, or of all there was, that is.
export interface PackDid { most: string; says: string; more?: string; part: number }
// One slot uses what another has made: from a word of the one to a word of the other, and how often it has of late.
export interface PackJoin { from: string; at: Term; to: string; with: Term; of: Join['of']; says: string; times: number }
type Lane = Held & { words: readonly Word[] };

// The last minute's work of the slots, told for the page (OR-14378). A ward is for the blows that it takes; what harms
// is for its harm; and what does none of itself is for those whom it holds, throws, or has slide.
export class PackWork {
  constructor(private readonly work: HallWork, private readonly lanes: readonly Lane[]) {}
  get says(): string {
    const n = this.work.fallen;
    return `In the last minute ${n ? PackWork.number(n) : 'none'} of them fell.`;
  }
  private static number(n: number): string { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
  private static key({ slot, spell, alone }: Held): string {
    return slot === 'signature' ? slot : spell ?? `${slot}:${alone ?? ''}`;
  }
  private static readonly took: Readonly<Record<string, string>> = { force_shield: 'blows taken',
    invulnerability: 'spells stopped', protection_from_arrows: 'shafts stopped', 'reaction:fork': 'blows shared',
    'aura:fork': 'struck in your place', 'area:fork': 'struck in your place' };
  private static readonly met: Readonly<Partial<Record<Term, string>>> = { hold: 'held', slip: 'made to slide',
    push: 'thrown', pull: 'drawn in' };
  private kind(held: Lane): 'harm' | 'took' | 'met' | undefined {
    const { slot, spell } = held;
    if (PackWork.took[PackWork.key(held)]) { return 'took'; }
    return !spell ? undefined : slot === 'signature' || HallJoins.harm(spell).length ? 'harm' : 'met';
  }
  private did(held: Lane): Did { return this.work.of(PackWork.key(held)); }
  of(held: Lane): PackDid | undefined {
    const kind = this.kind(held);
    if (!kind) { return undefined; }
    const did = this.did(held), { harm, harmed, took } = did, n = did[kind], { number } = PackWork;
    const all = kind === 'took' ? took + this.work.hurt : this.lanes.filter(l => this.kind(l) === kind)
      .reduce((most, l) => Math.max(most, this.did(l)[kind]), 0);
    const word = PackWork.met[held.words.find(w => PackWork.met[w.is])?.is ?? 'push']!;
    return { most: number(n), part: all ? n / all : 0,
      says: kind === 'harm' ? `harm, to ${number(harmed)}` : kind === 'took' ? PackWork.took[PackWork.key(held)]! : word,
      ...kind !== 'harm' && harm && { more: `and ${number(harm)} harm` } };
  }
  // The word of a sentence that uses what another lane made: what has it go on, its harm that sets that off, its throw,
  // or all whom it strikes at once.
  private static uses({ of, carries, by }: Join, words: readonly Word[]): Term | undefined {
    if (carries) { return this.first(words, ['leaps', 'parts']); }
    if (of === 'heap') { return words.find(w => w.part === 'whom')?.is; }
    const sets = HallJoins.harm(by).filter(h => Coats.kinds[of].sets.includes(h)).map(h => HallSentence.harms[h]!);
    return this.first(words, sets) ?? this.first(words, ['push', 'pull', 'sonic']);
  }
  private static first(words: readonly Word[], all: readonly Term[]): Term | undefined {
    return words.find(w => all.includes(w.is))?.is;
  }
  private static says({ of, carries }: Join, times: number): string {
    const how = carries ? 'Carried on' : of === 'heap' ? 'Struck together' : of === 'rimed' ? 'Broken' : 'Set alight';
    return `${how}${times ? `, ${times === 1 ? 'once' : `${this.number(times)} times`}` : ', not yet'}`;
  }
  get joins(): PackJoin[] {
    const spells = this.lanes.filter(l => l.slot !== 'signature' && l.spell);
    const goes = spells.some(l => l.spell === 'magic_missile' && l.words.some(w => ['leaps', 'parts'].includes(w.is)));
    return HallJoins.between(spells.map(l => l.spell!), goes).flatMap((join): PackJoin[] => {
      const from = spells.find(l => l.spell === join.from)!, to = spells.find(l => l.spell === join.by)!;
      const times = this.work.used(join, join.from, join.by);
      const at = join.of === 'heap' ? PackWork.first(from.words, ['push', 'pull', 'hold']) : join.of;
      const uses = PackWork.uses(join, to.words);
      return at && uses ? [{ from: PackWork.lane(from), at, to: PackWork.lane(to), with: uses, of: join.of, times,
        says: PackWork.says(join, times) }] : [];
    });
  }
  // Which lane of the page each is.
  static lane({ slot, place }: Pick<Held, 'slot' | 'place'>): string { return place === undefined ? slot : `spell-${place}`; }
  // What could stand in a slot that has nothing: any spell, which then goes off when the slot says; and one of those
  // that are made for it.
  static could(slot: Held['slot']): string {
    const one = { primary: 'magic_missile', area: 'fireball', aura: 'flaming_sphere', reaction: 'force_shield',
      signature: 'magic_missile' } as const;
    return `Room for a spell, such as ${HallLessons.all[one[slot]].name}, or a charm.`;
  }
}
