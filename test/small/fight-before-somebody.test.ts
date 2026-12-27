import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// A fight before somebody is answered by them, by who they are (OR-12681; the owner, 27 December: "a specific idea
// about you that depended on your actions"): roles.kyr, read off who saw whom fall on whom, with no word of any one.
class Seen {
  static person(id: string, name: string, more = ''): string {
    return `Person ${id} "${name}" at yard { Role "a neighbour". Ancestry human. Peaceable. Pronouns he. ${more} }`;
  }
  static readonly lets = 'Offers lodging "a bed" for 1 coin.';
  static readonly foe = 'Person foe "the guard" at yard { Role "a guard". Ancestry human. Level 1. }';
  static async before(people: string, facts = '', { level = 3, foe = this.foe } = {}): Promise<Tiny> {
    return Tiny.start(`
      Place yard "the yard" is room outdoors.
      Place inn "the inn" is room indoors.
      Passage inn_door "the inn door" is doorway between yard and inn taking 1 minute.
      Company party "You" of 1 at yard.
      Initially Set quantity(party, gold) to 14.
      ${foe} ${people} ${facts}
      Goal false.`, { horizon: ['roles', 'station', 'probing'],
      party: [{ name: 'Averil', raceId: 'human', classId: 'warrior', level }] });
  }
  static async struck(people: string, facts = '', options: { level?: number; foe?: string } = {}): Promise<Tiny> {
    const t = await this.before(people, facts, options);
    await t.perform(this.row(t, 'attack(')!);
    return t;
  }
  static row(t: Tiny, act: string): string | undefined {
    return t.session.campaign.offered().find(o => o.id.startsWith(act))?.id;
  }
  static rows(t: Tiny): string[] {
    return ['pay_last(', 'take_lodging(', 'take_lodging_guest('].filter(a => this.row(t, a)).map(a => a.slice(0, -1));
  }
  static told(t: Tiny): string { return (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' '); }
  static holds(t: Tiny, name: string, ...args: string[]): boolean {
    return t.world.test(ModuleWriter.call(name, ...args.map(a => a === 'party' ? a : `t__${a}`)));
  }
}
const finnan = (more = '') => Seen.person('finnan', 'Finnan', `${Seen.lets} ${more}`);
const ros = (more = 'Sells lamp_oil for 3 coin from 6.') => Seen.person('ros', 'Ros', more);
const warns = 'Person foe "the guard" at yard { Role "a guard". Ancestry human. Level 1. Temperament territorial. Lair yard. }';
describe('a fight before somebody', () => {
  const price = (t: Tiny) => t.world.number(ModuleWriter.call('price', t.world.related('soldBy')[0]!.args[0]!));
  it('is answered by each who saw it, by who they are: one at once, and the next a watch after', async () => {
    const t = await Seen.struck(`${finnan('Manner proud.')} ${ros()}`);
    expect(Seen.told(t)).toContain('‘Not before my eyes,’ says Finnan.');
    expect(Seen.told(t)).not.toContain('Ros');
    expect(Seen.rows(t)).toEqual(['pay_last']);
    await t.perform('wait(party)');
    expect(Seen.told(t)).toContain('Ros looks at you, and backs away.');
    await t.perform('wait(party)');
    expect([price(t), Seen.told(t).includes('Ros')]).toEqual([2, false]);
    await t.perform(Seen.row(t, 'pay_last(')!);
    expect(Seen.rows(t)).toEqual(['take_lodging']);
  });
  it('is answered the other way where it was robbers who fell', async () => {
    const t = await Seen.struck(`${finnan('Manner proud.')} ${ros()}`, 'Initially Assert robs(foe).');
    expect(Seen.told(t)).toContain('‘Your bed is paid for.’');
    await t.perform('wait(party)');
    expect(Seen.told(t)).toContain('‘A coin off, for you.’');
    expect([Seen.rows(t), Seen.holds(t, 'knowsYou', 'finnan', 'party'), Seen.holds(t, 'knowsYou', 'ros', 'party')])
      .toEqual([['take_lodging_guest'], true, true]);
  });
  it('closes no door to a company that was set upon', async () => {
    const t = await Seen.before(finnan('Manner proud.'), '', { foe: warns });
    for (let i = 0; i < 4 && !Seen.told(t).includes('Finnan'); i++) { await t.perform('wait(party)'); }
    expect(Seen.told(t)).toContain('‘I saw the guard come at you,’ says Finnan.');
    expect(t.world.related('witnessedAttack').map(r => r.args)).toEqual([['t__finnan', 't__foe', 'party']]);
    expect([Seen.rows(t), Seen.holds(t, 'knowsYou', 'finnan', 'party')]).toEqual([['take_lodging'], true]);
  });
  it('is answered for to one the fallen answered to, who is told of it where they saw nothing', async () => {
    const tied = 'Initially Assert serves(foe, finnan).';
    const saw = await Seen.struck(finnan(), tied);
    expect(Seen.told(saw)).toContain('‘You struck the guard,’ says Finnan.');
    const told = await Seen.struck(`${finnan()} ${ros('Class warrior.')}`, `${tied} Initially Assert at(finnan, inn).`);
    expect(Seen.told(told)).toContain('Ros has seen the guard struck, and goes to tell Finnan.');
    await told.perform(Seen.row(told, 'go(party,t__inn_door')!);
    expect([saw, told].map(t => [Seen.rows(t), Seen.holds(t, 'refusesService', 'finnan', 'party')]))
      .toEqual([[[], true], [[], true]]);
    for (const t of [saw, told]) {
      await t.perform(Seen.row(t, 'answer_for(')!);
      expect([Seen.rows(t), Seen.row(t, 'answer_for(')]).toEqual([['take_lodging'], undefined]);
    }
  });
  it('is no wrong done to the company by whoever came to the help of one it struck', async () => {
    const t = await Seen.before(finnan('Manner proud.'), 'Initially Assert serves(band, foe).', { foe: `${Seen.foe}
      Person band "the watch" at yard { Role "the guard's men". Ancestry human. Level 1. Temperament territorial.
        Lair yard. }` });
    for (let i = 0; i < 5; i++) { await t.perform(Seen.row(t, 'attack(party,t__foe') ?? 'wait(party)'); }
    expect(t.world.related('witnessedAttack').filter(r => r.args[0] === 't__finnan').length).toBe(2);
    expect([Seen.holds(t, 'knowsYou', 'finnan', 'party'), Seen.rows(t)]).toEqual([false, ['pay_last']]);
  });
  it('is nothing to somebody who does not care or was asleep, nor where it was a bout', async () => {
    const nothing = [await Seen.struck(ros('')), await Seen.struck(finnan(), 'Initially Assert asleep(finnan).'),
      await Seen.struck(finnan(), 'Initially Assert yields(foe).')];
    for (const t of nothing) { expect(Seen.told(t)).not.toMatch(/Finnan|Ros/); }
    expect(nothing.map(t => t.world.related('refusesService').length)).toEqual([0, 0, 0]);
  });
});
