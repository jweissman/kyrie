#!/usr/bin/env bun
// The SRD spell manifest (the SRD migration strategy of 18 November, Phase A;
// doc/history/reviews/srd-spell-migration-strategy-2026-11-18.md (archived: docs-archive-2026-12-28)): every one
// of the extracted SRD's spell records made visible, none silently absent. Each is proposed a semantic family from its
// structured fields (school, descriptors, name, target, duration, save, dice: no rules text is extracted), the
// capabilities it would need, and an execution grade: E3 where its resolution passes the fidelity census and a focused
// test proves its play identity, E2 where its resolution passes, E1 where it is mapped and castable, E0 where it is
// unmapped, with a primary task and any flags the fields suggest. A family is a proposal, never an
// approval (the strategy's §9). Writes doc/architecture/mission-21/rules/srd-manifest.md and .json.
//   bun scripts/srd-manifest.ts [--check]
import { readFileSync } from 'node:fs';
import paths from '../data/sources/srd35/migration-paths.json';
import srd from '../data/sources/srd35/spells.json';
import { SpellFidelity, type SpellRow, type SrdSpell } from '../src/cli/srd-spell-fidelity';
import { Creation } from '../src/rules/creation';
import { AtomicFile } from '../src/cli/atomic-file';

type Grade = 'E0' | 'E1' | 'E2' | 'E3';
export interface SrdManifestEntry {
  id: string; name: string; levels: string; school: string; family: string; needs: string[];
  converted?: string[]; pendingVariants?: string[];
  differences?: string[]; missing: string[]; mapped?: string; grade: Grade; path?: string }

