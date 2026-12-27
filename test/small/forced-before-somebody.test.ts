import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// A thing forced before somebody is answered by them, the same turn, by who they are (OR-12574; the owner, 27 December:
// "If I break something in front of you, it could be intimidating, or make you annoyed at me"): roles.kyr, over one
// door and whoever stands by it, with no word of any of them.
class Door {
  // Somebody by the door: a landlord whose it is, and who lets a bed, unless told otherwise.
  static person(id: string, name: string, more = '', facts = ''): string {
    return `Person ${id} "${name}" at lane { Role "a neighbour". Peaceable. Pronouns he. ${more} } ${facts}`;
  }
  static readonly lets = 'Offers lodging "a bed" for 1 coin.';
  static readonly his = 'Initially Assert keyholder(finnan, lock).';
  static async before(people: string, { level = 1, act = 'wrench', classId = 'warrior' } = {}): Promise<Tiny> {
    const t = await Tiny.start(`
      Place lane "the lane" is room outdoors.
      Place store "the store" is room indoors.
      Place inn "the inn" is room indoors.
      Passage door "the store door" is doorway between lane and store taking 1 minute.
      Place street "the street" is room outdoors.
      Passage corner "the corner" is doorway between lane and street taking 1 minute.
      Passage inn_door "the inn door" is doorway between street and inn taking 1 minute.
      Thing lock "the padlock" on door {
        State locked blocking "A padlock hangs on the store door.".
        State open "The padlock hangs open.".
        Change wrench "Wrench the padlock off" from locked to open needing brawn.
        Change pick "Pick the padlock" from locked to open needing lockwork.
        Change lift "Lift the padlock off" from locked to open.
      }
      Company party "You" of 1 at lane.
      Initially Set quantity(party, gold) to 9.
      ${people}
      Goal false.`, { horizon: ['roles', 'station', 'probing'],
      party: [{ name: 'Averil', raceId: 'human', classId, level }] });
    await t.perform(this.row(t, `change_thing(party,t__lock_${act}`)!);
    return t;
  }
  static row(t: Tiny, act: string): string | undefined {
    return t.session.campaign.offered().find(o => o.id.startsWith(act))?.id;
  }
  static rows(t: Tiny): string[] {
    return ['pay_last(', 'carry_water(', 'take_lodging(', 'take_lodging_guest(', 'show_quiet(']
      .filter(a => this.row(t, a)).map(a => a.slice(0, -1));
  }
  static told(t: Tiny): string { return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '); }
  static holds(t: Tiny, name: string, ...args: string[]): boolean {
    return t.world.test(ModuleWriter.call(name, ...args));
  }
}
describe('a door forced before somebody', () => {
  const finnan = (more = Door.lets) => Door.person('finnan', 'Finnan', more, Door.his);
  it('is answered by whose it is, who has nothing more for the company until it is paid for', async () => {
    const t = await Door.before(finnan());
    expect(Door.told(t)).toContain('Finnan comes to look at the padlock. ‘That is in my keeping.');
    expect(Door.rows(t)).toEqual(['pay_last', 'carry_water']);
    expect(Door.holds(t, 'turnedAway', 'party')).toBe(false);
    await t.perform(Door.row(t, 'pay_last(')!);
    expect(Door.rows(t)).toEqual(['take_lodging']);
    // Paid for, and no better thought of for having had to be.
    expect(Door.holds(t, 'knowsYou', 't__finnan', 'party')).toBe(false);
  });
  it('is given way to by one the company outmatches, unless they are one who holds their ground', async () => {
    const [meek, proud, seller] = [await Door.before(finnan(), { level: 3 }),
      await Door.before(finnan(`${Door.lets} Manner proud.`), { level: 3 }),
      await Door.before(finnan('Sells lamp_oil for 3 coin from 6.'), { level: 3 })];
    expect([Door.rows(meek), Door.rows(proud)]).toEqual([['take_lodging_guest'], ['pay_last', 'carry_water']]);
    expect(Door.told(meek)).toContain('backs away');
    expect(Door.told(proud)).toContain('Under my nose!');
    expect(Door.told(seller)).toContain('A coin less.');
    // Their prices are down by the next act (services.kyr's haggled_down), and there is no haggling left to do.
    expect(Door.row(seller, 'haggle_wares(')).toBeUndefined();
    await seller.perform('wait(party)');
    expect(seller.world.number({ kind: 'call', name: 'price', args: [seller.world.related('soldBy')[0]!.args[0]!] })).toBe(2);
  });
  // The owner within the inn, and somebody else by the door.
  const away = (more = '', facts = '') => `${Door.his}
    Person finnan "Finnan" at inn { Role "a landlord". Peaceable. Pronouns he. ${Door.lets} }
    ${Door.person('ros', 'Ros', more, facts)}`;
  it('is told to its owner by somebody steady who sees it, and not by one the company is known to', async () => {
    const steady = 'Class warrior.';
    const told = await Door.before(away(steady)), known = await Door.before(away(steady,
      'Initially Set standingWith(ros, party) to 1.'));
    expect(Door.told(told)).toContain('Ros has seen you at the padlock, and goes to tell Finnan.');
    for (const t of [told, known]) {
      for (const way of ['corner', 'inn_door']) { await t.perform(Door.row(t, `go(party,t__${way}`)!); }
    }
    expect([Door.rows(told), Door.rows(known)]).toEqual([['pay_last', 'carry_water'], ['take_lodging']]);
  });
  it('is made a lesson of by somebody who can open one quietly, to a company that cannot, for a day', async () => {
    const t = await Door.before(away('Class thief.'));
    expect(Door.told(t)).toContain('There is a quieter way.');
    expect(Door.rows(t)).toEqual(['show_quiet']);
    await t.perform(Door.row(t, 'show_quiet(')!);
    expect([Door.holds(t, 'capable', 'party', 'lockwork'), Door.rows(t)]).toEqual([true, []]);
  });
  it('is nothing to somebody who does not care, nor to one out of earshot, nor where nothing was forced', async () => {
    const [idle, alone, lifted] = [await Door.before(away()), await Door.before(away('', 'Initially Assert at(ros, inn).')),
      await Door.before(finnan(), { act: 'lift' })];
    expect([idle, alone, lifted].map(t => [Door.rows(t), Door.holds(t, 'justForced', 't__lock', 'party')]))
      .toEqual([[[], false], [[], false], [['take_lodging'], false]]);
    expect(Door.told(idle)).not.toContain('Ros');
    expect(Door.holds(idle, 'knowsForced', 't__ros', 'party', 't__lock')).toBe(true);
    expect(Door.holds(alone, 'knowsForced', 't__ros', 'party', 't__lock')).toBe(false);
  });
  it('is heard round the corner if it is broken, and not if it is picked', async () => {
    const round = (act: string, classId: string) => Door.before(`${finnan()} Initially Assert at(finnan, street).`, { act, classId });
    const [broken, picked] = [await round('wrench', 'warrior'), await round('pick', 'thief')];
    expect([broken, picked].map(t => Door.holds(t, 'refusesService', 't__finnan', 'party'))).toEqual([true, false]);
  });
  it('is answered once, by one of all who see it, whose it is before anybody', async () => {
    const t = await Door.before(`${finnan()} ${Door.person('ros', 'Ros', 'Class warrior.')}
      ${Door.person('wick', 'Wick', 'Class thief.')}`);
    expect(Door.told(t)).toContain('Finnan');
    expect(Door.told(t)).not.toMatch(/Ros|Wick/);
  });
});
