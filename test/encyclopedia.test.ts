import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';
import { Handbooks } from '../src/handbook/handbooks';
import { EncyclopediaOrigins } from '../src/handbook/encyclopedia-origins';
import { Encyclopedia, type Land } from '../src/handbook/encyclopedia';
import { EncyclopediaHtml } from '../src/handbook/encyclopedia-html';
import { HandbookPublisher } from '../src/handbook/publish';

// The Encyclopedia of Imbar (Mission 19, Priority Eight): the reader's book, made from the entries the authors'
// handbooks are, so that what it says a spell does is what the game does; only what the game plays, nothing of how
// it was made (statuses, Orsino, the handbooks), and of the adventures' lands only what is said of them.
describe('the Encyclopedia of Imbar', () => {
  const vocabulary = CanonVocabulary.context();
  const handbooks = new Handbooks(process.cwd(), vocabulary, CatalogContext.canon);
  const countries = (Handbooks.read(process.cwd(), 'data/adventures/countries.json') as { countries: AdventureCountry[] })
    .countries;
  const lands = countries.filter(c => c.heard);
  const book = new Encyclopedia(handbooks, lands, Encyclopedia.canon(process.cwd(), vocabulary),
    { tongues: HandbookPublisher.tongues(), origins: EncyclopediaOrigins.read(process.cwd(), vocabulary) });
  const html = new EncyclopediaHtml(book);
  it('has its chapters, each with entries', () => {
    // In the library's nine groups, by the owner's emblems (EncyclopediaGroups): the peoples and the world's ages with
    // the planes, the conditions with magic, the arms and gear with the lives.
    expect(book.chapters.map(c => c.id)).toEqual(['planes', 'peoples', 'lands', 'history', 'tongues', 'wonders', 'gods',
      'magic', 'conditions', 'perks', 'callings', 'lives', 'arms', 'creatures', 'plants']);
    for (const c of book.chapters) { expect(html.chapter(c)).toContain('class="item'); }
  });
  // The bestiary's nine orders, by the owner's emblems (BestiaryOrders): every creature in one; the species who can
  // take up a calling (the yuan-ti, the satyrs, the dryads) with the peoples, under the planes; no order of giants.
  it('orders its creatures in the bestiary\'s nine orders, its peoples among the peoples', () => {
    const species = book.chapters.find(c => c.id === 'creatures')!.sections.find(s => s.id === 'species')!;
    expect(species.sections!.map(s => s.id)).toEqual(['aberration', 'beast', 'celestial', 'construct', 'demon',
      'dragon', 'elemental', 'fey', 'spirit'].map(o => `species-${o}`));
    expect(species.sections!.every(s => s.emblem?.startsWith('paintings/bestiary/'))).toBe(true);
    const peoples = book.chapters.find(c => c.id === 'peoples')!.sections.flatMap(s => s.entries ?? []).map(e => e.id);
    expect(['species:yuanti', 'species:satyr', 'species:dryad'].filter(id => !peoples.includes(id))).toEqual([]);
    const where = book.where();
    expect([where.get('species:titan')?.chapter, where.get('species:yuanti')?.chapter]).toEqual(['creatures', 'peoples']);
  });
  // Every name an entry says of another is a link to it (the owner, 29 November: "related abilities are shown but not
  // linked"), an act's name in italic: a calling's arts in its levels, a creature's abilities and traits in its rules.
  it('links the names an entry says of others, an act\'s in italic', () => {
    const callings = html.chapter(book.chapters.find(c => c.id === 'callings')!);
    const warrior = /id="class-warrior"[^]*?<\/article>/.exec(callings)![0];
    expect(warrior).toContain('<a class="named act" href="magic.html#ability-guard"><i>Guard</i></a>');
    const creatures = html.chapter(book.chapters.find(c => c.id === 'creatures')!);
    expect((creatures.match(/<a class="named/g) ?? []).length).toBeGreaterThan(50);
  });
  // Its history and its gods, from the data every country draws its past and its faith from (Mission 19's progress:
  // the Encyclopedia had lacked history and institutions).
  it('tells of the old makers, those after them, and the gods', () => {
    const where = book.where();
    expect(where.get('makers:water')?.title).toBe('The Water-Wardens');
    expect([...where.keys()].filter(id => id.startsWith('successors:')).length).toBeGreaterThanOrEqual(3);
    expect([...where.keys()].filter(id => id.startsWith('deity:')).length).toBeGreaterThan(20);
  });
  it('holds only what the game plays, said as the game plays it', () => {
    const where = book.where(), placed = new Map(handbooks.placed().map(p => [p.id, p]));
    const unplayed = [...where.keys()].filter(id => placed.has(id) && !Encyclopedia.played.has(placed.get(id)!.status));
    expect(unplayed).toEqual([]);
    expect(where.has('ability:fireball') || [...where.values()].some(w => /fireball/i.test(w.title))).toBe(true);
  });
  it('says nothing of how it was made', () => {
    const pages = [html.landing(), ...book.chapters.map(c => html.chapter(c))].join('\n');
    expect(pages).not.toMatch(/Orsino|>Faithful<|>Adapted<|Not playable|bonusSpellDC|Dungeon Master/);
  });
  it('tells of the tongues the land\'s names are in, with who speaks each and some of its words', () => {
    const page = html.chapter(book.chapters.find(c => c.id === 'tongues')!);
    expect(page).toContain('Khuzdul');
    expect(page).toMatch(/<dt>stone<\/dt><dd>[^<]+<\/dd>/);
  });
  it('tells of the planes as their thresholds are seen, read from the canon by the Kyr parser', () => {
    const page = html.chapter(book.chapters.find(c => c.id === 'planes')!);
    expect(page).toContain('Heat and light on every side');
    expect(page).toMatch(/an outer plane/);
  });
  it('tells of the adventures\' lands only as they are spoken of', () => {
    const page = html.chapter(book.chapters.find(c => c.id === 'lands')!);
    expect(page).toContain('Merrowdale');
    expect(page).toContain(lands.find(l => l.name === 'Merrowdale')!.heard.replace(/'/g, '&#39;').slice(0, 30));
  });
  // In what is told of it near and once heard; not in what is said a country further off, which the saga's last pass
  // left to each country's own sight (doc/adventures/theemptyseat/review.md: no repeated succession footer).
  it('carries the succession crisis and a local cast member through every adventure', () => {
    const adventures = countries.filter(country => country.province);
    expect(adventures.length).toBeGreaterThan(0);
    for (const adventure of adventures) {
      expect(adventure.rumour).toMatch(/succession/i);
      expect(adventure.heard).toMatch(/succession/i);
      expect(adventure.rumour).toContain('Ash');
      expect(adventure.heard).toContain('Ash');
      expect(adventureCastNames(adventure).some(name => adventure.rumour?.includes(name))).toBe(true);
    }
  });
});

interface AdventureCountry extends Land {
  bundle?: string;
  far?: string;
  province?: boolean;
  rumour?: string;
}

function adventureCastNames(adventure: AdventureCountry): string[] {
  if (!adventure.bundle) { return []; }
  const bundlePath = join('data/adventures', adventure.bundle);
  const bundle = JSON.parse(readFileSync(bundlePath, 'utf8')) as { source?: string[] };
  return (bundle.source ?? [])
    .filter(source => source.endsWith('.kyr'))
    .flatMap(source => [...readFileSync(join(dirname(bundlePath), source), 'utf8')
      .matchAll(/\bPerson\s+[\w-]+\s+"([^"]+)"/g)].map(match => match[1]!))
    .filter(name => name[0] === name[0]?.toUpperCase());
}
