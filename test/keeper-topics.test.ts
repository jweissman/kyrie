import { describe, expect, it } from 'bun:test';
import notice from '../data/generation/town/notice.kyrt' with { type: 'text' };
import { QuestionAsked } from '../src/frame/question-asked';
import { TalkPages } from '../src/frame/talk-pages';
import { ScreenModel } from '../src/ui/screen-model';
import { AskedAfter } from '../src/world/asked-after';
import { KyrTemplates } from '../src/world/kyr-template';
import { Village } from '../src/world/village';
import { StandingTown } from './support/standing-town';
import { Tiny } from './support/tiny';

// A talk with one of a fragment's people, read and pressed as the page asks it.
class Asked {
  constructor(private readonly t: Tiny) {}
  static async start(kyr: string, horizon: string[], classId: string): Promise<Asked> {
    return new Asked(await Tiny.start(kyr, { horizon, seed: 'standingWith',
      party: [{ name: 'Wenna', raceId: 'human', classId, gear: ['lamp_oil', 'torch'] } as never] }));
  }
  private get talk() {
    return QuestionAsked.drawn(this.t.session, { screen: ScreenModel.build(this.t.campaign), leaf: this.t.leaf })
      .question.talk!;
  }
  get pages(): number { return this.talk.page.of; }
  // The page's rows in their order, but for a way on from the talk.
  rows(): string[] { return this.talk.rows.filter(r => r.id !== this.talk.onward?.id).map(r => r.label); }
  // The colours of one of its rows.
  hues(label: string): string[] {
    const { rows, marks } = this.talk;
    return TalkPages.hues(marks[rows.find(r => r.label === label)!.id]);
  }
  async press(label: string): Promise<string[]> {
    const { command } = this.talk.rows.find(r => r.label.startsWith(label))!;
    if (command!.startsWith('focus:')) { await this.t.session.command({ key: command! }); }
    else { await this.t.perform(command!); }
    return this.rows();
  }
  // The page left by its × (WayOut).
  async away(): Promise<string[]> {
    await this.t.session.command({ key: this.talk.dismiss.command! });
    return this.rows();
  }
  // Every row of the talk, page by page.
  async all(): Promise<string[]> {
    const out = this.rows();
    for (let n = 1; n < this.pages; n++) { out.push(...await this.press('Something else')); }
    return out;
  }
  // Whether anybody here may be asked about a thing they have heard.
  asks(topic: string): boolean {
    return this.t.campaign.offered().some(o => o.schema === 'ask' && o.id.includes(topic));
  }
  // Gone to by the ways named, and turned to.
  async to(person: string, ...ways: string[]): Promise<string[]> {
    const act = (schema: string, id: string) => this.t.campaign.offered()
      .find(o => o.schema === schema && o.id.includes(id))!.id;
    for (const w of ways) { await this.t.perform(act('go', w)); }
    await this.t.perform(act('talk_to', person));
    return this.rows();
  }
}
// The village's keepers as they are written for one (village.kyrt's who and told, notice.kyrt's tongues held), over the
// standing town's shrine and store, with one for hire on the green. Below is the stair under the stones.
const village = (): string => {
  const written = (group: string) => KyrTemplates.group(Village.template, group, { t: 'oak' }, 'keeper topics');
  const held = notice.split('\n').filter(l => /holds(Tongue|News)\(/.test(l) && !/_news when|^\s*\/\//.test(l))
    .map(l => l.replaceAll('{t}', 'oak'));
  const town = StandingTown.kyr(StandingTown.nature('inspector')).split('\n')
    .filter(l => !/^Topic oak_\w+_matter |^Goal/.test(l));
  return [...town, ...['hours', 'who', 'keepers', 'told'].flatMap(written), ...held, `
    Place elsewhere "somewhere else" is room.
    Person oak_smith "Aylmer" at oak_green { Role "a smith". Ancestry human. Peaceable. Pronouns he. }
    Person hob "Hob" at oak_green { Role "a hedger". Ancestry human. Peaceable. Pronouns he. }
    Entity hob_told: fact "Hob is on the green, and has his billhook.".
    Initially Assert oak_stands(hob, oak_green). Initially Assert oak_tells(hob, hob_told).
    Initially Set oak_from(hob) to 0. Initially Set oak_until(hob) to 24.
    Measure oak_deepest(group).
    Rule oak_been when at(party, oak_ud) and oak_deepest(party) < 1 { Set oak_deepest(party) to 1. }
    Goal false.`].join('\n');
};
// And with word of the country the priestess has to tell (word.kyrt's told), and what she knows of the reason the
// company came for, as an origin's module writes it (reference.kyrt's asks).
const asked = (): string => [village(), KyrTemplates.written(AskedAfter.template, 'asks',
  { who: 'oak_priest', teller: 'oak_priest', church: '', place: 'oak_ud' })
  .replace(/^ *Entity oak_priest: .*$/m, ''), `
    Entity oak_priest_word: fact "Two men came up without her.".
    Entity mill_heard: fact "The mill at the ford has burnt.".
    Entity mill_word: source "The mill at the ford".
    Initially Assert hearsay(mill_word). Initially Assert noticeable(mill_word).
    Initially Assert knows(oak_priest, mill_heard). Initially Assert testimony(oak_priest, mill_word).
    Initially Assert reveals(mill_word, mill_heard). Initially Assert at(mill_word, elsewhere).
    Initially Assert established(mill_heard).
    Topic oak_her with oak_priest "Ask about your sister" when not knows(actor, oak_priest_word) once {
      Says "'Two came up,' she says.". On discuss { Assert knows(actor, oak_priest_word). } }`].join('\n');
// A house with three things to be asked, what one of the company's calling notices in it, and an old friend's wall.
const house = (wall = true): string => `
  Place lane "the lane" is room outdoors. Place house "the house" is room indoors.
  Passage door "the door" is doorway between lane and house.
  Company party "You" of 1 at house. Initially Set quantity(party, gold) to 9.
  Person finnan "Finnan" at house { Role "a keeper". Ancestry human. Peaceable. Pronouns he. Sells lamp_oil for 1 coin from 6. }
  Initially Assert hearsTalk(finnan, lane, inn_talk).
  Topic well with finnan "Ask Finnan about the well" when true { Says "'It is deep,' says Finnan.". }
  Topic road with finnan "Ask Finnan about the road" when true { Says "'It is long,' says Finnan.". }
  Topic rain with finnan "Ask Finnan about the rain" when true { Says "'It is wet,' says Finnan.". }
  ${wall ? `Action tie_help(actor: group, site: place) "Open the cellar wall" { Speaker finnan.
    Requires able(actor) and at(actor, site) and at(finnan, site) and not carried(actor). Time 6.
    On success { Assert carried(actor). } Result "It comes down.". }` : ''}
  Relation carried(group). Goal false.`;

// Few topics, "except those that are focused on the adventuring loop very narrowly" (the owner, 28 December; OR-13406).
describe('what a keeper of the village is asked', () => {
  it('is who would come along, then what is bought, till the company has been below', async () => {
    const t = await Asked.start(village(), StandingTown.horizon, 'warrior');
    expect([await t.to('priest'), t.pages]).toEqual([['Ask who would come along', 'Trade'], 1]);
    // Asked, she still says nothing of what the shrine is short of, on any page.
    await t.press('Ask who would come along');
    expect((await t.all()).filter(r => r.includes('short of'))).toEqual([]);
    expect([(await t.to('merchant', 'oak_green', 'oak_shop'))[0], t.pages]).toEqual(['Ask who would come along', 1]);
    await t.press('Ask who would come along');
    expect((await t.all()).filter(r => r.includes('how the store keeps'))).toEqual([]);
  });
  it('is what waited, at the first talk with each after the return: on its first page, in its colour', async () => {
    const t = await Asked.start(village(), StandingTown.horizon, 'warrior');
    await t.to('priest'); await t.press('Ask who would come along');
    await t.to('merchant', 'oak_green', 'oak_shop'); await t.press('Ask who would come along');
    const waited = 'Ask about the shrine\'s missing bell';
    expect((await t.to('priest', 'oak_green', 'oak_ud', 'oak_green', 'oak_shrine'))[0]).toBe(waited);
    expect(t.hues(waited)).toEqual(['knowledge']);
    // The trader has a question of her own then: what waited is the one row beside its answers.
    expect(await t.to('merchant', 'oak_green', 'oak_shop')).toEqual(['Say you wanted more light',
      'Say you wanted more rope', 'Say you wanted to be out of there', 'Ask how the store keeps']);
  });
  it('is never the news of the country before the return, whatever they are asked first', async () => {
    const t = await Asked.start(asked(), StandingTown.horizon, 'warrior');
    const news = async (...ways: string[]) => { await t.to('priest', ...ways); return t.asks('mill_word'); };
    expect(await news()).toBe(false);
    await t.press('Ask about your sister');
    // Gone from and come to again, she had let go of it, though the company had not been below (OR-13470's rows).
    expect(await news('oak_green', 'oak_shrine')).toBe(false);
    expect(await news('oak_green', 'oak_ud', 'oak_green', 'oak_shrine')).toBe(true);
  });
  it('has the company\'s own words under one row, where the talk has no room for them all', async () => {
    const t = await Asked.start(house(), ['roles', 'station'], 'thief');
    await t.to('finnan');
    expect([await t.press('Something else'), t.pages]).toEqual([
      ['Ask about the rain', 'Something of your own…', 'Something else… (2 of 2)'], 2]);
    expect(await t.press('Something of your own')).toEqual(['Open the cellar wall',
      'Tell Finnan the lock has been picked at']);
    // Back is no row of theirs: the page is left as any other is (DR-540).
    expect((await t.away())[1]).toBe('Something of your own…');
    // One of them alone is said as it is.
    const one = await Asked.start(house(false), ['roles', 'station'], 'thief');
    await one.to('finnan');
    expect((await one.press('Something else'))[1]).toBe('Tell Finnan the lock has been picked at');
  });
  it('has no last page of one row, once everything is asked: that row stands by the leave', () => {
    const page = (later: string[], n: number, trade: string[] = []) =>
      TalkPages.of({ page: n, room: 4, lead: 0 }, { said: [], later, spent: true, trade });
    const four = ['praise', 'who', 'sister', 'trade'];
    expect([page(four, 0), page(four, 1)]).toEqual([
      { shown: ['trade'], at: 0, pages: 2 }, { shown: ['praise', 'who', 'sister'], at: 1, pages: 2 }]);
    // Three are a page as they are, and one alone is had by the turn on, as it was.
    expect([page(four.slice(1), 0), page(['who'], 0)]).toEqual(Array(2).fill({ shown: [], at: 0, pages: 2 }));
    // Beside answers still owed there is no row for it.
    expect(TalkPages.of({ page: 0, room: 1, lead: 0 }, { said: four, later: four.slice(1), spent: false, trade: [],
      promised: [] }).shown).toEqual([]);
    // A shopkeeper's Trade is there already: the leave, the turn on and two more are the page.
    expect(page([...four, 'rope'], 0, ['trade'])).toEqual({ shown: ['trade', 'rope'], at: 0, pages: 2 });
  });
});
