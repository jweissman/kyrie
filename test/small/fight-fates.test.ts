import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Played } from '../support/played';
import type { Battle } from '../../src/battle';
import type { CombatEvent } from '../../src/model';
import type { Frame } from '../../src/creation/protocol';
import { QuestionAsked } from '../../src/frame/question-asked';
import { SceneTold } from '../../src/frame/scene-told';
import { ActionFeedbackView } from '../../src/presentation/action-feedback';
import { Narration } from '../../src/presentation/narration';
import { Narrator } from '../../src/presentation/narrator';
import { PlayerView } from '../../src/presentation/player-view';
import { ScreenModel } from '../../src/ui/screen-model';
import { FightFates, type Fated } from '../../src/presentation/fight-fates';
import { CombatModel } from '../../src/ui/combat-model';

// What became of each of the company in a fight it ran from (OR-11200; impatient-presser-v3-5, P142-P150: the wood
// golem felled Laucian and Tam fled, and no page after it spoke of him; that he lived came only of pressing "Bind the
// wounds"). A den of three wolves, run from once one of three is down.
const den = `
  Place lane "the lane" is room outdoors.
  Place den "the den" is room outdoors.
  Passage track "the track" is path between lane and den.
  Company party "You" of 3 at lane.
  Person wolves "the wolves" at den { Role "wolves, lean and bold". Species wolf. Numbers 3. Level 3. Lair den. }
  Goal false.`;
const each = (...of: [string, boolean][]): Fated[] => of.map(([name, up]) => ({ name, down: !up }));
// The fight fought by blows, and run from once so many are down (none: as soon as it may be), as the place's page after
// it is told. The first of a few seeds in which the company got away with so many down, for the dice are not the point.
const ran = async (fallen: number) => {
  const party = ['Tam', 'Laucian', 'Wenna'].map(name => ({ name, raceId: 'human', classId: 'warrior' }));
  for (const seed of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
    const t = await Tiny.start(den, { horizon: ['inhabitants'], seed, party } as never), c = t.campaign;
    await t.play('the den');
    const before = PlayerView.observe(c);
    let battle: Battle | undefined;
    const event = await Played.leg(t.session, 'attack(t__wolves)', b => {
      battle = b;
      const legal = b.legalCommands(), down = b.state.combatants.filter(f => f.team === 'fighters' && !f.hp).length;
      return Promise.resolve((down >= fallen && legal.find(x => x.ability === 'flee'))
        || (legal.find(x => x.ability === 'melee') ?? legal[0]!));
    });
    const screen = ScreenModel.build(c), down = screen.party.filter(p => !p.hp).map(p => p.name);
    if (!FightFates.ran(event.combat) || down.length !== fallen || down.includes('Tam')) { continue; }
    const feedback = ActionFeedbackView.read(c, event, before);
    const leaf = Narrator.leaf(c, screen, { event, feedback, said: 'Attack', moved: true });
    const up = screen.party.filter(p => p.hp).map(p => p.name).slice(1);
    return { t, event, battle: battle!, screen, leaf, down, up };
  }
  throw new Error('no fight of eight was run from');
};
describe('a fight the company ran from', () => {
  // "The fight is lost. You, Aelric, Beatrix are down." (the second outings, 27 December, OR-12512).
  it('names whoever a fight left down as a list is said', () => {
    expect([['you'], ['Wenna'], ['you', 'Aelric', 'Beatrix']].map(d => Narration.downed(d)))
      .toEqual(['You are down.', 'Wenna is down.', 'You, Aelric and Beatrix are down.']);
  });
  it('is told with the fate of each who was in it: on their feet, or down and carried', () => {
    expect([each(['you', true], ['Laucian', true]), each(['you', true], ['Laucian', true], ['Wenna', true]),
      each(['you', true], ['Laucian', false]), each(['you', true], ['Wenna', true], ['Laucian', false]),
      each(['you', true], ['Wenna', false], ['Laucian', false]), each(['you', false], ['Wenna', true]),
      each(['you', false], ['Laucian', false], ['Wenna', true])].map(e => FightFates.fled(e))).toEqual([
      'You and Laucian are both on your feet.', 'You, Laucian and Wenna are all on your feet.',
      'You are on your feet, and carry Laucian, who is down.',
      'You and Wenna are on your feet, and carry Laucian, who is down.',
      'You are on your feet, and carry Wenna and Laucian, who are down.', 'You are down, and Wenna carries you.',
      'You and Laucian are down, and Wenna carries you both.']);
    // One who fights alone is told by getting away.
    expect(FightFates.fled(each(['you', true]))).toBeUndefined();
  });
  it('says so as its page ends, and names whoever is down on the first page after', async () => {
    const { t, event, battle, screen, leaf, down: [down], up: [other] } = await ran(1);
    expect(t.where()).toBe('t__lane');
    expect(CombatModel.ended(battle, event.combat).after!.slice(-2)).toEqual(['You are clear of the fight.',
      `You and ${other} are on your feet, and carry ${down}, who is down.`]);
    // The place's page, the fight left to its own.
    const exchange = FightFates.held(leaf.exchange!);
    const told = QuestionAsked.settle(t.session, { screen, leaf: { ...leaf, exchange } } as Frame).told!;
    expect(SceneTold.drawn(told).map(l => l.text)).toEqual([`You and ${other} carry ${down}, who is down.`]);
  });
  it('is told once in the telling of a fight that had no page, and quiet after where nobody is down', async () => {
    const { leaf } = await ran(0), exchange = leaf.exchange!;
    expect(exchange.lines.filter(l => l.text.includes('on your feet')).map(l => l.text))
      .toEqual(['You, Laucian and Wenna are all on your feet.']);
    expect(FightFates.held(exchange).lines).toEqual(exchange.lines);
  });
  // Won, the company stands where it fought: whoever is down is named on the place's page too, and carried nowhere.
  it('leaves whoever a fight won left down named on the page after, and none where all fell', () => {
    const won = [{ type: 'end', turn: 3, outcome: 'fighters', reason: 'elimination' }] as unknown as CombatEvent[];
    expect(FightFates.left(won, each(['you', true], ['Laucian', false]))).toEqual({ after: 'Laucian is down.' });
    expect(FightFates.left(won, each(['you', true], ['Laucian', true]))).toEqual({});
    expect(FightFates.left(won, each(['you', false], ['Laucian', false]))).toEqual({});
    expect(FightFates.left([], each(['you', true], ['Laucian', false]))).toEqual({});
    // Nor one who lay there as it began, told so already (OR-12914).
    const [you, laucian, wenna] = each(['you', true], ['Laucian', false], ['Wenna', false]), lay = { ...laucian!, lay: true as const };
    expect(FightFates.left(won, [you!, lay])).toEqual({});
    expect(FightFates.left(won, [you!, lay, wenna!])).toEqual({ after: 'Wenna is down.' });
  });
});
