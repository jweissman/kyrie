import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Glanced } from '../support/glanced';
import { PageCensus } from '../support/page-census';
import { DeepRooms } from '../../src/world/deep/deep-rooms';
import { FourWords } from '../../src/frame/four-words';
import { MenuTree } from '../../src/frame/menu-tree';
import { RowDepth } from '../../src/frame/row-depth';
import { ThingAsked } from '../../src/frame/thing-asked';
import type { Choice } from '../../src/presentation/choice-list';
import type { Frame } from '../../src/creation/protocol';
import { AskedRows } from '../support/asked-rows';
import { LooseCoin } from '../support/loose-coin';

// One act, one press (OR-8049, DR-389; the owner, 28 December: "weirdly _some_ coins let you collect them immediately,
// but some still take you to a separate investigation flow"): a thing that holds one act is that act on every row the
// engine offers, on whichever page of the question or of a lens it stands. Of a room's hoards, those among the four had
// been gathered at one press, and any other opened a page of its own with one row on it.
const metals = ['bronze', 'iron', 'stone', 'glass', 'ivory', 'oak'];
const idols = (n: number, at: string) => metals.slice(0, n).map((m, i) => `
  Thing idol${i} "the ${m} idol" at ${at} { State still "The ${m} idol stands.". State turned "It is turned.".
    Change turn${i} "Turn the ${m} idol" from still to turned. Change knock${i} "Knock on the ${m} idol" from still to turned. }`)
  .join('');
const coins = (at: string) => DeepRooms.coins(at, 9).join('\n');
const purse = (at: string) => `Item purse "a mouldy purse" is steel_coin at ${at}.`;
const gather = (at: string) => `change_thing(t__${at}_coins_gather)`;
// A vault and nothing else in it; a hall with ways on; an ossuary with someone in it who means harm.
const vault = `Place vault "the vault" is room indoors. Company party "You" of 1 at vault. Goal false.`;
const mine = `Place fell "the fell" is room outdoors. Place works "the old works" is site.
  Place hall "the hall" is room within works underground.
  ${metals.slice(0, 5).map((m, i) => `Place way${i} "the ${m} room" is room within works underground.
  Passage to${i} "the cutting" is path between hall and way${i}.`).join('\n  ')}
  Passage mouth "the mouth" is path between fell and hall.
  Company party "You" of 1 at fell. Goal false.`;
const ossuary = `Place town "the halls" is site.
  Place crypt "the crypt" is room within town underground 1 down.
  Place bones "the ossuary" is room within town underground 1 down.
  Passage arch "a low arch" is path between crypt and bones.
  Company party "You" of 1 at crypt.
  Person raiser "the man with the black candle" at bones { Role "a grave-robber". Ancestry human. Calling mage. Level 2.
    Temperament defensive. Lair bones. Pronouns he. Warns "A man in a muddy coat stands up." said by raiser. }
  Goal false.`;
