import { Canon } from '../canon/canon';
import { FirstSpells } from './first-spells';
import { Words } from '../presentation/words';
import { PerkText } from '../presentation/perk-text';
import { MechanicsText } from '../presentation/mechanics-text';
import type { Catalog } from './protocol';
import type { CallingGlance, CallingPart, CreationEntry } from './creation-flow';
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
  private static made = new Map<string, CreationEntry | undefined>();
  private static once(key: string, make: () => CreationEntry | undefined): CreationEntry | undefined {
    if (!CreationEntries.made.has(key)) { CreationEntries.made.set(key, make()); }
    return CreationEntries.made.get(key);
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
  // callings: the catalog's, which name the callings open to it and the ways shut to it.
  static people(a: Catalog['ancestries'][number], callings: Calling[] = []): CreationEntry | undefined {
    return CreationEntries.once(`ancestry:${a.id}`, () => {
      const found = a.entry, traits = Canon.ancestries[a.id]?.traits ?? [];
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
      const found = c.entry, k = Canon.classes[c.id];
      if (!found || !k) { return undefined; }
      const knows = k.abilities.map(a => Canon.resolve('abilities', a)).filter(a => a !== 'defend');
      // What its later levels bring in kind, as its page sets them out (the reference's, OR-2513).
      const later = (found.levels ?? []).slice(1).flatMap(l => l.gains.map(g => `${g} (${l.level})`));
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
          levels: found.levels ?? [], ways: found.ways ?? [], kicker: CreationEntries.kicker,
          ...found.rules[0] ? { plays: found.rules[0] } : {}, acts: found.acts ?? [], plate: found.plate ?? [],
          ...CreationEntries.spread(found) } : {} };
    });
  }
  // A calling's page as an open book (the owner, 29 November: "Let's make this page wonderful if we can"): on the left
  // leaf under its name how it plays (the subtitle, which the owner kept: "the subtitle is fine though"), its nine
  // figures, its six and its hit die, saves and gear in a compact block; on the right its arts, its levels at a glance
  // and who becomes one.
  static readonly leaves: CallingPart[][] = [['plays', 'plate', 'six', 'brief'], ['acts', 'glance', 'becomes']];
  private static spread(found: NonNullable<Calling['entry']>): Pick<CreationEntry, 'leaves' | 'brief' | 'glance' | 'becomes'> {
    const becomes = found.text?.find(p => p.heading === 'Who becomes one')?.text ?? found.text?.find((p, i) => i > 0 && !p.heading)?.text;
    return { leaves: CreationEntries.leaves, brief: CreationEntries.brief(found.statbox ?? []),
      glance: CreationEntries.glance(found.levels ?? []), ...becomes ? { becomes } : {} };
  }
  // Its statbox in a compact block: the hit die, the saves, the quality it casts or wills by, and its gear (the armour
  // and the weapon it sets out with, and what it carries). What it may wear and wield besides is the encyclopedia's.
  static brief(statbox: [string, string][]): [string, string][] {
    const at = new Map(statbox), first = CreationEntries.first.bind(null, at), out = CreationEntries.out.bind(null, at);
    const gear = [out('Armour'), first('Weapons', '; ') === 'Unarmed' ? undefined : out('Weapons'),
      at.get('Carries')?.toLowerCase()].filter((g): g is string => !!g && g !== 'nothing of its own');
    return [...['Hit die', 'Saves'].flatMap(k => at.has(k) ? [[k, at.get(k)!] as [string, string]] : []),
      ...['Casts', 'Powers'].flatMap(k => first(k, ',') ? [[k, Words.upper(first(k, ',')!)] as [string, string]] : []),
      ...gear.length ? [['Gear', Words.upper(gear.join('; '))] as [string, string]] : []];
  }
  // A statbox line's words before the first of by (what it may wear or wield, what it casts by).
  private static first(at: Map<string, string>, k: string, by: string): string | undefined {
    return at.get(k)?.split(by)[0];
  }
  // What a statbox line says it sets out in or with.
  private static out(at: Map<string, string>, k: string): string | undefined {
    return at.get(k)?.split('; ').slice(1).join('; ').replace(/^sets out (?:in|with) /, '');
  }
  // Its levels to the tenth at a glance: those that bring something in kind, by their numbers (the first's, what it
  // begins knowing, is its arts); and its slots for each spell level, or its power points, a number under each level.
  private static readonly nth = ['1st', '2nd', '3rd'];
  static glance(levels: NonNullable<CreationEntry['levels']>): CallingGlance {
    const top = Math.max(0, ...levels.map(l => l.level));
    const gains = levels.filter(l => l.level > 1 && l.gains.length).map(l => [l.level, l.gains.join('; ')] as [number, string]);
    const deepest = Math.max(0, ...levels.map(l => l.slots?.length ?? 0));
    const slots = Array.from({ length: deepest }, (_, k) => ({ head: CreationEntries.nth[k] ?? `${k + 1}th`,
      cells: levels.map(l => l.slots?.[k] || null) }));
    const points = levels.some(l => l.points !== undefined)
      ? [{ head: 'Points', cells: levels.map(l => l.points ?? null) }] : [];
    return { top, gains, table: [...slots, ...points] };
  }
  // The one word over a calling's page on its step, the same for every calling as they are browsed.
  static readonly kicker = 'Calling';
  // Where a calling's first spells come from a way chosen next (a god's domain, a mage's art), so it is said: the
  // cleric's card listed no prayer under "Prayers of the god they are sworn to" (OR-256, the first cold play's P25).
  private static given(k: NonNullable<(typeof Canon.classes)[string]>): string {
    const way = (k.specializations ?? []).map(t => Canon.traits[t]?.spellAccess).find(Boolean);
    if (!way) { return ''; }
    return way.tradition === 'divine' ? 'Its first prayers are its god\'s, chosen next.'
      : 'More first spells come with its art, chosen next.';
  }
  // A trade: what it adds to the qualities and the coin it puts in the purse (a tenth of its gold pieces), as its line
  // in play; what it brings and carries, and the
  // calling it is kept for.
  static trade(b: Catalog['backgrounds'][number]): CreationEntry {
    return CreationEntries.once(`background:${b.id}`, () => {
      const skills = (Canon.backgrounds[b.id]?.skills ?? []).map(s => Canon.skills[s]?.name ?? s);
      const facts: [string, string][] = [...skills.length ? [['Brings', skills.join(', ')] as [string, string]] : [],
        ...b.gear.length ? [['Carries', Words.upper(b.gear.join(', '))] as [string, string]] : [],
        ...b.calling ? [['For', `${Canon.classes[b.calling]?.name ?? b.calling} only`] as [string, string]] : []];
      return { play: [CreationEntries.stats(b.qualities), ...b.coin ? [`${b.coin} coin`] : []].filter(Boolean).join(' · '),
        facts, rules: [] };
    })!;
  }
  private static fact(found: CreationEntry, name: string): [string, string][] {
    return found.facts.filter(([x]) => x === name);
  }
  // A gift by birth by its name and what it does: its rule, where the rules say it shortly, else its words.
  private static trait(id: string): Row {
    const t = Canon.traits[id], name = t?.name ?? id;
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
    const a = Canon.abilities[id], words = a?.description ?? '';
    const line = /^[^:;.,]+/.exec(words)?.[0]?.trim() ?? words;
    const emblem = a?.spell ? FirstSpells.spell(id).kind : undefined;
    const name = a ? a.unsupported ? `${a.name} (not playable)` : a.name : id;
    return { id, name, line, ...emblem ? { emblem } : {} };
  }
}
