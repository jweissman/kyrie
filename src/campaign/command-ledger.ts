import type { CampaignEvent } from '../record/command-event';

// A part of a command: the command's ordinal, counted from none, and which of its parts (its act 0, then each fight
// that fell on the company after it): what its receipt is known by (CommandResolution.id).
export interface CommandPart { command: number; index: number }
// What has been done, counted: each command's parts in order (its act, then each fight that fell on the company after
// it), how many parts were each act's (by the key its draws are made with: RandomStreams.action), and how many
// commands. The next draw of an act reads its count (RandomStreams.command) and the next receipt its command's
// ordinal, where both had been read out of the record's shape: every entry's act grounded again for every draw, and
// the record's length (OR-10373). A command undone takes its parts back out (back); a copy counts on by itself (copy).
export class CommandLedger {
  private readonly parts: { key: string | undefined; act: boolean }[] = [];
  private readonly counts = new Map<string, number>();
  private acts = 0;
  // Of a record kept: a fight after the act is known by the act told before it (CampaignEvent.prelude).
  static of(entries: readonly CampaignEvent[], key: (event: CampaignEvent) => string | undefined): CommandLedger {
    const ledger = new CommandLedger();
    for (const e of entries) { ledger.enter(key(e), !e.prelude); }
    return ledger;
  }
  get length(): number { return this.parts.length; }
  // The part to be done next: a new command's act, or a fight after the last command's.
  next(act: boolean): CommandPart {
    if (act) { return { command: this.acts, index: 0 }; }
    return { command: this.acts - 1, index: this.parts.length - this.parts.findLastIndex(p => p.act) };
  }
  // How many parts done were this act's.
  times(key: string): number { return this.counts.get(key) ?? 0; }
  // A part done: its act's key, and whether it is its command's act or a fight after it.
  enter(key: string | undefined, act: boolean): void {
    this.parts.push({ key, act });
    if (act) { this.acts++; }
    if (key !== undefined) { this.counts.set(key, this.times(key) + 1); }
  }
  // Back to so many parts.
  back(length: number): void {
    while (this.parts.length > length) {
      const { key, act } = this.parts.pop()!;
      if (act) { this.acts--; }
      if (key !== undefined) { this.counts.set(key, this.times(key) - 1); }
    }
  }
  copy(): CommandLedger {
    const copy = new CommandLedger();
    for (const p of this.parts) { copy.enter(p.key, p.act); }
    return copy;
  }
}