const horizon = ['conflict', 'belongings', 'inhabitants', 'discovery', 'probing'] as const;
class Room {
  static async at(kyr: string, going: string[] = []): Promise<{ t: Tiny; frame: Frame }> {
    const t = await Tiny.start(kyr, { horizon: [...horizon] });
    for (const go of going) { await t.perform(go); }
    return { t, frame: Glanced.of(t.session).frame() };
  }
  // Every row of the place's question, a page at a time, and of what its rows ask for, and of every page of every lens.
  static rows(frame: Frame): Choice[] {
    const first = MenuTree.question(frame, { kind: 'place' }), of = first.place!.page.of;
    const pages = Array.from({ length: of }, (_, page) => MenuTree.question(frame, { kind: 'place', page }).place!.rows);
    return [AskedRows.all(frame, pages.flat()), ...Object.values(first.lenses ?? {})
      .flatMap(l => Object.values(l.levels).map(v => v.rows))].flat();
  }
  // The coins and the purse there are each their one act, on every page, and every row does something by a command.
  static async holds(kyr: string, going: string[], at: string) {
    const { frame } = await Room.at(kyr, going), rows = Room.rows(frame);
    expect(rows.map(r => r.command)).toContain(gather(at));
    expect(rows.map(r => r.label).filter(l => LooseCoin.named.test(l) || /look at (a|the) mouldy purse/i.test(l)))
      .toEqual([]);
    // And so of every thing there: what asks further is an idol, of two acts, where two pages have not room for a row
    // for each (OR-11130, OR-13261), and how long to wait, which way and what else, where there are many (OR-13284).
    expect(rows.filter(r => ThingAsked.asks(r) && !AskedRows.is(r) && !/idol\d#look$/.test(r.id)).map(r => r.label))
      .toEqual([]);
    expect(rows.map(r => r.label)).toEqual(expect.arrayContaining(['Turn the bronze idol', 'Knock on the bronze idol']));
    // Every row does something by a command, so that no client opens a page of its own for one.
    expect(rows.filter(r => /#look$/.test(r.id) && !r.command).map(r => r.label)).toEqual([]);
  }
}
describe('a thing that holds one act', () => {
  it('is that act on a later page, after things of more acts', async () => {
    await Room.holds(`${vault} ${idols(5, 'vault')} ${coins('vault')} ${purse('vault')}`, [], 'vault');
  });
  it('is that act where a danger holds the first page', async () => {
    await Room.holds(`${ossuary} ${idols(5, 'bones')} ${coins('bones')} ${purse('bones')}`, ['go(t__arch,t__bones)'], 'bones');
  });
  it('is that act where the ways on hold it', async () => {
    await Room.holds(`${mine} ${idols(5, 'hall')} ${coins('hall')} ${purse('hall')}`, ['go(t__mouth,t__hall)'], 'hall');
  });
  // The one-menu census, "words naming nothing": "Sit down on the step and let her deal you in", of the cards there,
  // read as an act on nobody once the thing was its act (a place's four and its later pages, and the lenses, alike).
  it('says what it is done to in every row of it, where its act names nothing', async () => {
    const { frame } = await Room.at(`${vault} ${idols(5, 'vault')}
      Thing cards "the cards on the doorstep" at vault { State dealt "Cards lie there.". State played "They lie face up.".
        Change play "Play the hand out" from dealt to played. }
      Thing stone "a standing stone" at vault { State up "It leans.". State down "It lies flat.".
        Change fell "Push the stone over" from up to down. }`);
    const of = (id: string) => [...new Set(Room.rows(frame).filter(r => r.id === `t__vault_${id}#look`
      || r.id === `t__${id}#look`).map(r => r.label))];
    expect(of('cards')).toEqual(['The cards on the doorstep: play the hand out']);
    expect(of('stone')).toEqual(['Push the stone over']);
  });
  it('is among the four in the words its other rows have', async () => {
    const { frame } = await Room.at(`${vault}
      Thing game "the children's game" at vault { State on "They run about.". State over "They sit.".
        Change chase "Give chase" from on to over. }`);
    const id = 't__game#look', menu = frame.question!.resting!;
    expect(Room.rows(frame).filter(r => r.id === id).map(r => r.label)).toContain('The children\'s game: give chase');
    const four = FourWords.titles({ glance: frame.leaf.glance!, screen: frame.screen, menu: menu as never });
    expect(four.get(id)).toBe('The children\'s game: give chase');
  });
  it('keeps its name on a phone, by fewer of its words, where the act goes with them', () => {
    const cases = [
      ['The cards on the doorstep: play the hand out', 'The cards: play the hand out'],
      ['The old man\'s fiddle: try a tune on it', 'The fiddle: try a tune on it'],
      ['The clockwork bird: hold the spring down while the tinker seats it', 'The bird: hold the spring'],
      // No name of it leaves its act room: the act alone, and a question put to someone as it was.
      ['The lift\'s engine: fit the governor and free the cage', 'Fit the governor and free the cage'],
      ['The drover\'s lad: where the drove went', 'Ask where the drove went'],
    ];
    for (const [title, intent] of cases) { expect(RowDepth.intent(title!)).toBe(intent!); }
    expect(RowDepth.of(cases[2]![0]!).says).toBe('Down while the tinker seats it');
  });
  it('is said in its own words, and pressed once is done, the place back', async () => {
    const { t, frame } = await Room.at(`${vault} ${idols(5, 'vault')} ${coins('vault')}`);
    const row = Room.rows(frame).find(r => r.command === gather('vault'))!;
    expect(row.label).toBe('Gather up the coins');
    await t.perform(row.command!);
    expect(t.session.focus).toEqual({ kind: 'place' });
    expect(PageCensus.html(Glanced.of(t.session).frame())).toContain('data-mode="explore"');
    expect(t.campaign.offered().some(o => o.id.includes('vault_coins'))).toBe(false);
  });
});
