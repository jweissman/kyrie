import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DeclaredLines, Grammars, MercyPhrases, ModuleWriter, SceneLowering } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The script's door to belief.kyr (the corpus thread, gaps 2 and 3 of
// doc/design/worked-example-2026-12-10-fading-hero.md (archived: docs-prune-2026-12-28)): `claims:` and `facts:` in the
// front matter, each lowered to a
// claim held and a fact that refutes or bears it out; testimony said in words (`you tell the children that his hand
// shakes`), lowered to who has heard of it. Belief's own laws then move the claim, with no private flag.
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const script = `---
id: hero
title: The fading folk hero
cast: kids (the children), garrick (Garrick Thorne)
claims: the legend (Garrick Thorne kills wolves; held by the children, firmly)
facts: his hand shakes (Garrick Thorne's sword hand shakes; refutes the legend), the pelts (Two wolf pelts hang on his door; bears out the legend)
---
## Glossary
the children believe the legend: believes(kids, legend)
the legend is shaken: conviction(kids, legend) < 2
---
SCENE THE GREEN at green
* Tell the children the truth [when the children believe the legend; once]
    *A stick drops.* (you tell the children that his hand shakes) -> back
* Listen to the children [once]
    *One is the wolf; the rest are all Garrick Thorne.* (you hear the legend) -> back
`;
const world = `
  Place green "the green" is room at 0, 0 outdoors. Company party "You" of 1 at green.
  Person kids "the children" at green { Role "children at play". Peaceable. Pronouns they. }
  Person garrick "Garrick Thorne" at green { Role "an old hero". Peaceable. Pronouns he. }
  Goal false.`;
// Its head's values read as the Kyr they stand for (DeclaredLines).
const lowered = (text: string) => DeclaredLines.text(SceneLowering.lower([{ file: 'hero.scene', text }], phrases)
  .modules[0]!.kyr);
describe('claims and facts in a script\'s front matter, and testimony in its words', () => {
  it('lowers a claim held, the facts that refute and bear it out, and a testimony to who has heard', () => {
    const kyr = lowered(script);
    expect(kyr).toContain('Entity legend: claim "Garrick Thorne kills wolves".');
    expect(kyr).toContain('Initially Assert believes(kids, legend).\n  Initially Set conviction(kids, legend) to 2.');
    expect(kyr).toContain('Entity his_hand_shakes: fact "Garrick Thorne\'s sword hand shakes".');
    expect(kyr).toContain('Initially Assert refutes(his_hand_shakes, legend).');
    expect(kyr).toContain('Initially Assert supports(pelts, legend).');
    expect(kyr).toContain('Assert heardOf(kids, his_hand_shakes).');
    expect(kyr).toContain('Assert heardOf(actor, legend).');
    expect(Grammars.kyr.match(kyr).failed()).toBe(false);
  });
  it('refuses a holder the cast lacks, a degree it does not know, and a fact that tells against nothing named', () => {
    const front = (claims: string, facts = '') => lowered(script.replace(/^claims: .*$/m, `claims: ${claims}`)
      .replace(/^facts: .*$/m, `facts: ${facts}`));
    expect(() => front('the legend (Garrick kills wolves; held by the miller)')).toThrow(/the miller: no one/);
    expect(() => front('the legend (Garrick kills wolves; held by the children, hotly)')).toThrow(/hotly: how firmly/);
    expect(() => front('the legend (Garrick kills wolves)', 'the hand (It shakes; refutes the moon)'))
      .toThrow(/refutes the moon: what it refutes/);
  });
  it('plays the telling: the children shaken by the refuting fact through belief.kyr\'s own law', async () => {
    const kyr = lowered(script);
    const t = await Tiny.start(`${kyr.trimEnd().slice(0, -1)}${world}\n}\n`, { horizon: ['belief'] });
    const conviction = () => t.world.number(ModuleWriter.call('conviction', 'hero__kids', 'hero__legend'));
    expect(conviction()).toBe(2);
    await t.play('Listen to the children', 'Tell the children the truth');
    expect(t.journey.holds('heardOf', 'party', 'hero__legend')).toBe(true);
    expect(conviction()).toBe(1);
    expect(t.world.test(ModuleWriter.call('reasoned', 'hero__kids', 'hero__legend'))).toBe(true);
  }, 30000);
});
