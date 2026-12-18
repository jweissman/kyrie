import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { ToldWalk } from '../support/told-walk';
import { BodyContract } from '../support/body-contract';
import { CreatureDelta } from '../../src/campaign/creature-delta';
import { EventDelta } from '../../src/campaign/event-delta';
import { Advancement } from '../../src/rules/advancement';
import type { CreatureStore } from '../../src/creature-store';
import type { Campaign, CampaignEvent } from '../../src/campaign/campaign';
import type { ExchangeLine } from '../../src/presentation/narrator';
import { ToldConsequences } from '../../src/presentation/told-consequences';
import type { Battle } from '../../src/battle';
import type { Command } from '../../src/model';

// What a command did to the company's bodies is told from its delta (OR-10210's first step; the owner's
// asks/2026-12-26-structure.md, family 1): experience gained and a level waiting read from creatureXp
// (BodyConsequences), a ration eaten and coin spent from the world's counts (ActConsequences, OR-9912), each told by
// construction; and the telling's contract reads each from the delta in general (BodyContract): an experience, mana
// or coin change with no line is untold.
const den = `
  Place lane "the lane" is room at 0, 0 outdoors.
  Place den "the den" is room at 1, 0 outdoors.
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
  it('catches experience, mana and coin moved in the delta with no line, and a level unsaid', () => {
    const c = { readout: { partyIds: ['tam'], creatures: [{ id: 'tam', base: { level: 1 } }] } } as unknown as Campaign;
    const next = Advancement.threshold(2);
    const event = { action: 'rest(party)', combat: [], changes: [
      `- creatureXp(tam) = ${next - 10}`, `+ creatureXp(tam) = ${next + 10}`,
      '- creatureMana(tam) = 2', '+ creatureMana(tam) = 6', '- creatureGold(tam) = 9', '+ creatureGold(tam) = 4'],
    consequences: [{ kind: 'mana', who: 'tam', name: 'Tam', amount: 4, left: 6, handled: 'told' }] } as
      unknown as CampaignEvent;
    const untold = (lines: ExchangeLine[]) => BodyContract.breaches(c, event, lines).map(b => b.change);
    expect(untold([])).toEqual([`tam's experience ${next - 10} to ${next + 10}, in the delta, with no consequence`,
      'tam\'s mana 2 to 6, told by no line', 'tam\'s level 2 earned, no line saying it',
      'the company\'s purses moved -5 coin; its count was told to move 0']);
    // Told: the mana by its line, the level in the flow, and the coin by the purse's count.
    const lines = [{ text: 'You recover 4 mana.', kind: 'event', update: true, consequences: event.consequences },
      { text: 'You are ready for level 2, taken at the next sheltered rest.', kind: 'event' }] as ExchangeLine[];
    (event.consequences ??= []).push({ kind: 'spent', of: 'gold', name: 'coin', quantity: 5, left: 4, handled: 'told' },
      { kind: 'experience', who: 'tam', name: 'Tam', amount: 20, left: next + 10, handled: 'told' });
    lines[0]!.consequences = event.consequences;
    expect(untold(lines)).toEqual([]);
  });
});
