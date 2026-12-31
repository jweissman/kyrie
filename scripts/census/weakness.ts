// Every kind of harm has a critical use (the owner, 25 December: "really everything should have some critical use
// where even if it's a simple offensive spell does more damage than unarmed attack (ie there's some elemental
// vulnerability to the damage type)"; and 17 December: "Ordinary melee attacks too often suffice"). Read without a
// world, in seconds:
//   kinds   the kinds of creature a life can meet (placed: it has a habitat a country dens it in, or a table or a
//           story names it), each with what it is the worse for, takes half of and takes none of (KindDefenses.told);
//           first, where one of the first dungeons' tables names it (data/generation/deep's barrow, mine, singing
//           halls and waterworks);
//   harm    every kind of harm a playable ability deals, as a defense meets it (electric is lightning), with the
//           placed kinds weak to it, halving it and proof against it;
//   spells  every offensive spell whose harm is of a kind (not a blow's, nor untyped), at the caster level it is
//           first cast: among the placed kinds the worse for its harm, the one it does most against, set beside a
//           bare fist and the plain weapon of its tradition's calling (the mage's staff, the cleric's mace: the
//           weapon's dice alone), each as the kind's defenses leave a blow that lands. A spell that out-damages that
//           weapon against a placed kind weak to it has a critical use; one with no such kind has none.
// The negative space is the queue: a kind of harm no placed kind is the worse for (weakness.bare), one no first
// dungeon holds a weak kind for (weakness.far), a spell with no critical use (weakness.idle). Each is held by a
// ratchet that only falls (ratchets.json; test/small/weakness-census).
//   bun scripts/census/weakness.ts [--kinds] [--spells]
import '../../src/boot/preload';
import { Canon } from '../../src/canon/canon';
import { Content } from '../../src/content';
import { ItemCatalog } from '../../src/item-catalog';
import { KindDefenses, type KindTold } from '../../src/kind-defenses';
import { Amounts } from '../../src/rules/amounts';
import { ItemPipeline } from './item-pipeline';
import { Corpus } from './corpus';
import type { EffectContext } from '../../src/effects';
import type { Fighter } from '../../src/model';
import type { Amount, ArenaAbility } from 'kyr-lang';

