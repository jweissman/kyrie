import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ModuleWriter } from 'kyr-lang';
import { KyrTemplates } from '../../src/world/kyr-template';
import { Tiny } from '../support/tiny';

// The first town's encounters drawn from a repertoire (OR-8754; data/generation/town/uneasy.kyrt): beside the owner's
// three of 6 December, one more of each kind (a room of the house, a trouble in the wild beside the town, a door off
// the green), each found by what is seen or heard in the town and a question put to the right person, each ending in
// a change the world keeps. Played here on a town of three rooms and the edge of its wild, the template's own lines
// filled as the reference settlement fills them, not a world.
const root = join(import.meta.dir, '../..');
const template = KyrTemplates.parse(readFileSync(join(root, 'data/generation/town/uneasy.kyrt'), 'utf8'));
const town = `
Place town "Ashby" is settlement.
Place town_green "the green" is room within town outdoors.
Place town_taproom "Hob's house" is room within town indoors.
Passage town_inn_door "Hob's door" is door between town_green and town_taproom.
Place town_wood "the old woods above Ashby" is site within town.
Place town_wood_edge "the edge of the old woods" is room within town_wood outdoors.
Passage town_wood_path "the path out of the town" is path between town_green and town_wood_edge taking 15 minutes.
Person town_innkeeper "Hob" at town_taproom { Role "the keeper of the house". Peaceable. Pronouns he. }
Company party "You" of 1 at town_green.
Initially Set quantity(party, rations) to 0. Initially Set quantity(party, gold) to 0.`;
const values = { t: 'town', s: 'town', innkeeper: 'Hob', town: 'Ashby', wild: 'the old woods', wilddeep: 'the old woods',
  wilds: 'town_wood', edge: 'town_wood_edge' };
const option = (name: string) => KyrTemplates.fill(template.sections.find(s => s.option === name)!.lines, values);
const start = (name: string, more: string[] = []) => Tiny.start([town, ...option(name)].join('\n'), { seed: `drawn:${name}`,
  horizon: ['probing', 'inhabitants', 'belongings', ...more] });
