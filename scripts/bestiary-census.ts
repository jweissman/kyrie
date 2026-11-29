#!/usr/bin/env bun
// The bestiary's census (the owner, 29 November: "are we using the full range of variants in the world; is there a
// variant for each terrain; are there variants spanning the scale of challenge?"): each axis of variation and how each
// of its variations is met (by a Deem hint on where it is laid, as what a kind is always made of, by an author's word,
// or not at all); the habitats no variation of the country lays itself on; the catalog's kinds by the monster
// manual's nine orders in each habitat; the span of challenge each order's kinds reach, by level band, bare and with
// the axis of challenge; and any definition whose name bakes a variation into a kind (an old_lion, a young_owlbear).
//   bun scripts/bestiary-census.ts           the census said
//   bun scripts/bestiary-census.ts --write   the ratchet written again (doc/architecture/bestiary-census.json)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Glob } from 'bun';
import { Deem, type DeemValue } from 'deem';
import { Canon } from '../src/canon/canon';
import { Challenge } from '../src/world/challenge';
import { CreatureVariants } from '../src/creature-variants';
import { BestiaryOrders } from '../src/canon/bestiary-orders';
import { ItemCatalog } from '../src/item-catalog';

export interface Compound { id: string; base: string; words: string[]; where: string }
export interface Census {
  axes: Record<string, { id: string; met: 'hint' | 'structural' | 'author' | 'none' }[]>;
  // The habitats with no variation of the country (region, or haunt for a kind of site) a den there is laid with.
  without: string[];
  terrain: Record<string, Record<string, number>>;
  span: Record<string, Record<string, number>>;
  // The kinds whose challenge, with the axis of challenge, reaches three bands or more.
  spanning: number;
  compounds: Compound[];
}
export interface Ratchet { without: number; compounds: number; unmet: number; hinted: number; spanning: number }

