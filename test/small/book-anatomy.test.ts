import { describe, expect, it } from 'bun:test';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';
import { CatalogContext } from '../../src/item-catalog';
import { Handbooks } from '../../src/handbook/handbooks';
import { HandbookPublisher } from '../../src/handbook/publish';
import { EncyclopediaHtml } from '../../src/handbook/encyclopedia-html';
import { EncyclopediaEntry } from '../../src/handbook/encyclopedia-entry';

// One anatomy for every entry of the books (the owner, 25 December: "no common structure to an entry (sometimes the
// stat box is above the text, sometimes below …) maybe true 'descriptive' text belongs in italics, ie something you'd
// actually hear at a tabletop, whereas sociology and mechanics are always plain, unless reference a spell eg
// _dimension door_"): its kind, what is seen of it, its plate, its figures, its account, what it does and where to
// read on, in that order whatever it is an entry of; italics for what is seen and a spell's name alone.
describe('the books set every entry by one anatomy', () => {
  const book = HandbookPublisher.book(new Handbooks(process.cwd(), CanonVocabulary.context(), CatalogContext.canon));
  const html = new EncyclopediaHtml(book);
  const pages = book.chapters.map(chapter => html.chapter(chapter));
  const article = /<article class="item entry[^"]*" id="([^"]+)">[^]*?<\/article>/g;
  const articles = pages.flatMap(page => [...page.matchAll(article)].map(m => [m[1]!, m[0]] as const));
  // Where each part of an entry is first and last set, by its class.
  const spans = (set: string) => EncyclopediaEntry.order.flatMap(part => {
    const at = [...set.matchAll(new RegExp(`class="(?:[^"]* )?${part}(?: [^"]*)?"`, 'g'))].map(m => m.index);
    return at.length ? [[part, at[0]!, at.at(-1)!] as const] : [];
  });

  it('sets the parts of every entry in the one order, none out of its place', () => {
    expect(articles.length).toBeGreaterThan(1500);
    const astray = articles.filter(([, one]) => {
      const set = spans(one);
      return set.some(([, first], i) => i > 0 && first < set[i - 1]![2]);
    }).map(([id]) => id);
    expect(astray).toEqual([]);
  });
  it('sets every entry\'s figures in the one stat block, never a list or a table of its own', () => {
    const blocks = articles.filter(([, set]) => /<dl/.test(set));
    expect(blocks.length).toBeGreaterThan(800);
    expect(blocks.filter(([, set]) => [...set.matchAll(/<dl[^>]*>/g)]
      .some(m => m[0] !== '<dl class="lines">') || !set.includes('<div class="statblock">')).map(([id]) => id))
      .toEqual([]);
    expect(pages.join('')).not.toMatch(/creature-facts|spell-facts|creature-entry|spell-entry|ancestry-entry/);
  });
  it('keeps italics for what is seen at the table and for a spell\'s name where it is spoken of', () => {
    const rules = [...EncyclopediaHtml.css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map(m => [m[1]!.trim(), m[2]!] as const);
    expect(rules.filter(([sel, body]) => /\bitalic\b/.test(body) && !sel.startsWith('@font-face')).map(([sel]) => sel))
      .toEqual(['p a.wikilink.spell', '.entry .seen']);
    const fireball = articles.find(([id]) => id === 'ability-fireball')![1];
    expect(fireball).toMatch(/<p class="seen">A bead of fire/);
    // A creature's spells are named in italics where its abilities are told; a condition's name never is.
    const mummy = articles.find(([id]) => id === 'species-mummy')![1];
    expect(mummy).toMatch(/<a class="wikilink spell" href="magic\.html\?entry=ability-[a-z_-]+">/);
    expect(mummy).toMatch(/<a class="wikilink" href="conditions\.html\?entry=[a-z_-]+">frightened<\/a>/);
  });
  it('heads what an entry does by what it is: abilities, a use, properties, an effect', () => {
    expect(['species:x', 'ability:x', 'trait:x'].map(id => EncyclopediaEntry.rulesNamed(id)))
      .toEqual(['Special abilities', 'Effect', 'Effect']);
    expect(EncyclopediaEntry.rulesNamed('item:x', ['Used: mends 2d4.'])).toBe('Use');
    expect(EncyclopediaEntry.rulesNamed('item:x', ['3 harder to hit.'])).toBe('Properties');
    // One rule alone has its head run in before it.
    const ring = articles.find(([id]) => id === 'item-ring-of-minor-protection')![1];
    expect(ring).toMatch(/<div class="rules one"><p><span class="label">Properties<\/span> 1 harder to hit/);
    // Under "Use", a thing used does not say "Used:" again.
    expect(articles.filter(([, set]) => /<span class="label">Use<\/span> (?:<[^>]+>)*Used: /.test(set))
      .map(([id]) => id)).toEqual([]);
  });
});
