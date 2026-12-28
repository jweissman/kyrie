import type { Catalog, FirstSpell, Member } from './protocol';
import type { PageHints } from './opening-pages';
import { FirstHand } from './first-hand';
import { CreationReview } from './creation-review';
import type { CreationCard, CreationStep } from './creation-flow';
import { SpellSchools } from '../presentation/spell-schools';
import { Words } from '../presentation/words';

type Calling = Catalog['callings'][number];
type Way = Calling['specializations'][number];
export type SpellStepId = 'learn' | 'instead';

// A caster's first spells, given (FirstHand: one to attack with, one to defend with, one for outside a fight, the
// life's own art among them) and changed only by whoever asks to (the owner, 28 December: the page of spells "is
// largely miserable; I think it should be only an option if you want to customize"; DR-383, OR-10937). Creation goes by
// no page of them: the life made shows them (HeroShown.spells), and a row there (CreationState.learn) opens the choice,
// two pages in the frame's own rows. The first is the spells set out with, a row each, and Keep these; a press on one
// asks for another in its place, three rows and More… to a page: those that serve the same first, the life's own art
// before the rest. One taken comes back to the first page, and from there to the life made, so the set is whole at
// every step. Between 18 November (OR-93, OR-98) and then it had been one page of twenty-two rows and more, which every
// mage and cleric had to pass.
// One of the first spells is always of the way's own school or god (SpellSelection.validate): one whose taking would
// leave none is shut, and says so. What is chosen is the protagonist's alone (member.spells); those drawn are
// unchanged. The spells known from the start of the second and third level are the way's own picks, as before.
export class CreationSpells {
  static readonly kept = 'kept';
  static is(step: string | undefined): step is SpellStepId { return step === 'learn' || step === 'instead'; }
  // The row on the life made that opens the choice, for a first-level caster whose way has first-level spells to choose
  // among; none for anyone else.
  static row(m: Member, calling?: Calling): { label: string } | undefined {
    return CreationSpells.way(m, calling) && { label: `Choose other ${CreationSpells.noun(calling)}s` };
  }
  // The pages open where the making stands at one: the first, and beside it the second while a spell is being changed
  // (so that Back shows the first at once). The second is taken by a hold, being read where it is chosen; each waits
  // for the engine, as what comes next hangs on it.
  static asked(on: { at?: string; instead?: string }, m: Member, calling: Calling | undefined, hints: PageHints):
    CreationStep[] {
    if (!CreationSpells.is(on.at)) { return []; }
    return [undefined, ...on.instead ? [on.instead] : []].flatMap(out => CreationSpells.step(m, calling, out) ?? [])
      .map(step => {
        const press = CreationReview.press(step.id);
        return { ...step, leads: true, hints, ...press ? { press } : {} };
      });
  }
  // The page asked: the spells set out with, or what might be known in place of one of them.
  private static step(m: Member, calling: Calling | undefined, instead?: string): CreationStep | undefined {
    const way = CreationSpells.way(m, calling);
    if (!way) { return undefined; }
    const open = way.first.open, mine = CreationSpells.mine(m, way), noun = CreationSpells.noun(calling);
    const known = mine.flatMap(id => open.find(s => s.id === id) ?? []), out = known.find(s => s.id === instead);
    if (!out) {
      return { id: 'learn', present: 'rows', emblems: true, from: 'go', ask: `Which ${noun} would you change?`,
        cards: [...known.map(s => CreationSpells.card(s, way)), { id: CreationSpells.kept, name: 'Keep these',
          say: `You set out knowing ${Words.listed(known.map(s => s.name))}.` }] };
    }
    const others = mine.some(id => id !== out.id && way.first.school.includes(id));
    return { id: 'instead', present: 'rows', emblems: true, from: 'go', ask: `Which ${noun} in place of ${out.name}?`,
      cards: CreationSpells.nearest(open.filter(s => !mine.includes(s.id)), out, way).map(s => ({
        ...CreationSpells.card(s, way),
        ...others || way.first.school.includes(s.id) ? {} : { shut: `One must be of ${way.of ?? 'your way'}` } })) };
  }
  // Those that might stand in for one given up: what serves the same first, and the life's own art before the rest.
  private static nearest(open: readonly FirstSpell[], out: FirstSpell, way: Way): FirstSpell[] {
    return [...open].sort((a, b) => CreationSpells.near(a, out, way) - CreationSpells.near(b, out, way));
  }
  private static near(s: FirstSpell, out: FirstSpell, way: Way): number {
    const alike = s.serves.some(x => out.serves.includes(x)) || !s.serves.length && !out.serves.length;
    return (alike ? 0 : 2) + (way.first!.school.includes(s.id) ? 0 : 1);
  }
  // The first-level spells the life sets out with, by name.
  static known(m: Member, calling?: Calling): string[] {
    const way = CreationSpells.way(m, calling);
    return way ? CreationSpells.mine(m, way).flatMap(id => way.first.open.find(s => s.id === id)?.name ?? []) : [];
  }
  // And those every one of the calling can cast from the first, whatever is chosen: named with them, for the sheet
  // offers them as it does the chosen (SheetFacts.waiting; OR-13159).
  static heart(m: Member, calling?: Calling): string {
    const own = (CreationSpells.way(m, calling)?.spells ?? []).filter(s => s.own && s.level === 1).map(s => s.name);
    return `${Words.listed(CreationSpells.known(m, calling))} by heart${own.length
      ? `, besides every ${calling!.name.toLowerCase()}'s ${Words.listed(own)}` : ''}.`;
  }
  // One spell taken in place of another.
  static settle(m: Member, calling: Calling | undefined, instead: string, value: string) {
    const way = CreationSpells.way(m, calling);
    if (!way?.first.open.some(s => s.id === value)) { return; }
    m.spells = (m.spells ?? way.picks ?? []).map(id => id === instead ? value : id);
  }
  private static noun(calling?: Calling): string { return calling?.id === 'cleric' ? 'prayer' : 'spell'; }
  private static way(m: Member, calling?: Calling): Way & { first: NonNullable<Way['first']> } | undefined {
    const way = calling?.specializations.find(t => t.id === m.traits?.[0]), first = way?.first;
    return way && first?.count && (m.level ?? 1) === 1 ? { ...way, first } : undefined;
  }
  // The first-level spells the life sets out with, as it stands.
  private static mine(m: Member, way: Way): string[] {
    const ids = new Set(way.first!.open.map(s => s.id));
    return (m.spells ?? way.picks ?? []).filter(id => ids.has(id));
  }
  // A spell by its emblem and what it serves, its line said as it is considered, and the reference beside it.
  private static card(s: FirstSpell, way: Way): CreationCard {
    const emblem = SpellSchools.emblem(s.id), of = way.of && way.first!.school.includes(s.id) ? Words.upper(way.of) : '';
    const aside = [s.serves[0] ? FirstHand.said[s.serves[0]] : '', of ? `of ${way.of}` : ''].filter(Boolean).join(', ');
    return { id: s.id, name: s.name, say: `${Words.upper(s.line)}.`, ...emblem ? { emblem } : {}, ...aside ? { aside } : {},
      entry: { facts: [['Level', 'First'], ...of ? [['Of', of] as [string, string]] : []],
        rules: [`${Words.upper(s.does)}.`, ...s.rules] } };
  }
  // The spells a way sets out knowing, as the reference beside its card shows them (OWN-15's strip, restored: OR-92):
  // those cast from the first, under when (at will; first level), each with the emblem of what it is for and what it
  // does in a line; then the calling's own and those known now and cast later, by name. The first-level spells are the
  // ones chosen, where they are this way's.
  static shown(way: Way, calling: string, m?: Member): Pick<NonNullable<CreationCard['entry']>, 'groups' | 'after'> {
    const spells = CreationSpells.knows(way, m), now = spells.filter(s => s.level <= 1 && !s.own);
    const groups = ([[0, 'At will'], [1, 'First level']] as const).map(([level, heading]) => ({ heading,
      rows: now.filter(s => s.level === level).map(s => ({ id: s.id, name: s.name, line: s.line, emblem: s.kind })) }))
      .filter(g => g.rows.length);
    const own = spells.filter(s => s.own).map(s => s.name), later = spells.filter(s => s.level > 1).map(s => s.name);
    const after = [own.length ? `Every ${calling} knows ${Words.listed(own)} too.` : '',
      later.length ? `Later: ${Words.listed(later)}.` : ''].filter(Boolean).join(' ');
    return { ...groups.length ? { groups } : {}, ...after ? { after } : {} };
  }
  private static knows(way: Way, m?: Member): FirstSpell[] {
    const shown = way.spells ?? [], first = new Map((way.first?.open ?? []).map(s => [s.id, s]));
    if (!m?.spells || m.traits?.[0] !== way.id || !way.first) { return shown; }
    return [...shown.filter(s => !first.has(s.id) || s.own), ...m.spells.flatMap(id => first.get(id) ?? [])]
      .filter((s, i, all) => all.findIndex(x => x.id === s.id) === i);
  }
}
