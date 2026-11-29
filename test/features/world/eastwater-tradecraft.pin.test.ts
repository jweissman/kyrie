import { describe, expect, it } from 'bun:test';
import { ModuleWriter } from 'kyr-lang';
import { Canon } from '../../../src/canon/canon';
import { Tiny } from '../../support/tiny';

const site = (station: 'station_commoner' | 'station_aristocrat', rank = 1) => `Module t "Eastwater's floor" {
  Place tap "Aster's taproom" is room at 0, 0 indoors.
  Place green "the eastern harbour green" is room at 1, 0 outdoors.
  Place board "the Company's house" is room at 2, 0 indoors.
  Passage tap_door "Aster's door" is door between tap and green.
  Passage board_way "the road to the Company's house" is path between green and board.
  Company party "You" of 1 at board.
  Person factor "Aster" at tap { Role "a factor of the Founders' Exchange". Profession factor. Peaceable. }
  Person keeper "Keeper Mella" at board { Role "keeper of the Company's board". Peaceable. }
  Entity company: institution "the Company's Company".
  Initially Assert stationOf(party, ${station}).
  Initially Set rankIn(party, company) to ${rank}.
  Initially Set quantity(party, gold) to 30.
  Initially Set quantity(factor, gold) to 30.
  Stage contract "the grain before the bell" of eastwater at tap {
    taproom bound to tap.
    green bound to green.
    board bound to board.
    factor bound to factor.
    keeper bound to keeper.
    company bound to company.
  }
}`;
const number = (t: Tiny, name: string, ...args: string[]) =>
  t.world.number(ModuleWriter.call(name, ...args));
const id = (local: string) => `tcontract__${local}`;

describe('World › Eastwater Tradecraft', () => {
  it('lets a lowly Company member haul one physical sack, earn wages, and record a deed at the board', async () => {
    expect(Canon.backgrounds.factor).toMatchObject({ use: 'profession', painting: 'broker' });
    const t = await Tiny.start(site('station_commoner'), { horizon: ['bonds', 'station', 'needs', 'belongings'],
      seed: 'eastwater-commoner' });
    await t.play('Ask Keeper Mella for work the Company needs carried');
    expect(t.journey.choices().map(c => c.label)).toContain('To the eastern harbour green');
    await t.play('To the eastern harbour green', 'Take', "To Aster's taproom",
      'To the Eastwater measuring floor', "Bring the Company's sack over the Eastwater scale");
    expect(t.journey.holds(id('haul_done'), id('grain_job'))).toBe(true);
    expect(number(t, 'wages', 'party')).toBe(3);
    expect(number(t, 'quantity', 'party', 'gold')).toBe(33);
    expect(number(t, id('grainStock'), 't__factor')).toBe(7);
    await t.play("To Aster's taproom", 'To the eastern harbour green', "To the Company's house",
      "Give Keeper Mella the Eastwater clerk's tally");
    expect(t.journey.holds(id('haul_recorded'), id('grain_job'))).toBe(true);
    expect(number(t, 'deedsFor', 'party', 't__company')).toBe(1);
    expect(number(t, id('grainStock'), 't__company')).toBe(0);
  }, 10000);

  it('lets a genteel Company member audit and buy before the bell, transferring grain stock by warrant', async () => {
    const t = await Tiny.start(site('station_aristocrat'), { horizon: ['bonds', 'station', 'needs', 'belongings'],
      seed: 'eastwater-genteel' });
    expect(t.journey.choices().some(c => /work the Company needs carried/.test(c.label))).toBe(false);
    await t.play("Ask Keeper Mella for the Company's office work", 'To the eastern harbour green', "To Aster's taproom",
      'Talk to Aster', 'Read the pre-bell grain weights with Aster',
      'Buy one pre-bell sack for the Company at the counted price');
    expect(t.journey.holds(id('grain_bought'), id('grain_job'))).toBe(true);
    expect(number(t, 'quantity', 'party', 'gold')).toBe(18);
    expect(number(t, id('grainStock'), 't__factor')).toBe(5);
    expect(number(t, id('grainStock'), 't__company')).toBe(1);
    await t.play('Take your leave', 'To the eastern harbour green', "To the Company's house",
      "Give Keeper Mella Aster's grain warrant");
    expect(t.journey.holds(id('office_recorded'), id('grain_job'))).toBe(true);
    expect(number(t, 'deedsFor', 'party', 't__company')).toBe(1);
  }, 10000);

  it('asks a Company member, not a stranger, to take either route', async () => {
    const t = await Tiny.start(site('station_commoner', 0), { horizon: ['bonds', 'station', 'needs', 'belongings'],
      seed: 'eastwater-unranked' });
    const labels = t.journey.choices().map(c => c.label).join(' ');
    expect(labels).not.toMatch(/work the Company needs carried|Company's office work/);
  }, 10000);

  it('does not let an audited gentility buy the lot after the market bell', async () => {
    const t = await Tiny.start(site('station_aristocrat'), { horizon: ['bonds', 'station', 'needs', 'belongings'],
      seed: 'eastwater-late' });
    await t.play("Ask Keeper Mella for the Company's office work", 'To the eastern harbour green', "To Aster's taproom",
      'Talk to Aster', 'Read the pre-bell grain weights with Aster', 'Take your leave', '=09:01', 'Talk to Aster');
    expect(t.journey.choices().some(c => /Buy one pre-bell sack/.test(c.label))).toBe(false);
    expect(number(t, id('grainStock'), 't__factor')).toBe(6);
  }, 10000);
});
