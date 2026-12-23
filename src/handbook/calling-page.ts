import type { CharacterClass } from '../rules/catalog-schema';
import { Canon } from '../canon/canon';
import { Advancement } from '../rules/advancement';
import { Progression } from './progression';
import { HandbookText } from './text';
import type { CanonItemReader } from './catalog';
import type { Entry } from './model';
import { StatBlock } from './stat-block';
import { FigureMark } from '../presentation/figure-mark';

// A level of a calling as its page sets it out: the level, the experience it is reached at, what it casts with (its
// slots by spell level, or its power points), what it brings in kind, and what is taken at it (a perk, a spell, a
// feat).
export interface CallingLevel { level: number; experience: number; casts?: string; gains: string[];
  takes?: string[] }
// A way of the calling (its specialization: a warrior's bent, a mage's school, a mystic's discipline), a small
// choosable trait at the making, by name and what it does.
export interface CallingWay { id: string; name: string; line: string }

// A calling's page in the encyclopedia, a page deep (the owner, 29 November: "the encyclopedia entry for the class …
// should be deeper; it should resemble an SRD statbox and definition, which would easily be a page of content. It
// doesn't need to recap common abilities. We should write sociological commentary for the professions"; OR-2513). Its
// statbox from the catalog as the engine plays it: the hit die, the qualities it leans on and the six it adds to, its
// saves as those qualities make them, its armour and weapons, what it carries and the coin it brings (none: a life's
// purse is the life's, OR-257), what it casts with, the skills it brings and those it can take up; its levels from the
// first to the twentieth (OR-9720; or as far as it is built: the mystic's three), what each brings and what is taken;
// its definition and its place among folk, each written for it (data/catalog/classes.json); and its ways. What every
// calling has alike (Defend; a hit die and a quality point at every level; a save as a d20 and its quality) is not
// said again on each.
export class CallingPage {
  // To the twentieth (the owner, 24 December: "Classes need feats/xp details going up to lvl 20"; OR-9720).
  static readonly top = Progression.top;
  static readonly six = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'] as const;
  // The save each quality is read by, as the rules group them (FixedStatBlock.families).
  static readonly saves: Readonly<Record<string, string>> = { strength: 'Fortitude', constitution: 'Fortitude',
    dexterity: 'Reflex', intelligence: 'Will', wisdom: 'Will', charisma: 'Will' };
  // How far its levels are built: twenty, or as many as its power points are given for (the mystic's three, OR-2440).
  static levelled(c: CharacterClass): number {
    return Math.min(CallingPage.top, c.powers?.points.length ?? CallingPage.top);
  }
  // The quality it leans on: the one it casts or wills by, else the one it adds most to (two where they tie).
  static primary(c: CharacterClass): string[] {
    const by = c.spellcasting?.attribute ?? c.powers?.attribute;
    if (by) { return [by]; }
    const most = Math.max(...Object.values(c.attributes).map(v => v ?? 0));
    return CallingPage.six.filter(k => (c.attributes[k] ?? 0) === most);
  }
  // Its saves as its qualities make them: the best and the worst of the three, by the mean of what it adds to the
  // qualities each is read by.
  static save(c: CharacterClass): string {
    const by = new Map<string, number[]>();
    for (const k of CallingPage.six) {
      const save = CallingPage.saves[k]!;
      by.set(save, [...by.get(save) ?? [], c.attributes[k] ?? 0]);
    }
    const ranked = [...by].map(([s, xs]) => [s, xs.reduce((a, b) => a + b, 0) / xs.length] as const)
      .sort((a, b) => b[1] - a[1]);
    return `${ranked[0]![0]} best, ${ranked.at(-1)![0]} worst`;
  }
  // c: the calling as the catalog has it (one read of it, by the book that sets the page).
  static statbox(c: CharacterClass, items: CanonItemReader): [string, string][] {
    const name = CallingPage.named.bind(null, items);
    const gear = (c.startingGear ?? []).map(name), skills = (c.skills ?? []).map(CallingPage.skill);
    const learns = (c.learns ?? []).map(s => CallingPage.skill(s).toLowerCase());
    const casts: [string, string][] = c.spellcasting
      ? [['Casts', `by ${HandbookText.capital(c.spellcasting.attribute)}, spells prepared from a book; a first-level slot more at 12, a second-level one at 14`]]
      : c.powers ? [['Powers', `by ${HandbookText.capital(c.powers.attribute)}, a pool of points back with a long rest`]]
        : [];
    return [['Hit die', `d${c.hitDie}`],
      ['Leans on', CallingPage.primary(c).map(k => HandbookText.capital(k)).join(' and ')],
      ['Saves', CallingPage.save(c)],
      ['Armour', CallingPage.wears(c, name)],
      ['Weapons', `${CallingPage.wields(c)}; sets out with a ${CallingPage.either(c.weapons.map(name))}`],
      ['Carries', gear.length ? HandbookText.capital(gear.join(', ')) : 'Nothing of its own'],
      ['Coin', 'None: a life\'s purse is the life\'s, not the calling\'s'], ...casts,
      ...skills.length ? [['Skills', skills.join(', ')] as [string, string]] : [],
      ...learns.length ? [['Can learn', HandbookText.capital(learns.join(', '))] as [string, string]] : []];
  }
  private static skill(this: void, id: string): string { return Canon.skills[id]?.name ?? id; }
  private static named(items: CanonItemReader, id: string): string {
    return items.definition(id)?.name.toLowerCase() ?? id.replaceAll('_', ' ');
  }
  private static either(xs: string[]): string {
    return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs.at(-1)}`;
  }
  private static wears(c: CharacterClass, name: (x: string) => string): string {
    const p = c.proficiencies.armor;
    const kinds = p.all ? 'any' : p.kinds?.includes('cloth') && p.kinds.length === 1 ? 'none, cloth only'
      : (p.kinds ?? []).join(' or ');
    const cloth = p.kinds?.length === 1 && p.kinds[0] === 'cloth';
    const weights = p.weights?.length && !cloth ? ` (${p.weights.join(' or ')})` : '';
    return `${HandbookText.capital(kinds)}${weights}; sets out in ${c.armor.length > 1 ? 'the best of ' : ''}${
      CallingPage.either(c.armor.map(name))}`;
  }
  private static wields(c: CharacterClass): string {
    const p = c.proficiencies.weapons;
    if (p.all) { return 'Any'; }
    const kinds = (p.kinds ?? []).map(k => k.replaceAll('_', ' '));
    const weights = p.weights?.length ? ` (${p.weights.join(' or ')})` : '';
    return `${HandbookText.capital(kinds.join(', ') || 'none')}${weights}`;
  }
  // Its levels, the first to the last built: what each brings in kind, what it casts with, and what is taken at it.
  static levels(id: string, c: CharacterClass): CallingLevel[] {
    const rows = Progression.levels(id).slice(0, CallingPage.levelled(c));
    let feats = 0;
    return rows.map(r => {
      // Its slots as a reference's table sets them, the first level's first: 4/2/1.
      const casts = c.spellcasting ? r.slots.join('/')
        : c.powers ? `${c.powers.points[r.level - 1]} power points` : undefined;
      const first = r.level === 1 ? CallingPage.first(c) : [];
      const gains = [...first, ...r.gains.filter(g => !/^level \d+ spells$/.test(g) && !/^a feat\b/.test(g))];
      const feat = CallingPage.feat(id, r.level, feats);
      if (feat) { feats++; }
      const takes = r.level > 1 ? ['a perk', ...CallingPage.specialist(c) ? ['a spell'] : [], ...feat ? [feat] : []] : [];
      return { level: r.level, experience: Advancement.threshold(r.level), ...casts ? { casts } : {}, gains,
        ...takes.length ? { takes } : {} };
    });
  }
  // Whether its ways each open a tradition's spells, so that every level gained teaches one (Advancement.specialist).
  private static specialist(c: CharacterClass): boolean {
    return (c.specializations ?? []).some(t => CallingPage.traits[t]?.spellAccess);
  }
  // The feat a level offers, as the rules offer it (Advancement.train, Advancement.offered): at every fifth level short
  // of the twentieth, one of the calling's feats of that level or below that does something, while one is left after
  // those taken at the fifths before; said with every feat it may be.
  static feat(id: string, level: number, taken: number): string | undefined {
    if (level % 5 !== 0 || level >= Progression.top) { return undefined; }
    const open = Object.values(CallingPage.traits).filter(t => t.category === 'feat' && !t.unsupported
      && !Advancement.inert(t) && t.requires?.class === id && (t.requires?.level ?? 1) <= level)
      .map(t => t.name).sort((a, b) => a.localeCompare(b));
    return open.length > taken ? `a feat: ${CallingPage.either(open)}` : undefined;
  }
  // What it begins knowing, by name: its own techniques, and the arts that come with its way (Defend is every
  // calling's, not said).
  private static first(c: CharacterClass): string[] {
    const known = c.abilities.filter(a => a !== 'defend').map(a => HandbookText.ability(a));
    const way = (c.specializations ?? []).some(t => CallingPage.traits[t]?.spellAccess) ? ['its first spells, by its way'] : [];
    return [...known.length ? [`Begins knowing ${known.join(', ')}`] : [], ...way];
  }
  // Its ways, each a small trait chosen at the making (or drawn): its name and what it does.
  static ways(c: CharacterClass): CallingWay[] {
    return (c.specializations ?? []).flatMap(t => {
      const trait = CallingPage.traits[t];
      if (!trait) { return []; }
      const rule = HandbookText.trait(t).join(' ').replace(new RegExp(`^${trait.name}: `), '');
      return [{ id: t, name: trait.name, line: (rule || trait.description || '').trim() }];
    });
  }
  // The rules' traits, read here once (a calling's ways, its first spells, its feats).
  private static get traits() { return Canon.traits; }
  // Its aspects, one table (the owner, 15 December: "'Its ways' is _not_ a helpful heading; again, maybe better just
  // to say 'Aspects' or not say it at all (ie merge with the feats table)", OR-8607): the ways it is taken up by
  // first, each chosen at the making, then the feats it offers by level.
  static aspects(id: string, ways: readonly CallingWay[], esc: (s: string) => string): string {
    const begun = ways.map(w => `<tr><td>Taken up</td><td>${esc(w.name)}</td><td>${esc(w.line || '—')}</td></tr>`).join('');
    const feats = Object.entries(CallingPage.traits).filter(([, t]) => t.category === 'feat'
      && (t.requires?.class === id || t.requires?.classes?.includes(id)))
      .sort(([, a], [, b]) => (a.requires?.level ?? 1) - (b.requires?.level ?? 1) || a.name.localeCompare(b.name))
      .map(([trait, t]) => `<tr><td>${t.requires?.level ?? 1}</td><td>${esc(t.name)}</td><td>${esc(
        HandbookText.trait(trait).join(' ') || t.description || '—')}</td></tr>`).join('');
    return begun || feats ? `<h4 class="feats-head">Aspects</h4><div class="scroll"><table class="feats"><thead><tr>`
      + `<th>Level</th><th>Aspect</th><th>What it gives</th></tr></thead><tbody>${begun}${feats}</tbody></table></div>` : '';
  }
  // Its telling (OR-8607: "italicized paragraphs that should be strung together … The first sentence can be an
  // italicized epigram floating above"): its first sentence the epigram, the rest one run of plain prose.
  static told(text: readonly string[]): { epigram: string; prose: string } {
    const all = text.map(p => p.trim()).filter(Boolean).join(' ');
    const m = /^(.+?[.!?])(?:\s+|$)([\s\S]*)$/.exec(all);
    return m ? { epigram: m[1]!, prose: m[2]!.trim() } : { epigram: all, prose: '' };
  }
  // Its account after its definition: who becomes one, how they are seen, where they gather and what they are paid, in
  // that order, one continuous telling (OR-8552: never under heads).
  static account(c: CharacterClass): string[] {
    return [c.becomes, c.regard, c.gather, c.paid].filter((p): p is string => !!p);
  }
  // As the encyclopedia sets it, a page deep (OR-2513): its figure by its name, what it is, the statbox (its six, then
  // its lines), its levels, what it is in play, its definition, its place among folk under their heads, its ways.
  // Its kind line as the encyclopedia sets it (its category's drawn emblem and word: OR-7171).
  static html(e: Entry, esc: (s: string) => string, own: { see: string; anchor: string; kind?: string }): string {
    const { see, anchor } = own;
    const figure = e.figure ? FigureMark.svg(e.figure, { size: 'icon', root: '../', own: 'entry-figure' }) : '';
    const levels = (e.levels ?? []).map(l => `<tr><td>${l.level}</td><td>${l.experience}</td>${
      e.levels!.some(x => x.casts) ? `<td>${esc(l.casts ?? '')}</td>` : ''}<td>${esc(l.gains.join('; ') || '—')}</td>`
      + `<td>${esc(l.takes?.join('; ') || '—')}</td></tr>`).join('');
    const casts = e.levels?.some(x => x.casts) ? `<th>${e.levels.some(x => /power/.test(x.casts ?? '')) ? 'Powers' : 'Slots'}</th>` : '';
    const classId = e.id.startsWith('class:') ? e.id.slice('class:'.length) : '';
    const { epigram, prose } = CallingPage.told(e.text ?? []);
    const text = prose ? `<p class="prose">${esc(prose)}</p>` : '';
    const parts = (e.parts ?? []).map(([h, p]) => `<p class="text part"><b class="run-in">${esc(h)}.</b> ${esc(p)}</p>`).join('');
    return `<article class="item entry calling-page" id="${anchor}"><h3>${figure}${esc(e.title)}</h3>`
      + (epigram ? `<p class="epigram">${esc(epigram)}</p>` : '')
      + (own.kind ?? (e.kind ? `<p class="kind">${esc(e.kind)}</p>` : '')) + (StatBlock.html(e, esc) ?? '')
      + `<div class="scroll"><table class="levels"><thead><tr><th>Level</th><th>Experience</th>${casts}<th>Brings</th><th>Takes</th></tr>`
      + `</thead><tbody>${levels}</tbody></table></div>`
      + (classId ? CallingPage.aspects(classId, e.ways ?? [], esc) : '')
      + (e.rules?.length ? `<div class="rules"><p class="label">Rules</p>${e.rules.map(r => `<p>${esc(r)}</p>`).join('')}</div>` : '')
      + text + parts + see + '</article>';
  }
  // Its page's own setting, beside the encyclopedia's (the figure's sizes are the design system's: FigureMark.css).
  static readonly css = `
.entries.pages { columns: 1; } .entries.pages .entry { max-width: 46em; }
.calling-page:target { background: none; }
.calling-page h3 { gap: 12px; font: 400 30px/1.15 var(--told); } .calling-page .entry-figure { color: var(--ink); }
.calling-page .epigram { margin: 2px 0 10px; font: italic 400 1.12em/1.45 var(--told); color: var(--dim); max-width: 40em; }
.calling-page .prose { margin: 12px 0; font-style: normal; }
.calling-page .levels { width: 100%; font-size: 14.5px; } .calling-page .levels td:first-child { width: 3.5em; }
.calling-page .feats { width: 100%; font-size: 14.5px; } .calling-page .feats td:first-child { white-space: nowrap; }
.calling-page .feats-head { margin: 18px 0 4px; font: 600 16px/1.3 var(--told); letter-spacing: 0;
  text-transform: none; color: var(--rubric); }
${FigureMark.css}`;
}
