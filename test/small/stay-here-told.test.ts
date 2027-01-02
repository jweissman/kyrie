import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { HeroPage } from '../../src/frame/hero-page';
import { MenuTree } from '../../src/frame/menu-tree';
import { TalkQuestion } from '../../src/frame/talk-question';
import { Narrator } from '../../src/presentation/narrator';
import { ScreenModel } from '../../src/ui/screen-model';
import { PartyAside } from '../../src/creation/party-aside';
import { Companions } from '../../src/process/companions';
import type { Bargain } from '../../src/presentation/campaign-reading';
import { CompanyTerms } from '../../src/presentation/company-terms';
import type { CreatureStore } from '../../src/creature-store';

// A companion asked to stay, or to come on, answers in their own name, whoever they are (OR-7001: on s0 "Ask Thea to
// stay here" had been answered with no words at all, where Lambert, with a line of his own, said he went his way).
const yard = `Place yard "the yard" is room. Company party "You" of 1 at yard.
Person thea "Thea" at yard { Role "a hired sword". Ancestry human. Level 1. Peaceable. Pronouns she. }
Initially Assert travelsWith(thea, party).`;
const told = (t: Tiny) => t.journey.taken.at(-1)?.told ?? '';
describe('a companion asked to stay, and to come on', () => {
  it('answers each in their own name', async () => {
    const t = await Tiny.start(yard, { horizon: [], unread: true });
    await t.play('Ask Thea to wait here');
    expect(told(t)).toContain('Thea stays here, to wait for you.');
    await t.play('Ask Thea to come on again');
    expect(told(t)).toContain('Thea takes up a place beside you again.');
    // Nor is a second time the same day an answer given over again (OR-13997).
    await t.play('Ask Thea to wait here', 'Ask Thea to come on again');
    expect(told(t)).toContain('Thea takes up a place beside you again.');
  }, 30000);
});

// Somebody hired for a week (DR-673; OR-13996, OR-13997): what they came on, what they ask, and how they go.
const town = `Place inn "the inn" is room indoors. Place road "the road" is room outdoors.
Passage door "the door" is path between inn and road taking 10 minutes.
Company party "You" of 1 at inn. Initially Set quantity(party, gold) to 60. Initially Set quantity(party, rations) to 30.
Person giles "Giles Marsh" at inn { Role "a drover". Ancestry human. Calling warrior. Level 1. Peaceable. Pronouns he. }
Initially Assert settled(inn). Initially Assert restful(inn). Initially Assert willing(giles, party).
Initially Set hire(giles) to 6. Initially Assert byTheWeek(giles).
Action find_purse(actor: group, site: place) "Pick up the purse" { On success { Increase quantity(actor, gold) by 9. } }
Goal false.`;
const hired = (rules = '') => Tiny.start(town + rules,
  { horizon: ['bonds', 'care', 'services', 'belongings', 'needs', 'conflict'] });
