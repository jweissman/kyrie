#!/usr/bin/env bun
// Every extracted Revised 3.5 SRD creature, whether or not Orsino maps it yet. The ledger keeps source demand apart
// from implementation claims: a capability below says that a stat block calls for a behaviour, not that the engine
// lacks it. Grades mirror the spell manifest: E0 unmapped, E1 mapped, E2 resolution passes the fidelity census, E3
// resolution passes and a focused test proves play identity. Writes the Mission 21 rules audit's .md and .json.
//   bun scripts/srd-creature-manifest.ts [--check]
import '../src/boot/preload';
import { readFileSync } from 'node:fs';
import source from '../data/sources/srd35/monsters.json';
import concordance from '../data/sources/srd35/concordance.json';
import encounters from '../data/sources/srd35/encounters.json';
import { Canon } from '../src/canon/canon';
import { AtomicFile } from '../src/cli/atomic-file';
import { CreatureFidelity, type CreatureRow } from '../src/cli/srd-creature-fidelity';
import type { Encounters } from '../src/cli/srd-encounters';
import type { Monster } from '../src/cli/srd-pages';

type Grade = 'E0' | 'E1' | 'E2' | 'E3';
interface Mapping { id: string; seen: boolean; calls: string[];
  structural: boolean; resolution: boolean; identity: boolean }
interface Entry {
  id: string; name: string; page: string; type: string; hitDice: string; cr: string; grade: Grade;
  mapped: Mapping[]; capabilities: string[]; placement: { a1: number; dens: number };
}

export class SrdCreatureManifest {
  static readonly monsters = (source as unknown as { monsters: Record<string, Monster> }).monsters;
  static readonly map = (concordance as unknown as { creatures: Record<string, { srd: string }> }).creatures;
  static readonly encounters = encounters as Encounters;

