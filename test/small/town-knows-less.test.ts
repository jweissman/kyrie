import { Tiny } from '../support/tiny';
import { ChoiceList } from '../../src/presentation/choice-list';
import { describe, expect, it } from 'bun:test';
import { WorldAssembler } from '../../src/world/world-assembler';
import { RegionWriter } from '../../src/world/region-writer';
import { NewsFold } from '../../src/ui/news-fold';
import type { Act } from '../../src/presentation/screen-types';
import { CanonVocabulary } from '../../src/canon/canon-vocabulary';

// The first town knows less (the owner's playtest, 25 November: "First town still feels incredibly busy and like the
// character knows too much"; knowledge belongs to characters). The reference game's settlement keeps no roster of the
// road's strangers and posts no other country's errand, and hearsay is asked for as news, never by a matter the
// company has not heard of. The country's text only, no world.
const written = (seed: string) => {
  const region = WorldAssembler.region(seed, [0, 0]), t = region.settlements[0]!.id;
  return { t, text: RegionWriter.source(region, { size: 1, contacts: [] }, {}, CanonVocabulary.context()) };
};
describe('the first town', () => {
  it('has no traveller of the roads at its inn, nor a notice of another country\'s errand', () => {
    const { t, text } = written('s0');
    // The road's travellers camp by the road at its end here (they had stood at the inn, two strangers beside its two).
    expect(text).not.toMatch(new RegExp(`Person \\w+_way_t [^\\n]* at ${t}_taproom `));
    expect(text).not.toMatch(new RegExp(`Assert at\\(\\w+_way_t, ${t}_taproom\\)`));
    expect(text).toMatch(/Person \w+_way_t /);
    // No country's notice is nailed up in it ("Read the Watch's notice from Ombra", led at its inn).
    expect(text).not.toMatch(new RegExp(`Source \\w+_notice_${t} `));
  });
  it('names the land of a notice by the place the teller teaches', async () => {
    const t = await Tiny.start(`
      Place region "The Downs" is region.
      Place town "Ford" is settlement within region.
      Place inn "the inn" is room within town.
      Place west "the pass" is room within town.
      Place east "the bridge" is room within town.
      Company party "You" of 1 at inn.
      Person nell "Nell" at inn { Role "an innkeeper". Peaceable. Pronouns she. }
      Entity ice: fact "The pass is frozen.".
      Entity lost: fact "A cart is missing.".
      Entity flood: fact "The river is up.".
      Initially Assert leadsTo(ice, west). Initially Assert leadsTo(flood, east).
      Initially Assert leadsTo(lost, east).
      Action read_bill(actor: group) "Read the bill" { Requires not knows(actor, lost). Time 1.
        On success { Assert knows(actor, lost). } Result "A cart is missing.". }
      Topic snow with nell "Ask about the pass" when not knows(actor, ice) {
        Says "Snow all week.". On discuss { Assert knows(actor, ice). }
      }
      Topic water with nell "Ask about the bridge" when not knows(actor, flood) {
        Says "Under water.". On discuss { Assert knows(actor, flood). }
      }
      Goal false.`, { horizon: [], chart: { width: 3, height: 1, cover: '...', rivers: [], roads: {}, parts: {},
      places: { inn: 0, west: 1, east: 2 }, signs: { west: 'stone', east: 'gate' } } });
    const news = () => t.journey.choices().find(c => c.command === 't__snow' || c.command === 't__water');
    expect(news()?.label).toBe(NewsFold.beyond);
    await t.perform(t.journey.choices().find(c => c.label === 'Read the bill')!.command);
    expect(news()?.label).toBe('Ask about the bridge');
    await t.perform(news()!.command);
    expect(t.world.related('knows', 'party').map(r => r.args[1])).toContain('t__flood');
  });
  it('keeps the exact commands behind news folded twice, including renamed questions', () => {
    const stories = ['first', 'second', 'third'].map(command => ({ key: command, label: command, command, does: 'ask' }));
    const lands = ['east', 'west'].map(id => ({ key: id, label: id, command: id + '_renamed' }));
    const own = { key: 'own', command: 'west_beyond_told_here', label: 'Ask after her son', does: 'visit' };
    const targets = new Map<string, Act[]>([['nell', [...stories, ...lands, own]]]);
    NewsFold.of(targets, new Map([['nell', 'Nell']]), { lands: new Map(lands.map(a => [a.command, false])) });
    const rows = targets.get('nell')!;
    expect(rows.length).toBe(2);
    expect(rows).toContain(own);
    const question = ChoiceList.choice(rows.find(a => a.folds)!, 'nell', 'company');
    expect(question.folds).toEqual([...stories, ...lands].map(a => a.command));
  });
  it('asks a teller of hearsay for news, never about a thing the company has not heard of', () => {
    const ask = (n: number, about: string): Act => ({ key: `${n}`, label: `Ask Samwise about ${about}`, does: 'ask',
      command: `question-${n}`, binds: { topic: 't__silk' } } as Act);
    const own: Act = { key: 'x', label: 'Ask Samwise about the old towers', does: 'ask',
      command: 'ask(s1_priest,word3__towers)', binds: { topic: 'word3__towers' } } as Act;
    // One word of hearsay beside her own question (three or more fold whole, as before).
    const targets = new Map([['s1_priest', [ask(3, 'the silk from the sink at a cave in the hillside west of Oakhythe'),
      own]]]);
    NewsFold.of(targets, new Map([['s1_priest', 'Samwise, the priestess of Lugh']]), { hearsay: topic => topic === 't__silk' });
    expect(targets.get('s1_priest')!.map(a => a.label).sort()).toEqual(['Ask Samwise about the old towers',
      'Ask Samwise for news']);
  });
  it('and by the matter itself once the company has been told of the place it is of (OR-14031)', async () => {
    const t = await Tiny.start(`
      Place town "Ford" is settlement.
      Place inn "the inn" is room within town.
      Place mill "the mill" is room within town.
      Company party "You" of 1 at inn.
      Person nell "Nell" at inn { Role "an innkeeper". Peaceable. Pronouns she. }
      Entity named: fact "The mill is called Dunnock's.". Entity lamp_seen: fact "There is a light in the mill at night.".
      Entity cart_lost: fact "A cart is missing.".
      Initially Assert leadsTo(named, mill). Initially Assert leadsTo(lamp_seen, mill).
      Entity of_lamp: source "the light in the mill". Entity of_cart: source "the missing cart".
      ${[['lamp_seen', 'of_lamp'], ['cart_lost', 'of_cart']].map(([fact, topic]) => `Initially Assert established(${fact}).
      Initially Assert knows(nell, ${fact}). Initially Assert testimony(nell, ${topic}). Initially Assert hearsay(${topic}).
      Initially Assert reveals(${topic}, ${fact}). Initially Assert at(${topic}, inn). Initially Assert noticeable(${topic}).`).join('\n')}
      Action read_post(actor: group) "Read the finger-post" { Requires not knows(actor, named). Time 1.
        On success { Assert knows(actor, named). } Result "'DUNNOCK'S MILL.'". }
      Goal false.`, { horizon: [] });
    const asks = () => t.journey.choices().map(c => c.label).filter(l => /light|cart|news/.test(l));
    expect(asks()).toEqual(['Ask Nell for news']);
    await t.play('Read the finger-post');
    expect(asks()).toEqual(['Ask about the light in the mill', 'Ask Nell for news']);
  });
});