class Hire {
  static readonly join = 'Ask Giles Marsh to join the company';
  static coin(t: Tiny): number { return t.world.number({ kind: 'call', name: 'quantity', args: ['party', 'gold'] }); }
  static told(t: Tiny): string { return (t.journey.taken.at(-1) as unknown as { page: string }).page; }
  static offers(t: Tiny, what: RegExp): boolean { return t.journey.choices().some(c => what.test(c.full)); }
  static with(t: Tiny): boolean { return t.world.related('travelsWith').length > 0; }
  // Rests and waits until one of these words is on a page, and answers the hours it took.
  static async until(t: Tiny, words: RegExp, most = 40): Promise<number> {
    const from = t.campaign.readout.elapsed;
    for (let i = 0; i < most; i++) {
      await t.play('Rest six hours');
      if (words.test(this.told(t))) { break; }
      await t.play('Wait a while');
      if (words.test(this.told(t))) { break; }
    }
    expect(this.told(t)).toMatch(words);
    return (t.campaign.readout.elapsed - from) / 6;
  }
  static rows(t: Tiny) { return this.place(t).rows; }
  static place(t: Tiny, page = 0) {
    const screen = ScreenModel.build(t.campaign), told = { screen, leaf: Narrator.leaf(t.campaign, screen) };
    return MenuTree.question(told, { kind: 'place', page }, undefined, t.campaign).place!;
  }
  // Their talk as it is asked, the page of what they can do where that is turned to; owing, with more yet to say.
  static talk(t: Tiny, { brings, owing }: { brings?: true; owing?: true } = {}) {
    const screen = ScreenModel.build(t.campaign), leaf = Narrator.leaf(t.campaign, screen), who = 't__giles';
    const owed = owing ? { owed: { with: who, by: 'Giles', turns: ['And so on.'], said: '' } } : {};
    return TalkQuestion.of({ screen, leaf }, { kind: 'talk', with: who, page: 0, trading: false, ...owed,
      ...brings ? { brings } : {} }, { campaign: t.campaign }).talk!;
  }
  static page(t: Tiny, part?: string) {
    t.look();
    return HeroPage.of(t.screen, t.screen.party.find(m => m.terms)?.id ?? t.screen.waiting?.[0]?.id, part)!;
  }
}
describe('somebody hired for a week', () => {
  // Their two orders had been two rows of the place's own pages each (OR-14249).
  it('is one row beside Your character, which opens their own page', async () => {
    const t = await hired();
    await t.play('Talk to Giles', Hire.join);
    const own = Hire.place(t, Hire.place(t).page.own).rows, giles = t.screen.party.find(m => m.terms)!;
    expect(own.map(r => [r.label, r.command])).toEqual([['Your character', 'view:hero'],
      ['Giles Marsh', `view:hero:${giles.id}`]]);
    // And the place's own menu asks neither: both are on the page that row opens.
    const menu = MenuTree.of({ screen: t.screen, leaf: t.leaf });
    expect(menu.choices.map(r => r.label).filter(l => /wait here|^Part with/.test(l))).toEqual([]);
    expect(HeroPage.of(t.screen, giles.id, HeroPage.part)!.rows.map(r => r.label)).toEqual(['Wait here',
      'Part with Giles', 'Back']);
  }, 30000);
  it('is taken on by the first rows of their talk, and what they can do is a page of its own', async () => {
    const t = await hired(), taking = ['Ask Giles Marsh to join the company', 'Offer a share in place of a wage'];
    const talk = Hire.talk(t, { owing: true });
    expect(talk.rows.slice(0, 3).map(r => r.label)).toEqual([...taking, 'What Giles can do']);
    expect(talk.rows[0]!.note).toBe('6 coin for a week');
    expect(talk.rows.length).toBeLessThanOrEqual(4);
    const can = Hire.talk(t, { brings: true });
    expect([can.rows.map(r => r.label), can.dismiss.label]).toEqual([taking, 'Back']);
    expect(can.lines.map(l => l.text).join(' ')).toContain('hit points');
    // And the row of the place that asks him says for how long the coin is.
    const place = Hire.place(t);
    expect(place.depths![place.rows[0]!.id]).toMatchObject({ title: 'Giles Marsh: to join the company', stake: '6 coin for a week' });
  }, 30000);
  it('has terms that say when the last day has come, and what comes of parting where they were hired', () => {
    const inn = { id: 'inn', label: 'the inn' };
    const hire: Bargain = { who: 'giles', pronoun: 'he', hire: 6, weekly: true, andShare: false, onShare: false,
      owed: false, asks: false, until: 1008, now: 900, coin: 0, bad: false, here: 'inn', home: inn };
    const last = CompanyTerms.of(hire, 'Giles Marsh'), first = CompanyTerms.of({ ...hire, now: 0, here: 'road' }, 'Giles Marsh');
    expect([last.said, last.parts]).toEqual(['With you until day 8, for 6 coin. This is the last day of it.',
      'If you part, he keeps the coin for the day left, stays here, and leaves you what he carries of yours.']);
    expect([first.said, first.parts]).toEqual(['With you until day 8, for 6 coin.',
      'If you part, he keeps the coin for the seven days left, goes back to the inn, and leaves you what he carries of yours.']);
  });
  it('is paid six coin, asks for a share once from the fourth day, and goes when the week is out', async () => {
    const t = await hired();
    await t.play('Talk to Giles', Hire.join);
    expect(Hire.coin(t)).toBe(54);
    expect(Hire.page(t).terms[0]).toMatch(/^With you until .+, for 6 coin\.$/);
    const asked = await Hire.until(t, /I would sooner have an equal share/);
    expect(asked).toBeGreaterThanOrEqual(72);
    expect(asked).toBeLessThan(96);
    // Asked, the answers are a press from the page of the place, in his talk, which says that he waits for one.
    expect(Hire.rows(t).map(r => [r.label, r.note])).toContainEqual(['Talk to Giles Marsh', 'waits for your answer']);
    // Where the question is said again, for one who turns to him later.
    expect(Hire.talk(t).lines.map(l => l.text)).toEqual(
      [expect.stringMatching(/^‘You have me for the week,’ says Giles/)]);
    // And on his own page, which says so too, the rest of it a page on.
    const page = Hire.page(t), rest = Hire.page(t, HeroPage.rest);
    expect(page.terms[0]).toEndWith('Has asked you for a share, and waits to be answered.');
    expect(page.rows.map(r => [r.label, r.note])).toEqual([['Give Giles Marsh an equal share', 'owed 6 coin at parting'],
      ['Hold Giles Marsh to the week', 'gone when the week is out'], ['Something else…', undefined], ['Back', undefined]]);
    expect(rest.rows.map(r => r.label)).toEqual(['Talk with Giles', 'What Giles carries and can do', 'Wait here, or part…', 'Back']);
    await t.play('Hold Giles Marsh to the week');
    const left = await Hire.until(t, /That is the week.* leaves the company/);
    expect(asked + left).toBeGreaterThanOrEqual(168);
    expect(t.journey.taken.filter(s => /equal share/.test((s as unknown as { page: string }).page))).toHaveLength(1);
    // And can be hired again where he is, for another.
    expect(Hire.with(t)).toBe(false);
    expect(Hire.offers(t, /Ask Giles Marsh to join/)).toBe(true);
  }, 60000);
  // Four days are seldom come to in a life read, and nothing the company had was given up for a yes (OR-14043, DR-657).
  it('asks for a share of what has come in, once they have had a night with the company', async () => {
    const t = await hired();
    await t.play('Talk to Giles', Hire.join, 'Pick up the purse', 'Pick up the purse', 'Pick up the purse');
    expect(Hire.told(t)).not.toContain('equal share');
    expect(await Hire.until(t, /an equal share, of what has come in since and of what we find/)).toBeLessThan(24);
    expect(Hire.coin(t)).toBe(81);
    // What comes in before they are answered changes nothing of what was asked.
    await t.play('Pick up the purse');
    expect(Hire.page(t).rows[0]).toMatchObject({ label: 'Give Giles Marsh an equal share', note: '13 coin now, and 6 at parting' });
    await t.play('Give Giles Marsh an equal share');
    expect([Hire.coin(t), t.world.related('onShare').length]).toEqual([77, 1]);
    await t.play('Pick up the purse');
    expect(Hire.coin(t)).toBe(82);
  }, 30000);
  it('may be offered a share at the first talk, which is said as the coin comes in, and is owed a week at parting', async () => {
    const t = await hired();
    await t.play('Talk to Giles', 'Offer Giles Marsh a share in place of a wage');
    expect(Hire.coin(t)).toBe(60);
    await t.play('Pick up the purse');
    expect(Hire.told(t)).toContain('Giles Marsh has an equal share of it: 4 coin.');
    expect(Hire.coin(t)).toBe(65);
    expect(Hire.page(t).terms).toEqual(['On a share: an equal part of all the coin you come by.']);
    const part = Hire.page(t, HeroPage.part);
    expect(part.terms[1]).toEndWith('On a share, he is owed a week’s wage, 6 coin.');
    expect(part.rows.map(r => [r.label, r.note])).toEqual([['Wait here', 'costs nothing'],
      ['Part with Giles', '6 coin'], ['Back', undefined]]);
    await t.play('Pay Giles Marsh off, and part');
    expect([Hire.coin(t), Hire.with(t)]).toEqual([59, false]);
  }, 60000);
  it('is not parted with on a share by a company that has not the coin, and is told why', async () => {
    const t = await hired(' Action lose_purse(actor: group, site: place) "Lose the purse" { On success { Set quantity(actor, gold) to 2. } }');
    await t.play('Talk to Giles', 'Offer Giles Marsh a share in place of a wage', 'Lose the purse');
    expect(Hire.offers(t, /Pay Giles|Part with/)).toBe(false);
    expect(Hire.page(t, HeroPage.part).rows.find(r => r.id === 'hero:leave')!.disabled)
      .toBe('6 coin at parting, and you have 2');
  }, 60000);
  it('told to wait, is on a page of their own from anywhere, with the way back to them', async () => {
    const t = await hired();
    await t.play('Talk to Giles', Hire.join, 'Ask Giles Marsh to wait here');
    expect(Hire.page(t).rows.map(r => r.label)).toEqual(['Talk with Giles', 'Go on together', 'Back']);
    await t.play('To the road');
    const page = Hire.page(t);
    expect(page.terms[0]).toMatch(/^Waiting at the inn until /);
    expect(page.rows.map(r => r.label)).toEqual(['Go back for Giles', 'Back']);
    expect(PartyAside.of({ screen: t.screen } as never).followers).toHaveLength(1);
    // Come back to, their talk is the first row there, and takes them along again.
    await t.play('To the inn');
    expect(Hire.rows(t)[0]!.label).toBe('Talk to Giles Marsh');
    await t.play('Talk to Giles', 'Ask Giles Marsh to come on again');
    expect(Hire.with(t)).toBe(true);
  }, 60000);
  it('says so in plain words, and says it back, of a bad place to be left in', async () => {
    const t = await hired(' Initially Assert unlit(road).');
    await t.play('Talk to Giles', Hire.join, 'To the road');
    const page = Hire.page(t, HeroPage.part);
    expect(page.terms[0]).toContain('He would be alone here.');
    expect(page.rows[0]!.note).toBe('a bad place to be left in');
    await t.play('Ask Giles Marsh to wait here');
    expect(Hire.told(t)).toContain('This is no place to be left in.');
  }, 60000);
  it('goes back where they were asked along, let go on the way, and is not whom the company is led to', async () => {
    const t = await hired();
    await t.play('Talk to Giles', Hire.join, 'To the road', 'Part with Giles Marsh');
    expect(Hire.offers(t, /Ask Giles|Offer Giles/)).toBe(false);
    expect(Companions.possible(t.campaign).size).toBe(0);
    await t.play('Wait a while');
    expect(t.world.one('at', 't__giles')).toBe('t__inn');
    // They would come again, if they are asked.
    await t.play('To the inn', 'Talk to Giles', Hire.join);
    expect(Hire.with(t)).toBe(true);
  }, 60000);
  it('leaves the company what was lent, and keeps their own', async () => {
    const t = await hired();
    await t.play('Talk to Giles', Hire.join);
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const [you, giles] = t.campaign.readout.partyIds as [string, string];
    const own = store.get(giles).state.inventory!.map(i => i.id), lease = store.acquire([giles]);
    try {
      lease.creatures[0]!.state.inventory!.push({ id: 'lent', definition: 'dagger' });
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    await t.play('Part with Giles Marsh');
    expect(store.get(giles).state.inventory!.map(i => i.id)).toEqual(own);
    expect(store.get(you).state.inventory!.some(i => i.id === 'lent')).toBe(true);
  }, 60000);
});