export interface KindRead { id: string; name: string; type: string; first: boolean; told: KindTold; fighter: Fighter }
export interface HarmRead { type: string; spells: number; weak: KindRead[]; halved: KindRead[]; immune: KindRead[] }
export interface SpellRead {
  id: string; name: string; tradition: string; level: number; types: string[]; mean: number;
  // The placed kind weak to it that it does most against, beside the weapon: what each lands for there.
  best?: { kind: string; spell: number; weapon: number; fist: number };
}
export class WeaknessCensus {
  // Harm that is no kind of its own: a blow's three, their common name, and what no defense is keyed by (a blow that
  // stuns and does not wound among them: the SRD gives nobody a weakness to nonlethal harm).
  static readonly plain = ['physical', 'piercing', 'slashing', 'bludgeoning', 'untyped', 'true', 'bleed', 'nonlethal'];
  static readonly firstDungeons = ['barrow', 'deep', 'singing', 'waterworks'];
  // The calling whose plain weapon a tradition's spell is set beside.
  static readonly callings: Record<string, string> = { arcane: 'mage', divine: 'cleric' };
  private static readonly content = new Content('weakness');
  private static read?: KindRead[];
  // The ids the world's data names as a creature to be met (a table's "species", a story's Species), by file.
  static named(): Map<string, Set<string>> {
    const out = new Map<string, Set<string>>();
    for (const t of Corpus.texts(ItemPipeline.own)) {
      for (const m of t.text.matchAll(/"species": "([a-z_/]+)"|\bSpecies ([a-z_/]+)/g)) {
        const id = m[1] ?? m[2]!;
        if (!Canon.isSpecies(id)) { continue; }
        const kind = Canon.resolve('species', id);
        out.set(kind, (out.get(kind) ?? new Set()).add(t.path));
      }
    }
    return out;
  }
  // The placed kinds, each under its own id (an old name read as the kind it means).
  static kinds(): KindRead[] {
    if (this.read) { return this.read; }
    const named = this.named();
    const ids = new Set([...Canon.catalogued, ...Object.keys(Canon.aliases.species ?? {}), ...named.keys()]
      .map(id => Canon.resolve('species', id)));
    return this.read = [...ids].sort().flatMap(id => {
      const s = Canon.creature(id), paths = [...named.get(id) ?? []];
      if (!s.habitats?.length && !paths.length) { return []; }
      const fighter = this.content.creature(id, 'k', 'goblins', 1);
      const first = paths.some(path => this.firstDungeons.some(site => path === `generation/deep/${site}.json`));
      return [{ id, name: s.name, type: s.type ?? '', first, told: KindDefenses.told(fighter), fighter }];
    });
  }
  // What a playable ability's harm is, each kind once, as a defense meets it.
  static typesOf(a: ArenaAbility): string[] {
    return [...new Set(a.effects.flatMap(e => e.kind === 'damage' || e.kind === 'drain'
      ? [KindDefenses.met(e.damageType ?? 'physical')] : []))];
  }
  static offensive(): ArenaAbility[] {
    return Content.abilities.filter(a => Canon.abilities[a.id]?.spell && this.typesOf(a).length > 0);
  }
  static harm(): HarmRead[] {
    const kinds = this.kinds(), spells = this.offensive();
    const types = [...new Set(Content.abilities.flatMap(a => this.typesOf(a)))].filter(t => !this.plain.includes(t));
    return types.sort().map(type => ({ type, spells: spells.filter(a => this.typesOf(a).includes(type)).length,
      weak: kinds.filter(k => k.told.worse.includes(type)), halved: kinds.filter(k => k.told.halved.includes(type)),
      immune: kinds.filter(k => k.told.immune.includes(type)) }));
  }
  // What a blow of so much lands for on a kind, on the average: its defenses met at the whole numbers either side.
  static through(kind: KindRead, type: string, mean: number, spell = false): number {
    const low = Math.floor(mean), share = mean - low;
    return this.landed(kind, { amount: low, type }, spell) * (1 - share)
      + (share ? this.landed(kind, { amount: low + 1, type }, spell) * share : 0);
  }
  private static landed(kind: KindRead, blow: { amount: number; type: string }, spell: boolean): number {
    const context = (spell ? { spell: true } : {}) as EffectContext;
    return KindDefenses.mitigate(kind.fighter, { ...blow, bonus: 0 }, context).amount;
  }
  // The mean of a spell's dice at a caster level: a quality's modifier nothing, for a caster of plain qualities.
  private static mean(amount: Amount, level: number): number {
    return Amounts.mean(Amounts.text(amount).replace(/statMod\([^()]*\)/g, '0'),
      { level, castingLevel: level, bonusSpellDC: 0 });
  }
  // A spell's harm at the level it is first cast, each kind of it: its dice's mean, so many times.
  static dealt(a: ArenaAbility): { type: string; mean: number }[] | undefined {
    const level = Math.max(1, 2 * (Canon.abilities[a.id]!.spell!.level ?? 0) - 1);
    try {
      return a.effects.flatMap(e => e.kind === 'damage' || e.kind === 'drain' ? [{
        type: KindDefenses.met(e.damageType ?? 'physical'),
        mean: this.mean(e.amount, level) * ('count' in e && e.count ? this.mean(e.count, level) : 1) }] : []);
    }
    catch { return undefined; }
  }
  // The spells whose harm is of a kind, each against the placed kinds the worse for it.
  static spells(): SpellRead[] {
    const kinds = this.kinds(), fist = ItemCatalog.canon.definition('fist')!.weapon!;
    return this.offensive().filter(a => this.typesOf(a).some(t => !this.plain.includes(t))).map(a => {
      const spell = Canon.abilities[a.id]!.spell!, dealt = this.dealt(a), types = this.typesOf(a);
      const row = { id: a.id, name: a.name, tradition: spell.tradition, level: spell.level ?? 0, types,
        mean: (dealt ?? []).reduce((n, d) => n + d.mean, 0) };
      const calling = this.callings[spell.tradition];
      if (!dealt || !calling) { return row; }
      const weapon = this.content.character(calling, 'c', 'fighters').equipment.weapon;
      const against = kinds.filter(k => k.told.worse.some(t => types.includes(t))).map(kind => ({ kind: kind.id,
        spell: dealt.reduce((n, d) => n + this.through(kind, d.type, d.mean, true), 0),
        weapon: this.through(kind, weapon.type, Amounts.mean(weapon.damage)),
        fist: this.through(kind, fist.type, Amounts.mean(fist.damage)) }));
      const best = against.sort((x, y) => (y.spell - y.weapon) - (x.spell - x.weapon)
        || x.kind.localeCompare(y.kind))[0];
      return { ...row, ...best ? { best } : {} };
    });
  }
  static critical(s: SpellRead): boolean { return !!s.best && s.best.spell > s.best.weapon; }
  // The negative space, counted: harm no placed kind is the worse for, harm no first dungeon holds a weak kind for,
  // and spells that out-damage their caster's plain weapon against nothing placed.
  static count(): { bare: number; far: number; idle: number } {
    const harm = this.harm();
    return { bare: harm.filter(h => !h.weak.length).length, far: harm.filter(h => !h.weak.some(k => k.first)).length,
      idle: this.spells().filter(s => !this.critical(s)).length };
  }
  private static names(kinds: KindRead[]): string {
    return kinds.length ? kinds.map(k => `${k.id}${k.first ? '*' : ''}`).join(' ') : '(none)';
  }
  static table(): string {
    const count = this.count(), kinds = this.kinds();
    return [`${kinds.length} placed kinds, ${kinds.filter(k => k.first).length} of them in a first dungeon (*); `
      + `${kinds.filter(k => k.told.worse.length).length} the worse for something`,
    ...this.harm().flatMap(h => [`${h.type} (${h.spells} spells)`, `  weak    ${this.names(h.weak)}`,
      `  halved  ${this.names(h.halved)}`, ...h.immune.length ? [`  immune  ${this.names(h.immune)}`] : []]),
    `harm with no placed kind weak to it: ${count.bare}; with none in a first dungeon: ${count.far}; `
      + `spells with no critical use: ${count.idle}`].join('\n');
  }
  // Each placed kind with a defense, and each spell beside the weapon ('!' where it has no critical use).
  static kindRows(): string[] {
    return this.kinds().filter(k => k.told.worse.length || k.told.halved.length || k.told.blows).map(k =>
      `${(k.id + (k.first ? '*' : '')).padEnd(28)} ${k.type.padEnd(11)} worse: ${k.told.worse.join(' ').padEnd(28)} `
      + `halved: ${[...k.told.blows ? ['blows'] : [], ...k.told.halved].join(' ')}`);
  }
  static spellRows(): string[] {
    return this.spells().map(s => `${this.critical(s) ? ' ' : '!'} ${s.id.padEnd(24)} ${s.tradition[0]}${s.level} `
      + `${s.types.join('+').padEnd(18)} ${this.fixed(s.mean)}  ` + (s.best ? `${s.best.kind.padEnd(26)} spell `
      + `${this.fixed(s.best.spell)} weapon ${this.fixed(s.best.weapon)} fist ${this.fixed(s.best.fist)}`
        : 'no placed kind weak to it'));
  }
  private static fixed(n: number): string { return n.toFixed(1).padStart(5); }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  console.log(WeaknessCensus.table());
  if (args.includes('--kinds')) { console.log(WeaknessCensus.kindRows().join('\n')); }
  if (args.includes('--spells')) { console.log(WeaknessCensus.spellRows().join('\n')); }
}
