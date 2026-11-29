import type { CharacterClass } from '../rules/catalog-schema';
import { Canon } from '../canon/canon';
import { Advancement } from '../rules/advancement';
import { Progression } from './progression';
import { HandbookText } from './text';
import type { CanonItemReader } from './catalog';
import type { Entry } from './model';
import { StatBlock } from './stat-block';
import { FigureMark } from '../presentation/figure-mark';
import { CompanyPortraits } from '../paintings/company-portraits';
import { Abilities } from '../ports/abilities';

// A level of a calling as its page sets it out: the level, the experience it is reached at, what it casts with (its
// slots by spell level, or its power points) and what it brings in kind; and the same slots and points as numbers, for
// a page that sets them out at a glance (a calling's step: CreationEntries.glance).
export interface CallingLevel { level: number; experience: number; casts?: string; gains: string[]; slots?: number[];
  points?: number }
// A way of the calling (its specialization: a warrior's bent, a mage's school, a mystic's discipline), a small
// choosable trait at the making, by name and what it does.
export interface CallingWay { id: string; name: string; line: string }
// One of a calling's own abilities as its page names it, an act (a technique, a spell), drawn in italic wherever it is
// named (the manual's dress): its name, what it does in a few words, and the level it comes at.
export interface CallingAct { id: string; name: string; line: string; level: number }

