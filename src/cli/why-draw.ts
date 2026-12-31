import type { Campaign } from '../campaign/campaign';
import { AwaitedStagings } from '../campaign/awaited-stagings';
import type { BundleSource } from '../campaign/bundle-source';
import { ScenarioValues, type ScenarioValue } from '../campaign/scenario-values';
import { TableDraws } from '../campaign/table-draws';

// `kyrie inspect --why draw`: a staging that asks a table for any situation as it comes in (TableDraws). While it
// waits, each row as it would be drawn where the game stands: who and what it needs, what it would bring, and what
// keeps it out, with nothing of any in the world. Once it has come in, which row it was and why each other was not.
// By the staging's own id, or a part of it; or `-` for every one.
export class WhyDraw {
  static async report(campaign: Campaign, source: BundleSource, id: string): Promise<string[]> {
    const drawn = TableDraws.drawn(campaign).filter(d => this.named(d, id)).flatMap(d => [`${d.id}: ${d.of}, drawn in watch ${d.at}`,
      ...Object.entries(d.why).map(([of, why]) => `  not ${of}: ${why}`)]);
    const waiting = AwaitedStagings.waiting(campaign).filter(r => r.among && this.named(r, id));
    const values = await Promise.all(waiting.map(async r => [
      `${r.id}: waits, for any ${r.asks!.order}${r.asks!.on ? ` on ${r.asks!.on}` : ''}`,
      ...(await ScenarioValues.of(campaign, r, source)).flatMap(v => this.value(v))]));
    const lines = [...drawn, ...values.flat()];
    return lines.length ? lines : [`Nothing drawn from a table is called ${id}.`];
  }
  private static named(x: { id: string }, id: string): boolean {
    return id === '-' || x.id.includes(id.replace(/[^A-Za-z0-9]/g, ''));
  }
  private static listed(what: string, names: string[]): string[] {
    return names.length ? [`    ${what}: ${names.join('; ')}`] : [];
  }
  private static value(v: ScenarioValue): string[] {
    return [`  ${v.of}: ${v.why ? `left out, ${v.why}` : 'would be drawn'}`,
      ...this.listed('needs', Object.entries(v.needs).map(([role, is]) => `${role} = ${is ?? 'nobody'}`)),
      ...this.listed('carries on', v.carries ? [v.carries] : []),
      ...Object.entries(v.brings).flatMap(([kind, all]) => this.listed(kind, all.map(b => b.name)))];
  }
}
