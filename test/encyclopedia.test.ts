import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../src/canon/canon-vocabulary';
import { CatalogContext } from '../src/item-catalog';
import { Handbooks } from '../src/handbook/handbooks';
import { Encyclopedia, type Land } from '../src/handbook/encyclopedia';
import { EncyclopediaHtml } from '../src/handbook/encyclopedia-html';
import { HandbookPublisher } from '../src/handbook/publish';
import { BookBattle } from '../src/handbook/book-battle';
import { HandbookHtml } from '../src/handbook/render-html';
import { TrialBook } from '../src/ui/trial-book';
import { SceneTexts } from '../src/cli/scene-texts';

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
    HandbookPublisher.tongues());
  const html = new EncyclopediaHtml(book);
  it('tries a creature, a legal war band and four thieves from the book without a campaign', () => {
    const site = new EncyclopediaHtml(book, true);
    for (const [chapter, id] of [['creatures', 'species:owlbear'], ['peoples', 'ancestry:elf'], ['callings', 'class:thief']]) {
      const page = site.chapter(book.chapters.find(c => c.id === chapter)!), { level } = BookBattle.match(id!);
      expect([TrialBook.address(id!, level), TrialBook.address(id!, level, true)]
        .filter(to => !page.includes(`href="../${HandbookHtml.esc(to)}"`))).toEqual([]);
    }
    expect(html.chapter(book.chapters.find(c => c.id === 'creatures')!)).not.toContain('?trial=');
    const callings = site.chapter(book.chapters.find(c => c.id === 'callings')!), dancer = 'trait:sword_dancer';
    expect(callings).toContain('A sword-dancer of level 5 faces the bear: <a href="../'
      + `${HandbookHtml.esc(TrialBook.address(dancer, 5, true))}">fight it yourself</a>.`);
    expect(callings).not.toContain(HandbookHtml.esc(TrialBook.address(dancer, 5)) + '"');
    expect(callings).toContain('Effect</span> The dance begins as a fight does, and lasts until it ends.</p>');
    expect(BookBattle.supports('item:dagger')).toBeFalse();
    const trial = BookBattle.run('species:owlbear');
    expect(trial.reference).toContain('CR 4');
    expect(trial.level).toBe(4);
    expect(BookBattle.variants('species:owlbear').map(v => v.id)).toContain('species:owlbear/fell');
    const fell = BookBattle.run('species:owlbear/fell');
    expect(fell.reference).toContain('CR 4');
    expect(fell.roster.find(f => f.team === 'goblins')?.max).toBe(52);
    expect(fell.comparison.find(f => f.name === 'Armour')?.verdict).toBe('exact');
    expect(trial.comparison.find(f => f.name === 'Armour')?.verdict).toBe('differs');
    expect(fell.roster.filter(f => f.team === 'fighters').map(f => f.max))
      .toEqual(trial.roster.filter(f => f.team === 'fighters').map(f => f.max));
    expect(trial.lines.length).toBeGreaterThan(0);
    expect(BookBattle.run('species:owlbear')).toEqual(trial);
    expect(BookBattle.match('ancestry:elf').opponents.map(f => [f.raceId, f.classId]))
      .toEqual([['elf', 'warrior'], ['elf', 'mage'], ['elf', 'thief']]);
    const thieves = BookBattle.open('class:thief');
    try {
      const band = thieves.state.combatants.filter(f => f.team === 'goblins');
      expect(band.map(f => f.name).sort()).toEqual(['Assassin', 'Ninja', 'Pirate', 'Rogue']);
      expect(band.every(f => f.classId === 'thief')).toBeTrue();
      expect(new Set(band.map(f => f.equipment.weapon.id)).size).toBe(4);
    } finally { thieves.close(); }
  });
  it('has its chapters, each with entries', () => {
    // The four it opens on first (OR-2514), then the rest.
    expect(book.chapters.map(c => c.id)).toEqual(['wonders', 'peoples', 'callings', 'perks', 'lives', 'magic', 'arms',
      'creatures', 'plants', 'conditions', 'history', 'gods', 'tongues', 'planes', 'lands']);
    for (const c of book.chapters) { expect(html.chapter(c)).toContain('class="item'); }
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
  it('sets spells, creatures, ancestries and callings as reference pages', () => {
    const creatures = html.chapter(book.chapters.find(c => c.id === 'creatures')!);
    // Every kind of entry in the one anatomy (EncyclopediaEntry; test/small/book-anatomy holds its order), its figures
    // in the one stat block, each term with its value run on.
    expect(creatures).toContain('<article class="item entry" id="species-unicorn">');
    expect(creatures).not.toMatch(/creature-entry|creature-facts/);
    // A creature's spells linked to their entries in Magic, never told again (OR-9724).
    expect(creatures).toContain('<b class="rule-name">Spells a day.</b>');
    // (A spell's name in italics where it is spoken of: its link marked a spell's.)
    expect(creatures).toContain('<a class="wikilink spell" href="ability-charm.html">Charm Person</a>');
    expect(creatures).toContain('2d6 + 2 × level radiant damage');
    expect(creatures).not.toContain('<b class="rule-name">2d6');
    const unicorn = /<article class="item entry" id="species-unicorn">[^]*?<\/article>/.exec(creatures)![0];
    expect(unicorn).toContain('<div class="statblock">');
    expect(unicorn).toContain('<dt>Natural armour</dt> <dd>+4</dd>');
    expect(creatures).toContain('<dt>Wears</dt> <dd>');
    expect(creatures).toContain('<p class="label">Special abilities</p>');

    const magic = html.chapter(book.chapters.find(c => c.id === 'magic')!);
    expect(magic).not.toContain('spell-entry');
    // One rule alone has its head run in before it.
    expect(magic).toContain('<span class="label">Effect</span>');
    const charm = /<article class="item entry" id="ability-charm">[^]*?<\/article>/.exec(magic)![0];
    expect(charm).toContain('<dt>Saving throw</dt> <dd>Charm (DC');
    expect(charm).toContain('<dt>Duration</dt> <dd>600 turns at the first casting level, 6000 turns at the tenth</dd>');
    expect(charm.indexOf('class="seen"')).toBeLessThan(charm.indexOf('class="statblock"'));
    expect(charm.indexOf('class="statblock"')).toBeLessThan(charm.indexOf('class="rules'));

    const peoples = html.chapter(book.chapters.find(c => c.id === 'peoples')!);
    expect(peoples).not.toContain('ancestry-entry');
    expect(peoples).toContain('<div class="statblock">');
    const lizardfolk = /<article class="item entry" id="ancestry-lizardfolk">[^]*?<\/article>/.exec(peoples)![0];
    expect(lizardfolk).toContain('<dt>Natural armour</dt> <dd>+2</dd>');
    expect(lizardfolk).toContain('<dt>Natural weapons</dt> <dd>Bite (1d4); Claws (1d4)</dd>');
    expect(lizardfolk).toContain('<dt>Languages</dt> <dd>Draconic, Common</dd>');

    const callings = html.chapter(book.chapters.find(c => c.id === 'callings')!);
    expect(callings).toContain('<table class="feats">');
    expect(callings).toContain('<th>What it gives</th>');
  });
  it('says nothing of how it was made', () => {
    const pages = [html.landing(), ...book.chapters.map(c => html.chapter(c))].join('\n');
    expect(pages).not.toMatch(/Orsino|>Faithful<|>Adapted<|Not playable|bonusSpellDC|Dungeon Master/);
  });
  it('tells of the tongues the land\'s names are in, with who speaks each and some of its words', () => {
    const page = html.chapter(book.chapters.find(c => c.id === 'tongues')!);
    expect(page).toContain('Khuzdul');
    expect(page).toMatch(/<dt>stone<\/dt> <dd>[^<]+<\/dd>/);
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
  // left to each country's own sight (doc/adventures/theemptyseat/review.md (archived: docs-prune-2026-12-28): no
  // repeated succession footer).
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
  // Its scene scripts read as the Kyr they lower to (OR-5632), its .kyr as written; as far as what they declare, which
  // the cast is (a full lowering had held this case at 22 s of its 30 and timed out on a loaded shard, 13 December).
  return SceneTexts.files((bundle.source ?? []).map(source => join(dirname(bundlePath), source)), '.', true)
    .flatMap(text => [...text.matchAll(/\bPerson\s+[\w-]+\s+"([^"]+)"/g)].map(match => match[1]!))
    .filter(name => name[0] === name[0]?.toUpperCase());
}
