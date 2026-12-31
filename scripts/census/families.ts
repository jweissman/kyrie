// The families of spells, read against the catalog (the owner, 23 December, OR-9691: "work backward from the
// high-level spells"; DR-325): each family of data/sources/families.json as a ladder from its cantrip to its summit,
// its holes said (a gap is a rung nobody has written; an exclusion is one left out on purpose), and the count of
// playable spells that stand in no family, which is most of them and is no fault. No world is started.
//   bun scripts/census/families.ts [--family oneiromancy] [--unmapped]
import '../../src/boot/preload';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Canon } from '../../src/canon/canon';
import { Creation } from '../../src/rules/creation';
import srd from '../../data/sources/srd35/spells.json';

export interface Rung {
  level: number; spell: string | null; step?: string; gap?: string; excluded?: string; srd35?: string;
}
export interface Family {
  name: string; summit: string | null; law: string; holds: string; rungs: Rung[];
  also?: { kind: 'perk' | 'profession' | 'condition' | 'item'; id: string }[];
}
export type FamilyMap = Record<string, Family>;

export class Families {
  static readonly path = resolve(import.meta.dir, '..', '..', 'data', 'sources', 'families.json');
  static read(): FamilyMap {
    return (JSON.parse(readFileSync(this.path, 'utf8')) as { families: FamilyMap }).families;
  }
  // Every spell of the catalog a life could cast, with its level.
  static playable(): Map<string, number> {
    return new Map(Object.entries(Canon.abilities).filter(([id, a]) => a.spell && Creation.executable(id))
      .map(([id, a]) => [id, a.spell!.level]));
  }
  // A family's own things beside its spells, each read from its kind's catalog.
  private static kept(kind: string, id: string): boolean {
    if (kind === 'perk') { return Canon.traits[id]?.category === 'perk'; }
    if (kind === 'profession') { return !!Canon.backgrounds[id]; }
    if (kind === 'condition') { return !!Canon.conditions[id]; }
    return kind === 'item' && !!Canon.item(id);
  }
  // The map's faults against the catalog, a line each; none where it is honest.
  static problems(map: FamilyMap = this.read()): string[] {
    const playable = this.playable(), stands = new Map<string, string>();
    return Object.entries(map).flatMap(([id, f]) => [
      ...!f.law.trim() || !f.holds.trim() ? ['names no law, or not the part of it that holds'] : [],
      ...f.rungs.at(-1)?.spell !== f.summit || !f.rungs.length ? ['its last rung is not its summit'] : [],
      ...f.rungs.flatMap((r, i) => this.rung(r, f.rungs[i - 1]?.level ?? 0, { id, playable, stands })),
      ...(f.also ?? []).filter(a => !this.kept(a.kind, a.id)).map(a => `no ${a.kind} ${a.id}`),
    ].map(text => `${id}: ${text}`));
  }
  // One rung's faults: below the rung under it, an SRD spell there is not, an empty rung unexplained, a spell the
  // catalog cannot play or keeps at another level, or one that stands in a family already.
  private static rung(r: Rung, below: number,
    at: { id: string; playable: Map<string, number>; stands: Map<string, string> }): string[] {
    const sources = (srd as unknown as { spells: Record<string, unknown> }).spells, out: string[] = [];
    if (r.level < below || r.level > 9) { out.push(`level ${r.level} does not rise up the ladder`); }
    if (r.srd35 && !sources[r.srd35.replace(/^spell:/, '')]) { out.push(`${r.srd35} is not in the SRD's spells`); }
    if (r.spell === null) {
      return !!r.gap?.trim() === !!r.excluded?.trim() ? [...out, `an empty rung at level ${r.level} gives no reason`] : out;
    }
    if (r.gap || r.excluded) { out.push(`${r.spell} stands on a rung said to be empty`); }
    const level = at.playable.get(r.spell), other = at.stands.get(r.spell);
    if (level === undefined) { out.push(`${r.spell} is no playable spell of the catalog`); } else if (level !== r.level) {
      out.push(`${r.spell} is of level ${level}, not ${r.level}`);
    }
    if (other) { out.push(`${r.spell} stands in ${other} too`); }
    at.stands.set(r.spell, at.id);
    return out;
  }
  // Each playable spell's family, or none.
  static of(map: FamilyMap = this.read()): Map<string, string | undefined> {
    const stands = new Map(Object.entries(map)
      .flatMap(([id, f]) => f.rungs.flatMap(r => r.spell ? [[r.spell, id] as const] : [])));
    return new Map([...this.playable().keys()].sort().map(id => [id, stands.get(id)]));
  }
  static counts(map: FamilyMap = this.read()): { playable: number; mapped: number; none: number; holes: number } {
    const of = [...this.of(map).values()], mapped = of.filter(Boolean).length;
    const holes = Object.values(map).reduce((n, f) => n + f.rungs.filter(r => r.spell === null && r.gap).length, 0);
    return { playable: of.length, mapped, none: of.length - mapped, holes };
  }
  // A family's ladder as lines: each level's spells, and each hole with its reason.
  static ladder(id: string, f: Family): string[] {
    const filled = f.rungs.filter(r => r.spell).length, gaps = f.rungs.filter(r => r.gap).length;
    const lines = [`${f.name} (${id}): summit ${f.summit ? Canon.abilities[f.summit]?.name : 'not written'}; `
      + `${filled} spells, ${gaps} gaps`, `  law: ${f.law}`, `  holds: ${f.holds}`];
    for (const r of f.rungs) {
      const what = r.spell ? Canon.abilities[r.spell]?.name ?? r.spell : r.gap ? `GAP ${r.gap}` : `left out: ${r.excluded}`;
      lines.push(`  ${r.level}  ${what}${r.step ? `  [${r.step}]` : ''}${r.spell === null && r.srd35 ? `  (${r.srd35})` : ''}`);
    }
    if (f.also?.length) { lines.push(`  also: ${f.also.map(a => `${a.kind} ${a.id}`).join(', ')}`); }
    return lines;
  }
  static report(args: string[]): string[] {
    const map = this.read(), only = args.includes('--family') ? args[args.indexOf('--family') + 1] : undefined;
    const lines = Object.entries(map).filter(([id]) => !only || id === only).flatMap(([id, f]) => [...this.ladder(id, f), '']);
    const c = this.counts(map);
    lines.push(`${c.playable} playable spells: ${c.mapped} in a family, ${c.none} in none; ${c.holes} gaps on the ladders.`);
    if (args.includes('--unmapped')) {
      lines.push(...[...this.of(map)].filter(([, family]) => !family)
        .map(([id]) => `  none  ${Canon.abilities[id]!.spell!.level}  ${id}`));
    }
    return [...lines, ...this.problems(map).map(p => `PROBLEM ${p}`)];
  }
}

if (import.meta.main) {
  console.log(Families.report(process.argv.slice(2)).join('\n'));
  process.exit(Families.problems().length ? 1 : 0);
}
