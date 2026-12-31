import { describe, expect, it } from 'bun:test';
import { Atlas } from '../support/atlas';
import { Runner, type Said } from '../../src/cli/runner';
import { RunnerOffer } from '../../src/cli/runner-offer';
import { RecruitSaid } from '../../src/presentation/recruit-said';
import type { Recruit } from '../../src/presentation/character-sheet';

// A hireling's calling is said before they are asked and while they go with the company, in the terminal and the
// runner as on the page's talk (RecruitSaid): cold play 2 met its ranger's bow and animal companion first in a fight's
// menu (CL-08).
const said = (out: Awaited<ReturnType<Runner['ask']>>): Said => {
  if ('error' in out || 'end' in out && !('scene' in out)) { throw new Error(JSON.stringify(out)); }
  return out as Said;
};
const offered = (s: Said, pattern: RegExp) => [...s.offer.primary, ...s.offer.rest]
  .find(o => pattern.test(RunnerOffer.act(o)));
describe('a hireling\'s calling', () => {
  it('is said once they would join, and in the company after', async () => {
    const r = new Runner((await Atlas.start('companion', 'green')).session);
    let s = r.said();
    for (const step of [/^talk_to\(t__wenna/, /wenna_come/]) {
      const o = offered(s, step);
      if (o) { s = said(await r.ask(JSON.stringify({ act: o.id }))); }
    }
    const lines = s.scene.lines.join('\n');
    expect(lines).toMatch(/Wenna would join the company: a human \w+ of level \d+, asking (nothing|\d+ coin)/);
    // Once: looked round again, the same offer had been told whole a second time (OR-12530); their row says it now.
    s = said(await r.ask('{"look":true}'));
    expect(s.scene.lines.join('\n')).not.toContain('would join the company');
    s = said(await r.ask(JSON.stringify({ act: offered(s, /^recruit\(/)!.id })));
    expect(s.company).toEqual([expect.stringMatching(/^Wenna, human \w+, \d+ of \d+$/)]);
  });
  // A mage for hire had been said in a breath to be able to do thirty things, light and mending among them (OR-12902).
  it('names a caster\'s greatest spells, and counts the rest', () => {
    const can = (...techniques: [string, number?][]) => RecruitSaid.line('Clarice, a mage', { line: 'human mage', level: 1,
      hire: 6, sheet: {}, techniques: techniques.map(([name, spell]) => ({ name, text: '',
        ...spell === undefined ? {} : { spell } })) } as unknown as Recruit, 9);
    const said = 'Clarice would join the company: a human mage of level 1, asking 6 coin.';
    expect(can(['Light', 0], ['Defend'], ['Summon Monster II', 1], ['Mending', 0], ['Sleep', 1]))
      .toBe(`${said} Can defend. Casts summon monster II, sleep and 2 lesser spells.`);
    expect(can(...['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map(n => [n, 1] as [string, number])))
      .toBe(`${said} Casts one, two, three, four and 2 more.`);
    expect(can(['Shoot'], ['Track'])).toBe(`${said} Can shoot, track.`);
    expect(can()).toBe(said);
  });
  // "Can defend, guard, cleave, second wind." had stood on both lines of everybody's asking for hire (OR-12973).
  it('says what they can do once, over what they fight with and know', () => {
    const wenna = { line: 'human warrior', level: 1, hire: 6, techniques: [{ name: 'Defend', text: '' }],
      sheet: { skills: [{ name: 'Brawn' }], battle: { blow: '1d8 slashing', best: [], armour: 4, hp: 9, maxHp: 9 } } } as unknown as Recruit;
    expect(RecruitSaid.line('Wenna', wenna, 9)).toContain('Can defend.');
    expect(RecruitSaid.card(wenna, 9)).toEqual(['A human warrior of level 1, asking 6 coin.', 'Can defend.']);
    expect(RecruitSaid.whole(wenna)).toEqual(['1d8 slashing · armour class 4 (lower is better) · 9 hit points', 'Knows brawn.']);
  });
  it('says both bargains apart, and which of them the purse is short of', () => {
    const hand = { line: 'human soldier', level: 1, hire: 6, terms: 'for a week', techniques: [], sheet: {} } as unknown as Recruit;
    expect(RecruitSaid.summary(hand, 9))
      .toBe('a human soldier of level 1, asking 6 coin for a week; or a share of what you find, and 6 coin at parting');
    expect(RecruitSaid.summary(hand, 2)).toContain('6 coin for a week, more than you have; or a share');
  });
});
