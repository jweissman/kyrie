import { describe, expect, it } from 'bun:test';
import { Notebook } from '../../src/frame/notebook';
import { SheetMenu } from '../../src/frame/sheet-menu';
import { Tiny } from '../support/tiny';

// What the company asked after is kept, under a heading of its own below what it means to do, and is an aim only once
// it is chosen (DR-541; OR-12254). The champion's dog asked after at the shrine was nowhere among a ranger's aims, and
// a mill nobody had asked about stood first (returner-v3-3, P82 and P191).
const sights = ['dog', 'fair', 'ford', 'kiln', 'weir'];
const town = `
  Place ley "Ley" is settlement. Place green "the green" is room within ley outdoors.
  Place wood "the wood" is site within ley.
  Place mill "the mill" is room within wood outdoors.
  Passage beck "the beck path" is path between green and mill taking 5 minutes.
  Person ned "Ned, who keeps the shrine" at green { Role "a priest". Ancestry human. Peaceable. Pronouns he. }
  ${sights.map(s => `Place ${s} "the ${s}" is room outdoors. Passage to_${s} "the ${s} path" is path between green and ${s} taking 5 minutes.
  Entity ${s}_told: fact "They say there is a ${s}.". Initially Assert leadsTo(${s}_told, ${s}).
  Objective ${s}_go when seeks(party, ${s}_told) until been(party, ${s}) toward ${s} "Go to the ${s}.".`).join('\n')}
  ${[sights.slice(0, 4), ['weir']].map((all, i) => `Topic word_${i} with ned "Ask Ned about ${i}" when not done(word_${i}) once {
    Says "'They say,' says Ned.". On discuss {
      ${all.map(s => `Assert knows(actor, ${s}_told). Assert toldBy(actor, ned, ${s}_told).`).join(' ')} }
  }`).join('\n')}
  Entity mill_told: fact "Nobody grinds at the mill.". Initially Assert leadsTo(mill_told, mill).
  Initially Assert bringsUp(ned, mill_told). Initially Assert established(mill_told). Initially Assert knows(party, mill_told).
  Objective mill_go when knows(party, mill_told) and not been(party, mill) toward mill "Go to the mill.".
  Company party "You" of 1 at green.`;
const page = (t: Tiny, of: string = SheetMenu.aims) =>
  SheetMenu.character(t.screen, [], { member: t.screen.party[0]!.id, page: of }, Notebook.of(t.screen));
const told = (s: string) => `Ned told you: They say there is a ${s}.`;

describe('what the company asked after', () => {
  it('is kept below its aims, the last first, four to a page, till it is chosen or been to; nothing told unasked', async () => {
    const t = await Tiny.start(town, { horizon: ['bonds'] });
    // The mill, brought up unasked, is held and said to be so, and is never on the page of what they mean to do.
    expect(t.screen.aims?.map(a => [a.id, a.unasked])).toEqual([['t__mill_go', true]]);
    expect(page(t)?.id).not.toBe(SheetMenu.aims);
    await t.perform('t__word_0'); await t.perform('t__word_1');
    expect([page(t)?.ask, page(t)?.says, page(t)?.asked])
      .toEqual(['What you mean to do', [], ['weir', 'kiln', 'ford', 'fair'].map(told)]);
    expect(page(t)?.rows.map(r => r.label)).toEqual([...['weir', 'kiln', 'ford', 'fair']
      .map(s => `Make it your aim to go to the ${s}`), 'More of what you asked after…', 'Back']);
    expect(page(t, 'asked')?.asked).toEqual([told('dog')]);
    // Chosen, it is an aim as any other is, and stays one when another is followed.
    t.follow('dog_go').follow('kiln_go');
    expect(page(t)?.says).toEqual(['Followed: Go to the kiln.', 'An aim: Go to the dog.']);
    expect(page(t)?.asked).toEqual(['weir', 'ford', 'fair'].map(told));
    // Been to, it is off the list with no press.
    await t.play('>t__weir');
    expect(page(t)?.asked).toEqual(['ford', 'fair'].map(told));
  });
});
