import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { MenuTree } from '../../src/frame/menu-tree';
import { RegionRoom } from '../../src/world/region-room';
import { KyrTemplates } from '../../src/world/kyr-template';
import roving from '../../data/generation/wild/roving.kyrt' with { type: 'text' };
import type { Frame } from '../../src/creation/protocol';
import type { Settlement } from '../../src/world/region-writer';

// A bed, a place to rest and a place of one's own, each found from the scene's menu (OR-8543; the owner, 13 and 18
// December: "it's impossible to find: healing, rest, a hostel, never mind find a safe-house you can develop"): the
// hostel's bed at night, a camp in the open and what goes about there after dark, and the reference town's loft
// (RegionRoom.reference), which had stood on the seventh page of a talk and been said nowhere.
const party = [{ name: 'Wenna', raceId: 'human', classId: 'warrior' }] as never;
const town = [
  'Place n "Oakhythe" is settlement at 0, 0.',
  'Place n_green "the green" is room within n at 1, 1 outdoors.',
  'Place n_taproom "Finnan\'s house" is room within n at 1, 0 indoors.',
  'Passage n_inn_door "Finnan\'s door" is door between n_taproom and n_green.',
  'Place n_hostel "the hostel" is room within n at 2, 1 indoors.',
  'Passage n_hostel_door "the hostel door" is door between n_hostel and n_green.',
  'Place n_wood "the old woods" is site within n at 0, 4.',
  'Place n_ud "the stair under the fallen stones" is room within n at 1, 7 underground 4 down.',
  'Passage n_wood_down "the steps down" is steps between n_green and n_ud.',
  'Person n_innkeeper "Finnan" at n_taproom { Role "woodwright". Ancestry human. Peaceable. }',
  'Person n_samwise "Samwise" at n_hostel { Role "hosteller". Ancestry human. Peaceable. Offers lodging "a pallet" for 1 coin. }',
  ...RegionRoom.reference({ id: 'n', name: 'Oakhythe', innkeeper: 'Finnan' } as Settlement),
  'Relation deepLevelOf(place, place).',
  'Company party "You" of 1 at n_green.', 'Initially Set quantity(party, gold) to 30.', 'Goal false.',
].join('\n');
// The night's band as the country's own table writes it, about a stretch of open ground.
const sections = KyrTemplates.parse(roving).sections, night = sections.find(s => s.group === 'night')!;
const wild = [
  'Place heath "the heath" is region at 0, 0 outdoors.', 'Place downs "the downs" is region at 1, 0 outdoors.',
  'Place den "the den" is region at 2, 0 outdoors.',
  'Passage track "the track" is path between heath and downs.', 'Passage scrape "the scrape" is path between downs and den.',
  'Relation roved(group). Relation comesAs(group, fact).', ...KyrTemplates.declared(sections.find(s => s.group === 'country')!.lines, {}, 'roving'),
  'Initially Assert roams(pack, heath).',
  ...KyrTemplates.declared(night.lines, { r: 'pack', home: 'den' }, 'roving'),
  'Company party "You" of 1 at heath.', 'Initially Set quantity(party, rations) to 3.', 'Goal false.',
].join('\n');
const packs = ['care', 'needs', 'services', 'belongings', 'houses', 'people', 'inhabitants', 'probing', 'canon'];
const frame = (t: Tiny): Frame => MenuTree.framed({ screen: t.screen, leaf: t.leaf } as Frame) as Frame;
// The rows of the scene's own menu, as every client is asked them: never more than four.
const rows = (t: Tiny): string[] => {
  const all = MenuTree.question(frame(t), { kind: 'place' }).place!.rows.map(r => r.label);
  expect(all.length).toBeLessThanOrEqual(4);
  return all;
};
const led = (t: Tiny, label: string) => t.glance.acts.find(a => a.label === label);
const gold = (t: Tiny): number => t.screen.purse.coin;

describe('a bed and a place to rest', () => {
  it('is led to at night from the green, and had for its coin', async () => {
    const t = await Tiny.start(town, { party, horizon: packs });
    await t.play('=22:00');
    expect(rows(t)[0]).toBe('To the hostel');
    expect(led(t, 'To the hostel, for a bed and supper')?.note).toBe('a bed for the night');
    await t.play('To the hostel');
    expect(rows(t)).toContain('Talk to Samwise');
    expect(led(t, 'Talk to Samwise about a bed and supper')?.note).toContain('for the night: take a pallet');
    await t.play('^Take a pallet');
    expect(gold(t)).toBe(29);
    expect(t.screen.expedition.daylight).not.toBe('night');
  });
  it('is a camp in the open, which says what goes about there after dark before it is made', async () => {
    const t = await Tiny.start(wild, { party, horizon: packs });
    const camp = () => t.screen.camp.find(a => /^Make camp/.test(a.label));
    await t.play('=19:00', '=21:00');
    expect(rows(t).some(l => /^Make camp/.test(l))).toBe(true);
    expect(camp()?.roused).toBe('Something goes about this country after dark, and may find you here.');
    expect(camp()?.disabled).toBeUndefined();
    // Not of the next country over, which nothing goes about.
    await t.play('To the downs');
    expect(camp()).toBeDefined();
    expect(camp()?.roused).toBeUndefined();
  });
  it('is a loft of its own: said to be let, its keeper led to for it, and led home to at night', async () => {
    const t = await Tiny.start(town, { party, horizon: packs });
    await t.play('>t__n_ud', '>t__n_taproom');
    expect(t.journey.taken.at(-1)?.told).toContain('the loft is to let, eight coin the week');
    expect(rows(t)).toContain('Talk to Finnan');
    expect(led(t, 'Talk to Finnan')).toMatchObject({ why: 'home', note: 'ask for the loft, by the week · 8 coin' });
    const keeper = t.screen.people.find(p => /n_innkeeper$/.test(p.id))!.id;
    expect(MenuTree.question(frame(t), { kind: 'talk', with: keeper, page: 0, trading: false }).talk!.rows[0]!.label)
      .toContain('for the loft, by the week');
    await t.play('^Talk to Finnan', '^Ask Finnan for the loft, by the week', '?^Take your leave');
    expect(gold(t)).toBe(22);
    // Its own bed before the hostel's, and the first thing done there at night.
    await t.play('>t__n_green', '=22:00');
    expect(rows(t)[0]).toBe("To the loft over Finnan's house");
    expect(led(t, 'To the hostel')?.why).not.toBe('night');
    await t.play('>t__n_room');
    expect(rows(t)[0]).toBe('Sleep in your own room');
    await t.play('Sleep in your own room');
    expect(gold(t)).toBe(22);
    expect(t.screen.expedition.daylight).not.toBe('night');
  });
});
