import { EventDelta } from './event-delta';
import { CreatureDelta } from './creature-delta';
import type { CreatureStore } from '../creature-store';
import { Delta, type Module, type WorldDelta } from 'kyr-lang';
import type { CombatEvent } from '../model';
import { ActConsequences } from './act-consequences';
import { BodyConsequences } from './body-consequences';
import type { CampaignEvent } from './campaign-types';
import type { CommandRecord } from './command-record';
import type { CommandResolution } from './command-resolution';
import type { Lineage } from './command-lineage';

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
  private last?: CampaignEvent;
  constructor(private readonly record: CommandRecord, act: CampaignEvent) { this.told = act; this.parts = [act]; }
  // The act's part, built once: what it did, then what was perceived after it and learned (noted among its changes),
  // what the rules did in answer (a milestone's experience among its combat: OR-8577), and its causal receipt; and
  // what it changed of the creatures (CreatureDelta, OR-10214), after the world's: from the store as the part began to
  // the store now; and what that did to the company's bodies (party: its creatures), among its consequences
  // (BodyConsequences, OR-10210).
  static act(done: CampaignEvent, after: { noted: WorldDelta; perceptions: CampaignEvent['perceptions'];
    answered: CombatEvent[]; resolution?: CommandResolution; creatures?: readonly [CreatureStore, CreatureStore];
    lineage?: Lineage; party?: readonly string[] }, module: Module): CampaignEvent {
    const bodies = after.creatures ? CreatureDelta.between(...after.creatures) : Delta.none;
    const combat = [...done.combat, ...after.answered];
    const body = after.creatures ? BodyConsequences.of(bodies, after.creatures[1], after.party ?? [],
      combat.filter(e => e.visibility !== 'private')) : [];
    const consequences = [...done.consequences ?? [], ...body];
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
  // fight gone back the way it came).
  keep(part: CampaignEvent) {
    this.parts[this.parts.length - 1] = part;
    if (this.done === this.parts.length) { this.record.amend(part); }
  }
  // A fight met after the act, told with all before it: the next part.
  fought(told: CampaignEvent) { this.told = told; this.parts.push(told); }
  // Its parts so far done: before the fight that falls on the company is drawn, whose draws and receipt are numbered
  // by them (CommandLedger), and at the command's end.
  count() {
    for (const part of this.parts.slice(this.done)) { this.record.count(part); }
    this.done = this.parts.length;
  }
  // The command's result, as the record keeps it, its parts written; its last held open until the command closes
  // (Campaign.closeCommand), for what comes of the command after the world's act to be kept with it by this hand alone
  // (OR-8739): what the placements taken up after it said (heard), and what the company was told of it (tell).
  written(): CampaignEvent {
    this.count();
    this.record.append(this.parts.map(p => EventDelta.copied(p)));
    this.last = this.record.entries.at(-1)!;
    return EventDelta.copied(this.last);
  }
  // What was perceived of it, as the record keeps it.
  get perceptions(): CampaignEvent['perceptions'] { return this.last?.perceptions; }
  // What placements taken up after it said in its watch, after the words of rules (ruled) and before what was seen.
  heard(said: NonNullable<CampaignEvent['perceptions']>, ruled: (id: string) => boolean) {
    if (!said.length || !this.last) { return; }
    const seen = this.last.perceptions ?? [], at = seen.findIndex(x => !ruled(x.id.split('@')[0]!));
    const cut = at < 0 ? seen.length : at;
    this.last.perceptions = [...seen.slice(0, cut), ...said, ...seen.slice(cut)];
  }
  // What the company was told of it, kept with it so that it is not said again; and what the world said that was held
  // back as told lately (see RuleWords).
  tell(voiced: NonNullable<CampaignEvent['voiced']>, unsaid: string[] = []) {
    if (this.last) { Object.assign(this.last, { voiced }, unsaid.length ? { unsaid } : {}); }
  }
  // The places its telling named (ToldNames), kept with it: the leads it gave.
  named(places: string[]) { if (this.last && places.length) { this.last.places = places; } }
}
