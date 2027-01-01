import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';
import { BodyContract } from '../support/body-contract';
import { CreatureDelta } from '../../src/record/creature-delta';
import { EventDelta } from '../../src/record/event-delta';
import { Advancement } from '../../src/rules/advancement';
import type { CreatureStore } from '../../src/creature-store';
import type { Campaign } from '../../src/campaign/campaign';
import type { CampaignEvent } from '../../src/record/command-event';
import type { ExchangeLine } from '../../src/presentation/narrator';
import { ToldConsequences } from '../../src/presentation/told-consequences';
import { ToldBodies } from '../../src/presentation/told-bodies';
import type { Battle } from '../../src/battle';
import type { Command } from '../../src/model';
import { BodyConsequences } from '../../src/campaign/body-consequences';

// What a command did to the company's bodies is told from its delta (OR-10210's first step; the owner's
// asks/2026-12-18-structure.md, family 1): experience gained and a level waiting read from creatureXp
// (BodyConsequences), a ration eaten and coin spent from the world's counts (ActConsequences, OR-9912), each told by
// construction; and the telling's contract reads each from the delta in general (BodyContract): an experience, mana
// change with no line is untold; and the purses hold what their count says.
const den = `
  Place lane "the lane" is room outdoors.
  Place den "the den" is room outdoors.
  Passage track "the track" is path between lane and den.
  Company party "You" of 1 at lane.
  Person rats "the rats" at den { Role "rats, fat and bold". Species rat. Numbers 2. Level 1. Lair den. }
  Goal false.`;
const storeOf = (c: Campaign) => (c as unknown as { creatures: CreatureStore }).creatures;
const melee = (b: Battle): Promise<Command> => {
  const legal = b.legalCommands();
  return Promise.resolve(legal.find(x => x.ability === 'melee') ?? legal[0]!);
};
// The fight's part: the one whose delta moved the company's experience.
const gained = (c: Campaign) => c.history.find(e => CreatureDelta.moved(EventDelta.of(e), 'creatureXp').size)!;

describe('the body told from the command\'s delta', () => {
  it('tells a level earned in a fight where it is earned, its experience covered by its gain', async () => {
    const t = await Tiny.start(den, { horizon: ['inhabitants'],
      party: [{ name: 'Tam', raceId: 'human', classId: 'warrior', level: 3 }] });
    const c = t.campaign, tam = c.readout.partyIds[0]!, store = storeOf(c), lease = store.acquire([tam]);
    lease.creatures[0]!.state.experience = Advancement.threshold(4) - 1;
    lease.commit(lease.creatures); lease.release();
    const walk = new ToldWalk(t.journey);
    await walk.played('To the den');
    await walk.fought('Attack', melee);
    const event = gained(c), o = event.consequences ?? [];
    expect(o.filter(x => x.kind === 'experience').map(x => x.handled)).toEqual(['covered']);
    expect(o.filter(x => x.kind === 'level-ready').map(x => 'level' in x && x.level)).toEqual([4]);
    expect(ToldConsequences.of(c, event).map(l => l.text)).toContain(
      'You are ready for level 4, taken at the next sheltered rest.');
    expect(walk.breaches).toEqual([]);
  }, 20000);
  it('tells a level several earned at once in one line, and another level in its own', () => {
    const ready = (who: string, name: string, level = 2) => ({ kind: 'level-ready' as const, who, name, level,
      handled: 'told' as const });
    const { ready: lines } = ToldBodies.of(['tam', 'naivara', 'edwy'], [ready('tam', 'Tam'), ready('naivara', 'Naivara', 3),
      ready('edwy', 'Edwy')]);
    expect(lines.map(l => [l.text, l.told.length])).toEqual([
      ['You and Edwy are ready for level 2, taken at the next sheltered rest.', 2],
      ['Naivara is ready for level 3, taken at the next sheltered rest.', 1]]);
  });
  it('catches experience and mana moved in the delta with no line, a level unsaid, and a purse its count is not', () => {
    const count = { of: 9 }, world = { measured: () => [{ call: { args: ['party', 'gold'] } }], number: () => count.of };
    const c = { playerActor: 'party', world, readout: { partyIds: ['tam'],
      creatures: [{ id: 'tam', base: { level: 1 }, state: { gold: 4 } }] } } as unknown as Campaign;
    const next = Advancement.threshold(2);
    const event = { action: 'rest(party)', combat: [], changes: [
      `- creatureXp(tam) = ${next - 10}`, `+ creatureXp(tam) = ${next + 10}`,
      '- creatureMana(tam) = 2', '+ creatureMana(tam) = 6'],
    consequences: [{ kind: 'mana', who: 'tam', name: 'Tam', amount: 4, left: 6, handled: 'told' }] } as
      unknown as CampaignEvent;
    const untold = (lines: ExchangeLine[]) => BodyContract.breaches(c, event, lines).map(b => b.change);
    expect(untold([])).toEqual([`tam's experience ${next - 10} to ${next + 10}, in the delta, with no consequence`,
      'tam\'s mana 2 to 6, told by no line', 'tam\'s level 2 earned, no line saying it',
      'the company\'s purses hold 4 coin; its count says 9']);
    // Told: the mana by its line, the level in the flow; and the count what the purses hold.
    count.of = 4;
    const lines = [{ text: 'You recover 4 mana.', kind: 'event', update: true, consequences: event.consequences },
      { text: 'You are ready for level 2, taken at the next sheltered rest.', kind: 'event' }] as ExchangeLine[];
    (event.consequences ??= []).push({ kind: 'experience', who: 'tam', name: 'Tam', amount: 20, left: next + 10, handled: 'told' });
    lines[0]!.consequences = event.consequences;
    expect(untold(lines)).toEqual([]);
  });
});

