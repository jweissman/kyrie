import { describe, expect, it } from 'bun:test';
import { MenuTree } from '../../src/frame/menu-tree';
import { QuestionAsked } from '../../src/frame/question-asked';
import { AdventureGrounds } from '../support/adventure-grounds';
import { Played } from '../support/played';
import { Tiny } from '../support/tiny';

// Home from somewhere that might have kept the company (OR-12377, OR-12378; data/rules/bonds.kyr's outing). A blind
// player went out twice and came home twice: from the Mint of the Dead, the keeper "inclines her head, and says
// nothing", and the priest who had called "Come back and tell me how it goes!" could not be told.
const asks = ['the bell', 'the weather', 'the old road', 'the lamp', 'the green'].map((of, n) =>
  `Topic on${n} with elara "Ask Elara about ${of}" when company(actor) once { Says "'Who knows?' says Elara.". }`);
const town = (foe = '') => `
  Place ley "Ley" is settlement. Place inn "the inn" is room within ley.
  Place green "the green" is room within ley outdoors.
  Place mint "the mint of the dead" is site. Place gallery "the gallery" is room within mint.
  Place hollow "the wolf's hollow" is site outdoors.
  Passage inn_door "the inn door" is door between inn and green.
  Passage mint_way "the pay road" is path between green and gallery taking 30 minutes.
  Passage wood_way "the wood path" is path between green and hollow taking 30 minutes.
  Initially Assert peril(mint).
  Person elara "Elara" at inn { Role "a keeper". Peaceable. Pronouns she. }
  Person hadrian "Hadrian" at green { Role "a priest". Peaceable. Pronouns he. Manner cheerful. }
  Person wat "Wat" at green { Role "a drover". Peaceable. Pronouns he. Manner cheerful. }
  Initially Assert hearsTalk(elara, ley, inn_talk). Initially Assert hearsTalk(hadrian, ley, shrine_talk).
  Relation sent(group, group).
  Topic seek with hadrian "Ask Hadrian what is wanted" when not sent(actor, hadrian) once {
    Says "'Go and look at the mint.'". On discuss { Assert sent(actor, hadrian). } }
  Topic stray with wat "Ask Wat what is wanted" when not sent(actor, wat) once {
    Says "'A cow is out.'". On discuss { Assert sent(actor, wat). } }
  Objective look when sent(party, hadrian) toward gallery "Look at the mint of the dead.".
  Objective cow when sent(party, wat) toward hollow "Find Wat's cow.".
  ${asks.join('\n  ')}
  ${foe}
  Company party "You" of 1 at green.
  Goal false.`;
const rats = `Person rats "the mint rats" at gallery { Role "rats". Species rat. Numbers 1. Level 1.
    Lair gallery. }`;
const wolves = `Person wolves "the wolves" at hollow { Role "wolves". Species wolf. Numbers 2. Level 1. Lair hollow. }`;
class Home {
  static start(foe?: string): Promise<Tiny> {
    return Tiny.start(town(foe), { horizon: ['bonds', 'conflict'], seed: 'home',
      party: [{ name: 'Hild', raceId: 'human', classId: 'warrior', level: 8 } as never] });
  }
  static async beaten(t: Tiny): Promise<void> {
    for (let n = 0; n < 12 && t.journey.offers('Attack'); n++) { await t.play('Attack'); }
  }
  // The first of what can be said to them.
  static async first(t: Tiny, who: string): Promise<string | undefined> {
    await t.play(`Talk to ${who}`);
    return QuestionAsked.settle(t.session, MenuTree.framed({ screen: t.screen, leaf: t.leaf })).talk?.rows[0]?.label;
  }
  static leaving(t: Tiny, who: string): Promise<string> { return this.said(t, `take_leave(t__${who})`); }
  static async said(t: Tiny, act: string): Promise<string> {
    return ((await Played.leg(t.session, act)).voiced ?? []).map(v => v.text).join(' ');
  }
}

