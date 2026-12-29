import { Abilities } from '../ports/abilities';
import type { Trait } from './catalog-schema';
import { Creation } from './creation';
import { Spellcasting } from './spellcasting';

export interface SpellPlan {
  cantrips: string[]; levels: { level: number; count: number; restricted: string[]; open: string[] }[];
}

// Orsino's pickInitialSpells (CharacterRecord): a specialist knows every cantrip of its school or domain, then picks
// three first-level, two second-level and one third-level spell of its tradition; the first pick at each level must
// lie within the school or domain or be its first study. Only playable spells are offered. With no executable
// spell at a level, the restricted pick opens to the whole tradition (a Kyr fallback, reported in the coverage notes).
export class SpellSelection {
  // A minor school follows its subject across the main schools. A named lesson bridges a gap
  // in the subject at that level. It never changes the spell's tradition or its own classification.
  static focused(access: NonNullable<Trait['spellAccess']>, level: number, open: string[]): string[] {
    const lesson = access.lessons?.[level];
    return [...lesson && open.includes(lesson) ? [lesson] : [],
      ...open.filter(id => id !== lesson && (Abilities.of(id)?.spell?.subschool === access.subschool
        || access.electives?.includes(id)))];
  }
  // Class spells stay open to the whole tradition. A borrowed domain version costs its own
  // slot and belongs to its domain or another course that explicitly teaches that version.
  static book(access: NonNullable<Trait['spellAccess']>, level: number): string[] {
    const all = Creation.spellbook(access.tradition, level);
    if (access.tradition !== 'divine') { return all; }
    return all.filter(id => this.taught(id, access.domain));
  }
  static taught(id: string, domain?: string): boolean {
    const spell = Abilities.of(id)!.spell!;
    return !spell.domainOnly || spell.domain === domain || Abilities.study(domain, spell.level).includes(id);
  }
  // The school's cantrips come at creation. Later lessons can also teach universal marks
  // and the cantrips named in a course, including a minor school's electives.
  static lessons(access: NonNullable<Trait['spellAccess']>, level: number): string[] {
    const list = this.book(access, level);
    const named = access.subschool ? this.focused(access, level, list)
      : Abilities.study(access.school ?? access.domain, level).filter(id => list.includes(id));
    const rest = list.filter(id => !named.includes(id)
      && (level > 0 || Abilities.of(id)?.spell?.school === 'universal'));
    return [...named, ...rest];
  }
  static plan(spec: Trait): SpellPlan {
    const access = spec.spellAccess!;
    // Orsino's generalist has the school "all": every spell of the tradition is within it.
    const restriction = access.school === 'all' ? undefined : access.school ?? access.domain;
    const native = Creation.spellbook(access.tradition, 0, restriction, true);
    // Keep a domain's opening lesson even after it gains another native cantrip.
    const first = restriction && (!native.length || access.domain)
      ? Abilities.study(restriction, 0)[0] : undefined;
    const cantrips = first && !native.includes(first) ? [...native, first] : native;
    return { cantrips: access.subschool ? this.focused(access, 0, cantrips) : cantrips,
      levels: Object.entries(Creation.picks).map(([level, count]) => {
        const l = Number(level), open = this.book(access, l);
        // A school can teach a signature spell from another school (Mage Armor for abjurers).
        // Keep the other two for later study. A new life still starts with its own cantrips.
        const restricted = access.subschool ? this.focused(access, l, open)
          : Creation.spellbook(access.tradition, l, restriction, true);
        const first = Abilities.study(restriction, l)[0];
        if (first && open.includes(first) && !restricted.includes(first)) { restricted.push(first); }
        return { level: l, count: Math.min(count, open.length), open,
          restricted: restricted.length ? restricted : open };
      }) };
  }
  // A draw that is each spell's own (srd-proving-cases.md, case 11): every option ranked by a hash of the creature's
  // seed and the spell's id, and the least taken. A spell's rank is the same whatever else is offered beside it, so a
  // spell added to a level, or moved out of it, changes only the casters who gain or lose it; a draw by its index in
  // the sorted list had moved three mages in four whenever one spell came or went.
  static ranked(key: string): (options: string[]) => string {
    return SpellSelection.least.bind(SpellSelection, key);
  }
  private static least(key: string, options: string[]): string {
    return options.reduce((best, id) => this.mix(`${key}\u0000${id}`) < this.mix(`${key}\u0000${best}`) ? id : best);
  }
  // FNV-1a, then MurmurHash3's finalizer so that near seeds spread.
  private static mix(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 16777619); }
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  }
  // An unchosen mage needs a blow in the first two slots. A school can supply it in its own right.
  private static strikes(id: string): boolean {
    return !!Abilities.of(id)?.effects?.some(e => (e.kind === 'damage' || e.kind === 'drain') && e.target === 'enemy');
  }
  // The picks a character makes: given explicitly (validated), or drawn by `pick` from the legal options in order.
  static choose(spec: Trait, chosen: string[] | undefined, pick: (options: string[]) => string, who: string): string[] {
    const plan = this.plan(spec);
    if (chosen) { this.validate(plan, chosen, who); return [...plan.cantrips, ...chosen]; }
    const out: string[] = [];
    for (const l of plan.levels) {
      for (let i = 0; i < l.count; i++) {
        const options = (i === 0 ? l.restricted : l.open).filter(id => !out.includes(id));
        if (!options.length) { break; }
        const needs = l.level === 1 && i === 1 && spec.spellAccess?.tradition === 'arcane'
          && ![...plan.cantrips, ...out].some(this.strikes);
        const attacks = needs ? options.filter(this.strikes) : [];
        out.push(pick(attacks.length ? attacks : options));
      }
    }
    return [...plan.cantrips, ...out];
  }
  // The spells a specialist learns at each level from second to its own (Orsino's levelUp): one a level, of its
  // tradition, of a spell level it has a slot for then.
  static grown(spec: Trait, who: { level: number; classId?: string }, known: string[],
    pick: (options: string[]) => string): string[] {
    const out: string[] = [];
    for (let level = 2; level <= who.level; level++) {
      const reach = Math.min(Math.ceil(level / 2), Spellcasting.table(who.classId, level, {}).length);
      const access = spec.spellAccess!;
      const options = Array.from({ length: reach }, (_, i) => this.book(access, i + 1)).flat()
        .filter(id => !known.includes(id) && !out.includes(id));
      const lesson = spec.spellAccess!.lessons?.[reach];
      if (options.length) { out.push(lesson && options.includes(lesson) ? lesson : pick(options)); }
    }
    return out;
  }
  // Opponents cannot use a field ritual in a fight. Keep dual-use magic like Heroes’ Feast.
  private static battle(id: string): boolean {
    const a = Abilities.of(id)!;
    return !a.world || !!a.effects?.length;
  }
  // Orsino's enemy casters (Combat.setUp): every cantrip of the tradition, then min(6, 2 + ⌈level / 2⌉) spells drawn
  // from those of the school or domain up to the highest castable level.
  static prepare(spec: Trait, level: number, pick: (options: string[]) => string): string[] {
    const access = spec.spellAccess!;
    const restriction = access.school === 'all' ? undefined : access.school ?? access.domain;
    const top = Math.ceil(level / 2);
    const pool = Array.from({ length: top }, (_, i) => {
      const open = Creation.spellbook(access.tradition, i + 1, restriction);
      return access.subschool ? this.focused(access, i + 1, open) : open;
    }).flat().filter(this.battle);
    const out = Creation.spellbook(access.tradition, 0).filter(this.battle);
    for (let n = Math.min(6, 2 + top); n > 0; n--) {
      const options = pool.filter(id => !out.includes(id));
      if (!options.length) { break; }
      out.push(pick(options));
    }
    return out;
  }
  static validate(plan: SpellPlan, chosen: string[], who: string) {
    if (new Set(chosen).size !== chosen.length) { throw new Error(`${who}: a spell is chosen twice`); }
    for (const id of chosen) {
      if (!plan.levels.some(l => l.open.includes(id))) {
        const a = Abilities.of(id);
        throw new Error(`${who}: ${id} is not a spell this specialist can choose`
          + `${a?.unsupported ? ' (Kyr cannot execute it)' : ''}`);
      }
    }
    for (const l of plan.levels) {
      const at = chosen.filter(id => l.open.includes(id));
      if (at.length !== l.count) { throw new Error(`${who}: choose ${l.count} level-${l.level} spells, not ${at.length}`); }
      if (l.count && !at.some(id => l.restricted.includes(id))) {
        throw new Error(`${who}: one level-${l.level} spell must come from ${l.restricted.join(', ')}`);
      }
    }
  }
}
