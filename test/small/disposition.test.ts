import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { PlayerView } from '../../src/presentation/player-view';
import { Tiny } from '../support/tiny';

// A disposition beside the temperament (OR-12575, DR-504; the owner, 27 December: "it would be nice if people had a
// disposition in addition to a temperament, and a specific idea about you that depended on your actions"): read from
// what somebody is already (people.kyr's leans), and what they make of a thing done before them is read from it.
class Shop {
  static person(id: string, name: string, more = ''): string {
    return `Person ${id} "${name}" at shop { Role "a neighbour". Ancestry human. Peaceable. Pronouns he. ${more} }`;
  }
  static readonly bed = 'Offers lodging "a bed" for 4 coin.';
  static readonly oil = 'Sells lamp_oil for 3 coin from 6.';
  static start(people: string, { gold = 20, level = 1 } = {}): Promise<Tiny> {
    return Tiny.start(`
      Place shop "the shop" is room indoors.
      Place green "the green" is room outdoors.
      Passage door "the door" is doorway between shop and green taking 1 minute.
      Thing pbox "the pledge-box" at shop {
        State locked closed "". State open "".
        Change break "Break open the pledge-box" from locked to open needing brawn.
      }
      Thing pcase "the sample-case" at shop {
        State locked closed "". State open "".
        Change break "Break open the sample-case" from locked to open needing brawn.
      }
      Item ring is agate in pbox owned by finnan.
      Initially Assert keyholder(finnan, pbox). Initially Assert keyholder(finnan, pcase).
      Initially Assert hearsTalk(finnan, green, inn_talk).
      Company party "You" of 1 at shop.
      Initially Set quantity(party, gold) to ${gold}.
      ${people} Goal false.`, { horizon: ['roles', 'station', 'probing'],
      party: [{ name: 'Averil', raceId: 'human', classId: 'warrior', level }] });
  }
  static async broken(people: string, options: { gold?: number; level?: number } = {}): Promise<Tiny> {
    const t = await this.start(people, options);
    await t.perform(this.row(t, 'change_thing(party,t__pbox_break')!);
    return t;
  }
  static row(t: Tiny, act: string): string | undefined {
    return t.session.campaign.offered().find(o => o.id.startsWith(act))?.id;
  }
  static does(t: Tiny, act: string): Promise<Tiny> { return t.perform(this.row(t, act)!); }
  static told(t: Tiny): string { return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '); }
  static holds(t: Tiny, name: string, ...args: string[]): boolean {
    return t.world.test(ModuleWriter.call(name, ...args.map(a => a === 'party' || a.startsWith('lean_') ? a : `t__${a}`)));
  }
  static price(t: Tiny): number {
    return t.world.number(ModuleWriter.call('price', t.world.related('soldBy').find(r => r.args[1] === 't__finnan')!.args[0]!));
  }
}
const finnan = (more: string) => Shop.person('finnan', 'Finnan', more);
describe('a disposition', () => {
  const leans = ['stern', 'curious', 'easy', 'timid', 'greedy'];
  it('is read from what somebody is already, and everybody has one and one alone', async () => {
    const people = { proud: 'Manner proud.', soldier: 'Manner cheerful. Calling warrior.', locks: 'Manner jovial. Calling thief.',
      jovial: 'Manner jovial.', kind: 'Manner compassionate.', stoic: 'Manner stoic.', plain: '' };
    const t = await Shop.start(`${finnan('')} ${Object.entries(people).map(([id, more]) => Shop.person(id, id, more)).join('\n')}`);
    const of = (id: string) => leans.filter(l => Shop.holds(t, 'leans', id, `lean_${l}`)).join();
    expect(Object.keys(people).map(of)).toEqual(['stern', 'stern', 'curious', 'easy', 'timid', 'greedy', 'greedy']);
  });
  it('is how a stranger is met: an easy host lets one with no coin have the bed on their word, and no other does', async () => {
    const hosts = await Promise.all(['jovial', 'stoic', 'proud'].map(m =>
      Shop.start(finnan(`Manner ${m}. ${Shop.bed}`), { gold: 1 })));
    expect(hosts.map(t => !!Shop.row(t, 'take_lodging_on_word('))).toEqual([true, false, false]);
    // One who can pay is asked to.
    expect(Shop.row(await Shop.start(finnan(`Manner jovial. ${Shop.bed}`)), 'take_lodging_on_word(')).toBeUndefined();
  });
});
describe('one thing broken before its owner', () => {
  it('is laughed off once by one who is easy, who thinks the better of it, and not twice', async () => {
    const t = await Shop.broken(finnan(`Manner jovial. ${Shop.oil}`));
    expect(Shop.told(t)).toContain('Finnan comes to look at the pledge-box. ‘Ha!');
    expect([Shop.holds(t, 'soured', 'finnan', 'party'), Shop.holds(t, 'knowsYou', 'finnan', 'party')]).toEqual([false, true]);
    await Shop.does(t, 'change_thing(party,t__pcase_break');
    expect(Shop.told(t)).toContain('Nothing here until it is paid for.');
    expect(Shop.holds(t, 'refusesService', 'finnan', 'party')).toBe(true);
  });
  it('is put on the price of everything by one who is greedy, and taken off again when it is paid for', async () => {
    const t = await Shop.broken(finnan(`Manner stoic. ${Shop.oil}`));
    expect(Shop.told(t)).toContain('‘That goes on the price of everything.’');
    expect([Shop.price(t), Shop.holds(t, 'refusesService', 'finnan', 'party')]).toEqual([4, false]);
    expect(t.journey.choices().some(c => c.label.startsWith('Pay Finnan for the damage'))).toBe(true);
    await Shop.does(t, 'pay_last(');
    expect([Shop.price(t), Shop.holds(t, 'soured', 'finnan', 'party')]).toEqual([3, false]);
  });
  it('makes one who is timid give way to a company of the first level', async () => {
    const t = await Shop.broken(finnan(`Manner compassionate. ${Shop.oil}`));
    expect(Shop.told(t)).toContain('Finnan looks at you, and backs away.');
    expect(Shop.price(t)).toBe(2);
  });
  it('shuts the door of one who is stern, each time until it is paid for', async () => {
    const t = await Shop.broken(finnan(`Manner grim. ${Shop.oil}`));
    expect(Shop.told(t)).toContain('‘I had a key,’');
    await Shop.does(t, 'pay_last(');
    expect(Shop.holds(t, 'refusesService', 'finnan', 'party')).toBe(false);
    await Shop.does(t, 'change_thing(party,t__pcase_break');
    await t.perform('wait(party)');
    expect(Shop.holds(t, 'refusesService', 'finnan', 'party')).toBe(true);
  });
});
describe('a thing broken before somebody for hire', () => {
  const hire = (id: string, name: string, more: string) => `${Shop.person(id, name, more)} Initially Set hire(${id}) to 6.
    Initially Assert willing(${id}, party).`;
  it('keeps one who is stern from coming along until it is put right, and has one who is curious come for nothing', async () => {
    const t = await Shop.broken(`${finnan(`Manner grim. ${Shop.oil}`)} ${hire('ros', 'Ros', 'Manner proud.')}
      ${hire('wick', 'Wick', 'Manner stoic. Calling bard.')} ${hire('bet', 'Bet', 'Manner stoic.')}`);
    expect(Shop.told(t)).toContain('‘Put that right with Finnan first,’ says Ros.');
    expect(Shop.told(t)).toContain('‘Keep the coin,’ says Wick.');
    const comes = () => ['ros', 'wick', 'bet'].filter(id => Shop.row(t, `recruit(party,t__${id}`));
    expect(comes()).toEqual(['wick', 'bet']);
    expect(t.world.number(ModuleWriter.call('hire', 't__bet'))).toBe(6);
    await Shop.does(t, 'pay_last(');
    expect(comes()).toEqual(['ros', 'wick', 'bet']);
  });
});
describe('a thing taken from whoever keeps a house', () => {
  const taken = async (more: string) => {
    const t = await Shop.broken(finnan(more));
    if (Shop.row(t, 'pay_last(')) { await Shop.does(t, 'pay_last('); }
    return Shop.does(t, 'take_out(party,t__ring');
  };
  const stands = (t: Tiny) => ['hostile', 'refusesService'].filter(r => Shop.holds(t, r, 'finnan', 'party'));
  it('makes an enemy of one who is stern, is let go by one who is timid, and is asked for by anybody else', async () => {
    const [stern, timid, greedy] = [await taken('Manner grim.'), await taken('Manner compassionate.'), await taken('Manner stoic.')];
    expect([stern, timid, greedy].map(stands)).toEqual([['hostile'], [], ['refusesService']]);
    expect(Shop.told(timid)).toContain('Finnan looks at you, and lets it go.');
    expect(Shop.holds(timid, 'owns', 'finnan', 'ring')).toBe(false);
    expect(Shop.told(greedy)).toContain('‘Put it back, or pay for it.’');
  });
  it('handed back settles the taking alone, where what was broken is on the price of everything', async () => {
    const t = await Shop.does(await Shop.broken(finnan(`Manner stoic. ${Shop.oil}`)), 'take_out(party,t__ring');
    expect([stands(t), !!Shop.row(t, 'carry_water('), !!Shop.row(t, 'pay_last(')]).toEqual([['refusesService'], false, false]);
    await Shop.does(t, 'give_back(');
    expect([stands(t), Shop.price(t)]).toEqual([[], 4]);
    await Shop.does(t, 'pay_last(');
    expect(Shop.price(t)).toBe(3);
  });
  it('is handed back, or paid for at its worth, and then dealt over again', async () => {
    const back = await taken('Manner stoic.'), paid = await taken('Manner stoic.');
    expect(Shop.row(paid, 'pay_last(')).toBeUndefined();
    await Shop.does(back, 'give_back('); await Shop.does(paid, 'pay_worth(');
    expect([back, paid].map(stands)).toEqual([[], []]);
    expect(Shop.holds(paid, 'owns', 'finnan', 'ring')).toBe(false);
  });
});
describe('a band whose better the company put down', () => {
  // Come in from the hall upon the gang, with their captain fallen in his den.
  const met = async (more: string, site = 'Initially Assert peril(old_mint).') => {
    const band = (id: string, name: string, at: string, level: number) => `Person ${id} "${name}" at ${at} { Role "robbers".
      Ancestry human. Calling commoner. Level ${level}. Temperament territorial. Lair ${at}. ${id === 'gang' ? more : ''} }
      Initially Assert bandSort(${id}, sort_folk).`;
    const t = await Tiny.start(`
      Place old_mint "the old mint" is wilderness.
      Place hall "the hall" is room within old_mint.
      Place den "the den" is room within old_mint.
      Place loft "the loft" is room within old_mint.
      Passage arch "the arch" is doorway between hall and den taking 1 minute.
      Company party "You" of 1 at hall.
      ${band('gang', 'the gang', 'den', 1)} ${band('captain', 'the captain', 'loft', 4)} ${site}
      Goal false.`, { horizon: ['inhabitants'], party: [{ name: 'Aud', raceId: 'human', classId: 'warrior', level: 1 }] });
    t.campaign.commitWorld(t.world.apply([{ kind: 'assert', call: ModuleWriter.call('felled', 'party', 't__captain') }]));
    return Shop.does(t, 'go(');
  };
  it('lays down its arms as the company comes in, unless it is stern or it was in another place', async () => {
    const t = await met('');
    expect(Shop.told(t)).toContain('hands held open: ‘We heard what you did to the captain. Take it all.’');
    expect([Shop.holds(t, 'yielded', 'gang', 'party'), Shop.holds(t, 'tolerates', 'gang', 'party')]).toEqual([true, true]);
    for (const other of [met('Manner proud.'), met('', '')]) {
      expect(Shop.holds(await other, 'yielded', 'gang', 'party')).toBe(false);
    }
  });
});
