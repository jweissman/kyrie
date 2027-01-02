import { HandToEyeReads, type Read } from './hand-to-eye-reads';

export interface Line { place: string; act: string; line: number; reads: Read[] }
// What each act was last kept at: its first sign and the whole of it, each the middle of its tries, in milliseconds.
export type HandKept = Readonly<Record<string, { sign: number; whole?: number }>>;

// The numbers of the hand to the eye as they are kept (hand-to-eye.json), which only go down (DR-744).
export class HandToEyeKept {
  // How far over one may be and be the same still: no try falls twice alike among the frames of a screen.
  private static readonly slack = { part: 1.25, ms: 20, many: 2 } as const;
  // The one act that is told as a number of pictures, and not in milliseconds.
  static readonly many = 'how many over 25 ms';
  static named({ place, act }: Line): string { return `${place}: ${act}`; }
  private static middle(reads: readonly Read[], of: 'sign' | 'whole'): number {
    return Math.round(HandToEyeReads.middle(reads.map(r => r[of] ?? Infinity)));
  }
  static of(all: readonly Line[]): HandKept {
    return Object.fromEntries(all.map(line => {
      const sign = this.middle(line.reads, 'sign'), whole = this.middle(line.reads, 'whole');
      return [this.named(line), { sign, ...Number.isFinite(whole) && { whole } }];
    }));
  }
  // Which of them are slower than they were kept at, and by what.
  static over(kept: HandKept, now: HandKept): string[] {
    const { part, ms, many } = this.slack;
    return Object.entries(now).flatMap(([act, one]) => (['sign', 'whole'] as const).flatMap(of => {
      const was = kept[act]?.[of], is = one[of] ?? Infinity, over = act.endsWith(this.many) ? many : ms;
      return was === undefined || is <= was * part + over ? [] : [`${act}: ${of} ${is}, kept at ${was}`];
    }));
  }
  // Kept from now on: whatever is quicker, or is not there yet; and nothing that is slower.
  static lowered(kept: HandKept, now: HandKept): HandKept {
    return { ...kept, ...Object.fromEntries(Object.entries(now).map(([act, { sign, whole = Infinity }]) => {
      const was = kept[act], least = Math.min(whole, was?.whole ?? Infinity);
      return [act, { sign: Math.min(sign, was?.sign ?? Infinity), ...Number.isFinite(least) && { whole: least } }];
    })) };
  }
}