// Hit points moved by an act outside a fight are told by construction, the amount said (OR-10271; careful-reader-v3-6,
// P107: a sprig of bay laid on Sibyl, 1 to 4 of 12): a health consequence of the command's delta (creatureHp), covered
// by the part's own heal where it leaves them where the command did ("Sibyl recovers 4 HP (5 HP)."), else told by the
// engine with the amount and where it leaves them; and the contract holds it in general, whatever moved them.
const herbs = `
  Place yard "the yard" is room outdoors.
  Company party "You" of 1 at yard.
  Person ysolde "Ysolde" at yard { Role "a herb-wife". Ancestry human. Peaceable. Pronouns she. }
  Topic herbs with ysolde "Ask Ysolde for herbs" when true once {
    Says "'Here,' says Ysolde.". On discuss { Give bay_gathered to actor. }
  }
  Goal false.`;
describe('hit points moved outside a fight', () => {
  it('are a health consequence, covered by the heal that told them, the contract held', async () => {
    const t = await Tiny.start(herbs, { horizon: ['belongings'], party: [{ name: 'Sibyl', raceId: 'human',
      classId: 'warrior' }], unread: true });
    await t.play('^Ask Ysolde for herbs');
    const c = t.campaign, me = c.readout.partyIds[0]!, lease = storeOf(c).acquire([me]);
    try { lease.creatures[0]!.state.hp = 1; lease.commit(lease.creatures); } finally { lease.release(); }
    c.refreshProjection(); t.look(true);
    const walk = new ToldWalk(t.journey), tend = t.journey.choices().find(x => /^use_item\(/.test(x.command))!;
    await walk.turn(() => t.journey.play(tend.label), tend.label);
    const event = c.history.at(-1)!, hp = CreatureDelta.hp(EventDelta.of(event)).get(me)!;
    expect(hp.before).toBe(1);
    expect((event.consequences ?? []).filter(o => o.kind === 'health')).toEqual([{ kind: 'health', who: me,
      name: 'Sibyl', amount: hp.after - 1, left: hp.after, most: 10, handled: 'covered',
      witness: `fight:hp:${me}:${hp.after}` }]);
    expect(walk.breaches).toEqual([]);
  }, 20000);
  it('are told with the amount where nothing of the part told them, and untold breaks the contract', async () => {
    const t = await Tiny.start(herbs, { horizon: ['belongings'], party: [{ name: 'Sibyl', raceId: 'human',
      classId: 'warrior' }] });
    const c = t.campaign, me = c.readout.partyIds[0]!;
    const event = { action: 'mend(party)', combat: [], changes: ['- creatureHp(' + me + ') = 1',
      '+ creatureHp(' + me + ') = 4'] } as unknown as CampaignEvent;
    event.consequences = BodyConsequences.of(EventDelta.of(event), storeOf(c), [me], []);
    expect(event.consequences).toEqual([{ kind: 'health', who: me, name: 'Sibyl', amount: 3, left: 4,
      most: 10, handled: 'told' }]);
    const lines = ToldConsequences.lines(c, event);
    expect(lines.map(l => l.text)).toEqual(['You recover 3 hit points (badly hurt now).']);
    expect(BodyContract.health(event, lines, [me])).toEqual([]);
    expect(BodyContract.health(event, [], [me])).toEqual([`${me}'s hit points 1 to 4, told by no line with its amount`]);
    expect(BodyContract.health({ ...event, consequences: [] }, [], [me]))
      .toEqual([`${me}'s hit points 1 to 4, in the delta, with no consequence`]);
  });
});