// A calling's page in the encyclopedia, a page deep (the owner, 29 November: "the encyclopedia entry for the class …
// should be deeper; it should resemble an SRD statbox and definition, which would easily be a page of content. It
// doesn't need to recap common abilities. We should write sociological commentary for the professions"; OR-2513). Its
// statbox from the catalog as the engine plays it: the hit die, the qualities it leans on and the six it adds to, its
// saves as those qualities make them, its armour and weapons, what it carries and the coin it brings (none: a life's
// purse is the life's, OR-257), what it casts with, the skills it brings and those it can take up; its levels from the
// first to the fifth (or as far as it is built: the mystic's three); its definition and its place among folk, each
// written for it (data/catalog/classes.json); and its ways. What every calling has alike (Defend; a hit die and a
// quality point at every level; a save as a d20 and its quality) is not said again on each.
export class CallingPage {
  // Its levels to the tenth (the owner, 29 November: "most classes only get feats up to level 5"; the game plays them
  // to the twentieth, Progression).
  static readonly top = 10;
  static readonly six = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'] as const;
  // The save each quality is read by, as the rules group them (FixedStatBlock.families).
  static readonly saves: Readonly<Record<string, string>> = { strength: 'Fortitude', constitution: 'Fortitude',
    dexterity: 'Reflex', intelligence: 'Will', wisdom: 'Will', charisma: 'Will' };
  // How far its levels are built: five, or as many as its power points are given for (the mystic's three, OR-2440).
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
      ? [['Casts', `by ${HandbookText.capital(c.spellcasting.attribute)}, spells prepared from a book; a first-level slot more at 14`]]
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
  // Its levels, the first to the last built: what each brings in kind, and what it casts with.
  static levels(id: string, c: CharacterClass): CallingLevel[] {
    const rows = Progression.levels(id).slice(0, CallingPage.levelled(c));
    return rows.map(r => {
      const casts = c.spellcasting ? `${r.slots.map((n, i) => `${n} of level ${i + 1}`).join(', ')}`
        : c.powers ? `${c.powers.points[r.level - 1]} power points` : undefined;
      const first = r.level === 1 ? CallingPage.first(c) : [];
      const gains = [...first, ...r.gains.filter(g => !/^level \d+ spells$/.test(g))];
      const points = c.powers?.points[r.level - 1];
      return { level: r.level, experience: Advancement.threshold(r.level), ...casts ? { casts } : {}, gains,
        ...c.spellcasting ? { slots: r.slots } : {}, ...points !== undefined ? { points } : {} };
    });
  }
  // What it begins knowing, by name: its own techniques, and the arts that come with its way (Defend is every
  // calling's, not said).
  private static first(c: CharacterClass): string[] {
    const known = c.abilities.filter(a => a !== 'defend').map(a => HandbookText.ability(a));
    const way = (c.specializations ?? []).some(t => Canon.traits[t]?.spellAccess) ? ['its first spells, by its way'] : [];
    return [...known.length ? [`Begins knowing ${known.join(', ')}`] : [], ...way];
  }
  // Its own abilities, each an act by its name and what it does in a few words, the level it comes at: those it begins
  // knowing (not Defend, every calling's), then those its levels bring, to the tenth.
  static acts(c: CharacterClass): CallingAct[] {
    const at = [...c.abilities.filter(a => a !== 'defend').map(a => [a, 1] as const),
      ...(c.features ?? []).filter(f => f.level <= CallingPage.top)
        .flatMap(f => (f.abilities ?? []).map(a => [a, f.level] as const))];
    return at.flatMap(([id, level]) => {
      const a = Abilities.of(id);
      if (!a || a.unsupported) { return []; }
      const line = CallingPage.gist(a.description ?? '');
      return [{ id, name: a.name, line, level }];
    });
  }
  // What an act does in a few words, without its numbers (the owner, 29 November: no hard numbers unless one drills
  // in; the encyclopedia's own entry of the act has them): its first clause, the dice and bonuses taken out ("Regain
  // 1d10 + level hit points" is "Regain hit points").
  static gist(said: string): string {
    const first = /^[^:;.,]+/.exec(said)?.[0] ?? '';
    return first.replace(/\s*[+-]?\d[\w+]*(?:\s*\+\s*(?:level|\d\w*))*/g, '').replace(/ for (?:rounds|turns)\b/, '')
      .replace(/\s+/g, ' ').trim();
  }
  // Its nine figures, from the owner's sheets of the callings (assets/pcs/classes i to ix: one cell of each, a calling
  // no sheet paints as the one nearest it, CompanyPortraits.near), as their medium copies under the site's paintings.
  static plate(id: string): string[] {
    const kind = CompanyPortraits.near[id] ?? id;
    return CompanyPortraits.all.filter(p => p.class === kind && /^classes [ivx]+\.png$/.test(p.source))
      .map(p => p.medium);
  }
  // Its ways, each a small trait chosen at the making (or drawn): its name and what it does.
  static ways(c: CharacterClass): CallingWay[] {
    return (c.specializations ?? []).flatMap(t => {
      const trait = Canon.traits[t];
      if (!trait) { return []; }
      const rule = HandbookText.trait(t).join(' ').replace(new RegExp(`^${trait.name}: `), '');
      return [{ id: t, name: trait.name, line: (rule || trait.description || '').trim() }];
    });
  }
  // Its account: what it is in the world, then its place among folk, each under its head.
  static parts(c: CharacterClass): [string, string][] {
    const heads: [string, string | undefined][] = [['Who becomes one', c.becomes], ['How they are seen', c.regard],
      ['Where they gather', c.gather], ['What they are paid', c.paid]];
    return heads.filter((h): h is [string, string] => !!h[1]);
  }
  // As the encyclopedia sets it, a page deep (OR-2513): its figure by its name, what it is, the statbox (its six, then
  // its lines), its levels, what it is in play, its definition, its place among folk under their heads, its ways.
  static html(e: Entry, esc: (s: string) => string, see: string, anchor: string): string {
    const figure = e.figure ? FigureMark.svg(e.figure, { size: 'icon', root: '../', own: 'entry-figure' }) : '';
    const levels = (e.levels ?? []).map(l => `<tr><td>${l.level}</td><td>${l.experience}</td>${
      e.levels!.some(x => x.casts) ? `<td>${esc(l.casts ?? '')}</td>` : ''}<td>${esc(l.gains.join('; ') || '—')}</td></tr>`).join('');
    const casts = e.levels?.some(x => x.casts) ? `<th>${e.levels.some(x => /power/.test(x.casts ?? '')) ? 'Powers' : 'Slots'}</th>` : '';
    const text = (e.text ?? []).map(p => `<p class="text">${esc(p)}</p>`).join('');
    const parts = (e.parts ?? []).map(([h, p]) => `<p class="text part"><b class="run-in">${esc(h)}.</b> ${esc(p)}</p>`).join('');
    const ways = e.ways?.length ? `<div class="ways"><p class="label">Its ways</p>${e.ways.map(w => `<p><b>${esc(w.name)}.</b> ${
      esc(w.line)}</p>`).join('')}</div>` : '';
    return `<article class="item entry calling-page" id="${anchor}"><h3>${figure}${esc(e.title)}</h3>`
      + (e.kind ? `<p class="kind">${esc(e.kind)}</p>` : '') + (StatBlock.html(e, esc) ?? '')
      + `<div class="scroll"><table class="levels"><thead><tr><th>Level</th><th>Experience</th>${casts}<th>Brings</th></tr>`
      + `</thead><tbody>${levels}</tbody></table></div>`
      + (e.rules?.length ? `<div class="rules"><p class="label">In play</p>${e.rules.map(r => `<p>${esc(r)}</p>`).join('')}</div>` : '')
      + text + parts + ways + see + '</article>';
  }
  // Its page's own setting, beside the encyclopedia's (the figure's sizes are the design system's: FigureMark.css).
  static readonly css = `
.entries.pages { columns: 1; } .entries.pages .entry { max-width: 46em; }
.calling-page:target { background: none; }
.calling-page h3 { gap: 12px; font: 400 30px/1.15 var(--told); } .calling-page .entry-figure { color: var(--ink); }
.calling-page .text:first-of-type { font-size: 1.06em; }
.calling-page .levels { width: 100%; font-size: 14.5px; } .calling-page .levels td:first-child { width: 3.5em; }
.calling-page .ways { margin-top: 12px; padding-top: 8px; border-top: 1px dotted var(--rule); font-size: 16px; }
.calling-page .ways p { margin: 4px 0; }
${FigureMark.css}`;
}