const call = (rel: string, ...args: string[]) => ModuleWriter.call(rel, ...args);
// What a player may do here, by its command's beginning (go(party,t__town_inn_door,…), t__town_gt_ask(…)).
const act = async (t: Tiny, begins: string) => {
  const o = t.campaign.offered().find(x => x.id.startsWith(begins));
  expect([begins, !!o]).toEqual([begins, true]);
  return t.perform(o!.id);
};
// A check may fail and be tried again, as a player tries it again.
const until = async (t: Tiny, begins: string, done: () => boolean) => {
  for (let i = 0; i < 12 && !done(); i++) { await act(t, begins); }
  expect(done()).toBe(true);
};
describe('the first town\'s encounters, drawn', () => {
  it('writes one of each kind for a town, by its world, from a repertoire of more than one each', () => {
    const kinds = new Map<string, string[]>();
    for (const s of template.sections.filter(x => x.group !== x.option)) {
      kinds.set(s.group, [...kinds.get(s.group) ?? [], s.option]);
    }
    // The story-shapes (shape) are written here too, and drawn apart under a salt of their own
    // (ReferenceSettlement.shapes; test/small/town-shapes-drawn).
    expect(Object.fromEntries(kinds)).toEqual({ house: ['antlers', 'lodger'], wild: ['hero', 'goat'],
      door: ['wicks', 'clock'], shape: ['quiet', 'stranded', 'trial', 'debt', 'toll'] });
    const drawn = KyrTemplates.choose(template, 'ashby:uneasy').map(s => s.group);
    expect(drawn).toEqual(['ring', 'house', 'wild', 'door', 'shape']);
  });
  it('the lodger\'s trunk: the boots at the stair, asked after, the room upstairs, the trunk forced and left open', async () => {
    const t = await start('lodger');
    await act(t, 'go(party,t__town_inn_door');
    expect(t.world.test(call('knows', 'party', 't__town_lg_boots'))).toBe(true);
    await act(t, 'talk_to(party,t__town_innkeeper');
    await act(t, 't__town_lg_ask(');
    expect(t.world.test(call('knows', 'party', 't__town_lg_told'))).toBe(true);
    await act(t, 'go(party,t__town_lg_stair');
    expect(t.where()).toBe('t__town_lg_room');
    await until(t, 't__town_lg_force(', () => t.world.test(call('state', 't__town_lg_trunk', 't__rifled')));
    expect(t.world.number(call('quantity', 'party', 'gold'))).toBe(9);
    expect(t.world.test(call('knows', 'party', 't__town_lg_book'))).toBe(true);
  }, 30000);
  // The map over his cot had been named and could not be looked at (OR-12072): it says what his book does.
  it('the lodger\'s map: read, where the trunk will not give', async () => {
    const t = await start('lodger');
    for (const step of ['go(party,t__town_inn_door', 'talk_to(party,t__town_innkeeper', 't__town_lg_ask(',
      'go(party,t__town_lg_stair']) { await act(t, step); }
    await until(t, 'look_closely(party,t__town_lg_map', () => t.world.test(call('knows', 'party', 't__town_lg_book')));
    expect(t.world.test(call('state', 't__town_lg_trunk', 't__strapped'))).toBe(true);
  }, 30000);
  it('the stray goat: asked after on the green, found at the fold, coaxed home, and paid for in cheese', async () => {
    const t = await start('goat');
    await act(t, 'wait(party');
    expect(t.world.test(call('knows', 'party', 't__town_gt_lost'))).toBe(true);
    await act(t, 'talk_to(party,t__town_gt_nell');
    await act(t, 't__town_gt_ask(');
    await act(t, 'go(party,t__town_wood_path');
    await act(t, 'go(party,t__town_gt_fold_way');
    expect(t.where()).toBe('t__town_gt_fold');
    await until(t, 't__town_gt_coax(', () => t.world.test(call('state', 't__town_gt_goat', 't__fetched')));
    expect(t.world.one('at', 't__town_gt_goat')).toBe('t__town_green');
    await act(t, 'go(party,t__town_gt_fold_way');
    await act(t, 'go(party,t__town_wood_path');
    await act(t, 'talk_to(party,t__town_gt_nell');
    // She greets with the goat on her thatch, and is not then told that it is home (OR-12614).
    const said = () => (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
    expect(said()).toMatch(/on the thatch again/);
    expect(t.journey.choices().map(c => c.label)).toContain('Tell Elspie you fetched her goat down');
    await act(t, 't__town_gt_thanks(');
    expect(said()).toMatch(/I thought she walked in!/);
    expect(t.world.number(call('quantity', 'party', 'rations'))).toBe(3);
  }, 30000);
  // His offer had bound the company as it was heard, with no word of theirs (OR-11570).
  it('the fading hero: his offer is taken or refused by a word of the company\'s, and may be taken later', async () => {
    const owed = (t: Tiny) => t.world.number(call('owes', 't__town_th_garrick', 'party'));
    const said = (t: Tiny) => t.campaign.offered().map(o => o.name).filter(n => /^(?:Say|Tell Garrick)/.test(n));
    const asked = async () => {
      const t = await start('hero', ['belief', 'conflict']);
      t.campaign.commitWorld(t.world.apply(['shakes', 'legend'].map(f => (
        { kind: 'assert' as const, call: call('knows', 'party', `t__town_th_${f}`) }))));
      await act(t, 'go(party,t__town_inn_door');
      await act(t, 'talk_to(party,t__town_th_garrick');
      await act(t, 't__town_th_confide(');
      expect([owed(t), said(t)]).toEqual([0, ['Say you will kill it for him', 'Say it is not for you']]);
      return t;
    };
    const t = await asked();
    await act(t, 't__town_th_leave(');
    expect([owed(t), said(t)]).toEqual([0, ['Tell Garrick Thorne you will kill the wolf']]);
    await act(t, 't__town_th_after(');
    expect([owed(t), said(t)]).toEqual([12, []]);
    const now = await asked();
    await act(now, 't__town_th_take(');
    expect([owed(now), said(now)]).toEqual([12, []]);
  }, 30000);
  // Each greeting written for what the company had changed in the town stood after the plain one, and was never said
  // (OR-12343: a blind player saved the hero's name, and the boy who plays at being him only "turned" to them). Said
  // once as it comes to hold, to somebody met before too; his word of a wolf still to be killed is not asked again.
  it('the fading hero: the boy and the hero have their say of the wolf once it is dead', async () => {
    const t = await start('hero', ['belief', 'conflict']);
    const greeted = async (who: string) => {
      await act(t, `talk_to(party,t__town_th_${who}`);
      const words = (t.campaign.history.at(-1)!.voiced ?? []).map(v => v.text).join(' ');
      const offered = t.campaign.offered().map(o => o.name);
      await act(t, 'take_leave(');
      return { words, offered };
    };
    const hold = (...fact: [string, ...string[]]) => t.campaign.commitWorld(t.world.apply([
      { kind: 'assert' as const, call: call(...fact) }]));
    hold('knows', 'party', 't__town_th_legend');
    const before = await greeted('wat');
    expect(before.words).toContain('Stand back, wolf!');
    expect(before.offered).toContain('Ask Wat about the wolf game');
    hold('heardOf', 't__town_th_wat', 't__town_th_pelts');
    await act(t, 'wait(party');
    const after = await greeted('wat');
    expect(after.words).toContain('He killed another!');
    expect(after.offered.filter(n => /wolf game/.test(n))).toEqual([]);
    expect((await greeted('wat')).words).toContain('turns to you');
    await act(t, 'go(party,t__town_inn_door');
    expect((await greeted('garrick')).words).toContain('They still come calling');
  }, 30000);
  it('the stopped clock: heard across the green, its wheel worked out, and hung over the shrine\'s door', async () => {
    const t = await start('clock');
    await act(t, 'wait(party');
    expect(t.world.test(call('knows', 'party', 't__town_ck_heard'))).toBe(true);
    await act(t, 'go(party,t__town_ck_door');
    await act(t, 'talk_to(party,t__town_ck_ada');
    await act(t, 't__town_ck_ask(');
    await until(t, 't__town_ck_count(', () => t.world.test(call('state', 't__town_ck_clock', 't__hung')));
    expect(t.world.one('at', 't__town_ck_clock')).toBe('t__town_green');
    expect(t.world.number(call('quantity', 'party', 'gold'))).toBe(8);
  }, 30000);
  // Searched for by hand, the mother candle had been denied: "Nothing is hidden here" (OR-11205).
  it('the wax-drowned shop: searched, it says the wax is in the way of whatever is under it', async () => {
    const t = await start('wicks');
    await act(t, 'wait(party');
    await act(t, 'go(party,t__town_wk_door');
    await t.play('Search here');
    const found = t.journey.latest;
    expect(found).toMatch(/The wax covers the floor.*you search /s);
    expect(found).not.toMatch(/nothing/i);
  }, 30000);
});
