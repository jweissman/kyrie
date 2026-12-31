#!/usr/bin/env bun
// The perk map (OR-6091; the owner, 1 December: "since any feature can be intensified by a perk, perks are a reverse
// map of what's implemented; measure it"): every element of the game a perk could touch, read from the code and the
// data (the qualities, the skills, the saves, the kinds of weapon and armour, the schools and the orders, the
// professions and their kinds, the callings, the peoples, the standings, the Atlas's colours, the terrains, the rules a
// perk can raise), and for each the perks whose effects or conditions read or write it (data/rules/perks.mercy, never a
// tag), counted by kind and tier. Then the gaps: what no perk touches, the perks of a tier that want a glyph (a major
// and above) and have none, and glyphs that are no emblem. Its coverage (elements with a boost, elements with a
// trade-off) is held by a ratchet that only rises (ratchets.json).
//   bun scripts/perk-map.ts            the census and its gaps, printed
//   bun scripts/perk-map.ts --write    doc/architecture/perk-map.md written, and the ratchet raised where it rose
import '../src/boot/preload';
import { writeFileSync } from 'node:fs';
import { MercyPerks, type PerkDeclaration } from 'kyr-lang';
import { PerkForms } from '../src/canon/perk-forms';
import { PerkNames } from '../src/canon/perk-names';
import { TraitPerks } from '../src/rules/trait-perks';
import { QualityWords } from '../src/presentation/quality-words';
import skills from '../data/catalog/skills.json';
import habitats from '../data/catalog/habitats.json';
import professions from '../data/catalog/professions.json';
import classes from '../data/catalog/classes.json';
import ancestries from '../data/catalog/ancestries.json';
import standings from '../data/standing/standings.json';
import orsinoTraits from '../data/catalog/orsino/traits.json';
import emblems from '../data/paintings/emblems.json';
import { Ratchets } from './ratchet-ledger';

