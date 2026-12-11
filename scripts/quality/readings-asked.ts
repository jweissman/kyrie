import { KeptReading } from 'kyr-lang';

type Holds = typeof KeptReading.holds;
type Read = typeof KeptReading.read;
export interface Asked { held: number; missed: number; workedOut: number }

// The readings a turn asks of the world (the owner, 14 December: "can we please do less than 600 things a turn";
// OR-8587): every kept reading a view checked or worked out, counted by wrapping KeptReading's holds and read for the
// gate's walk alone and put back after it, so that nothing in the product counts. A reading asked is one held (its
// check passed: nothing it picked was written) or one worked out (read afresh, after a check that missed or none);
// a check that missed is counted apart, as the turn-breadth study counted them (turn-breadth-2026-12-14.md).
export class ReadingsAsked {
  readonly now: Asked = { held: 0, missed: 0, workedOut: 0 };
  private holds?: Holds;
  private read?: Read;
  // Counting begun: KeptReading's own calls (this.holds, this.read) go through the class's properties too.
  begin(): this {
    const k = KeptReading as unknown as { holds: Holds; read: Read };
    this.holds = k.holds; this.read = k.read;
    k.holds = this.held.bind(this, this.holds.bind(KeptReading)) as Holds;
    k.read = this.worked.bind(this, this.read.bind(KeptReading)) as Read;
    return this;
  }
  end(): void {
    const k = KeptReading as unknown as { holds: Holds; read: Read };
    if (this.holds) { k.holds = this.holds; }
    if (this.read) { k.read = this.read; }
    this.holds = undefined; this.read = undefined;
  }
  mark(): Asked { return { ...this.now }; }
  since(was: Asked): Asked {
    return { held: this.now.held - was.held, missed: this.now.missed - was.missed,
      workedOut: this.now.workedOut - was.workedOut };
  }
  static asked(a: Asked): number { return a.held + a.workedOut; }
  private held(holds: Holds, ...a: Parameters<Holds>): boolean {
    const held = holds(...a);
    if (held) { this.now.held++; } else { this.now.missed++; }
    return held;
  }
  private worked(read: Read, ...a: Parameters<Read>): ReturnType<Read> {
    this.now.workedOut++;
    return read(...a);
  }
}
