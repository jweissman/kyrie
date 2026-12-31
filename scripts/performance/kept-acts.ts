#!/usr/bin/env bun
// What the parts kept from one act to the next cost an act (OR-8450): a warrior's life made as the page makes it on the
// reference seed, begun in the oubliette and walked through it by its gold (as FirstHour.opened walks it), every act's
// frame through the page's host timed whole, and within it, each method's own time alone (JourneyLedger): a kept part
// held (its reads' stamps: KeptReading.holds; its names asked again: ObservationText.held, AskedEntities.same), and a
// part worked out (ObservationText.lent, the reading within it its own), of KeptParts and WorldMemo alike; with each
// act's parts worked out again where one was kept, and why (KeptParts.told).
// --against: four walks in one process, bare, the names held by their token (AskedEntities.byToken) and asked one by
// one in turn, each walk's frames summed: the comparison OR-8450's cut is measured by.
//   bun scripts/performance/kept-acts.ts [--why] [--bare] [--against]
import '../../src/boot/preload';
import { KeptReading, ObservationText, AskedEntities } from 'kyr-lang';
import { EngineHost } from '../../web/engine/engine-host';
import type { Frame } from '../../src/creation/protocol';
import { KeptParts } from '../../src/presentation/kept-parts';
import { GoldFollower } from '../../test/support/gold-follower';
import { Walked } from '../../test/support/walked';
import { JourneyLedger, type Charge } from './journey-ledger';

// frame: what the act's receipt says its frame took (the screen, the leaf and its glance, the question: project,
// narrate, glance).
interface Act { command: string; ms: number; frame: number; charges: Map<string, Charge>; worked: Map<string, number> }
export class KeptActs {
  readonly ledger = new JourneyLedger();
  readonly acts: Act[] = [];
  private worked = new Map<string, number>();
  why = false;
  // Nothing wrapped: the acts and their frames timed alone, as a comparison between runs wants them.
  bare = false;
  static readonly timed = [
    { on: KeptReading, method: 'holds', part: 'held: a reading\'s stamps (KeptReading.holds)' },
    { on: ObservationText, method: 'held', part: 'held: its names asked again (ObservationText.held)' },
    { on: AskedEntities, method: 'same', part: 'held: its names asked again (ObservationText.held)' },
    { on: ObservationText, method: 'presented', part: 'the names presented (ObservationText.presented)' },
    { on: ObservationText, method: 'lent', part: 'worked out (ObservationText.lent)' },
    { on: KeptReading, method: 'read', part: 'worked out (KeptReading.read)' }];
  private told(key: string, why?: string): void {
    const k = `${key.replace(/:.*/, '')}${this.why ? ` ${why ?? '(first)'}` : ''}`;
    this.worked.set(k, (this.worked.get(k) ?? 0) + 1);
  }
  async walk(): Promise<void> {
    const host = new EngineHost(() => undefined);
    await host.handle({ kind: 'world', seed: 's0' });
    await host.handle({ kind: 'creation' });
    await host.handle({ kind: 'creation', step: 'calling', value: 'warrior' });
    let f = await host.handle({ kind: 'set-out', opening: 'oubliette' }) as Frame;
    if (!this.bare) { this.ledger.wrap(KeptActs.timed); KeptParts.told = this.told.bind(this); }
    try {
      for (let n = 0; n < 40 && f.screen.aims?.find(a => a.followed)?.id.startsWith('oubliette__'); n++) {
        const gilt = GoldFollower.rows(f).filter(x => x.tone === 'gold');
        const gold = gilt.find(x => x.row.command)?.row ?? gilt.flatMap(x => x.row.children ?? []).find(c => c.command);
        if (!gold?.command) { break; }
        f = await this.act(host, gold.command);
        if (!GoldFollower.rows(f).length) { f = await host.handle({ kind: 'unbind' }) as Frame; }
      }
    } finally { this.ledger.unwrap(); KeptParts.told = undefined; }
  }
  private async act(host: EngineHost, command: string): Promise<Frame> {
    this.worked = new Map(); this.ledger.begin();
    const t = performance.now(), f = await Walked.fought(host, command), ms = performance.now() - t;
    const timings = host.played?.receipts.at(-1)?.timings, frame = timings
      ? timings.project + timings.narrate + timings.glance : 0;
    this.acts.push({ command, ms, frame, charges: this.ledger.end(), worked: this.worked });
    return f;
  }
  // A part's own time an act, and its calls, on the mean.
  private mean(part: string, of: 'ms' | 'calls'): number {
    return this.acts.reduce((s, a) => s + [...a.charges.values()].filter(c => c.part === part)
      .reduce((k, c) => k + c[of], 0), 0) / this.acts.length;
  }
  report(): string[] {
    const n = this.acts.length, parts = [...new Set(KeptActs.timed.map(t => t.part)), JourneyLedger.glue];
    const ms = this.acts.map(a => a.ms).sort((a, b) => a - b), worked = new Map<string, number>();
    const frames = this.acts.map(a => a.frame).sort((a, b) => a - b);
    for (const a of this.acts) { for (const [k, v] of a.worked) { worked.set(k, (worked.get(k) ?? 0) + v); } }
    return [`${n} acts of the oubliette: median ${ms[Math.floor((n - 1) / 2)]?.toFixed(1)} ms, its frame (project, `
      + `narrate, glance) median ${frames[Math.floor((n - 1) / 2)]?.toFixed(1)} ms, all ${frames.reduce((a, b) => a + b, 0)
        .toFixed(0)} ms`, '',
      '| Part | ms an act, its own | calls an act |', '|---|---|---|',
      ...parts.map(p => `| ${p} | ${this.mean(p, 'ms').toFixed(2)} | ${this.mean(p, 'calls').toFixed(0)} |`), '',
      ...this.acts.map(a => `${a.ms.toFixed(1).padStart(7)} ms  frame ${a.frame.toFixed(1).padStart(6)}  ${a.command.slice(0, 50)}`), '',
      ...[...worked].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `worked out ${v}× ${k}`)];
  }
}
if (import.meta.main && process.argv.includes('--against')) {
  for (const byToken of [true, false, true, false, true, false]) {
    AskedEntities.byToken = byToken;
    const acts = new KeptActs(); acts.bare = true; await acts.walk();
    console.log(`${byToken ? 'by token ' : 'one by one'}  ${acts.report()[0]}`);
  }
} else if (import.meta.main) {
  const acts = new KeptActs(); acts.why = process.argv.includes('--why'); acts.bare = process.argv.includes('--bare');
  await acts.walk();
  console.log(acts.report().join('\n'));
}
