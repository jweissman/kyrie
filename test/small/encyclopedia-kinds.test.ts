import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { Encyclopedia } from '../../src/handbook/encyclopedia';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import type { Entry, Section } from '../../src/handbook/model';
import kinds from '../../data/rules/encyclopedia-kinds.json';
import met from '../../data/generation/scenes/wonders.json';

// The encyclopedia filed by kind (the owner's browse, 5 December): a census of what is misfiled, which only falls.
describe('the encyclopedia files each thing by its kind', () => {
  const handbooks = new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon);
  const book = new Encyclopedia(handbooks, []);
  const chapter = (id: string) => book.chapters.find(c => c.id === id)!;
  const all = (ss: Section[]): Section[] => ss.flatMap(s => [s, ...all(s.sections ?? [])]);
  const entries = (id: string): Entry[] => all(chapter(id).sections).flatMap(s => s.entries ?? []);
  it('holds as wonders only instruments, engines, phenomena and marked relics (OR-7782)', () => {
    const relics = new Set(kinds.relics.map(r => `item:${r}`));
    const misfiled = entries('wonders').filter(e => !e.id.startsWith('wonder:') && !relics.has(e.id));
    expect(misfiled.map(e => e.title)).toEqual([]);
    const filed = Object.values(kinds.wonders).flat();
    expect(Object.keys(met.wonders).filter(w => filed.filter(x => x === w).length !== 1)).toEqual([]);
    expect(entries('wonders').map(e => e.id.replace(/^\w+:/, '')).sort())
      .toEqual([...filed, ...kinds.relics].sort());
    // Every other thing of power is treasure, with the arms.
    expect(entries('arms').some(e => e.id === 'item:amulet_of_focus')).toBe(true);
  });
  it('lists base weapons alone, each variant under its base and no singular blade among them (OR-7783)', () => {
    const t = all(chapter('arms').sections).find(s => s.id === 'weapons')!.table!;
    const names = t.rows.map(r => r[0]!.toLowerCase());
    const variants = names.filter(n => names.some(b => b !== n && n.endsWith(` ${b}`)));
    const singular = t.ids!.filter(id => /item:(tirions_fury|sword_of_ages|staff_of_power|bolt_blade)$/.test(id));
    expect([...variants, ...singular]).toEqual([]);
    expect(t.rows.find(r => r[0] === 'longsword')!.at(-1)).toContain('fine longsword');
  });
  it('files the bestiary\'s peoples with the peoples, never the beasts (OR-7784)', () => {
    const peoples = Object.keys(kinds.peoples).map(p => `species:${p}`);
    expect(entries('creatures').filter(e => peoples.includes(e.id)).map(e => e.title)).toEqual([]);
    expect(entries('peoples').map(e => e.id)).toContain('species:locatah');
    // The intelligent kinds the bestiary had filed only as monsters, among the peoples in their own words (OR-9722).
    const xill = entries('peoples').find(e => e.id === 'species:xill')!;
    expect([xill.kind, xill.category]).toEqual(['an extraplanar people', 'ontology:life']);
    expect(xill.facts?.find(([k]) => k === 'Defenses')?.[1]).toBe('resists spells (21)');
    expect(entries('peoples').find(e => e.id === 'species:yuanti')?.kind).toBe('a people of serpent blood');
  });
  it('tells a creature\'s abilities in its body, its description kept, flee and defend unsaid (OR-7785)', () => {
    const creatures = [...entries('creatures'), ...entries('peoples')].filter(e => e.id.startsWith('species:'));
    expect(creatures.filter(e => e.refs?.some(r => r.startsWith('ability:'))).map(e => e.title)).toEqual([]);
    expect(creatures.filter(e => e.rules?.some(r => /^(Flee|Defend)\b/.test(r))).map(e => e.title)).toEqual([]);
    const mind = creatures.find(e => e.id === 'species:mind_destroyer')!;
    expect([...mind.seen ?? [], ...mind.text ?? []].join(' ')).toContain('octopus');
    // Its spells one line, each a link to its entry in Magic and never told again (OR-9724).
    expect(mind.rules?.[0]).toMatch(/^Spells a day: .*\[\[Mind Melt\|ability:psionic_blast\]\]/);
    expect(mind.rules?.some(r => r.startsWith('Mind Melt:'))).toBe(false);
  });
  // On the books' parchment since the owner's ask of 13 December (OR-8507): light, the dark glass gone from it.
  it('sets its chapters\' tabs on one line at every width, on the books\' parchment (OR-7786, OR-8507)', () => {
    const page = new EncyclopediaHtml(book).landing();
    const css = /<style>([^]*?)<\/style>/.exec(page)![1]!;
    // The one-line rule stands outside every media query, after the folio's wrapping one.
    const top = css.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/g, '');
    expect(top.lastIndexOf('.head .sheets { flex: 1; flex-wrap: nowrap; overflow-x: auto'))
      .toBeGreaterThan(top.lastIndexOf('.head .sheets { display: flex; flex: 1 1 0; flex-wrap: wrap'));
    expect(top).toContain('color-scheme: light');
    expect(top).not.toContain('color-scheme: dark');
  });
});