export class BestiaryCensus {
  static readonly root = join(import.meta.dir, '..');
  static readonly path = 'doc/architecture/bestiary-census.json';
  static readonly climates = ['arid', 'cold', 'humid', 'temperate', 'tropical'];
  static readonly countries = ['region', 'haunt'];
  // The level bands a kind's first-level challenge falls in (as levels of a lone warrior: a rat a sixth of one).
  static readonly bands: [string, number][] = [['vermin', 0.34], ['I', 1], ['II-III', 3], ['IV-VII', 8],
    ['VIII+', Infinity]];
  static band(challenge: number): string { return this.bands.find(([, most]) => challenge <= most)![0]; }
  private static readonly deem = new Deem({ seed: 1 });
  // Whether a hint lays its variation anywhere the world has: some habitat, in some climate, at some depth.
  static laid(hint: string, facts: Record<string, DeemValue>[] = this.places()): boolean {
    return facts.some(f => this.deem.evaluate(hint, f) === true);
  }
  static places(depths = [0, 1, 2, 3]): Record<string, DeemValue>[] {
    return Object.keys(Canon.habitats).flatMap(habitat => this.climates.flatMap(climate =>
      depths.map(depth => ({ habitat, climate, depth }))));
  }
  // The variations an author names: a Person's Variant, a group's variations, a composed kind (hound/skeletal).
  static authored(): Set<string> {
    const named = new Set<string>(), known = CreatureVariants.variations;
    for (const file of new Glob('data/**/*.{kyr,kyrt,json}').scanSync(this.root)) {
      if (file.includes('catalog/variations.json')) { continue; }
      const text = readFileSync(join(this.root, file), 'utf8');
      for (const m of text.matchAll(/Variant ([a-z_]+)\./g)) { named.add(m[1]!); }
      for (const m of text.matchAll(/"variations": *\[([^\]]*)\]/g)) {
        for (const id of m[1]!.matchAll(/"([a-z_]+)"/g)) { named.add(id[1]!); }
      }
      for (const m of text.matchAll(/"[a-z_]+\/([a-z_/]+)"/g)) { m[1]!.split('/').forEach(id => named.add(id)); }
    }
    return new Set([...named].filter(id => known[id]));
  }
  static axes(): Census['axes'] {
    const authored = this.authored(), structural = new Set(Object.values(Canon.species).map(s => s.requires));
    const out: Census['axes'] = {};
    for (const [id, v] of Object.entries(CreatureVariants.variations)) {
      const met = v.hint && this.laid(v.hint) ? 'hint' : structural.has(v.axis) && !v.unplaced ? 'structural'
        : authored.has(id) ? 'author' : 'none';
      (out[v.axis] ??= []).push({ id, met });
    }
    return out;
  }
  // The habitats where no variation of the country is laid on a den by the habitat itself (in a temperate climate:
  // the frost of a cold one is laid in any habitat, and says nothing of the snow's own).
  static without(): string[] {
    const country = Object.values(CreatureVariants.variations).filter(v => this.countries.includes(v.axis) && v.hint);
    return Object.keys(Canon.habitats).filter(habitat => !country.some(v => this.laid(v.hint!,
      [{ habitat, climate: 'temperate', depth: 0 }])));
  }
  static terrain(): Census['terrain'] {
    const out: Census['terrain'] = {};
    for (const habitat of Object.keys(Canon.habitats)) {
      const row: Record<string, number> = out[habitat] = {};
      for (const id of Canon.catalogued.filter(k => Canon.species[k]!.habitats?.includes(habitat))) {
        const order = BestiaryOrders.of(id);
        row[order] = (row[order] ?? 0) + 1;
      }
    }
    return out;
  }
  // What the axis of challenge multiplies a kind's challenge by, from the least to the most of it.
  static factors(): number[] {
    const own = Object.values(CreatureVariants.variations).filter(v => v.axis === 'challenge')
      .map(v => v.challenge ?? 1);
    return [...new Set([1, ...own])].sort((a, b) => a - b);
  }
  static span(): { span: Census['span']; spanning: number } {
    const span: Census['span'] = {}, factors = this.factors();
    let spanning = 0;
    for (const id of Canon.catalogued.filter(k => Challenge.measured(k))) {
      const order = BestiaryOrders.of(id), row = span[order] ??= {}, bare = Challenge.of(id);
      row[this.band(bare)] = (row[this.band(bare)] ?? 0) + 1;
      if (new Set(factors.map(f => this.band(bare * f))).size >= 3) { spanning++; }
    }
    return { span, spanning };
  }
  // The variation a word of a name says (old is elder's), if any.
  static variationOf(word: string): string | undefined {
    const all = Object.entries(CreatureVariants.variations);
    return word === 'old' ? 'elder' : all.find(([id, v]) => id === word || v.word === word)?.[0];
  }
  // The variations a kind's own id and name say that fit its base and its base is not already made with: a word of
  // its name standing for what an author would lay on the base (an old lion is a lion, elder).
  static saying(id: string, name: string, base: string): string[] {
    const words = [...new Set([...id.split('_'), ...name.toLowerCase().split(/[^a-z]+/)])];
    const resolved = Canon.resolve('species', base), known = Canon.isSpecies(resolved);
    const has = new Set(known ? Canon.creature(resolved).variations ?? [] : []);
    return words.flatMap(w => this.variationOf(w) ?? []).filter(v => !has.has(v) && (!known
      || !CreatureVariants.refused(ItemCatalog.canon, [v], resolved.split('/')[0])));
  }
  // A kind's name that says a variation of a kind (old, young, frost, giant…) in place of laying it on its base.
  static compounds(): Compound[] {
    const out: Compound[] = [];
    const catalogued = Object.entries(Canon.species).filter(([k, s]) => s.variantOf && Canon.catalogued.includes(k));
    for (const [id, s] of catalogued) {
      const found = this.saying(id, s.name, s.variantOf!);
      if (found.length) { out.push({ id, base: s.variantOf!, words: found, where: 'catalog' }); }
    }
    for (const file of new Glob('data/**/*.kyr').scanSync(this.root)) {
      const text = readFileSync(join(this.root, file), 'utf8');
      for (const m of text.matchAll(/Species ([a-z_]+) "([^"]*)" like ([a-z_/]+)/g)) {
        const found = this.saying(m[1]!, m[2]!, m[3]!);
        if (found.length) { out.push({ id: m[1]!, base: m[3]!, words: found, where: file }); }
      }
    }
    return out;
  }
  static read(): Census {
    const { span, spanning } = this.span();
    return { axes: this.axes(), without: this.without(), terrain: this.terrain(), span, spanning,
      compounds: this.compounds() };
  }
  static ratchet(c: Census): Ratchet {
    const all = Object.values(c.axes).flat();
    return { without: c.without.length, compounds: c.compounds.length,
      unmet: all.filter(v => v.met === 'none').length, hinted: all.filter(v => v.met === 'hint').length,
      spanning: c.spanning };
  }
  static kept(): Ratchet {
    return (JSON.parse(readFileSync(join(this.root, this.path), 'utf8')) as { ratchet: Ratchet }).ratchet;
  }
  // Where the census is worse than its ratchet: what fell that may only rise, or rose that may only fall.
  static worse(now: Ratchet, kept: Ratchet = this.kept()): string[] {
    const falls = ['without', 'compounds', 'unmet'] as const, rises = ['hinted', 'spanning'] as const;
    return [...falls.filter(k => now[k] > kept[k]).map(k => `${k} ${kept[k]} -> ${now[k]} (may only fall)`),
      ...rises.filter(k => now[k] < kept[k]).map(k => `${k} ${kept[k]} -> ${now[k]} (may only rise)`)];
  }
  static said(c: Census): string[] {
    const r = this.ratchet(c);
    return ['The bestiary census',
      `Axes (${Object.keys(c.axes).length}), each variation by how it is met: hint, structural, author, none`,
      ...Object.entries(c.axes).map(([axis, vs]) => `  ${axis.padEnd(12)} ${vs.length} · ${['hint', 'structural',
        'author', 'none'].map(m => `${m} ${vs.filter(v => v.met === m).length}`).join(' · ')}`
        + `${vs.some(v => v.met === 'none') ? ` · unmet: ${vs.filter(v => v.met === 'none').map(v => v.id).join(', ')}` : ''}`),
      `Habitats with no variation of the country (${c.without.length}): ${c.without.join(', ') || 'none'}`,
      `Kinds by order and habitat`, `  ${''.padEnd(10)} ${BestiaryOrders.orders.map(o => o.slice(0, 4).padStart(4)).join(' ')}`,
      ...Object.entries(c.terrain).map(([h, row]) => `  ${h.padEnd(10)} ${BestiaryOrders.orders.map(o => String(row[o] ?? 0).padStart(4)).join(' ')}`),
      `Challenge by order and band (first level), and kinds reaching three bands with the axis of challenge: ${c.spanning}`,
      `  ${''.padEnd(13)} ${this.bands.map(([b]) => b.padStart(7)).join('')}`,
      ...BestiaryOrders.orders.map(o => `  ${o.padEnd(13)} ${this.bands.map(([b]) => String(c.span[o]?.[b] ?? 0)
        .padStart(7)).join('')}`),
      `Compound-named definitions (${c.compounds.length})`,
      ...c.compounds.map(x => `  ${x.id.padEnd(16)} like ${x.base.padEnd(10)} says ${x.words.join(', ')} (${x.where})`),
      `Ratchet: ${JSON.stringify(r)}`];
  }
  static write(c: Census): void {
    writeFileSync(join(this.root, this.path), `${JSON.stringify({ about: 'The bestiary census\'s ratchet (bun '
      + 'scripts/bestiary-census.ts --write; test/small/bestiary-census): the habitats without a variation of the '
      + 'country, the compound-named definitions and the variations met nowhere may only fall; the variations laid by '
      + 'a Deem hint and the kinds whose challenge spans three bands may only rise.', ratchet: this.ratchet(c) },
    null, 1)}\n`);
  }
}

if (import.meta.main) {
  const c = BestiaryCensus.read();
  console.log(BestiaryCensus.said(c).join('\n'));
  if (process.argv.includes('--write')) { BestiaryCensus.write(c); }
}
