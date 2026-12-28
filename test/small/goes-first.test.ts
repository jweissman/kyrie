import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import { Journey } from '../../src/session/journey';
import type { CreatureStore } from '../../src/creature-store';
import { ChoiceList } from '../../src/presentation/choice-list';
import { ChoiceWords } from '../../src/presentation/choice-words';
import { Marks } from '../../src/presentation/marks';
import { ScreenModel } from '../../src/ui/screen-model';

// Who goes first, asked only where it matters (OR-1873, the cold-play review's Wave 2): a hazard on a way is risked by
// one row where what it would do is said alike whoever goes first, the most whole of the company named on it; where it
// would do one of them worse than another (it could kill one, and only hurt the other), each is asked.
const arch = (deal: number) => `
  Place fore "the forecourt" is room.
  Place long "the long passage" is room.
  Hazard dart "a poisoned dart" means "Deal (${deal}) physical damage to ally.".
  Passage arch "the low arch" between fore and long.
  Thing rune "the glowing rune" on arch {
    State live dangerous "It glows.". State dark "It is dark.".
    Hurts with dart when live then dark.
  }
  Company party "You" of 2 at fore.
  Goal false.`;
const two = [{ name: 'Odile', raceId: 'human', classId: 'warrior' }, { name: 'Reed', raceId: 'human', classId: 'warrior' }];
const risks = (t: Tiny) => Journey.of(t.session).choices().filter(c => /^risk\(/.test(c.command ?? '')).map(c => c.label);
const hurt = (t: Tiny, who: number, hp: number) => {
  const store = (t.session.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire(t.session.campaign.state.partyIds);
  try { lease.creatures[who]!.state.hp = hp; lease.commit(lease.creatures); } finally { lease.release(); }
};
describe('who goes first at a hazard', () => {
  it('is asked once where it would do the same to each, the most whole of the company named', async () => {
    const t = await Tiny.start(arch(1), { horizon: ['probing'], party: two });
    const hp = t.session.campaign.readout.creatures.filter(c => t.session.campaign.state.partyIds.includes(c.id))
      .map(c => c.state.hp);
    const whole = hp[0]! >= hp[1]! ? 0 : 1, who = ['you go', 'Reed goes'];
    expect(risks(t)).toEqual([`To the long passage — risk the glowing rune — ${who[whole]} first`]);
    // The one who was most whole hurt, the other goes first.
    hurt(t, whole, 4);
    expect(risks(t)).toEqual([`To the long passage — risk the glowing rune — ${who[1 - whole]} first`]);
  });
  // "Risk the hidden switch the woodcutter goes first" (OR-12814): one called by what they are, whose name begins
  // small, had been run on into the act's words, as the parts of any name said after a semicolon that began so.
  it('is said apart from the act by a dash, whatever they are called', async () => {
    const party = [two[0]!, { ...two[1]!, name: 'the woodcutter' }];
    const t = await Tiny.start(arch(1), { horizon: ['probing'], party });
    hurt(t, 0, 4);
    expect(risks(t)).toEqual(['To the long passage — risk the glowing rune — the woodcutter goes first']);
    expect(ChoiceWords.whole('Risk the hidden switch; the woodcutter goes first'))
      .toBe('Risk the hidden switch — the woodcutter goes first');
    expect(ChoiceWords.whole('Tell Pip to keep her coal; you will find another'))
      .toBe('Tell Pip to keep her coal — you will find another');
    expect([ChoiceWords.joined('Take', 'for the woodcutter'), ChoiceWords.joined('Put in', 'The torch')])
      .toEqual(['Take for the woodcutter', 'Put in the torch']);
  });
  it('is asked of each where it would do one of them worse', async () => {
    const t = await Tiny.start(arch(6), { horizon: ['probing'], party: two });
    hurt(t, 0, 3);
    expect(risks(t).map(l => /— (\w+) goe?s? first/.exec(l)?.[1]).sort()).toEqual(['Reed', 'you']);
  });
  // "Risk the humming thing — Edwy goes first", and under it "You have 5 left: it could kill", Edwy whole (the
  // impatient presser of 26 December, P72 and P75; OR-11885).
  it('is warned of the harm to the one who goes, against what they have left', async () => {
    const t = await Tiny.start(arch(6), { horizon: ['probing'], party: two });
    hurt(t, 0, 3);
    const screen = ScreenModel.build(t.session.campaign);
    const warned = Marks.on(screen, [ChoiceList.ways(screen.exits)])[0]!.choices.flatMap(c => [c, ...c.children ?? []])
      .flatMap(c => c.marks?.filter(m => m.kind === 'trap').map(m => m.said.slice(m.said.indexOf('If it goes off'))) ?? []);
    expect(warned.sort()).toEqual(['If it goes off: about 6 harm to Reed.',
      'If it goes off: about 6 harm to you. You have 3 left: it could kill.']);
  });
});
