import { FirstSpells } from './first-spells';
import { Callings } from '../ports/callings';
import { Installed } from '../ports/installed';
import { Traits } from '../ports/traits';
import { CharacterFacts } from '../rules/character-facts';
import { Abilities } from '../ports/abilities';
import { Identities } from '../rules/identities';
import type { CharacterClass } from '../rules/catalog-schema';
import { Words } from '../presentation/words';
import { PerkText } from '../presentation/perk-text';
import { MechanicsText } from '../presentation/mechanics-text';
import type { Catalog } from './protocol';
import type { CreationEntry } from './creation-flow';
import { CardLines } from './card-lines';

type Calling = Catalog['callings'][number];
type Row = NonNullable<CreationEntry['groups']>[number]['rows'][number];

// What creation sets beside a choice as it is considered (OR-99, the owner, 18 November: "most of the instruments next
// to the menu in character creation seem impoverished"): what the choice is in play, read from the catalog the game
// plays from, never written for the page. Its line in play first (a people's qualities as a stat line, a calling's hit
// die and armour, a trade's qualities and coin), then a few facts, then what it brings by name and in a line (a
// people's gifts by birth, a calling's first abilities), then what comes later. The fuller words are the
// encyclopedia's. Each is written once: steps() is asked at every press, and a choice answers in milliseconds.
export class CreationEntries {
  // A way as the reference has it (the spells one who takes it sets out knowing listed under it: CreationSpells.shown).
  static way(t: Catalog['callings'][number]['specializations'][number]): CreationEntry {
    const facts: [string, string][] = t.title && t.first ? [['Title', t.title]] : [];
    const details: [string, string][] = t.mastery ? [['Ninth level', t.mastery]] : t.entry?.facts ?? [];
    return { facts: [...facts, ...details], rules: t.rules?.length ? t.rules : t.entry?.rules ?? [] };
  }
  // How many of a calling's levels its card says the later gifts of: the first five, as its page had set them out.
  static readonly soon = 5;
  // Kept for each installation (OR-8702, campaign isolation): an entry is made of the installation's own ancestry,
  // calling or trade and its facts, so two campaigns in one process each have their own.
  private static made = new WeakMap<object, Map<string, CreationEntry | undefined>>();
  private static once(key: string, make: () => CreationEntry | undefined): CreationEntry | undefined {
    const installed = Installed.current();
    let made = CreationEntries.made.get(installed);
    if (!made) { made = new Map(); CreationEntries.made.set(installed, made); }
    if (!made.has(key)) { made.set(key, make()); }
    return made.get(key);
  }
  // The six qualities as a stat line, in the reference's order (Str −1 · Dex +2 · …), those unchanged left out.
  static stats(q: Record<string, number>): string {
    const all = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
    const line = all.filter(k => q[k]).map(k => `${Words.upper(k.slice(0, 3))} ${q[k]! > 0 ? '+' : '−'}${Math.abs(q[k]!)}`);
    if (line.length === all.length && new Set(all.map(k => q[k])).size === 1) {
      return `${q.strength! > 0 ? '+' : '−'}${Math.abs(q.strength!)} to every quality`;
    }
    return line.join(' · ');
  }
  // The six qualities, each with what is added to it (none, nothing), in the reference's order, as a stat block's row.
  static scores(q: Record<string, number>): [string, number][] {
    return ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']
      .map(k => [Words.upper(k.slice(0, 3)), q[k] ?? 0]);
  }
  // A people: what it gives in play first, each read from the rules the game plays by (OR-1973, the owner's play of 28
  // November: "we seem to have lost all the critical actual-information and replaced it with demographics"): its
  // qualities, its gifts by birth, each by name and what it does, the callings open to it and the ways shut to it; then
  // the reference's facts of the people, its build, ages, country and tongue, beside its words (the table of its names
  // left to the name).
  // callings: the catalog's, which name the callings open to it and the ways shut to it. Kept for those it was made
  // with: a world offering fewer had left its shorter list to the next catalog asked.
  static people(a: Catalog['ancestries'][number], callings: Calling[] = []): CreationEntry | undefined {
    return CreationEntries.once(`ancestry:${a.id}:${a.callings.join()}:${callings.map(c => c.id).join()}`, () => {
      const found = a.entry, traits = CharacterFacts.given.ancestries()[a.id]?.traits ?? [];
      if (!found) { return undefined; }
      const ways = callings.flatMap(c => c.specializations);
      const shut = a.forbids.map(t => ways.find(w => w.id === t)?.name ?? t);
      return { play: CreationEntries.stats(a.qualities), scores: CreationEntries.scores(a.qualities), rules: [],
        gives: [['Callings', Words.listed(a.callings.map(c => callings.find(x => x.id === c)?.name ?? c))],
          ...shut.length ? [['Shut to them', Words.listed(shut)] as [string, string]] : []],
        facts: found.facts.filter(([k]) => !['Names', 'Born with', 'Callings'].includes(k)),
        ...found.text?.length ? { text: found.text } : {}, ...found.book ? { book: found.book } : {},
        ...traits.length ? { groups: [{ heading: 'Born with', rows: traits.map(t => CreationEntries.trait(t)) }] } : {} };
    });
  }
  // A calling: its hit die, its armour where it is any or none, and how it casts; its qualities, armour, weapons,
  // skills and gear, read from its statbox; what it knows from the start, each by what it does (Defend, every
  // calling's, said once under them); and what it learns later. Not the reference's gold, which no life is given: a
  // bard's "Gold 25" was set out with as 13 coin, the life's own and the trade's (OR-257). With its page in the book
  // (OR-2513): its six, its statbox's lines, its levels and its ways, and its words under their heads.
  static calling(c: Calling): CreationEntry | undefined {
    return CreationEntries.once(`class:${c.id}`, () => {
      const found = c.entry, k = Callings.table()[c.id];
      if (!found || !k) { return undefined; }
      const knows = k.abilities.map(a => Identities.given.resolve('abilities', a)).filter(a => a !== 'defend');
      // What its next levels bring in kind, as its page sets them out (the reference's, OR-2513): the first few, which
      // a life chosen now will meet; the page itself goes on to the twentieth (OR-9720).
      const later = (found.levels ?? []).slice(1, CreationEntries.soon).flatMap(l => l.gains.map(g => `${g} (${l.level})`));
      const plain = c.armour === 'clothing' ? 'no armour' : c.armour === 'any armour' ? c.armour : undefined;
      const box = CreationEntries.fact.bind(null, { ...found, facts: found.statbox ?? found.facts });
      return { play: [`d${c.hitDie} hit die`, ...plain ? [plain] : [], ...c.casts ? [`casts by ${Words.upper(c.casts)}`] : []]
        .join(' · '),
        facts: [['Qualities', CreationEntries.stats(c.qualities)], ...plain ? [] : box('Armour'), ...box('Weapons'),
          ...box('Skills'), ...box('Carries')],
        rules: [], ...knows.length ? { groups: [{ heading: 'Begins knowing', rows: knows.map(a => CreationEntries.ability(a)) }] }
          : {},
        after: [k.abilities.includes('defend') ? 'And Defend, as every calling.' : '', CreationEntries.given(k),
          later.length ? `Later, by level: ${Words.listed(later)}.` : ''].filter(Boolean).join(' '),
        ...found.book ? { book: found.book } : {}, ...found.text?.length ? { text: found.text } : {},
        ...found.statbox ? { scores: CreationEntries.scores(c.qualities), statbox: found.statbox,
          levels: found.levels ?? [], ways: found.ways ?? [] } : {} };
    });
  }
  // Where a calling's first spells come from a way chosen next (a god's domain, a mage's art), so it is said: the
  // cleric's card listed no prayer under "Prayers of the god they are sworn to" (OR-256, the first cold play's P25).
  private static given(k: CharacterClass): string {
    const way = (k.specializations ?? []).map(t => Traits.table()[t]?.spellAccess).find(Boolean);
    if (!way) { return ''; }
    return way.tradition === 'divine' ? 'Its first prayers are its god\'s, chosen next.'
      : 'More first spells come with its art, chosen next.';
  }
  // A trade: what it adds to the qualities and the coin it puts in the purse (a tenth of its gold pieces), as its line
  // in play; what it brings and carries, and the
  // calling it is kept for.
  static trade(b: Catalog['backgrounds'][number]): CreationEntry {
    return CreationEntries.once(`background:${b.id}`, () => {
      const known = CharacterFacts.given.skills();
      const skills = (CharacterFacts.given.backgrounds()[b.id]?.skills ?? []).map(s => known[s]?.name ?? s);
      const facts: [string, string][] = [...skills.length ? [['Brings', skills.join(', ')] as [string, string]] : [],
        ...b.gear.length ? [['Carries', Words.upper(b.gear.join(', '))] as [string, string]] : [],
        ...b.calling ? [['For', `${Callings.table()[b.calling]?.name ?? b.calling} only`] as [string, string]] : []];
      return { play: [CreationEntries.stats(b.qualities), ...b.coin ? [`${b.coin} coin`] : []].filter(Boolean).join(' · '),
        facts, rules: [] };
    })!;
  }
  private static fact(found: CreationEntry, name: string): [string, string][] {
    return found.facts.filter(([x]) => x === name);
  }
  // A gift by birth by its name and what it does: its rule, where the rules say it shortly, else its words.
  private static trait(id: string): Row {
    const t = Traits.table()[id], name = t?.name ?? id;
    // A modifier in plain words ("foes need 1 more to hit you", not "1 harder to hit": CardLines.plain).
    const modifiers = CardLines.plain(MechanicsText.modifiers(t?.modifiers ?? {})).map((x, i) => i ? x.replace(/\.$/, '')
      .replace(/^./, c => c.toLowerCase()) : x.replace(/\.$/, ''));
    const perks = (t?.perks ?? []).filter(p => p.environment || p.weapon || p.triggers || p.bonuses)
      .map(p => PerkText.of(p));
    const skills = (t?.skills ?? []).map(skill => skill.replaceAll('_', ' '));
    const rule = [...modifiers.length ? [`${modifiers.join(', ').replace(/^./, c => c.toUpperCase())}.`] : [], ...perks,
      ...skills.length ? [`Skilled in ${skills.join(' and ')}.`] : []].join(' ').replace(`${name}: `, '');
    const said = t?.description ?? '';
    return { id, name, line: (rule && (rule.length <= 90 || !said) ? rule : said).replace(/\.$/, '') };
  }
  // A first ability by its name and the first clause of its words; a spell with the emblem of what it is for.
  private static ability(id: string): Row {
    const a = Abilities.of(id), words = a?.description ?? '';
    const line = /^[^:;.,]+/.exec(words)?.[0]?.trim() ?? words;
    const emblem = a?.spell ? FirstSpells.spell(id).kind : undefined;
    const name = a ? a.unsupported ? `${a.name} (not playable)` : a.name : id;
    return { id, name, line, ...emblem ? { emblem } : {} };
  }
}