type Group = { name: string; elements: string[] };
export interface Touch { perk: string; kind: string; tier: string }
export interface Coverage { elements: number; boosted: number; tradedOff: number }
export class PerkMap {
  static readonly out = 'doc/architecture/perk-map.md';
  // Mercy's reading of data/rules/perks.mercy, kept (PerkForms.declared).
  static readonly reading = 'src/canon/perks.read.generated.json';
  static groups(): Group[] {
    const specs = Object.entries(orsinoTraits.traits as Record<string, { spellAccess?: { school?: string;
      domain?: string } }>);
    return [
      { name: 'Qualities', elements: ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'] },
      // Every word of the persona, the six a quality's score says among them (QualityWords.faculty).
      { name: 'Persona words', elements: [...PerkNames.words] },
      { name: 'Skills', elements: Object.entries(skills.skills as Record<string, { means?: boolean }>)
        .filter(([, s]) => !s.means).map(([id]) => id) },
      { name: 'Saves', elements: ['fortitude', 'reflex', 'will', 'poison', 'disease', 'charm', 'fear', 'insanity', 'sleep',
        'paralyze', 'stun', 'bleed'] },
      { name: 'Rules', elements: ['initiative', 'search'] },
      { name: 'Weapon kinds', elements: [...PerkForms.domains.weaponkind!] },
      { name: 'Armour types', elements: [...PerkForms.domains.armourtype!] },
      { name: 'Schools', elements: specs.filter(([, t]) => t.spellAccess?.school && t.spellAccess.school !== 'all')
        .map(([id]) => id) },
      { name: 'Orders', elements: specs.filter(([, t]) => t.spellAccess?.domain).map(([id]) => id) },
      { name: 'Callings', elements: Object.keys((classes as { classes: object }).classes) },
      { name: 'Peoples', elements: Object.entries((ancestries as { ancestries: Record<string, { playable?: boolean }> })
        .ancestries).filter(([, a]) => a.playable !== false).map(([id]) => id) },
      { name: 'Standings', elements: (standings.standings as { id: string }[]).map(s => s.id) },
      { name: 'Professions', elements: Object.keys(professions.professions) },
      { name: 'Atlas colours', elements: Object.keys(PerkForms.families) },
      { name: 'Terrains', elements: [...new Set(Object.values(habitats.habitats as Record<string, { terrains?: string[] }>)
        .flatMap(h => h.terrains ?? []))].sort() },
    ];
  }
  // What one perk touches: each element its effects read or write, each its conditions read, and its colour.
  static touches(p: PerkDeclaration): Set<string> {
    const out = new Set<string>(p.effects.map(e => PerkForms.touched(e)));
    for (const c of Array.isArray(p.offered) ? p.offered : []) { for (const v of c.values) { out.add(v); } }
    const from = TraitPerks.from(p.offered)?.values[0], quality = from && TraitPerks.quality(from);
    if (quality) { out.add(QualityWords.faculty[quality]); }
    const tone = PerkForms.tone(p);
    if (tone) { out.add(tone); }
    return out;
  }
  static census(): { group: string; element: string; touches: Touch[] }[] {
    const perks = PerkForms.declared().map(p => ({ p, touched: this.touches(p) }));
    return this.groups().flatMap(g => g.elements.map(element => ({ group: g.name, element,
      touches: perks.filter(x => x.touched.has(element))
        .map(x => ({ perk: x.p.id, kind: x.p.kind, tier: x.p.tier })) })));
  }
  static coverage(rows = this.census()): Coverage {
    return { elements: rows.length, boosted: rows.filter(r => r.touches.some(t => t.kind !== 'trade-off')).length,
      tradedOff: rows.filter(r => r.touches.some(t => t.kind === 'trade-off')).length };
  }
  // The perks that want a glyph (a major and above) and have none, and each glyph that is no emblem.
  static glyphs(): { wanting: string[]; unknown: string[] } {
    const known = new Set(Object.values(emblems.sets).flatMap(s => Object.keys(s.paths)));
    const perks = PerkForms.declared();
    return { wanting: perks.filter(p => MercyPerks.glyphed(p.tier) && !p.glyph).map(p => p.id),
      unknown: perks.filter(p => p.glyph && !known.has(p.glyph)).map(p => `${p.id}: ${p.glyph}`) };
  }
  static markdown(): string {
    const rows = this.census(), c = this.coverage(rows), g = this.glyphs(), perks = PerkForms.declared();
    const out = ['# The perk map', '',
      'Generated by `bun scripts/perk-map.ts --write` from data/rules/perks.mercy (OR-6091): every element of the game a',
      'perk could touch, and the perks whose effects or conditions read or write it, by kind and tier. Do not edit.', '',
      `${perks.length} perks. Coverage: ${c.boosted} of ${c.elements} elements have a boost, ${c.tradedOff} a trade-off.`,
      `Glyphs wanting: ${g.wanting.length ? g.wanting.join(', ') : 'none'}. Glyphs that are no emblem: ${g.unknown.length ? g.unknown.join(', ') : 'none'}.`, ''];
    for (const group of this.groups()) {
      const of = rows.filter(r => r.group === group.name), gaps = of.filter(r => !r.touches.length);
      out.push(`## ${group.name}`, '', `${of.length - gaps.length} of ${of.length} touched.`, '');
      const touched = of.filter(r => r.touches.length);
      if (touched.length) {
        out.push('| Element | Perks | By kind | By tier |', '| --- | --- | --- | --- |',
          ...touched.map(r => `| ${r.element} | ${r.touches.map(t => t.perk).join(', ')} | `
            + `${this.count(r.touches, t => t.kind)} | ${this.count(r.touches, t => t.tier)} |`), '');
      }
      if (gaps.length) { out.push(`Gaps: ${gaps.map(r => r.element).join(', ')}.`, ''); }
    }
    return out.join('\n');
  }
  private static count(ts: Touch[], by: (t: Touch) => string): string {
    return [...new Set(ts.map(by))].sort().map(k => `${k} ${ts.filter(t => by(t) === k).length}`).join(', ');
  }
  static held(): Coverage {
    const kept = Ratchets.read('ratchets.json');
    return { elements: this.coverage().elements, boosted: kept['perk-map.boosted']!.value,
      tradedOff: kept['perk-map.tradedOff']!.value };
  }
}

if (import.meta.main) {
  if (process.argv.includes('--write')) { PerkForms.reread(); }
  const c = PerkMap.coverage(), held = PerkMap.held();
  if (process.argv.includes('--write')) {
    writeFileSync(PerkMap.reading, `${JSON.stringify(PerkForms.read())}\n`);
    writeFileSync(PerkMap.out, `${PerkMap.markdown()}\n`);
    Ratchets.update({ 'perk-map.boosted': { direction: 'max', value: Math.max(c.boosted, held.boosted) },
      'perk-map.tradedOff': { direction: 'max', value: Math.max(c.tradedOff, held.tradedOff) } });
    console.log(`${PerkMap.out} written`);
  } else {
    console.log(PerkMap.markdown());
  }
  console.log(`coverage: boosted ${c.boosted}/${c.elements} (held ${held.boosted}), traded off ${c.tradedOff} (held ${held.tradedOff})`);
  if (c.boosted < held.boosted || c.tradedOff < held.tradedOff) { console.error('the perk map\'s coverage fell'); process.exit(1); }
}
