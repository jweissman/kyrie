import type { Module } from 'kyr-lang';
import type { CombatEvent } from '../model';
import { ActConsequences } from './act-consequences';
import type { CampaignEvent } from './campaign-types';
import type { CommandResolution } from './command-resolution';

// What a command came to, each phase's part made whole before it is kept, and each written to the record once
// (OR-8671's first slice): the act's own part, built with what was perceived after it and what the rules did in answer
// (act); then each fight that fell on the company after it, told with all before it (Engagement.after). Each part is
// the record's next entry, written as the next fight is drawn and at the command's end, never written again: the
// record had been amended after it was written by each later phase (what was perceived pushed onto the act's changes,
// a company that ran gone back, a fight's account replacing the one before), each with its own hand.
export class CommandResult {
  // The command as the next fight is told after it: the act's part, then each fight's told with all before it.
  private told: CampaignEvent;
  // The record's next entry, not yet written: the part as the record keeps it.
  private entry?: CampaignEvent;
  constructor(private readonly log: CampaignEvent[], act: CampaignEvent) { this.told = this.entry = act; }
  // The act's part, built once: what it did, then what was perceived after it and learned (noted among its changes),
  // what the rules did in answer (a milestone's experience among its combat: OR-8577), and its causal receipt.
  static act(done: CampaignEvent, after: { noted: string[]; perceptions: CampaignEvent['perceptions'];
    answered: CombatEvent[]; resolution?: CommandResolution }, module: Module): CampaignEvent {
    const event: CampaignEvent = { ...done, changes: [...done.changes, ...after.noted],
      combat: [...done.combat, ...after.answered], ...after.resolution ? { resolution: after.resolution } : {} };
    ActConsequences.perceived(event, after.perceptions, module);
    return event;
  }
  get event(): CampaignEvent { return this.told; }
  // The part not yet written, as the record will keep it.
  get kept(): CampaignEvent | undefined { return this.entry; }
  // The part kept otherwise than the next fight is told after it (Engagement.withdraw: a company that ran from its
  // fight gone back the way it came).
  keep(entry: CampaignEvent) { this.entry = entry; }
  // A fight met after the act, told with all before it: the next part.
  fought(told: CampaignEvent) { this.write(); this.told = this.entry = told; }
  // The part written to the record: before the fight that falls on the company is drawn, whose draws and receipt
  // count the record as it stands, and at the command's end.
  write() { if (this.entry) { this.log.push(structuredClone(this.entry)); this.entry = undefined; } }
  // The command's result, as the record keeps it.
  written(): CampaignEvent { this.write(); return structuredClone(this.log.at(-1)!); }
}
