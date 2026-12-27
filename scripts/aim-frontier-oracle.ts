#!/usr/bin/env bun
// The oracle of OR-8741: AimContinuity's four frontiers that had read the page's rows (the gilded way back into a
// keeper beyond the company, a demand unmet, mapless, help with no row to lead it), each read as the rows had it (kept
// here) against the world's reading (AimAside's), at every glance the page makes on the warrior's golden walk and the
// first quarter hour's walks. Each disagreement is printed with where it stood; the count is what each switch waits on.
//   bun scripts/aim-frontier-oracle.ts [--callings warrior,monk]
// The gold and aim specs are read the same way by preloading it: bun test --preload ./scripts/aim-frontier-oracle.ts.
import { appendFileSync } from 'node:fs';
import { AimActing } from '../src/presentation/aim-acting';
import { AimContinuity } from '../src/presentation/aim-continuity';
import { AimLeading, type AimLead } from '../src/presentation/aim-lead';
import { Outmatched } from '../src/presentation/outmatched';
import { AimAside } from '../src/presentation/aim-aside';
import { AimDemand } from '../src/presentation/aim-demand';
import { Guarded } from '../src/presentation/guarded';
import { KnownWays } from '../src/presentation/known-ways';
import { CompanyRecall } from '../src/presentation/company-recall';
import { CompanySenses } from '../src/presentation/company-senses';
import { Undertakings } from '../src/presentation/undertakings';
import type { Screen } from '../src/presentation/screen-types';
import type { Candidate } from '../src/presentation/promotion';
import type { Promoted } from '../src/presentation/glance-types';
import type { Campaign } from '../src/campaign/campaign';
import type { Stand } from '../src/presentation/stand';
import { PlayerFrame } from '../src/presentation/player-frame';
import type { Change } from 'kyr-lang';

type Led = Parameters<typeof AimContinuity.of>[2];
type Both = Led & { lead: AimLead; stand: Stand };
interface Tally { glances: number; apart: Map<string, string[]>; fired: Map<string, number> }

