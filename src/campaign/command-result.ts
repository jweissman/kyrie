import { EventDelta } from './event-delta';
import { CreatureDelta } from './creature-delta';
import type { CreatureStore } from '../creature-store';
import { Delta, type Module, type WorldDelta } from 'kyr-lang';
import type { CombatEvent } from '../model';
import { ActConsequences, type ActConsequence } from './act-consequences';
import { BodyConsequences } from './body-consequences';
import type { CampaignEvent } from './campaign-types';
import type { CommandRecord } from './command-record';
import type { CommandResolution } from './command-resolution';
import type { Lineage } from './command-lineage';
import { ToldWitness } from './told-witness';

// What a command's telling adds to its result.
export type Told = Pick<CampaignEvent, 'places' | 'voiced' | 'unsaid'>;
// What a command came to, each phase's part made whole before it is kept (OR-8671's first slice): the act's own part,
// built with what was perceived after it and what the rules did in answer (act); then each fight that fell on the
// company after it, told with all before it (Engagement.after). The parts are held here until all are done, and then
// each written to the record once: no part of a command under way is in the record (OR-10373), where each had been
// written as the next fight was drawn.
export class CommandResult {
  // The command as the next fight is told after it: the act's part, then each fight's told with all before it.
  private told: CampaignEvent;
  // Its parts as the record will keep them, and how many of them are done (counted in the ledger: see count).
  private readonly parts: CampaignEvent[];
  private done = 0;
  private closed = false;
  // The game as the result left it, for the command's step in the transcript.
  digest = '';
  constructor(private readonly record: CommandRecord, act: CampaignEvent) { this.told = act; this.parts = [act]; }
  // The act's part, built once: what it did, then what was perceived after it and learned (noted among its changes),
  // what the rules did in answer (a milestone's experience among its combat: OR-8577), and its causal receipt; and
  // what it changed of the creatures (CreatureDelta, OR-10214), after the world's: from the store as the part began to
  // the store now; and what the whole of it did to the company (consequences) and to its bodies (party: its creatures:
  // BodyConsequences, OR-10210).
  static act(done: CampaignEvent, after: { noted: WorldDelta; perceptions: CampaignEvent['perceptions'];
    answered: CombatEvent[]; consequences: ActConsequence[]; resolution?: CommandResolution;
    creatures?: readonly [CreatureStore, CreatureStore]; lineage?: Lineage; party?: readonly string[] },
  module: Module): CampaignEvent {
    const bodies = after.creatures ? CreatureDelta.between(...after.creatures) : Delta.none;
    const combat = [...done.combat, ...after.answered];
    const body = after.creatures ? BodyConsequences.of(bodies, after.creatures[1], after.party ?? [],
      combat.filter(e => e.visibility !== 'private')) : [];
    const consequences = [...after.consequences, ...ActConsequences.doused(done, body, module)];
    const event: CampaignEvent = { ...done, changes: EventDelta.joined(EventDelta.of(done), after.noted, bodies),
      combat, ...after.resolution ? { resolution: after.resolution } : {},
      ...consequences.length ? { consequences } : {}, ...after.lineage ? { lineage: after.lineage } : {} };
    ActConsequences.perceived(event, after.perceptions, module);
    return event;
  }
  get event(): CampaignEvent { return this.told; }
  // Its last part, as the record will keep it.
  get kept(): CampaignEvent { return this.parts.at(-1)!; }
  // The part kept otherwise than the next fight is told after it (Engagement.withdraw: a company that ran from its
  // fight gone back the way it came), and with what was heard after it (PendingPlacements.heard): never once closed.
  keep(part: CampaignEvent) {
    if (this.closed) { throw new Error(`The result of ${part.action} is closed: nothing more is kept with it`); }
    this.parts[this.parts.length - 1] = part;
    if (this.done === this.parts.length) { this.record.amend(part); }
  }
  // An installation the command brought into the world (a country drawn, a story begun), said with its last part.
  brought(id: string) { this.keep({ ...this.kept, installed: [...this.kept.installed ?? [], id] }); }
  // A fight met after the act, told with all before it: the next part.
  fought(told: CampaignEvent) { this.told = told; this.parts.push(told); }
  // Its parts so far done: before the fight that falls on the company is drawn, whose draws and receipt are numbered
  // by them (CommandLedger), and at the command's end.
  count() {
    for (const part of this.parts.slice(this.done)) { this.record.count(part); }
    this.done = this.parts.length;
  }
  // The world's act and its fights ended, its last part held open for what comes of the command after them.
  ended(): CampaignEvent { this.count(); return this.kept; }
  // The command's result, final, its parts each written to the record once, and its last given as the record has it:
  // told with it (Told), what the company was told of it, so that it is not said again, what the world said that was
  // held back as told lately (RuleWords), and the places its telling named (ToldNames), the leads it gave.
  // digest: what the game is by it (Digest), read as it closes; nothing done after it (the aims settled) is the
  // command's.
  close(told: Told = {}, digest = ''): CampaignEvent {
    this.keep({ ...this.kept, ...told });
    this.digest = digest;
    // Each covered consequence's witness checked against the whole of what is kept: one it does not hold (never said,
    // or held back as told lately) is the engine's to tell.
    this.parts.forEach((p, i) => { this.parts[i] = ToldWitness.settled(p); });
    this.count(); this.closed = true;
    return this.record.append(this.parts);
  }
}
