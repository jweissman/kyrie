#!/usr/bin/env bun
import { readFileSync } from 'node:fs';
import source from '../data/sources/srd35/feats.json';
import concordance from '../data/sources/srd35/feat-concordance.json';
import perks from '../src/canon/perks.read.generated.json';
import registry from '../data/sources/orsino/registry.json';
import { AtomicFile } from '../src/cli/atomic-file';
import type { SrdFeat } from '../src/cli/srd-pages';

type Grade = 'E0' | 'E1' | 'E2' | 'E3';
interface Mapping { source: 'mercy' | 'orsino'; id: string; fidelity: string }
interface Entry extends SrdFeat { id: string; family: string; capabilities: string[]; mapped: Mapping[]; grade: Grade }
interface Local { source: 'mercy' | 'orsino'; id: string; name: string; family: string; capabilities: string[];
  srd: string[] }

export class SrdFeatManifest {
  static readonly feats = (source as unknown as { feats: Record<string, SrdFeat> }).feats;
  static readonly map = (concordance as unknown as { feats: Record<string, Mapping[]> }).feats;
  static family(id: string, feat: SrdFeat): string {
    const types = feat.types.map(t => t.toLowerCase());
    if (types.includes('metamagic')) { return 'metamagic'; }
    if (types.includes('item creation')) { return 'item-creation'; }
    if (/spell|counterspell|caster|familiar/.test(id)) { return 'spellcraft'; }
    if (/weapon|armor|shield|attack|combat|cleave|shot|critical|disarm|feint|grapple|overrun|sunder|trip|whirlwind/.test(id)) { return 'combat'; }
    if (/save|fortitude|reflex|will|toughness|diehard|endurance/.test(id)) { return 'resilience'; }
    if (/skill-focus|acrobatic|agile|alertness|affinity|athletic|deceitful|deft-hands|diligent|investigator|negotiator|nimble|persuasive|self-sufficient|stealthy/.test(id)) { return 'skill'; }
    if (/turning|leadership|mount|animal/.test(id)) { return 'calling'; }
    if (/track|run|mobility/.test(id)) { return 'exploration'; }
    return 'general';
  }
  static capabilities(family: string, feat: SrdFeat): string[] {
    const out = new Set<string>([`feat.${family}`]);
    if (feat.prerequisites) { out.add('feat.prerequisites'); }
    if (feat.repeatable) { out.add('feat.repeatable'); }
    if (feat.fighterBonus) { out.add('feat.fighter-bonus'); }
    return [...out].sort();
  }
  static entries(): Entry[] {
    return Object.entries(this.feats).map(([id, feat]) => {
      const family = this.family(id, feat), mapped = this.map[id] ?? [];
      const grade: Grade = mapped.length ? 'E1' : 'E0';
      return { id, ...feat, family, capabilities: this.capabilities(family, feat), mapped,
        grade };
    }).sort((a, b) => a.id.localeCompare(b.id));
  }
  static locals(): Local[] {
    const reverse = new Map<string, string[]>();
    for (const [srd, mappings] of Object.entries(this.map)) {
      for (const mapping of mappings) { reverse.set(`${mapping.source}:${mapping.id}`,
        [...reverse.get(`${mapping.source}:${mapping.id}`) ?? [], srd]); }
    }
    const mercy = perks.map(perk => ({ source: 'mercy' as const, id: perk.id, name: perk.name,
      family: perk.kind, capabilities: [...new Set(perk.effects.map(effect => `perk.${effect.verb}`))].sort(),
      srd: reverse.get(`mercy:${perk.id}`) ?? [] }));
    const orsino = registry.entries.filter(entry => entry.family === 'trait' && entry.kind === 'feat').map(entry => ({
      source: 'orsino' as const, id: entry.key, name: entry.name || entry.key.replaceAll('_', ' '), family: 'feat',
      capabilities: entry.features, srd: reverse.get(`orsino:${entry.key}`) ?? [] }));
    return [...mercy, ...orsino].sort((a, b) => a.source.localeCompare(b.source) || a.id.localeCompare(b.id));
  }
  private static count(entries: Entry[], test: (entry: Entry) => boolean): number {
    return entries.filter(test).length;
  }
  static report(entries: Entry[], locals: Local[]): string {
    const families = [...new Set(entries.map(entry => entry.family))].sort();
    return ['# The SRD feat manifest', '',
      'Generated from the pinned Revised 3.5 core feat page, the explicit feat concordance, all Mercy perks and the',
      'Orsino registry. Grades: E1 has an executable local semantic counterpart; E0 is source-only. E2 and E3 wait',
      'for resolution and in-play proof. Local content without an SRD counterpart remains visible. Do not edit by hand.',
      '', `**${entries.length} SRD records**, every one visible: E0 ${this.count(entries, e => e.grade === 'E0')}, E1 ${this.count(entries, e => e.grade === 'E1')}, E2 0, E3 0.`,
      `**${locals.length} local records** inventoried: Mercy ${locals.filter(l => l.source === 'mercy').length}, Orsino ${locals.filter(l => l.source === 'orsino').length}.`,
      '', '## By family', '', '| Family | Records | Mapped |', '|---|---:|---:|',
      ...families.map(family => `| ${family} | ${this.count(entries, e => e.family === family)} | ${this.count(entries, e => e.family === family && e.mapped.length > 0)} |`),
      '', '## Every SRD record', '', '| SRD id | Name | Type | Family | Grade | Prerequisite | Local counterpart |',
      '|---|---|---|---|---|---|---|', ...entries.map(entry => `| ${entry.id} | ${entry.name} | ${entry.types.join(', ')} | ${entry.family} | ${entry.grade} | ${entry.prerequisites || '—'} | ${entry.mapped.map(m => `${m.source}:${m.id}`).join(', ') || '—'} |`),
      '', '## Every local record', '', '| Source | Id | Name | Family | SRD counterpart | Capability vocabulary |',
      '|---|---|---|---|---|---|', ...locals.map(local => `| ${local.source} | ${local.id} | ${local.name} | ${local.family} | ${local.srd.join(', ') || '—'} | ${local.capabilities.join(', ') || '—'} |`), ''].join('\n');
  }
  static main(argv: string[]): number {
    const entries = this.entries(), locals = this.locals(), markdown = this.report(entries, locals);
    const json = `${JSON.stringify({ entries, locals }, null, 1)}\n`;
    const base = 'doc/architecture/mission-21/rules/srd-feat-manifest';
    if (argv.includes('--check')) {
      const same = readFileSync(`${base}.md`, 'utf8') === markdown && readFileSync(`${base}.json`, 'utf8') === json;
      console.log(same ? 'srd-feat-manifest: current' : 'srd-feat-manifest: stale (bun scripts/srd-feat-manifest.ts)');
      return same ? 0 : 1;
    }
    AtomicFile.writeSync(`${base}.md`, markdown); AtomicFile.writeSync(`${base}.json`, json);
    console.log(markdown.split('\n').slice(6, 9).join('\n'));
    return 0;
  }
}

if (import.meta.main) { process.exit(SrdFeatManifest.main(process.argv.slice(2))); }