export class AimFrontierOracle {
  static tally: Tally = { glances: 0, apart: new Map(), fired: new Map() };
  private static busy = false;
  static walk = 'spec';
  private static readonly seen = new Set<string>();
  // Each frontier as the rows had it (rows) and as the world has it (world), by name.
  static readonly names = ['guard', 'demand', 'mapless', 'help'] as const;
  static rows(name: string, c: Campaign, screen: Screen, at: Both): string | undefined {
    if (name === 'guard') { return this.rowsGuard(c, screen, at); }
    if (name === 'demand') { return this.rowsDemand(c, screen, at); }
    // The rows' reading had also been DoableJourneys.across over the afforded rows (gone with the switch).
    if (name === 'mapless') { return this.across(c, screen, at.lead) ? 'mapless' : undefined; }
    // As the glance had passed it: the page's help reading, where a row of the candidates leads to it.
    return at.cands.some(x => x.whys.includes('help')) ? Outmatched.recourse(c, screen.place.id)?.hand?.who : undefined;
  }
  static world(name: string, c: Campaign, screen: Screen, at: Both): string | undefined {
    if (name === 'guard') { return this.worldGuard(c, screen, at); }
    if (name === 'demand') { return this.worldDemand(c, at); }
    if (name === 'mapless') { return AimAside.across(c, at.stand, at.lead) ? 'mapless' : undefined; }
    return AimAside.helped(c, at.stand)?.hand?.who;
  }
  private static gilded(screen: Screen, at: Both): Screen['exits'][number] | undefined {
    const gold = at.acts.find(a => a.continues), way = gold && at.cands.find(x => x.choice === gold.choice)?.exit;
    return way ? screen.exits.find(e => e.id === way) : undefined;
  }
  private static rowsGuard(c: Campaign, screen: Screen, at: Both): string | undefined {
    const back = this.gilded(screen, at);
    return back && Guarded.beyond(c, back.destination.id) ? back.destination.id : undefined;
  }
  private static worldGuard(c: Campaign, screen: Screen, at: Both): string | undefined {
    const g = AimAside.guarded(c, at.stand, at.lead), into = !!g && this.gilded(screen, at)?.destination.id === g.room;
    return g && (into || !g.step) ? g.room : undefined;
  }
  // The rows' demand as it was before the lead's ruling: the glance's way on (gold, or a way acting on the step, not
  // a retreat), a keeper here making a demand, nothing offered meeting it; read here without the world's condition.
  private static rowsDemand(c: Campaign, screen: Screen, at: Both): string | undefined {
    const cands = at.cands.filter(x => !x.held), keepers = this.keepers(c, at.lead), frame = PlayerFrame.of(c);
    const acting = AimActing.of(c, screen, at.lead, cands), gold = at.acts.find(a => a.continues);
    const on = gold ? cands.find(x => x.choice === gold.choice) : acting.find(x => this.way(x));
    if (!keepers.length || !on || !this.way(on) || on.whys.includes('retreat')) { return undefined; }
    const meets = cands.some(x => !x.barred
      && this.tolerated(frame.row(x.command ?? x.choice)?.action.success ?? [], keepers));
    return meets ? undefined : `held by ${keepers[0]}`;
  }
  private static way(c: Candidate): boolean { return !!c.exit || c.kind === 'travel' || c.choice.startsWith('travel:'); }
  private static worldDemand(c: Campaign, at: Both): string | undefined {
    const held = AimDemand.stands(c, at.stand, at.lead);
    return held?.said ? `held by ${held.keepers[0]}` : undefined;
  }
  private static keepers(c: Campaign, lead: AimLead): string[] {
    return AimDemand.keepers(c, PlayerFrame.of(c)).filter(g => !lead.next.includes(g)
      && c.module.actions.some(a => this.tolerated(a.success ?? [], [g])));
  }
  private static tolerated(success: readonly Change[], who: string[]): boolean {
    return success.some(x => x.kind === 'assert' && x.call.name.replace(/^.*__/, '') === 'tolerates'
      && who.includes(x.call.args[0] ?? ''));
  }
  // The rows' mapless reading kept: the aim's step across the hex by the screen's region and surfaces.
  private static across(c: Campaign, screen: Screen, lead: AimLead): boolean {
    const aim = Undertakings.held(c).find(o => o.id === lead.aim), stand = AimLeading.stand(c, screen);
    const next = lead.next.map(id => CompanyRecall.whereabouts(c, screen, id)
      ?? (aim && CompanySenses.toldAt(c, aim, id)) ?? id);
    return KnownWays.across(c, screen, [...next, ...AimLeading.route(c, stand)?.next ?? []]);
  }
  static watch(): void {
    AimContinuity.of = this.of.bind(this, AimContinuity.of.bind(AimContinuity));
  }
  private static of(of: typeof AimContinuity.of, c: Campaign, screen: Screen, at: Led): ReturnType<typeof of> {
    this.glance(c, screen, at);
    return of(c, screen, at);
  }
  // Preloaded into a spec run: the tally appended to the file the variable names, at the run's end.
  static async preloaded(file: string): Promise<void> {
    this.watch();
    const { afterAll } = await import('bun:test');
    afterAll(this.written.bind(this, file));
  }
  private static written(file: string): void {
    const lines: string[] = [], log = console.log;
    console.log = this.kept.bind(this, lines);
    try { this.report(); } finally { console.log = log; }
    appendFileSync(file, `${lines.join('\n')}\n`);
  }
  private static kept(lines: string[], ...a: unknown[]): void { lines.push(a.join(' ')); }
  private static glance(c: Campaign, screen: Screen, at: Led): void {
    if (this.busy || !Undertakings.followed(c)) { return; }
    const lead = AimLeading.at(c, screen);
    const key = `${c.history.length}|${screen.place.id}|${at.acts.map(a => a.choice + (a.continues ? '*' : '')).join(',')}`;
    if (!lead || this.seen.has(key)) { return; }
    this.seen.add(key);
    this.busy = true;
    try {
      const both = { ...at, lead, stand: AimLeading.stand(c, screen) };
      this.tally.glances++;
      for (const name of this.names) {
        const a = this.rows(name, c, screen, both), b = this.world(name, c, screen, both);
        if (a || b) { this.tally.fired.set(name, (this.tally.fired.get(name) ?? 0) + 1); }
        if (a === b) { continue; }
        const apart = this.tally.apart.get(name) ?? [];
        apart.push(`[${this.walk}] ${screen.place.id} ${lead.aim} ${lead.source}:${lead.next.join(',')} (turn ${c.history.length})`
          + `\n  rows  ${a}\n  world ${b}\n  gold  ${this.gold(at.acts, at.cands)}`);
        this.tally.apart.set(name, apart);
      }
    } finally { this.busy = false; }
  }
  private static gold(acts: Promoted[], cands: Candidate[]): string {
    return acts.map(a => `${a.choice}${a.continues ? '*' : ''}${cands.find(x => x.choice === a.choice)?.whys
      .includes('help') ? '(help)' : ''}`).join(' ');
  }
  static report(): number {
    let apart = 0;
    for (const [name, lines] of this.tally.apart) { apart += lines.length; console.log(`--- ${name}`); console.log(lines.join('\n')); }
    const counts = this.names.map(n => `${n} ${this.tally.apart.get(n)?.length ?? 0} apart of ${this.tally.fired.get(n) ?? 0}`);
    console.log(`${this.tally.glances} glances: ${counts.join(', ')}`);
    return apart ? 1 : 0;
  }
  static async main(argv: string[]): Promise<number> {
    const { AimStandOracle } = await import('./aim-stand-oracle');
    const { FirstQuarter } = await import('./first-quarter');
    this.watch();
    this.walk = 'golden';
    await AimStandOracle.golden();
    for (const calling of FirstQuarter.option(argv, '--callings', 'warrior,monk').split(',')) {
      for (const origin of ['drove', 'debt', 'kin', 'herbs', 'order', 'wanderer']) {
        this.walk = `${calling} ${origin}`;
        await FirstQuarter.walk('iscoed', origin, calling, 60).catch((e: Error) => console.error(`${origin}: ${e.message}`));
      }
    }
    return this.report();
  }
}

if (import.meta.main) { process.exit(await AimFrontierOracle.main(process.argv.slice(2))); }
else if (process.env.AIM_FRONTIER_ORACLE) { await AimFrontierOracle.preloaded(process.env.AIM_FRONTIER_ORACLE); }
