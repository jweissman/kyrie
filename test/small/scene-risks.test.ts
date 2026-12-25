import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DeclaredLines, MercyPhrases, SceneLowering } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The adit's three statements the script dialect lacked (OR-9162), each classified before it had words, and said in
// the fewest: an act that puts one of the company the player picks in harm's way is the rules' general transition
// (`Resolve expose(hazard, member)`, as their `risk` and the caught-below's heave write it in Kyr), said as an item of
// the choice's bracket (`whoever goes first risks a knock in the dark: 1d4 unless a dexterity save against 11`); the
// bread and cheese eaten to heal is the catalog's kind (a day's food, `food`), named by an item of ## Things, never a
// kind of the script's own; and the badger's bout by a light is the rules' own outcome (yields) made so and unmade by
// two beats of the day in the glossary's words, no form of its own. Played here on a fragment, and refused where
// they are mis-said, at the script's line.
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const script = `---
id: t
title: The cellar
things: bread (your bread and cheese), bar (the old bar)
company: You
---
## Glossary
you are in the yard: at(you, yard)
the bread lies on the step: at(bread, cellar)
the bar lies on the step: at(bar, cellar)
---
## Things
YOUR BREAD AND CHEESE: your bread and cheese, bread and cheese (in the cellar)
    seen as a sign when the bread lies on the step: Your bread lies on the step.
THE OLD BAR: an old bar, a crowbar (nowhere)
---
SCENE THE CELLAR at cellar
*A low cellar, its steps broken.*
* Climb the broken steps [2 minutes; whoever goes first risks a fall on the steps: 1d4 unless a dexterity save against 11]
    *Up the broken steps, a hand on the wall.*
    (you are in the yard) (the bar lies on the step) -> back
`;
const lowered = (text: string): string => SceneLowering.texts([{ file: 'cellar.scene', text }], phrases)[0]!.kyr;
const body = (kyr: string): string => kyr.trimEnd().split('\n').slice(1, -1).join('\n');
const prelude = 'Place cellar "the cellar" is room at 0, 0. Place yard "the yard" is room at 1, 0 outdoors.\n'
  + 'Company party "You" of 1 at cellar.';
const refused = (text: string): string => {
  try { lowered(text); } catch (e) { return (e as Error).message; }
  return 'lowered';
};
describe('the adit\'s three statements, in the script dialect', () => {
  it('lowers a risk to an act that takes one of the company, its hazard declared where it is written', () => {
    const kyr = DeclaredLines.text(lowered(script));
    expect(kyr).toContain('Action climb_the_broken_steps(actor: group, whoever: member) "Climb the broken steps; '
      + '{whoever} goes first" {');
    expect(kyr).toContain('Requires able(actor) and at(actor, cellar) and memberOf(whoever, actor) and awake(whoever).');
    expect(kyr).toContain('Resolve expose(risk_fall_on_the_steps, whoever).');
    expect(kyr).toContain('Hazard risk_fall_on_the_steps "A fall on the steps" means { Deal (1d4) physical damage to ally '
      + 'unless dexterity save against (11). }');
    // An item of the catalog's kind, nowhere until an act lays it somewhere, and a sign of it told near it.
    expect(kyr).toContain('Item bread "your bread and cheese" is bread_and_cheese at cellar.');
    expect(kyr).toContain('Item bar "an old bar" is crowbar nowhere.');
    expect(kyr).toContain('Observe bread_seen near bread of bread as sign when (at(bread, cellar)) "Your bread lies on '
      + 'the step.".');
  });
  it('refuses a risk mis-said, or beside a check, and a thing\'s line it cannot read, at the script\'s line', () => {
    expect(refused(script.replace('1d4 unless a dexterity save against 11', 'a bruise')))
      .toMatch(/^cellar\.scene:19:38: \[whoever goes first risks a fall on the steps: a bruise\]: what the risk does /);
    expect(refused(script.replace('2 minutes;', '2 minutes; climbing against the steps 12;')))
      .toMatch(/^cellar\.scene:19:\d+: Climb the broken steps: a check and a risk in one choice/);
    expect(refused(script.replace('    seen as a sign', '    glows as a sign')))
      .toMatch(/^cellar\.scene:14:\d+: an item's line is seen when <words>: …/);
  });
  it('refuses the head of a first thing where it cannot be read, and never leaves the thing out of the world unsaid', () => {
    expect(refused(script.replace('YOUR BREAD AND CHEESE: ', 'YOUR BREAD_AND_CHEESE: ')))
      .toMatch(/^cellar\.scene:13:\d+: a thing begins with its name in capitals /);
  });
  it('plays them: the member picked goes first, and the bread is eaten, not used', async () => {
    const t = await Tiny.start([prelude, body(lowered(script))], { horizon: ['belongings'] });
    // One who has come alone goes first, and is not said to; of a company it is asked by name (`… — Ama goes first`).
    expect(t.journey.matches('Climb the broken steps').map(c => c.label)).toEqual(['Climb the broken steps']);
    await t.play('Take', 'Climb the broken steps');
    expect(t.where()).toBe('t__yard');
    expect(t.world.one('at', 't__bar')).toBe('t__cellar');
    expect(t.journey.offers('Eat your bread and cheese')).toBe(true);
    expect(t.journey.offers('Use your bread and cheese')).toBe(false);
  });
  it('refuses an item of a kind the catalog does not hold, as the module is made', async () => {
    const wrong = body(lowered(script.replace(', bread and cheese (in', ', bread and chese (in')));
    expect(await Tiny.start([prelude, wrong], { horizon: ['belongings'] }).then(() => 'made', (e: Error) => e.message))
      .toMatch(/Item t__bread names a kind missing from the item catalog: bread_and_chese|bread_and_chese/);
  });
});
