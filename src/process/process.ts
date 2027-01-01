import { type Objective, type Operator, type SemanticRecord, ModuleWriter } from 'kyr-lang';
import { ProcessActs } from './process-acts';
import type { ChainLink } from './process-chain';
import { ProcessMemo } from './process-memo';
import { ProcessNaming } from './process-names';
import { ProcessOpenings } from './process-openings';
import { ProcessParts } from './process-parts';
import { ProcessRecords } from './process-records';
import { ProcessStanding } from './process-standing';
import { ProcessSteps } from './process-steps';
import { ProcessSupplies } from './process-supplies';
import type { ProcessEntry, ProcessIncident, ProcessKind, ProcessNames, ProcessPart, ProcessSource, ProcessStep,
  ProcessTally, ProcessTarget, ProcessView, ProcessWait } from './process-view';
import { ProcessWaiting } from './process-waiting';

// A process read of one world (ProcessView): made where it is asked for and let go with it, each part of it worked out
// as it is first asked.
export class Process implements ProcessView {
  readonly waitsOn: ProcessWaiting;
  private readonly at: ProcessSource;
  private readonly told: number;
  // of: the aim as its author declared it, or a situation read as one (record: its own).
  constructor(from: ProcessSource, private readonly of: Objective, private readonly record?: SemanticRecord) {
    // The world it is of, and its record as far as it had come: the campaign goes on, and it does not.
    const { world, module, installations, playerActor, history } = from;
    this.at = { world, module, installations, playerActor, history };
    this.told = history?.length ?? 0;
    this.waitsOn = new ProcessWaiting(this.at, of, record ? 'up' : 'down');
  }
  get id(): string { return this.record?.id ?? this.of.id; }
  private get own(): SemanticRecord | undefined {
    return this.record ?? ProcessRecords.own(this.at.module, this.of.id);
  }
  get installation(): string | undefined { return this.record?.names?.installation; }
  get kind(): ProcessKind { return this.own?.kind ?? 'undertaking'; }
  get phase(): string {
    const own = this.own;
    return own ? ProcessRecords.phase(this.at, own) : this.at.world.test(this.of.when) ? 'open' : 'closed';
  }
  get about(): ReadonlySet<string> {
    return ProcessMemo.once(this.at, `${this.of.id}|${this.at.playerActor ?? 'party'}|about`, () => {
      const { fetched, calls } = this.waitsOn;
      return fetched.length ? new Set(fetched)
        : ProcessNaming.escorted(this.at, ProcessNaming.about(this.at.module, this.at.world, this.of), calls);
    });
  }
  private get apart(): ProcessNames { return ProcessNaming.apart(this.at.module, this.about); }
  get participants(): readonly string[] { return this.apart.participants; }
  get places(): readonly string[] { return this.apart.places; }
  get words(): ProcessNames {
    return ProcessNaming.apart(this.at.module, ProcessNaming.said(this.at.module, this.of));
  }
  get target(): ProcessTarget {
    return ProcessNaming.target(this.at.module, this.of, this.apart, this.at.playerActor);
  }
  get advancesBy(): ReadonlySet<string> {
    return ProcessActs.schemas(this.at.module, this.waitsOn.wanted, this.waitsOn.coin);
  }
  advancedBy(action: Operator): boolean {
    return ProcessActs.advance(this.at, this.waitsOn.wanted, action);
  }
  takes(action: Operator, steps: readonly ChainLink[]): boolean {
    const act = action.schema ?? action.id, who = this.at.playerActor ?? 'party';
    return steps.some(s => s.act
      ? s.act === act && Object.entries(s.of ?? {}).every(([k, v]) => action.bindings?.[k] === v)
      : !!s.thing && ProcessActs.advance(this.at, [{ ...ModuleWriter.call('holding', who, s.thing), way: 'up' }],
        action));
  }
  get mightBy(): ReadonlySet<string> {
    return ProcessActs.might(this.at.module, this.of.id, this.waitsOn.calls, this.waitsOn.coin);
  }
  get leads(): readonly string[] {
    return ProcessMemo.once(this.at, `${this.of.id}|${this.at.playerActor ?? 'party'}|leads`,
      () => ProcessSupplies.leads(this.at, [...this.about, ...this.waitsOn.supply.grown]));
  }
  get steps(): readonly ProcessStep[] {
    return ProcessMemo.once(this.at, `${this.of.id}|${this.at.playerActor ?? 'party'}|steps`,
      () => ProcessSteps.of(this.at, this.advancesBy));
  }
  get openings(): readonly ProcessWait[] { return ProcessOpenings.of(this.at, this.of); }
  repeats(act: string): boolean {
    const counted = ProcessParts.counted(this.of.when);
    return counted.size > 0 && !!this.at.module.actions.find(a => a.id === act)?.success
      .some(c => c.kind === 'increase' && counted.has(c.call.name));
  }
  get placed(): boolean { return ProcessStanding.rules(this.at, this.of).length > 0; }
  standing(place: string, day = false): boolean { return ProcessStanding.at(this.at, this.of, place, day); }
  get parts(): readonly ProcessPart[] { return ProcessParts.of(this.at, this.of); }
  get tally(): ProcessTally | undefined { return ProcessParts.tally(this.at, this.of); }
  private get situations(): SemanticRecord[] {
    return this.record ? [this.record] : ProcessRecords.beside(this.at.module, this.of);
  }
  get openIncidents(): readonly ProcessIncident[] { return ProcessRecords.open(this.at, this.situations); }
  get history(): readonly ProcessEntry[] {
    const own = this.record ? undefined : this.own;
    return ProcessRecords.history(this.at.history.slice(0, this.told), [...own ? [own] : [], ...this.situations]);
  }
}
