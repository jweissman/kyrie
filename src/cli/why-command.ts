import { isAbsolute, relative } from 'node:path';
import type { SemanticRecord } from 'kyr-lang';
import type { CampaignEvent } from '../campaign/campaign-types';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import type { Journey } from '../session/journey';
import { StockOpenings } from '../world/stock-openings';
import type { WhySources } from './why-sources';

// `kyrie inspect --why command`: each command played, read back from its history (OR-9742): the act, where it was
// authored, who it bound, the incidents it served and resolved and the phases it moved (its lineage, kept by stable
// identities and resolved here against the installed module and its sources), what it changed and what was told.
//   bin/kyrie inspect --why command <campaign.json> | --world <seed> - [step ...]
export class WhyCommand {
  static async play(j: Journey, steps: string[], sources?: WhySources): Promise<string[]> {
    const from = j.campaign.history.length;
    for (const step of steps) { await j.step(step); }
    const origins = await this.script(j);
    const each = await Promise.all(j.campaign.history.slice(from)
      .map((e, i) => this.report(j, e, from + i, { sources, script: origins })));
    return each.flat();
  }
  // The opening's stock script precedes world substitutions and lowering. Read it once per inspection,
  // matching stable declarations even when the generated file has a different number of lines.
  static async script(j: Journey): Promise<Record<string, string>> {
    const opening = j.session.transcript.drawn?.opening;
    return opening ? StockOpenings.written(NodeBundleSource.shared, opening, j.campaign.module.actions) : {};
  }
  static async report(j: Journey, e: CampaignEvent, n: number,
    { sources, script }: { sources?: WhySources; script?: Record<string, string> } = {}): Promise<string[]> {
    const origins = script ?? await this.script(j);
    const records = new Map((j.campaign.module.semantic ?? []).map(r => [r.id, r])), l = e.lineage ?? {};
    const act = e.act ? `${e.act.installation}/${e.act.declaration}` : e.action;
    const id = e.act && `${e.act.installation}__${e.act.declaration}`;
    const line = id && !origins[id] && sources ? await sources.declared(id) : undefined;
    const written = line ? `${line.file}:${line.line}` : id && origins[id];
    return [`command ${n}: ${e.action} (${e.result})`,
      `  act: ${act}${written ? `, written at ${written}` : ''}`,
      ...l.bound ? [`  bound: ${Object.entries(l.bound).map(([k, v]) => `${k} ${v}`).join(', ')}`] : [],
      ...(l.served ?? []).map(x => `  served: ${this.incident(records, x, origins)}`),
      ...(l.resolved ?? []).map(x => `  resolved: ${this.incident(records, x, origins)}`),
      ...(l.advanced ?? []).map(a => {
        const r = records.get(a.record);
        const at = origins[`${a.record}:${a.to}`] ?? origins[a.record] ?? (r && this.where(r));
        return `  advanced: ${r?.name ?? a.record} ${a.from} -> ${a.to}`
          + (at ? `, written at ${at}` : '');
      }),
      ...e.changes.map(c => `  changed: ${c}`), ...[...e.installed ?? [], ...(e.introduced ?? []).map(x => x.id)]
        .map(i => `  came into the world: ${i}`),
      ...e.response ? [`  told: ${e.response}`] : [],
      ...(e.perceptions ?? []).map(p => `  perceived: ${p.id}: ${p.text}`)];
  }
  // An incident by its situation's name and its own authored words, and where the situation is written.
  private static incident(records: Map<string, SemanticRecord>, x: { record: string; incident: string },
    origins: Record<string, string>): string {
    const r = records.get(x.record), said = r?.phases.find(p => p.id === x.incident)?.said;
    const at = origins[`${x.record}:${x.incident}`] ?? origins[x.record] ?? (r && this.where(r));
    return `${r?.name ?? x.record}'s ${x.incident}${said ? ` (${said})` : ''}${at ? `, written at ${at}` : ''}`;
  }
  private static where(r: SemanticRecord): string {
    if (r.provenance) { return `${r.provenance.generator}'s ${r.provenance.construct}`; }
    const file = r.span?.file && isAbsolute(r.span.file) ? relative(NodeBundleSource.root, r.span.file)
      : r.span?.file ?? 'its module';
    return `${file}:${r.span?.line ?? '?'}`;
  }
}