  private static slug(value: string): string {
    return value.toLowerCase().replace(/\([^)]*\)/g, '').replace(/\b\d+(?:\/\d+)?(?:\s*(?:ft\.|feet|miles?))?\b/g, 'n')
      .replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '');
  }

  // A source-derived vocabulary. Specific special names remain visible until a proof slice deliberately conforms
  // them into a shared adapter; normalising numbers lets the demand count reveal that opportunity without doing it.
  static capabilities(m: Monster): string[] {
    const out = new Set<string>();
    out.add(m.attacks.length === 0 ? 'attack.none' : m.attacks.reduce((n, a) => n + a.count, 0) > 1
      ? 'attack.routine' : 'attack.single');
    if (m.attacks.some(a => a.touch)) { out.add('attack.touch'); }
    if (m.reduction.length) { out.add('defense.damage-reduction'); }
    if (Object.keys(m.resistance).length) { out.add('defense.energy-resistance'); }
    if (m.immunity.length) { out.add('defense.immunity'); }
    if (m.sr !== undefined) { out.add('defense.spell-resistance'); }
    if (m.regeneration !== undefined) { out.add('defense.regeneration'); }
    if (m.fastHealing !== undefined) { out.add('defense.fast-healing'); }
    for (const special of m.specialAttacks) { out.add(`special.attack.${this.slug(special)}`); }
    for (const quality of m.specialQualities) { out.add(`special.quality.${this.slug(quality)}`); }
    return [...out].sort();
  }

  // Keep placement and spell access on the exact body. A trial of a breed tells us nothing about
  // the base animal met on the road. A summon table is a route into battle, never a sighting.
  private static mapping(row: CreatureRow): Mapping {
    const seen = !!this.encounters.dens[row.id] || this.encounters.a1.some(g => g.kinds.includes(row.id));
    const calls = Object.entries(Canon.abilities).filter(([, a]) => a.spell && a.effects?.some(e =>
      e.kind === 'summon' && ((e.from ?? [e.creature]).includes(row.id) || e.roster?.includes(row.id))))
      .map(([id]) => id).sort();
    return { id: row.id, seen, calls, structural: row.grades.structural === 'pass',
      resolution: row.grades.resolution === 'pass',
      identity: row.grades.identity === 'proved' };
  }

  static entries(): Entry[] {
    const rows = new Map(CreatureFidelity.rows().map(r => [r.id, r]));
    const reverse = new Map<string, CreatureRow[]>();
    for (const [id, mapped] of Object.entries(this.map)) {
      const row = rows.get(id);
      if (row) { reverse.set(mapped.srd, [...reverse.get(mapped.srd) ?? [], row]); }
    }
    return Object.entries(this.monsters).map(([id, monster]) => {
      const mapped = (reverse.get(id) ?? []).map(r => this.mapping(r)).sort((a, b) => a.id.localeCompare(b.id));
      const resolution = mapped.some(m => m.resolution), identity = mapped.some(m => m.resolution && m.identity);
      const grade: Grade = identity ? 'E3' : resolution ? 'E2' : mapped.length ? 'E1' : 'E0';
      const ids = new Set(mapped.map(m => m.id));
      return { id, name: monster.name, page: monster.page, type: monster.type, hitDice: monster.hitDice,
        cr: monster.cr, grade, mapped, capabilities: this.capabilities(monster), placement: {
          a1: this.encounters.a1.filter(group => group.kinds.some(kind => ids.has(kind))).length,
          dens: [...ids].reduce((n, kind) => n + (this.encounters.dens[kind] ?? 0), 0),
        } };
    }).sort((a, b) => a.id.localeCompare(b.id));
  }

  private static count(es: Entry[], test: (e: Entry) => boolean): number { return es.filter(test).length; }

  // Rank exact forms by sampled groups. Several forms may map to one source record.
  static placementReview(es: Entry[]) {
    const { a1, dens } = this.encounters;
    return es.flatMap(e => {
      const alternatives = e.mapped.filter(m => !m.seen && m.structural && m.resolution).map(m => m.id);
      if (!alternatives.length || e.mapped.some(m => m.seen && m.resolution)) { return []; }
      return e.mapped.filter(m => m.seen).map(m => ({ source: e.id, form: m.id, alternatives,
        openings: a1.filter(g => g.kinds.includes(m.id)).length, dens: dens[m.id] ?? 0 }));
    }).sort((a, b) => (b.openings + b.dens) - (a.openings + a.dens) || a.form.localeCompare(b.form));
  }

  private static placementTable(es: Entry[]): string[] {
    const rows = this.placementReview(es);
    const records = new Set(rows.map(r => r.source)).size;
    return ['## Placement review', '',
      `${records} source records lack a resolution pass on a sampled form but have an unsampled form`,
      'that passes both structure and resolution. Compare danger and counterplay before changing a group.',
      'Counts belong to individual forms. A mixed group can appear on several lines.', '',
      '| Source | Sampled form | Opening groups | Den groups | Forms to compare |',
      '|---|---|---:|---:|---|',
      ...rows.map(r => `| ${r.source} | ${r.form} | ${r.openings} | ${r.dens} | ${r.alternatives.join(', ')} |`), ''];
  }

  static report(es: Entry[]): string {
    const grades = ['E0', 'E1', 'E2', 'E3'] as const;
    const demand = new Map<string, { all: number; unmapped: number; placed: number }>();
    for (const e of es) {
      for (const capability of e.capabilities) {
        const d = demand.get(capability) ?? { all: 0, unmapped: 0, placed: 0 };
        d.all++; d.unmapped += Number(e.grade === 'E0');
        d.placed += e.placement.a1 + e.placement.dens;
        demand.set(capability, d);
      }
    }
    const demanded = [...demand].sort((a, b) => b[1].placed - a[1].placed || b[1].unmapped - a[1].unmapped
      || b[1].all - a[1].all || a[0].localeCompare(b[0]));
    const placed = es.filter(e => e.placement.a1 + e.placement.dens > 0);
    const resolved = this.count(placed, e => e.mapped.some(m => m.seen && m.resolution));
    const proven = this.count(placed, e => e.mapped.some(m => m.seen && m.resolution && m.identity));
    const called = this.count(es, e => e.mapped.some(m => m.calls.length > 0));
    return ['# The SRD creature manifest', '',
      'Generated by `bun scripts/srd-creature-manifest.ts` from the extracted Revised 3.5 SRD stat blocks, the',
      'concordance, the fidelity census and kept encounter evidence. A capability is source demand, not a claim that',
      'the engine lacks it. Grades: E3 resolution passes and play identity is proved, E2 resolution passes, E1 mapped,',
      'E0 unmapped. Structural fidelity is shown per mapping and does not raise the execution grade. Do not edit by hand.',
      '', `**${es.length} records**, every one visible: ${grades.map(g => `${g} ${this.count(es, e => e.grade === g)}`).join(', ')}.`,
      `${placed.length} records have a mapped counterpart met in a1 or the kept generated dens; `
        + `${resolved} pass resolution on a body actually met. Of those, ${proven} have a named play proof.`,
      `${called} records appear in direct spell pools or choices. Local draws depend on habitat.`,
      '', ...this.placementTable(es), '## Evidence by local form', '',
      '| Form | SRD id | Sampled | Summon spells | Structure | Resolution | Identity |',
      '|---|---|---|---|---|---|---|',
      ...es.flatMap(e => e.mapped.map(m => `| ${m.id} | ${e.id} | ${m.seen ? 'yes' : '—'} | `
        + `${m.calls.join(', ') || '—'} | `
        + `${m.structural ? 'pass' : 'fail'} | ${m.resolution ? 'pass' : 'fail'} | ${m.identity ? 'proved' : '—'} |`)),
      '', '## Reading the counts', '',
      `A spell listed above names a possible ally. The saved sample counts opponents. Neither measures enjoyment.`,
      '', '## Capability demand', '',
      'Placed weight is a1 groups plus groups in the six kept countries\' dens. Specific special names stay separate',
      'until a proof slice conforms them into a shared semantic adapter.', '',
      '| Capability | Records | Unmapped | Placed weight |', '|---|---:|---:|---:|',
      ...demanded.map(([name, d]) => `| ${name} | ${d.all} | ${d.unmapped} | ${d.placed} |`),
      '', '## Every record', '',
      '| SRD id | Name | Type | HD | CR | Grade | Orsino mappings (S/R/I) | Met a1/dens | Capability demand |',
      '|---|---|---|---|---:|---|---|---:|---|',
      ...es.map(e => `| ${e.id} | ${e.name} | ${e.type} | ${e.hitDice} | ${e.cr} | ${e.grade} | `
        + `${e.mapped.map(m => `${m.id} (${m.structural ? '✓' : '✗'}/${m.resolution ? '✓' : '✗'}/${m.identity ? '✓' : '–'})`).join(', ') || '—'} | `
        + `${e.placement.a1}/${e.placement.dens} | ${e.capabilities.join(', ')} |`), ''].join('\n');
  }

  static main(argv: string[]): number {
    const entries = this.entries(), markdown = this.report(entries), json = `${JSON.stringify(entries, null, 1)}\n`;
    const base = 'doc/architecture/mission-21/rules/srd-creature-manifest';
    if (argv.includes('--check')) {
      const same = readFileSync(`${base}.md`, 'utf8') === markdown && readFileSync(`${base}.json`, 'utf8') === json;
      console.log(same ? 'srd-creature-manifest: current'
        : 'srd-creature-manifest: stale (bun scripts/srd-creature-manifest.ts)');
      return same ? 0 : 1;
    }
    AtomicFile.writeSync(`${base}.md`, markdown); AtomicFile.writeSync(`${base}.json`, json);
    console.log(markdown.split('\n').slice(7, 10).join('\n'));
    return 0;
  }
}

if (import.meta.main) { process.exit(SrdCreatureManifest.main(process.argv.slice(2))); }
