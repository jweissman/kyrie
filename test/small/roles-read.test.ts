import { describe, expect, it } from 'bun:test';
import personaTables from '../../data/generation/tables/persona.json';
import { Battle } from '../../src/arena';
import { CampaignTick } from '../../src/campaign/campaign-tick';
import { CombatProjection } from '../../src/combat-projection';
import { Content } from '../../src/content';
import type { CreatureStore } from '../../src/creature-store';
import { ItemCatalog } from '../../src/item-catalog';
import { Conditions } from '../../src/ports/conditions';
import { Roles } from '../../src/ports/roles';
import { Traits } from '../../src/ports/traits';
import { FightAnswers } from '../../src/ui/fight-answers';
import { ModuleWriter } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The role a person has at heart (OR-11095, DR-394), one of sixteen: drawn with them and kept on their record, and what
// it lets them do from the start, each an act nobody without it is offered (data/rules/roles.kyr).
const begun = async (kyr: string, role: string, more: { horizon?: string[]; hurt?: 'badly' | 'a scratch'; gear?: string[] } = {}) => {
  const t = await Tiny.start(kyr, { horizon: ['roles', ...more.horizon ?? []], seed: 's0', party: [{ name: 'Averil',
    raceId: 'human', classId: 'warrior', role, ...more.gear ? { gear: more.gear } : {} }] });
  if (!more.hurt) { return t; }
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([t.campaign.readout.partyIds[0]!]);
  lease.creatures[0]!.state.hp = more.hurt === 'badly' ? 2 : lease.creatures[0]!.base.maxHp - 1;
  lease.commit(lease.creatures); lease.release();
  t.campaign.refreshProjection(); CampaignTick.settle(t.campaign);
  return t.look();
};
const offered = (t: Tiny) => t.campaign.offered().map(o => o.id);
const act = (t: Tiny, name: string) => offered(t).find(id => id.startsWith(`${name}(`));
const told = (t: Tiny) => (t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ');
const number = (t: Tiny, name: string, ...args: string[]) => t.world.number(ModuleWriter.call(name, ...args));
const inn = `
  Place inn "the inn" is room indoors.
  Company party "You" of 1 at inn. Initially Set quantity(party, gold) to 5.
  Person branwen "Branwen" at inn { Profession innkeeper. Peaceable. }
  Initially Assert hearsTalk(branwen, inn, inn_talk).
  Person pedlar "Odo" at inn { Role "a pedlar". Peaceable. }
  Goal false.`;
const shop = `
  Place town "Ley" is settlement. Place shop "the shop" is room within town indoors.
  Company party "You" of 1 at shop. Initially Set quantity(party, gold) to 5.
  Person wat "Wat" at shop { Role "a chandler". Peaceable. Sells lamp_oil for 3 coin from 6. }
  Entity wat_word: fact "'Trade is poor,' says {?g}.". Initially Assert firstWord(wat, wat_word).
  Initially Assert hearsTalk(wat, town, shop_talk). Initially Set quantity(wat, gold) to 20.
  Goal false.`;
const moor = 'Place moor "the moor" is wilderness. Company party "You" of 1 at moor. Goal false.';

// A company of one with this at heart, and someone willing in the hall beside them.
const two = (role: string, more = '') => Tiny.start(`
  Place hall "the hall" is room indoors. Place lane "the lane" is room outdoors.
  Passage gate "the door" is path between hall and lane. Initially Assert restful(hall).
  Company party "You" of 1 at hall.
  Person hob "Hob" at hall { Role "a hired hand". Ancestry human. Calling warrior. Peaceable. Pronouns he. }
  Initially Assert willing(hob, party). Initially Set hire(hob) to 0. ${more}
  Goal false.`, { horizon: ['roles'], seed: 's0', party: [{ name: 'Averil', raceId: 'human', classId: 'thief', role }] });
describe('what a person is at heart', () => {
  it('is one of the sixteen a person is drawn with, and the one given where one is', () => {
    const table = Object.values((personaTables.personaRole as { groups: Record<string, string[]> }).groups).flat();
    expect([...Roles.all].sort()).toEqual([...table].sort());
    const drawn = new Set(Array.from({ length: 80 }, (_, i) => new Content('roles').createCreature(ItemCatalog.canon, `p${i}`,
      { raceId: 'human', classId: 'warrior' }).role!));
    expect([...drawn].every(r => Roles.valid(r))).toBe(true);
    expect(drawn.size).toBeGreaterThan(10);
  });
  it('is told on a perk of its own, which is offered to nobody', () => {
    const born = Object.entries(Traits.table()).filter(([id]) => id.startsWith('born_'));
    expect(born.map(([id]) => id.slice('born_'.length)).filter(r => !Roles.valid(r))).toEqual([]);
    expect(born.filter(([, t]) => t.perk?.offered || !/^You can .*\.$/.test(t.description ?? ''))).toEqual([]);
  });
  it('breaks off what takes an hour out in the country when something comes', async () => {
    const { actions } = (await begun(moor, 'provider')).campaign.module;
    expect(['find_food', 'see_to_hurts', 'send_back', 'teach_companion'].filter(id =>
      !JSON.stringify(actions.find(a => a.id === id)?.interrupt ?? '').includes('threatened'))).toEqual([]);
  });
  it('lets a provider find a day\'s food outside a town, once a day', async () => {
    expect(act(await begun(moor, 'composer'), 'find_food')).toBeUndefined();
    const t = await begun(moor, 'provider'), had = number(t, 'quantity', 'party', 'rations');
    await t.perform(act(t, 'find_food')!);
    expect(number(t, 'quantity', 'party', 'rations')).toBe(had + 1);
    expect(act(t, 'find_food')).toBeUndefined();
    expect(act(await begun(inn, 'provider'), 'find_food')).toBeUndefined();
  });
  it('lets a performer play to a room, once, and everyone there knows the company', async () => {
    const t = await begun(inn, 'performer');
    await t.perform(act(t, 'play_to_room')!);
    expect(['branwen', 'pedlar'].map(g => number(t, 'standingWith', `t__${g}`, 'party'))).toEqual([1, 1]);
    expect(t.world.related('playing')).toEqual([]);
    expect(act(t, 'play_to_room')).toBeUndefined();
  });
  it('lets a crafter do a day\'s work for a shop, out of the shop\'s own purse', async () => {
    const t = await begun(shop, 'crafter');
    await t.perform(act(t, 'work_trade')!);
    expect([number(t, 'quantity', 'party', 'gold'), number(t, 'quantity', 't__wat', 'gold')]).toEqual([13, 12]);
    expect(act(t, 'work_trade')).toBeUndefined();
  });
  it('lets a champion offer help, once with each keeper, and be told the trouble', async () => {
    const t = await begun(shop, 'champion');
    await t.perform(act(t, 'offer_help')!);
    expect(number(t, 'standingWith', 't__wat', 'party')).toBe(1);
    expect(t.world.test(ModuleWriter.call('toldMatter', 't__wat', 'party'))).toBe(true);
    expect(told(t)).toContain('Trade is poor');
    expect(act(t, 'offer_help')).toBeUndefined();
    // Nor where the keeper has told the trouble already: the offer had then no more to say than that they had not
    // looked for it (OR-12347).
    const heard = await begun(`${shop} Initially Assert toldMatter(wat, party).`, 'champion');
    expect(act(heard, 'offer_help')).toBeUndefined();
  });
  it('lets a healer see to the company\'s hurts, once a day, where they may rest or once one is sorely hurt', async () => {
    // A scratch waits for a place to rest: offered anywhere, it had stood on every page from the first blow to the end.
    expect(act(await begun(moor, 'healer'), 'see_to_hurts')).toBeUndefined();
    expect(act(await begun(moor, 'healer', { hurt: 'a scratch' }), 'see_to_hurts')).toBeUndefined();
    const camp = `${moor} Initially Assert restful(moor).`;
    expect(act(await begun(camp, 'healer', { hurt: 'a scratch' }), 'see_to_hurts')).toBeDefined();
    expect(act(await begun(camp, 'healer'), 'see_to_hurts')).toBeUndefined();
    // More than a third of their health gone: seven of eleven, and not two of three.
    expect([[7, 11], [2, 3], [8, 11], [1, 8]].map(([hp, max]) => Conditions.sorely(hp!, max!)))
      .toEqual([true, false, false, true]);
    const t = await begun(moor, 'healer', { hurt: 'badly' }), hp = () => t.campaign.readout.creatures.find(c => c.id === t.campaign.readout.partyIds[0])!.state.hp, was = hp();
    await t.perform(act(t, 'see_to_hurts')!);
    expect(hp()).toBeGreaterThan(was);
    expect(act(t, 'see_to_hurts')).toBeUndefined();
  });
  it('lets an inspector know the worth of a find, and a keeper who is one say it to a company they are warm to', async () => {
    const gear = ['grave_rings'], t = await begun(moor, 'inspector', { gear });
    await t.perform(act(t, 'look_over')!);
    expect(told(t)).toMatch(/is worth \d+ coin/);
    expect(act(t, 'look_over')).toBeUndefined();
    const warm = shop.replace('Goal false.', `Initially Assert roleOf(wat, role_inspector).
      Initially Set standingWith(wat, party) to 3. Goal false.`);
    expect(act(await begun(warm, 'composer', { gear }), 'ask_worth')).toBeDefined();
    expect(act(await begun(warm.replace('to 3.', 'to 2.'), 'composer', { gear }), 'ask_worth')).toBeUndefined();
  });
  it('is done by a keeper for a company they are warm to: food put by, and hurts seen to', async () => {
    const warm = (role: string) => shop.replace('Goal false.', `Initially Assert roleOf(wat, role_${role}).
      Initially Set standingWith(wat, party) to 3. Goal false.`);
    const fed = await begun(warm('provider'), 'composer'), had = number(fed, 'quantity', 'party', 'rations');
    await fed.perform(act(fed, 'take_put_by')!);
    expect(number(fed, 'quantity', 'party', 'rations')).toBe(had + 1);
    expect(act(fed, 'take_put_by')).toBeUndefined();
    expect(act(await begun(warm('healer'), 'composer', { hurt: 'badly' }), 'have_hurts_seen')).toBeDefined();
    expect(act(await begun(warm('healer'), 'composer'), 'have_hurts_seen')).toBeUndefined();
  });
  it('lets a field marshal draw out a band next door, and wait for it', async () => {
    const den = (role: string) => begun(`
      Place yard "the yard" is room outdoors. Place barn "the barn" is room indoors.
      Passage gate "the barn door" is door between yard and barn.
      Company party "You" of 1 at yard.
      Person sons "the footpads" at barn { Role "footpad". Ancestry human. Calling warrior. Level 1. Numbers 2. Temperament savage. }
      Goal false.`, role, { horizon: ['inhabitants', 'conflict'] });
    expect(act(await den('composer'), 'rouse')).toBeUndefined();
    const t = await den('fieldmarshal');
    expect(act(t, 'rouse')).toBeDefined();
    // Said of the place, which the page names: "Rouse the band next door" was of a band nobody had told of (OR-11648).
    expect(t.screen.camp.map(c => c.alone)).toContain('Rouse the barn');
  });
});
describe('what a person is at heart, with somebody beside them', () => {
  it('lets a protector stand between a companion and a blow, and turn a heavy one aside', () => {
    const made = (id: string, role: string) => CombatProjection.fighter(ItemCatalog.canon, new Content(id)
      .createCreature(ItemCatalog.canon, id, { raceId: 'human', classId: 'mage', role }), 'fighters');
    expect(made('m', 'composer').abilities).not.toContain('stand_between');
    const does = (b: Battle, id: string) => b.legalCommands().find(c => c.ability === id);
    const onward = (b: Battle) => b.step(b.playerControls(b.state.actor) ? does(b, 'wait')! : b.chosen());
    let turned = 0;
    for (let seed = 0; seed < 12; seed++) {
      const b = new Battle({ id: 'bout', combatants: [made('w', 'protector'), made('m', 'protector'),
        new Content('f0').creature('hollow_stalker', 'f0', 'goblins', 1)], abilities: Content.abilities }, `between-${seed}`);
      for (let i = 0; i < 30 && !b.state.outcome; i++) {
        const { actor, combatants } = b.state, at = combatants.find(f => f.id === 'f0')!.windup?.target, from = b.events.length;
        if (!at || at === actor || !does(b, 'stand_between')) { onward(b); continue; }
        expect(FightAnswers.of(b.state, combatants.find(f => f.id === actor)!, Content.ability('stand_between')!).turns).toBeDefined();
        b.step(does(b, 'stand_between')!);
        const struck = () => b.events.slice(from).some(e => e.type === 'action' && e.command.actor === 'f0');
        while (!b.state.outcome && !struck()) { onward(b); }
        expect(b.events.slice(from).filter(e => e.type === 'damage' && e.actor === 'f0' && e.amount > 0)).toEqual([]);
        turned++;
      }
    }
    expect(turned).toBeGreaterThan(0);
  });
  it('lets a supervisor send for a companion left waiting, from another place', async () => {
    for (const [role, has] of [['supervisor', true], ['composer', false]] as const) {
      const t = await two(role);
      await t.perform(act(t, 'recruit')!);
      await t.perform(act(t, 'hold_here')!);
      expect(act(t, 'send_for')).toBeUndefined();
      await t.play('To the lane');
      expect(!!act(t, 'send_for')).toBe(has);
      if (!has) { continue; }
      await t.perform(act(t, 'send_for')!);
      expect(t.world.related('memberOf').filter(r => r.args[1] === 'party')).toHaveLength(2);
    }
  });
  it('lets a supervisor send a companion back for food when it runs short, at what a shop asks for it', async () => {
    for (const [role, has] of [['supervisor', true], ['composer', false]] as const) {
      const t = await two(role, 'Initially Set quantity(party, gold) to 5. Initially Set quantity(party, rations) to 1.');
      await t.play('To the lane');
      expect(act(t, 'send_back')).toBeUndefined();
      await t.play('To the hall');
      await t.perform(act(t, 'recruit')!);
      expect(act(t, 'send_back')).toBeUndefined();
      await t.play('To the lane');
      expect(!!act(t, 'send_back')).toBe(has);
      if (!has) { continue; }
      await t.perform(act(t, 'send_back')!);
      expect([number(t, 'quantity', 'party', 'gold'), number(t, 'quantity', 'party', 'rations')]).toEqual([1, 3]);
      expect(act(t, 'send_back')).toBeUndefined();
    }
  });
  it('lets a teacher teach a companion a skill of their own, once a day, where the company may rest', async () => {
    const t = await two('teacher');
    expect(act(t, 'teach_companion')).toBeUndefined();
    await t.perform(act(t, 'recruit')!);
    const lesson = act(t, 'teach_companion')!, [, pupil, skill] = /\(party,[^,]+,([^,]+),([^,]+)/.exec(lesson)!;
    expect(t.world.test(ModuleWriter.call('brings', pupil!, skill!))).toBe(false);
    await t.perform(lesson);
    expect(t.world.test(ModuleWriter.call('brings', pupil!, skill!))).toBe(true);
    expect(act(t, 'teach_companion')).toBeUndefined();
  });
  it('is a lesson from a keeper who is a teacher, for a company they are warm to', async () => {
    const warm = (standing: number) => shop.replace('Goal false.', `Initially Assert roleOf(wat, role_teacher).
      Initially Set standingWith(wat, party) to ${standing}. Goal false.`)
      .replace('Role "a chandler".', 'Role "a chandler". Ancestry human. Calling cleric.');
    const t = await begun(warm(3), 'composer');
    const lesson = act(t, 'learn_from')!, skill = lesson.slice(0, -1).split(',')[3]!;
    await t.perform(lesson);
    expect(t.world.related('brings').some(r => r.args[1] === skill)).toBe(true);
    expect(offered(t)).not.toContain(lesson);
    expect(act(await begun(warm(2), 'composer'), 'learn_from')).toBeUndefined();
  });
});
