import { relative } from 'node:path';
import type { SemanticRecord } from 'kyr-lang';
import type { CampaignEvent } from '../campaign/campaign-types';
import { NodeBundleSource } from '../campaign/node-bundle-source';
import type { Journey } from '../session/journey';
import { WhySources, type SourceLine } from './why-sources';

// `kyrie inspect --why command`: each command played, read back from its history (OR-9742): the act, where it was
// authored, who it bound, the incidents it served and resolved and the phases it moved (its lineage, kept by stable
// identities and resolved here against the installed module and its sources), what it changed and what was told.
//   bin/kyrie inspect --why command <campaign.json> | --world <seed> - [step ...]
export class WhyCommand {
  static async play(j: Journey, steps: string[], sources?: WhySources): Promise<string[]> {
    const from = j.campaign.history.length;
    for (const step of steps) { await j.step(step); }
    const each = await Promise.all(j.campaign.history.slice(from).map((e, i) => this.report(j, e, from + i, sources)));
    return each.flat();
  }
  static async report(j: Journey, e: CampaignEvent, n: number, sources?: WhySources): Promise<string[]> {
    const records = new Map((j.campaign.module.semantic ?? []).map(r => [r.id, r])), l = e.lineage ?? {};
    const act = e.act ? `${e.act.installation}/${e.act.declaration}` : e.action;
    const written = e.act && sources ? await sources.declared(`${e.act.installation}__${e.act.declaration}`) : undefined;
    return [`command ${n}: ${e.action} (${e.result})`,
      `  act: ${act}${written ? `, written at ${this.at(written)}` : ''}`,
      ...l.bound ? [`  bound: ${Object.entries(l.bound).map(([k, v]) => `${k} ${v}`).join(', ')}`] : [],
      ...(l.served ?? []).map(x => `  served: ${this.incident(records, x)}`),
      ...(l.resolved ?? []).map(x => `  resolved: ${this.incident(records, x)}`),
      ...(l.advanced ?? []).map(a => `  advanced: ${records.get(a.record)?.name ?? a.record} ${a.from} -> ${a.to}`),
      ...e.changes.map(c => `  changed: ${c}`),
      ...e.response ? [`  told: ${e.response}`] : [],
      ...(e.perceptions ?? []).map(p => `  perceived: ${p.id}: ${p.text}`)];
  }
  // An incident by its situation's name and its own authored words, and where the situation is written.
  private static incident(records: Map<string, SemanticRecord>, x: { record: string; incident: string }): string {
    const r = records.get(x.record), said = r?.phases.find(p => p.id === x.incident)?.said;
    return `${r?.name ?? x.record}'s ${x.incident}${said ? ` (${said})` : ''}${r ? `, written at ${this.where(r)}` : ''}`;
  }
  private static where(r: SemanticRecord): string {
    if (r.provenance) { return `${r.provenance.generator}'s ${r.provenance.construct}`; }
    return `${r.span?.file ? relative(NodeBundleSource.root, r.span.file) : 'its module'}:${r.span?.line ?? '?'}`;
  }
  private static at(l: SourceLine): string { return `${l.file}:${l.line}`; }
}
