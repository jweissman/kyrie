import type { CampaignEvent } from './campaign-types';
import { CommandLedger } from './command-ledger';

// The campaign's record: its entries, and beside them the ledger of what was done (CommandLedger), counted as each is
// kept, so that a draw and a receipt are numbered by the commands and parts done and never by reading the record
// again (OR-10373).
export class CommandRecord {
  private counted?: CommandLedger;
  // host: how an act is keyed for its draws (Campaign.actKey: undefined, where it is no act of the world as it stands).
  constructor(private readonly host: { actKey(action: string): string | undefined },
    readonly entries: CampaignEvent[] = []) {}
  // Counted from the entries kept once, when first asked (a game restored), and as they are kept thereafter.
  get ledger(): CommandLedger {
    return this.counted ??= CommandLedger.of(this.entries, e => this.host.actKey(e.action));
  }
  append(event: CampaignEvent): void {
    this.ledger.enter(this.host.actKey(event.action), !event.prelude);
    this.entries.push(event);
  }
  // Back to so many entries: a command undone.
  back(length: number): void { this.entries.length = length; this.counted?.back(length); }
  // For a copy of the campaign, its entries its own.
  fork(host: CommandRecord['host']): CommandRecord {
    const copy = new CommandRecord(host, structuredClone(this.entries));
    copy.counted = this.counted?.copy();
    return copy;
  }
}
