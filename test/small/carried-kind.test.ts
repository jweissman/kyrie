import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { DeclaredLines, MercyPhrases, SceneLowering } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// Two of an author's first hours (The Last Note's friction.md): `carries` asked of a kind of thing was never so, and
// nothing said it (OR-13241: a hint in Thrume had been told to nobody for the same cause); and a scene took `(an hour)`
// and refused `(time 1 hour)`, which is how Kyr says it (OR-13242).
const yard = (ask: string) => `Place yard "the yard" is room outdoors. Company party "You" of 1 at yard.
  Kind bone "Maud Ellerby's whistle" is treasure worth 0 weighing 1 described "A shin-bone.".
  Item spare "the spare whistle" is bone at yard. Relation blown(group).
  Action blow(actor: group) "Blow it" { Requires at(actor, yard) and ${ask}. Result "You blow it.".
    On success { Assert blown(actor). } }
  Goal false.`;
const refused = async (ask: string): Promise<string> => {
  try { await Tiny.start(yard(ask), { horizon: ['belongings'] }); } catch (e) { return (e as Error).message; }
  return '';
};
describe('a thing asked for by its kind', () => {
  it('is refused of carries, which asks for one thing, and of holding the other way about, each naming the other', async () => {
    expect(await refused('carries(actor, bone)')).toContain('bone is a kind of thing: holding(actor, bone) asks for one');
    expect(await refused('holding(actor, spare)')).toContain('spare is one thing: carries(actor, spare) asks for it');
    expect(await refused('holding(actor, bone) and not carries(actor, spare)')).toBe('');
  });
});
describe('how long an act takes, in a scene', () => {
  it('is said as Kyr says it, or in words, and a bare number still counts tens of minutes', () => {
    const phrases = MercyPhrases.library(readFileSync('data/rules/scene.mercy', 'utf8'), 'scene.mercy');
    const time = (act: string) => /\bTime [^.]*\./.exec(DeclaredLines.text(SceneLowering.texts([{ file: 'moll.scene',
      text: ['---', 'id: moll', 'cast: moll (Moll)', '---', 'SCENE moll-talk with moll', '> Ask her', `MOLL. No. (${act})`,
        ''].join('\n') }], phrases)[0]!.kyr))?.[0];
    expect(['an hour', '1 hour', 'time 1 hour'].map(time)).toEqual(Array(3).fill('Time 1 hour.'));
    expect(['2 hours', 'time 2 hours', '30 minutes', 'time 30 minutes', 'time 3'].map(time))
      .toEqual(['Time 2 hours.', 'Time 2 hours.', 'Time 30 minutes.', 'Time 30 minutes.', 'Time 3.']);
  });
});
