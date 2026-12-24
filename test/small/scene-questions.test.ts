import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DeclaredLines, MercyPhrases, SceneLowering } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// What the oubliette's captain asked of the script dialect (OR-11080, DR-390), so that no Kyr stands beside its script
// (OR-8097): a question that is his to put and the answers to it (`[asks]`, `[answers <id>]`, the language's own
// `answering`); a hoist (`a shaft from … to …`); how long he has stood there, a measure a phrase of the glossary makes
// so (`arrivedAt(captain) == watch(clock)`); and what holds before the first page (`start:`) of a harm the script names
// (`harms:`). Played here on a fragment, and refused where they are mis-said.
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const script = `---
id: t
title: The loft
cast: porter (Osk)
things: rope (the rope)
harms: the falling weight (1d4 unless a dexterity save against 12)
start: the rope is strung on the stair
company: You
---
## Glossary
the rope is strung on the stair: on(rope, stair) and harmsWhen(rope, taut) and hurtsWith(rope, risk_falling_weight) and hurtsInto(rope, slack)
Osk has gone down: at(porter, yard) and not at(porter, loft) and arrivedAt(porter) == watch(clock)
Osk is in the loft: at(porter, loft)
---
## Ways
the stair: a stair from the loft to the yard
the hoist: a shaft from the loft to the yard, 1 minute
---
## Things
THE ROPE: the rope (nowhere)
    taut: Taut.
    slack: Slack.
---
## Cast
OSK: Osk, a porter (in the loft)
    a human commoner; he; peaceable
---
SCENE osk with porter
> [id his_question] [asks] [when Osk is in the loft] What you want
OSK (CONT'D). What do you want up here?
> [id say_nothing] [answers his_question] Say nothing
OSK (CONT'D). Suit yourself.
> [id say_flour] [answers his_question] Say you came for flour
OSK (CONT'D). Down the hoist with you, then.
(Osk has gone down)
`;
const lowered = (text: string): string => SceneLowering.texts([{ file: 'loft.scene', text }], phrases)[0]!.kyr;
const body = (kyr: string): string => kyr.trimEnd().split('\n').slice(1, -1).join('\n');
const prelude = 'Place loft "the loft" is room at 0, 0. Place yard "the yard" is room at 1, 0 outdoors.\n'
  + 'Company party "You" of 1 at loft.';
const refused = (text: string): string => {
  try { lowered(text); } catch (e) { return (e as Error).message; }
  return 'lowered';
};
describe('a question put, in the script dialect', () => {
  it('lowers the question, its answers, the hoist, the harm and what holds from the start', () => {
    const kyr = DeclaredLines.text(lowered(script));
    expect(kyr).toMatch(/Topic his_question with porter "What you want" when addressed\(porter, actor\) .* once \{/);
    expect(kyr).toContain('Topic say_nothing with porter "Say nothing" answering his_question when true {');
    expect(kyr).toContain('Passage hoist "the hoist" is shaft between loft and yard taking 1 minute.');
    expect(kyr).toMatch(/Hazard risk_falling_weight "The falling weight" means \{ Deal \(1d4\) physical damage/);
    expect(kyr).toContain('Initially Assert hurtsWith(rope, risk_falling_weight).');
    expect(kyr).toContain('Set arrivedAt(porter) to watch(clock).');
  });
  it('refuses at the start what nothing can make so, or no phrase says', () => {
    expect(refused(script.replace('start: the rope is strung on the stair', 'start: the rope is cut')))
      .toMatch(/start: the rope is cut: no phrase of the glossary/);
    expect(refused(script.replace('Osk is in the loft: at(porter, loft)', 'Osk is in the loft: at(porter, loft) or dark()')
      .replace('start: the rope is strung on the stair', 'start: Osk is in the loft')))
      .toMatch(/start: Osk is in the loft: more than facts, which nothing can make so/);
    expect(refused(script.replace('1d4 unless a dexterity save against 12', 'a bruise')))
      .toMatch(/^loft\.scene:1:1: \[the falling weight \(a bruise\)\]: what the risk does /);
  });
  it('plays them: he asks as he is spoken to, one answer is given, and the hoist goes down where the stair is roped', async () => {
    const t = await Tiny.start([prelude, body(lowered(script))], { horizon: ['people', 'probing'] });
    await t.play('Talk to Osk');
    expect(t.journey.latest).toContain('What do you want up here?');
    expect(t.journey.offers('What you want')).toBe(false);
    await t.play('Say you came for flour');
    expect([t.where('t__porter'), t.journey.offers('Say nothing')]).toEqual(['t__yard', false]);
    // The stair is the rope's, and is tried at a risk; the hoist goes round it.
    expect(t.journey.matches('To the yard').map(c => c.label)).toEqual(
      ['To the yard, by the hoist', expect.stringMatching(/risk the rope by the stair/)]);
    await t.play('by the hoist');
    expect(t.where()).toBe('t__yard');
  });
});
