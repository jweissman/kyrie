import { Content } from '../content';
import { Callings } from '../ports/callings';
import { Traits } from '../ports/traits';
import { Abilities } from '../ports/abilities';
import { Identities } from '../rules/identities';
import type { Trait } from '../rules/catalog-schema';
import { SpellSelection, type SpellPlan } from '../rules/spell-selection';
import { SpellKinds } from '../presentation/spell-kinds';
import { SpellLines } from '../presentation/spell-lines';
import { Expressions } from '../rules/expressions';
import { FirstHand } from './first-hand';
import type { FirstSpell } from './protocol';

// The spells a protagonist sets out knowing, shown before the school or god is chosen (OWN-15: a school had been its
// name and "First spells of abjuration"). What is shown is what is given: the page sets the picks as the protagonist's
// own choice (member.spells), which SpellSelection takes as given, so nothing is drawn unseen at Begin. Shown: every
// cantrip of the school or domain, the calling's own spells (a mage's Light), then the picks of each level. Of the
// first level, the set that serves the first day (FirstHand); of the levels after it, the
// picks take the school's own spells first, then of the whole tradition what the rest lack (harm first, then healing,
// then a ward), never one the calling teaches already (an evoker had "picked" Light, which it knew, and set out a
// spell short). Second- and third-level spells are known from the start and cast once there are slots for them.
export class FirstSpells {
  private static readonly wanted = ['harm', 'heal', 'ward', 'curse', 'charm', 'fear', 'sleep', 'summon', 'sight', 'light',
    'move', 'craft'];
  // The spells a calling teaches of its own, whatever its school (a mage's Light, a bard's two).
  static own(classId: string): string[] {
    return (Callings.table()[Identities.given.resolve('classes', classId)]?.abilities ?? []).filter(a => Abilities.of(a)?.spell);
  }
  // The picks a specialist of the calling sets out with: legal by SpellSelection, or this throws.
  static picks(id: string, own: string[]): string[] {
    const plan = this.plan(id), out: string[] = [];
    for (const l of plan.levels) {
      const school = l.restricted.filter(p => !own.includes(p)), rest = l.open.filter(p => !own.includes(p));
      if (l.level === 1) {
        const known = [...plan.cantrips, ...own], lesson = this.trait(id).spellAccess!.lessons?.[1];
        const from = { open: rest, school: lesson ? [lesson] : l.restricted, count: l.count, skills: this.skills(id) };
        for (const pick of FirstHand.of(from, known, id)) { out.push(pick); }
        continue;
      }
      const lesson = this.trait(id).spellAccess!.lessons?.[l.level];
      if (lesson && school.includes(lesson)) { out.push(lesson); }
      for (const pool of [school.length ? school : l.restricted, rest]) {
        while (out.filter(p => l.open.includes(p)).length < l.count) {
          const next = this.rank(pool.filter(p => !out.includes(p)), out, id)[0];
          if (!next) { break; }
          out.push(next);
        }
      }
    }
    SpellSelection.validate(SpellSelection.plan(this.trait(id)), out, id);
    return out;
  }
  // What the calling a way is of can do already, which no spell need lend it.
  private static skills(id: string): readonly string[] {
    return Object.values(Callings.table()).find(c => c.specializations?.includes(id))?.skills ?? [];
  }
  // The first-level spells a specialist chooses among (the owner, 3 November: a way of choosing spells): how many,
  // those of the school or domain one of them must be, and every one open to it that the calling does not teach.
  static first(id: string, own: string[]): { count: number; school: string[]; open: FirstSpell[] } | undefined {
    const l = this.plan(id).levels.find(x => x.level === 1);
    if (!l?.count) { return undefined; }
    return { count: l.count, school: l.restricted, open: l.open.filter(p => !own.includes(p)).map(p => this.spell(p)) };
  }
  // The spells shown for a specialization, in the order known: cantrips, the calling's own, then the picks by level.
  static shown(id: string, own: string[], picks: string[]): FirstSpell[] {
    const cantrips = SpellSelection.plan(this.trait(id)).cantrips;
    // Each once: a calling's own its way also gives (the cleric's Cure Minor Wounds, a cantrip of Life) is its own.
    return [...new Set([...cantrips, ...own, ...picks])].map(s => this.spell(s, own.includes(s)));
  }
  // What a way's hand is chosen from: its plan, each spell offered under one name. The SRD's four protections had made
  // the mage's page twenty-five spells and the cleric's twenty-eight, three rows of each the same ward again, the last
  // below the window's foot (nightly 51141138104). A like is offered where it is all its art has of the spell (Chaos's
  // Protection from Law).
  private static plan(id: string): SpellPlan {
    const plan = SpellSelection.plan(this.trait(id));
    return { ...plan, levels: plan.levels.map(l => ({ ...l, restricted: this.named(l.restricted, l.restricted),
      open: this.named(l.open, l.restricted) })) };
  }
  private static named(spells: string[], art: string[]): string[] {
    return spells.filter(p => {
      const like = Abilities.of(p)?.spell?.like;
      return !like || (art.includes(p) && !art.includes(like));
    });
  }
  private static trait(id: string): Trait {
    const t = Traits.table()[id];
    if (!t?.spellAccess) { throw new Error(`${id} opens no spells`); }
    return t;
  }
  // A spell as creation shows it: what it does in a line and in whole, read from its effects (an inherited description
  // had said 1d3 where Magic Missile rolls 1d4), what its conditions do, and its emblem.
  static spell(id: string, owned = false): FirstSpell {
    const a = Content.abilities.find(x => x.id === id), c = Abilities.of(id);
    if (!a || !c) { throw new Error(`No spell ${id}`); }
    return { id, name: c.name, line: SpellLines.of(a), does: SpellLines.of(a, true), rules: SpellLines.rules(a),
      level: a.spell?.level ?? 0, kind: SpellKinds.emblem(a), serves: FirstHand.serves(id),
      ...owned ? { own: true } : {} };
  }
  // The options in the order a pick takes them: what the picks so far lack, what is most wanted (a spell that only
  // ends something after one that does something), then by a hash of the spell and the school, so that schools
  // sharing a tradition do not all pick the same.
  private static rank(options: string[], chosen: string[], key: string): string[] {
    const has = new Set(chosen.map(id => this.kind(id)));
    return [...options].sort((a, b) => this.score(a, has) - this.score(b, has)
      || Expressions.seed(`${a}:${key}`) - Expressions.seed(`${b}:${key}`));
  }
  private static score(id: string, has: Set<string>): number {
    const kind = this.kind(id), slight = Content.abilities.find(x => x.id === id)?.effects[0]?.kind === 'remove';
    return (has.has(kind) ? 100 : 0) + this.wanted.indexOf(kind) + (slight ? 0.5 : 0);
  }
  private static kind(id: string): string { return SpellKinds.of(Content.abilities.find(x => x.id === id)!); }
}
