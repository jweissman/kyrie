import type { CampaignEvent } from '../../src/record/command-event';
import type { CombatEvent } from '../../src/model';
import { BlowRecords, type BlowRecord } from '../../src/blows/blow-record';
import type { ToldBreach } from './told-contract';

// The telling's contract for each blow (OR-10210), held per blow and never by the last alone (ToldContract.wounds):
// - chained: each record finds its target as the record before it left them, and sums (before, less what it took, with
//   what it mended, is after); a raising (a death saved, a yield) sets them anew; the last leaves them as they stand;
// - lied: a line says of a blow only what its records hold: no number none of them holds, a blow that landed and
//   wounded by its number, a miss as a miss, a mending with its amount (impatient-presser-v3-2: "catches Aled Hale, for
//   3" read beside "misses Aled Hale").
export class BlowContract {
  // A command's fights, each its own chain (a fight's end may leave the company otherwise: a loss's mercy).
  static breaches(event: CampaignEvent): ToldBreach[] {
    const out: string[] = [];
    let from = 0;
    event.combat.forEach((e, i) => {
      if (e.type !== 'end') { return; }
      out.push(...this.chained(event.combat.slice(from, i + 1)));
      from = i + 1;
    });
    return out.map(change => ({ kind: 'lie' as const, act: event.action, change, telling: [] }));
  }
  // begun: each fighter's hit points as the fight began, where known; end: as it ended.
  static chained(events: readonly CombatEvent[], begun: ReadonlyMap<string, number> = new Map(),
    end: readonly { id: string; hp: number }[] = []): string[] {
    const now = new Map<string, number | undefined>(begun), out: string[] = [];
    const raised = events.flatMap((e, i) => e.type === 'revive' ? [{ at: i, id: e.target }] : []);
    let r = 0;
    for (const record of BlowRecords.of(events)) {
      for (; r < raised.length && raised[r]!.at < record.at; r++) { now.set(raised[r]!.id, undefined); }
      if (record.before === undefined) { continue; }
      const was = now.get(record.whom);
      if (was !== undefined && was !== record.before) {
        out.push(`${record.whom} at ${was}, a blow found ${record.before}`);
      }
      if (record.before - record.applied + record.healed !== record.after) {
        out.push(`${record.whom}: an unsummed record`);
      }
      now.set(record.whom, record.after);
    }
    for (; r < raised.length; r++) { now.set(raised[r]!.id, undefined); }
    return [...out, ...end.flatMap(f => {
      const was = now.get(f.id);
      return was !== undefined && was !== f.hp ? [`${f.id} left at ${was}, stands at ${f.hp}`] : [];
    })];
  }
  // A line's own numbers ("for 6", "takes 4 fire damage", "recovers 3") each one of its records', and each record's
  // blow or mending said as its record has it.
  static lied(text: string, records: readonly BlowRecord[]): string[] {
    const held = new Set(records.flatMap(r => [r.told, r.applied, r.healed]));
    const said = [...text.matchAll(/(?:for|takes|recovers) (\d+)/g)].map(m => Number(m[1]));
    return [...said.filter(n => !held.has(n)).map(n => `"${text}" says ${n}, held by no record`),
      ...records.filter(r => r.attack && r.landed && r.applied && !text.includes(`for ${r.told}`))
        .map(r => `"${text}" leaves out a blow of ${r.told}`),
      ...records.filter(r => r.attack && !r.landed && !r.image && !/miss|slips aside|goes wide/.test(text))
        .map(() => `"${text}" tells no miss`),
      // A mending in the fight (a second wind, a prayer) told where it happens, with its amount.
      ...records.filter(r => r.healed && !text.includes(`recovers ${r.healed}`))
        .map(r => `"${text}" leaves out a mending of ${r.healed}`)];
  }
}