export class SrdManifest {
  static readonly spells = (srd as unknown as { spells: Record<string, SrdSpell> }).spells;
  // What the engine has today (19 November): areas by burst, cone, line and chain, Hit Dice pools, partial and repeated
  // saves, damage and healing scaled by casting level, conditions with a duration, field casting and planar travel,
  // and the melee and ranged touch (srd-proving-cases.md case 35). Everything else a record needs is missing, and
  // blocks it.
  static readonly present = new Set(['area.burst', 'area.repeatingBurst', 'area.cone', 'area.line', 'area.chain', 'effect.harm', 'effect.heal',
    'effect.condition', 'effect.travel', 'effect.remove', 'effect.dispel.targeted', 'effect.dispel.greater', 'duration.converted',
    'area.exposure', 'effect.dispel.area',
    'attack.meleeTouch', 'attack.rangedTouch', 'resist.spell']);
  // Families by name first (what a spell is for), then by its fields.
  static readonly named: [string, RegExp][] = [
    ['healing', /^heal|cure minor|raise dead|resurrection|reincarnate|heroes' feast|goodberry/i],
    ['damage', /^harm$|inflict minor|circle of death|power word kill|wail of the banshee|energy drain|enervation|undeath to death|blasphemy|holy word|dictum|word of chaos|flare|prismatic spray|fire seeds|creeping doom|insect plague/i],
    ['control', /color spray|confusion|feeblemind|insanity|power word (stun|blind)|ray of enfeeblement|touch of idiocy|waves of (fatigue|exhaustion)|^rage$|contagion|^poison$|grease|reverse gravity|time stop|imprisonment|^maze$|trap the soul|banishment|dismissal|dimensional (anchor|lock)|death knell|good hope|glibness/i],
    ['environment', /light|darkness|dancing lights|continual flame|faerie fire|fog|obscuring mist|sleet storm|wind wall|control (water|weather)|plant growth|diminish plants|consecrate|desecrate|hallow|unhallow|curse water|antilife shell|antiplant shell|prismatic sphere/i],
    ['object', /animate (objects|rope)|arcane (lock|mark)|mage hand|make whole|mending|open\/close|^knock$|^erase$|secret (page|chest)|(stone|wood) shape|warp wood|transmute|soften earth|move earth|ironwood|purify food|hold portal|keen edge|align weapon|disrupting weapon|repel (metal|wood)|prestidigitation/i],
    ['summoning', /summon|nature's ally|planar ally|planar binding|^gate$|animate dead|create (greater )?undead/i],
    ['transformation', /polymorph|shapechange|alter self|baleful|flesh to stone|stone to flesh|tree shape|animal shape|statue|reduce person|enlarge person|righteous might/i],
    ['communication', /sending|message|tongues|speak with|whispering wind|telepathic|commune|contact other plane/i],
    ['movement', /teleport|plane shift|dimension door|word of recall|^fly|jump|haste|expeditious|passwall|etherealness|levitate|spider climb|water walk|wind walk|freedom of movement|phase door|shadow walk|astral projection|transport via plants|tree stride/i],
    ['creation', /^wall of|create (food|water)|fabricate|creation$|mansion|rope trick|secure shelter|tiny hut|unseen servant|floating disk|mage's (magnificent|faithful)|instant summons|forcecage|prismatic wall/i],
    ['removal', /dispel|remove (curse|disease|fear|blindness|paralysis)|break enchantment|neutralize poison|restoration|delay poison|disjunction|antimagic/i],
    ['divination', /detect|scry|identify|locate|see invisibility|true seeing|vision|augury|divination|clairaudience|legend lore|find the path|discern|arcane eye|prying eyes|analyze dweomer|status|know direction|read magic|comprehend/i],
    ['protection', /protection from|resist|shield|ward|globe|sanctuary|armor|endure|^aid$|bless|prayer|bull's|cat's|bear's|eagle's|fox's|owl's|heroism|magic vestment|magic weapon|magic fang|barkskin|stoneskin|mind blank|spell turning|death ward|freedom|nondetection|invisibility|blur|displacement|mirror image|false life|virtue|divine favor|bless weapon/i],
  ];
  static family(s: SrdSpell): string {
    if (s.damage) { return 'damage'; }
    if (s.heal) { return 'healing'; }
    const name = s.name.replace(/[\u2018\u2019]/g, "'"), named = this.named.find(([, re]) => re.test(name));
    if (named) { return named[0]; }
    if (s.school === 'illusion') { return 'illusion'; }
    if (s.school === 'divination') { return 'divination'; }
    if (/negates|partial/i.test(s.save) && !/harmless/i.test(s.save) && !/instantaneous/i.test(s.duration)) {
      return 'control';
    }
    return 'world';
  }
  static readonly effects: Record<string, string> = { damage: 'effect.harm', healing: 'effect.heal',
    control: 'effect.condition', protection: 'effect.condition', summoning: 'effect.summon',
    transformation: 'effect.transform', communication: 'effect.contact', movement: 'effect.travel',
    creation: 'effect.create', removal: 'effect.remove', divination: 'effect.reveal', illusion: 'effect.manifest',
    environment: 'area.persistent', object: 'target.object',
    world: 'effect.world' };
  // What a record needs, from its fields.
  static needs(s: SrdSpell, family: string): string[] {
    const t = s.targets.toLowerCase(), d = s.duration.toLowerCase(), name = s.name.replace(/[\u2018\u2019]/g, "'").toLowerCase();
    const out = new Set([this.effects[family]!]);
    if (['fog cloud', 'incendiary cloud', 'acid fog', 'solid fog'].includes(name)) {
      out.delete('area.persistent');
      out.add('area.repeatingBurst');
    }
    if (['mind fog', 'stinking cloud'].includes(name)) {
      out.delete('area.persistent');
      out.add('area.repeatingBurst');
      out.add('area.exposure');
      if (name === 'mind fog') { out.add('save.oncePerArea'); }
    }
    if (family === 'removal') {
      if (name === 'dispel magic') { out.delete('effect.remove'); out.add('effect.dispel.targeted'); }
      else if (name === 'dispel magic, greater') { out.delete('effect.remove'); out.add('effect.dispel.greater'); }
      else if (name === 'antimagic field') { out.delete('effect.remove'); out.add('effect.suppress'); }
      else if (name === "mage's disjunction") {
        out.delete('effect.remove'); out.add('effect.dispel.area'); out.add('effect.dispel.item');
      }
    }
    if (/^yes/i.test(s.sr) && !/harmless/i.test(s.sr)) { out.add('resist.spell'); }
    if (s.attack === 'melee touch') { out.add('attack.meleeTouch'); }
    if (s.attack === 'ranged touch') { out.add('attack.rangedTouch'); }
    if (/concentration/.test(d)) { out.add('duration.concentration'); }
    if (/level/.test(d)) { out.add('duration.converted'); }
    if (/object/.test(t)) { out.add('target.object'); }
    if (/cone/.test(t)) { out.add('area.cone'); } else if (/line/.test(t)) { out.add('area.line'); }
    else if (/primary target/.test(t)) { out.add('area.chain'); }
    else if (/spread|burst|radius|emanation|cylinder|cloud/.test(t)) { out.add('area.burst'); }
    if (/^see text/i.test(s.save) || /see text/i.test(t)) { out.add('review.text'); }
    return [...out].sort();
  }
  static entries(): SrdManifestEntry[] {
    const route = new Map<string, string>();
    for (const path of paths) {
      for (const id of path.spells) {
        if (!Object.hasOwn(this.spells, id) || route.has(id)) { throw new Error(`Invalid migration assignment: ${id}`); }
        route.set(id, path.id);
      }
    }
    const rows = new Map<string, SpellRow>(), pending = new Map<string, string[]>();
    for (const row of SpellFidelity.rows()) {
      if (!this.strict(row)) {
        const variants = pending.get(row.srd) ?? [];
        variants.push(row.id);
        pending.set(row.srd, variants);
      }
      const previous = rows.get(row.srd);
      if (!previous || this.rank(row) > this.rank(previous)) { rows.set(row.srd, row); }
    }
    return Object.entries(this.spells).map(([id, s]) => {
      const family = this.family(s), needs = this.needs(s, family);
      const row = rows.get(id), ours = row?.id;
      const held = row?.duration.verdict === 'exact' && row.duration.ours.startsWith('concentration + ');
      const missing = needs.filter(n => !this.present.has(n) && !(held && n === 'duration.concentration'));
      const passes = row?.grades.resolution === 'pass';
      const grade: Grade = !row ? 'E0' : passes && row.grades.identity === 'proved' ? 'E3' : passes ? 'E2' : 'E1';
      return { id, name: s.name, school: s.school, family, needs, missing, grade,
        ...row ? { converted: this.converted(row), pendingVariants: pending.get(id) ?? [],
          differences: [...SpellFidelity.structural, ...SpellFidelity.resolution]
            .filter(k => row[k].verdict === 'differs') } : {},
        ...!row && route.has(id) ? { path: route.get(id)! } : {},
        levels: Object.entries(s.levels).map(([list, n]) => `${list} ${n}`).join(', '), ...ours ? { mapped: ours } : {} };
    }).sort((a, b) => a.id.localeCompare(b.id));
  }
  static converted(row: SpellRow) {
    return [...SpellFidelity.structural, ...SpellFidelity.resolution].filter(k => row[k].verdict === 'converted');
  }
  // A strict match covers only the measured fields and the identity scenario in the concordance.
  static strict(row: SpellRow): boolean {
    return row.grades.identity === 'proved' && row.grades.structural === 'pass'
      && row.grades.resolution === 'pass' && !this.converted(row).length;
  }
  static rank(row: SpellRow): number {
    // Prefer a matching list and school when two implementations have the same execution grade.
    const grade = row.grades.resolution !== 'pass' ? 1 : row.grades.identity === 'proved' ? 3 : 2;
    return 4 * grade + 2 * Number(row.grades.structural === 'pass') + Number(this.strict(row));
  }
  private static counter(es: SrdManifestEntry[]): (f: (e: SrdManifestEntry) => boolean) => number {
    return SrdManifest.tally.bind(undefined, es);
  }
  private static tally(this: void, es: SrdManifestEntry[], f: (e: SrdManifestEntry) => boolean): number {
    return es.filter(f).length;
  }
  // Count titles once, regardless of multiple local implementations or overlapping spell lists.
  // A path names the first proof to attempt. Retain its assignments as migrations land, but count only E0.
  static work(es: SrdManifestEntry[]) {
    const gaps = es.filter(e => e.grade === 'E0');
    return paths.map(path => {
      const ids = gaps.filter(e => e.path === path.id).map(e => e.id);
      const ranks = ids.map(id => {
        const spell = this.spells[id]!;
        return Math.max(SpellFidelity.listed(spell, 'arcane') ?? -1, SpellFidelity.listed(spell, 'divine') ?? -1);
      });
      return { ...path, spells: ids, core: ranks.filter(n => n >= 0).length, high: ranks.filter(n => n >= 7).length };
    }).filter(p => p.spells.length)
      .sort((a, b) => b.high - a.high || b.core - a.core || b.spells.length - a.spells.length);
  }
  private static priorities(es: SrdManifestEntry[]): string[] {
    const rows = this.work(es);
    const gaps = es.filter(e => e.grade === 'E0');
    const core = rows.reduce((sum, r) => sum + r.core, 0);
    const high = rows.reduce((sum, r) => sum + r.high, 0);
    return ['## First proofs for the remaining spells', '',
      `Of ${gaps.length} unmapped titles, ${core} appear on the wizard or cleric lists and ${high}`,
      'appear there at level seven or higher. Each title has one primary task. Other dependencies can remain.',
      `Unassigned titles remaining in the source lists number ${gaps.filter(e => !e.path).length}.`, '',
      '| Task | All | Wizard or cleric | Level 7+ on either | First proof |', '|---|---:|---:|---:|---|',
      ...rows.map(p => `| ${p.title} | ${p.spells.length} | ${p.core} | ${p.high} | ${p.proof} |`),
      '', '## Titles by task', '', ...rows.map(p => `- **${p.title}** (${p.id}) — ${p.spells.join(', ')}`), ''];
  }
  // Match the book a player can learn from. A working version on a different list is
  // a candidate for review even when the title is absent from the unmapped queue.
  static book(tradition: 'arcane' | 'divine') {
    const proved = new Set(SpellFidelity.rows().filter(r => this.strict(r)).map(r => r.id));
    const playable = new Set(Object.entries(SpellFidelity.map)
      .flatMap(([id, key]) => Creation.executable(id) ? [key] : []));
    return Array.from({ length: 10 }, (_, level) => {
      const offered = Creation.spellbook(tradition, level);
      const known = new Set(offered.map(id => SpellFidelity.map[id]));
      // Proof on another list cannot certify the version this caster learns.
      const exact = new Set(offered.filter(id => proved.has(id)).map(id => SpellFidelity.map[id]));
      const titles = Object.keys(this.spells).filter(k => SpellFidelity.listed(this.spells[k]!, tradition) === level);
      const gaps = titles.filter(k => !known.has(k)).sort();
      const mapped = titles.filter(k => known.has(k));
      return { level, total: titles.length, mapped, gaps, strict: mapped.filter(k => exact.has(k)),
        review: mapped.filter(k => !exact.has(k)).sort(),
        elsewhere: gaps.filter(k => playable.has(k)) };
    });
  }
  static wizard() { return this.book('arcane'); }
  private static bookReport(tradition: 'arcane' | 'divine'): string[] {
    const name = tradition === 'arcane' ? 'Wizard' : 'Cleric';
    return ['## ' + name + ' list', '',
      ...tradition === 'arcane' ? ['Includes both shared Sor/Wiz and wizard-only Wiz titles.', ''] : [],
      'Count each title once at its source level. Strict requires the proof and all measured fields',
      'on a version in this book, without conversion. Review lists the other available titles.',
      'The last column flags gaps with an executable',
      'version elsewhere for review. A shared title can still need different rules.', '',
      '| Level | Strict | In book | Total | Review | Remaining SRD titles | Executable elsewhere |',
      '|---|---:|---:|---:|---|---|---|',
      ...this.book(tradition).map(r => '| ' + r.level + ' | ' + r.strict.length + ' | ' + r.mapped.length
        + ' | ' + r.total + ' | ' + (r.review.join(', ') || '—')
        + ' | ' + (r.gaps.join(', ') || '—') + ' | ' + (r.elsewhere.join(', ') || '—') + ' |'), ''];
  }
  private static differences(es: SrdManifestEntry[]): string[] {
    const fields = [...SpellFidelity.structural, ...SpellFidelity.resolution];
    const rows = fields.map(field => ({ field, entries: es.filter(e => e.differences?.includes(field)) }));
    const saves = es.filter(e => e.differences?.some(k => k === 'save' || k === 'dc'));
    const harmless = saves.filter(e => /harmless/i.test(this.spells[e.id]!.save));
    const passed = es.filter(e => e.grade === 'E2' || e.grade === 'E3');
    const structural = passed.filter(e => e.differences?.length);
    const strict = es.filter(e => e.grade === 'E3' && !e.differences?.length && !e.converted?.length);
    const partial = strict.filter(e => e.pendingVariants?.length);
    return ['## Differences on mapped titles', '',
      `Of ${es.length} titles, ${strict.length} have a proved version passing all measured fields without conversion.`,
      `For ${strict.length - partial.length} every mapped version meets that bar. Unmapped list entries remain in the book tables.`,
      'These checks omit rules outside the measured fields, including material costs and many world effects.',
      ...partial.map(e => `- ${e.id} still needs review on ${e.pendingVariants!.join(', ')}.`), '',
      'Each title uses the local spell selected for its grade. Fields overlap. A focused test proves only its scenario.',
      `Of ${passed.length} resolution passes, ${passed.length - structural.length} also pass structure.`,
      ...structural.length ? [`Check list level or school on ${structural.map(e => e.id).join(', ')}.`] : [],
      `${saves.length} titles differ on a save or its difficulty. The source marks ${harmless.length} of those harmless.`,
      '', '| Field | Titles | Only differing field |', '|---|---:|---:|',
      ...rows.map(r => `| ${r.field} | ${r.entries.length} | ${r.entries.filter(e => e.differences?.length === 1).length} |`),
      ''];
  }

  // Group source titles before counting. A second book or a borrowed lesson adds no title.
  static schools(es: SrdManifestEntry[], axis: 'school' | 'subschool') {
    const groups = new Map<string, SrdManifestEntry[]>();
    for (const entry of es) {
      const name = this.spells[entry.id]![axis];
      if (!name) { continue; }
      if (!groups.has(name)) { groups.set(name, []); }
      groups.get(name)!.push(entry);
    }
    return [...groups].sort(([a], [b]) => a.localeCompare(b)).map(([name, group]) => {
      const count = this.counter(group);
      return { name, total: group.length, missing: count(e => e.grade === 'E0'), repair: count(e => e.grade === 'E1'),
        proof: count(e => e.grade === 'E2'), proved: count(e => e.grade === 'E3'),
        aligned: count(e => e.grade === 'E3' && e.differences?.length === 0) };
    });
  }
  private static schoolReport(es: SrdManifestEntry[], axis: 'school' | 'subschool') {
    return ['## By source ' + axis, '', 'Only named source groups count. The last column also requires level and school.',
      'Conversions count as passes. Each proof covers its tested scenario.', '',
      '| Name | Titles | Unmapped | Repair | Needs proof | Proved | Proved with structure |',
      '|---|---:|---:|---:|---:|---:|---:|',
      ...this.schools(es, axis).map(r => `| ${r.name} | ${r.total} | ${r.missing} | ${r.repair} | ${r.proof} | ${r.proved} | ${r.aligned} |`), ''];
  }

  static report(es: SrdManifestEntry[]): string {
    const count = this.counter(es), grades = ['E0', 'E1', 'E2', 'E3'] as const;
    const families = [...new Set(es.map(e => e.family))].sort();
    const caps = [...new Set(es.flatMap(e => e.missing))].sort();
    const demand = caps.map(c => ({ c, blocks: count(e => e.grade === 'E0' && e.missing.includes(c)),
      alone: count(e => e.grade === 'E0' && e.missing.length === 1 && e.missing[0] === c) }))
      .sort((a, b) => b.alone - a.alone || b.blocks - a.blocks);
    return ['# The SRD spell manifest', '',
      `Generated by \`bun scripts/srd-manifest.ts\` from data/sources/srd35/spells.json and the fidelity census (the`,
      'SRD migration strategy, Phase A). Families are proposed from structured fields, never approved; the catch-all',
      '`world` holds the records the fields did not classify. Grades: E3 resolution passes and play identity proved, E2',
      'resolution passes, E1 mapped and castable, E0 unmapped. Do not edit by hand.', '',
      `**${es.length} records**, every one visible: ${grades.map(g => `${g} ${count(e => e.grade === g)}`).join(', ')}.`,
      `Unmapped titles with no gap flagged by the field scan (manual review still needed): ${count(e => e.grade === 'E0' && !e.missing.length)}.`,
      '', ...this.differences(es), ...this.schoolReport(es, 'school'), ...this.schoolReport(es, 'subschool'),
      ...this.bookReport('arcane'), ...this.bookReport('divine'), ...this.priorities(es), '## By family', '', '| Family | Records | Mapped (E1+) | E0 unflagged | E0 flagged |', '|---|---:|---:|---:|---:|',
      ...families.map(f => `| ${f} | ${count(e => e.family === f)} | ${count(e => e.family === f && e.grade !== 'E0')} | ${count(e => e.family === f && e.grade === 'E0' && !e.missing.length)} | ${count(e => e.family === f && e.grade === 'E0' && e.missing.length > 0)} |`),
      '', '## Field scan', '', 'Flags overlap. A sole flag may still conceal other dependencies in the spell text.',
      '', '| Capability | Flagged | Sole flag |', '|---|---:|---:|',
      ...demand.map(d => `| ${d.c} | ${d.blocks} | ${d.alone} |`),
      '', '## Every record', '', '| SRD id | Name | Lists | Family | Grade | Missing | Westernesse |', '|---|---|---|---|---|---|---|',
      ...es.map(e => `| ${e.id} | ${e.name} | ${e.levels} | ${e.family} | ${e.grade} | ${e.missing.join(', ') || '—'} | ${e.mapped ?? '—'} |`),
      ''].join('\n');
  }
  static main(argv: string[]): number {
    const es = this.entries(), md = this.report(es), json = `${JSON.stringify(es, null, 1)}\n`;
    const base = 'doc/architecture/mission-21/rules/srd-manifest';
    if (argv.includes('--check')) {
      const same = readFileSync(`${base}.md`, 'utf8') === md && readFileSync(`${base}.json`, 'utf8') === json;
      console.log(same ? 'srd-manifest: current' : 'srd-manifest: stale (bun scripts/srd-manifest.ts)');
      return same ? 0 : 1;
    }
    AtomicFile.writeSync(`${base}.md`, md); AtomicFile.writeSync(`${base}.json`, json);
    console.log(md.split('\n').slice(6, 9).join('\n'));
    return 0;
  }
}
// Booted when run, and not as it loads: the install reads it before there is a game to boot (generation-spells).
if (import.meta.main) {
  await import('../src/boot/preload');
  process.exit(SrdManifest.main(process.argv.slice(2)));
}
