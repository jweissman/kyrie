import { Frozen } from '../frozen';
import type { CampaignEvent } from '../record/command-event';
import { EventDelta } from '../record/event-delta';
import { JourneyLeg } from '../record/journey-leg';
import { CommandLedger } from './command-ledger';

// The campaign's record: its entries, and beside them the ledger of what was done (CommandLedger), counted as each
// part is done, so that a draw and a receipt are numbered by the commands and parts done and never by reading the
// record again (OR-10373).
export class CommandRecord {
  private counted?: CommandLedger;
  // The record as it is read: its entries, and after them, while a command is under way, the parts of it done, which
  // are not in the record yet (a fight's page says what brought it on: FightBegun). One list for the campaign's life,
  // which what is reckoned from it as it grows is kept by (LedUnchosen, LedAgain, Spent).
  readonly history: CampaignEvent[];
  // host: how an act is keyed for its draws (Campaign.actKey: undefined, where it is no act of the world as it stands).
  // crossing: whether the command under way is a later leg of a journey (JourneyLeg), its last entry so marked.
  constructor(private readonly host: { actKey(action: string): string | undefined;
    readonly crossing?: { readonly onward: boolean } }, readonly entries: CampaignEvent[] = []) {
    this.history = [...entries];
  }
  // Counted from the entries kept once, when first asked (a game restored), and as parts are done thereafter.
  get ledger(): CommandLedger {
    return this.counted ??= CommandLedger.of(this.history, e => this.host.actKey(e.action));
  }
  // A part of the command under way done: counted now, for what is drawn after it, and kept when all of it is (append).
  count(part: CampaignEvent): void {
    this.ledger.enter(this.host.actKey(part.action), !part.prelude); this.history.push(part);
  }
  // The last part done, not yet kept, made otherwise (CommandResult.keep).
  amend(part: CampaignEvent): void { this.history[this.history.length - 1] = part; }
  // A command's parts kept, all together, in the place of those done: the record's own copies, each frozen whole, so
  // that an entry is final before it is kept and a later write of it throws. The last, as kept.
  append(parts: readonly CampaignEvent[]): CampaignEvent {
    this.history.length = this.entries.length;
    for (const part of parts) {
      const copy = EventDelta.copied(part), leg = this.host.crossing?.onward && part === parts.at(-1);
      const kept = Frozen.deep(leg ? JourneyLeg.mark(copy) : copy);
      this.entries.push(kept); this.history.push(kept);
    }
    return this.entries.at(-1)!;
  }
  // Back to so many entries: a command undone, its parts done or kept.
  back(length: number): void {
    this.entries.length = length; this.history.length = length; this.counted?.back(length);
  }
  // For a copy of the campaign: a record of its own, of the same entries, which nothing writes.
  fork(host: CommandRecord['host']): CommandRecord {
    const copy = new CommandRecord(host, [...this.entries]);
    copy.counted = this.counted?.copy();
    return copy;
  }
}