describe('home from a journey', () => {
  it('is asked of by whoever keeps the inn, once, and told once to each who keeps a house', async () => {
    const t = await Home.start();
    await t.play('To the inn');
    expect([t.journey.latest.includes('by your boots'), await Home.first(t, 'Elara')])
      .toEqual([false, 'Ask about the bell']);
    await t.play('To the green', 'To the gallery', 'To the green', 'To the inn');
    expect(t.journey.latest).toContain("'You have been to the mint of the dead, by your boots,' says Elara. 'Well?'");
    // She waits for the answer: "'Well?' says Elara", and turned to she had inclined her head and said nothing.
    expect(await Home.said(t, 'talk_to(t__elara)')).toMatch(/^Elara (waits to hear it|pulls out a stool for you, and waits)\.$/);
    await Home.leaving(t, 'elara');
    expect(await Home.first(t, 'Elara')).toBe('Tell Elara of the mint of the dead');
    await t.play('Tell Elara of the mint of the dead');
    expect(t.journey.latest).toContain('the mint of the dead');
    expect(t.journey.offers('Tell Elara')).toBe(false);
    await t.play('To the green', 'To the inn');
    expect(t.journey.latest).not.toContain('by your boots');
    await t.play('To the green');
    expect(await Home.first(t, 'Hadrian')).toBe('Tell Hadrian of the mint of the dead');
    expect(await Home.first(t, 'Wat')).toBe('Ask what is wanted');
  });
  it('says nothing of a place that is not written as one to come back from', async () => {
    const t = await Home.start();
    await t.play('To the wolf', 'To the green', 'To the inn');
    expect([t.journey.latest.includes('by your boots'), await Home.first(t, 'Elara')])
      .toEqual([false, 'Ask about the bell']);
  });
  it('is told again once a foe is put down there', async () => {
    const t = await Home.start(rats);
    await t.play('To the gallery', 'To the green', 'To the inn', 'Talk to Elara', 'Tell Elara of the mint of the dead');
    expect(t.journey.latest).toContain('Out of the mint of the dead, and on your own feet');
    await t.play('To the green', 'To the gallery');
    await Home.beaten(t);
    await t.play('To the green', 'To the inn', 'Talk to Elara', 'Tell Elara of the mint of the dead');
    expect(t.journey.latest).toContain('goes quiet to hear of the mint of the dead');
    expect(t.journey.offers('Tell Elara')).toBe(false);
  });
  // OR-12379: a foe put down on the road, once the last journey has been told; and one its story keeps quiet, never.
  it('is asked of a band of the road put down on the way, once, when the place has been told', async () => {
    const t = await Home.start(`${wolves} Initially Assert peril(wolves).`);
    await t.play('To the gallery', 'To the green', 'To the wolf');
    await Home.beaten(t);
    await t.play('To the green', 'To the inn');
    expect([t.journey.latest.includes('the mint of the dead, by your boots'), t.journey.latest.includes('let you by')]).toEqual([true, false]);
    await t.play('Talk to Elara', 'Tell Elara of the mint of the dead');
    expect(t.journey.latest).toContain("'So the wolves let you by,' says Elara. 'Well?'");
    await t.play('Tell Elara of the wolves');
    expect(t.journey.latest).toContain('goes quiet to hear of the wolves');
    await t.play('Take your leave', 'To the green', 'To the inn');
    expect([t.journey.latest.includes('let you by'), t.journey.offers('Tell Elara')]).toEqual([false, false]);
  });
  it('names no foe put down that is not written as one to be told of', async () => {
    const t = await Home.start(wolves);
    await t.play('To the wolf');
    await Home.beaten(t);
    await t.play('To the green', 'To the inn', 'Talk to Elara');
    expect([t.journey.latest.includes('let you by'), t.journey.offers('Tell Elara')]).toEqual([false, false]);
  });
  // An adventure's own ground where a foe lives is such a place, or is named here with why it is not.
  it('asks after an adventure\'s own ground where a foe lives', () => {
    const apart: Record<string, string> = { 'patient-star/tamaun': 'a city', 'what-tessary-owes/lowtide': 'a quarter',
      'wrayford/bridge': 'a street of houses', 'the-grand-tour/berth': 'a quay', 'house-that-grows/offstage': 'nowhere',
      'parliament-of-books/vask_site': 'in a book', 'thrume/palace': 'in a dream', 'thrume/body': 'in a giant' };
    const found = AdventureGrounds.all();
    expect(found.length).toBeGreaterThan(15);
    expect(found.filter(g => !g.peril && !apart[g.id]).map(g => g.id)).toEqual([]);
  });
  it('is asked for at parting only by one who can be told', async () => {
    const t = await Home.start();
    await t.play('Talk to Hadrian', 'Ask Hadrian what is wanted');
    const priest = await Home.leaving(t, 'hadrian');
    await t.play('Talk to Wat', 'Ask Wat what is wanted');
    expect([priest, await Home.leaving(t, 'wat')].map(l => /how it goes|Tell me after/.test(l))).toEqual([true, false]);
  });
});
