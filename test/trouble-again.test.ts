import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { ToldLines } from '../src/presentation/told-lines';
import { Troubled } from './support/troubled';

// A trouble that somebody told the company of, and that it went from the town without taking up (OR-14075, DR-541;
// data/rules/bonds.kyr: askAgain; Pursuit.errand): offered once more, and never a third time. How one is brought up the
// first time is test/small/trouble-brought-up's.
describe('a trouble told of and put aside', () => {
  // On the first visit home after the errand it was put off for has ended, whatever is followed since, by whoever
  // told of it and in words that remember that it was put off; with the row to take it up, once.
  it('is brought up once more to a company that put it off, home from the errand it was put off for, and never a third time', async () => {
    const t = await Troubled.start(`Place hill "the hill" is room outdoors. Relation lit(place).
      Passage climb "the hill path" is path between green and hill taking 5 minutes.
      Person gil "Gil" at hut { Role "a carter". Peaceable. } Initially Assert expects(gil, party).
      Objective bread when expects(gil, party) toward hut "Carry the bread to Gil.".
      Objective post when not lit(hill) until lit(hill) toward hill "Light the post on the hill.".
      Action light "Light the post" at hill { Requires not lit(hill). Time 1. On success { Assert lit(hill). } Result "It burns.". }`);
    const pressed: [boolean, boolean][] = [];
    const press = async (step: string) => {
      await t.play(step);
      pressed.push([t.journey.latest.includes('It is idle yet'), Troubled.rows(t).some(r => r.includes('the grinding'))]);
    };
    await press('To the green');
    // Gone from for the lighting of the post, and home a day after with that still open.
    t.follow('post'); await t.play('To the hill'); Troubled.later(t); await press('To the green');
    // The errand done, home again with another followed.
    await t.play('To the hill'); await Troubled.lit(t); t.follow('bread'); await t.perform('go(t__climb,t__green)');
    expect(ToldLines.paragraphs(t.leaf.exchange!.lines).map(l => l.text)).toEqual([
      'Ned calls you over again from the door. ‘It is idle yet,’ says Ned. ‘I told you of the mill.’']);
    expect(Troubled.rows(t)).toContain('Resolve to go out to the mill about the grinding');
    await press('To the shrine');
    await t.play('To the green', 'To the hill'); Troubled.later(t); await press('To the green');
    expect(pressed).toEqual([[false, true], [false, false], [false, false], [false, false]]);
  });
  // The road is the way to the mill, and going by it takes the aim up (HeldWay): let go of since, it was chosen all the
  // same.
  it('is not brought up again to a company that chose it', async () => {
    const t = await Troubled.start();
    await t.play('To the green'); await t.play('To the road');
    expect(t.world.related('seeks', 'party').length).toBe(1);
    await Troubled.later(t).follow().play('To the green');
    expect(t.journey.latest).not.toContain('It is idle yet');
  });
  it('has its words for the second time wherever it has words for the first', () => {
    const texts = ['data/generation/wild/chains.kyrt', 'data/situations/growing-room/situation.kyr'].map(f => readFileSync(f, 'utf8'));
    const rules = (relation: string) => texts.flatMap(x => [...x.matchAll(new RegExp(`Rule \\S+ when ${relation}\\(`, 'g'))]).length;
    expect([rules('bringingUp'), rules('remindingOf')]).toEqual([10, 10]);
  });
});
