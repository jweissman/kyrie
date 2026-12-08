import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Grammars, MercyPhrases, SceneLowering, SceneOptions, SceneScript } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The script dialect's first two slices (OR-8097; doc/design/proposal-2026-12-09-script-dialect.md): where a page
// goes (`-> page`, `-> next`, `-> back`, `-> again`), each lowered to an ordinary guarded transition, and a choice
// written under its scene (`* label [check; time; once; cost]`, its `success:` and `failure:` branches), lowered to an
// Action with its Resolve and its two outcomes. A page of choices that leads nowhere is named. The oubliette's pit is
// written this way (data/openings/oubliette/opening.scene), held by the contested opening's pin.
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const head = `---
id: cave
title: The Cave
cast: hob (Hob Garth)
---
`;
const body = `SCENE dark at mouth
*Black, and the drip of water.*
* Strike a light [woodcraft against damp 12; 1 minute; about: The tinder is damp.]
    success: *The tinder takes.* (lit) -> next
    failure: *A spark, and nothing.* -> again
* Feel along the wall [once; 5 minutes]
    *Cold stone, and a ledge.* (ledged) -> back
---
SCENE lit at mouth
* when lit(party): [id hob_sees]
    HOB. Who's that? (seen)
* Climb to the ledge [when ledged(actor)] -> top
---
SCENE top at mouth
* Look down [10 minutes] -> back
`;
const world = `
  Place mouth "the cave mouth" is room.
  Person hob "Hob Garth" at mouth { Role "a hob". Pronouns he. Peaceable. }
  Relation lit(group). Relation ledged(group). Relation seen(group).
  Company party "You" of 1 at mouth.
  Goal false.`;
const lowered = (text: string) => SceneLowering.lower([{ file: 'cave.scene', text: `${head}${text}` }], phrases);
describe('a script\'s pages, flowing by links, their choices under them', () => {
  it('lowers a choice to an Action: its check, time, once, cost, and each branch where it leads', () => {
    const kyr = lowered(body).modules[0]!.kyr;
    expect(kyr).toContain('Entity dc_damp: difficulty "against the damp". Initially Set toBeat(dc_damp) to 12.');
    expect(kyr).toContain('Action dark_1(actor: group) "Strike a light" {');
    expect(kyr).toContain('Description "The tinder is damp.".');
    expect(kyr).toContain('Resolve check(actor, woodcraft, dc_damp).');
    // -> next opens the page after this one; -> again changes nothing, and the choice is offered again.
    expect(kyr).toContain('On success { Assert lit(actor). Assert lit_open(actor). }');
    expect(kyr).not.toMatch(/On failure/);
    expect(kyr).toContain('Otherwise "A spark, and nothing.".');
    expect(kyr).toContain('Action dark_2(actor: group) "Feel along the wall" once {');
    // The opened page's choices and beats wait on it; a beat is an Event said by who speaks in it.
    expect(kyr).toContain('Requires able(actor) and at(actor, mouth) and ledged(actor) and lit_open(actor).');
    expect(kyr).toContain(`Event hob_sees at mouth when lit(party) and lit_open(party) "'Who's that?'" said by hob`);
    expect(kyr).toContain('On success { Assert top_open(actor). }');
  });
  it('plays a check failed and offered again, then the page it leads to', async () => {
    const kyr = lowered(body).modules[0]!.kyr;
    const t = await Tiny.start(`${kyr.trimEnd().slice(0, -1)}${world}\n}\n`, { horizon: [] });
    t.campaign.forced = 'fail';
    await t.play('Strike a light');
    expect(t.journey.offers('Strike a light')).toBe(true);
    t.campaign.forced = 'pass';
    await t.play('Feel along the wall', 'Strike a light');
    expect(t.journey.offers('Feel along the wall')).toBe(false);
    expect(t.journey.holds('cave__seen', 'party')).toBe(true);
    await t.play('Climb to the ledge');
    expect(t.journey.offers('Look down')).toBe(true);
  });
  it('names a page of choices that leads nowhere, and refuses a link to no page', () => {
    const nowhere = SceneScript.read(`${head}${body}---\nSCENE stuck at mouth\n* Wait [1 minute]\n`, 'cave.scene');
    expect(SceneOptions.nowhere(nowhere).map(n => n.page)).toEqual(['stuck']);
    expect(() => lowered('SCENE a at mouth\n* Go [1 minute] -> nowhere\n')).toThrow(/-> nowhere: no page/);
  });
  it('writes the oubliette\'s pit as pages that flow, each choice under the page that offers it', () => {
    const text = readFileSync(join(root, 'data/openings/oubliette/opening.scene'), 'utf8');
    const f = SceneScript.read(text, 'opening.scene');
    expect(f.pages.filter(p => SceneOptions.has(p)).map(p => p.id)).toEqual(['the-pit', 'pit-dark', 'pit-lit']);
    expect(SceneOptions.nowhere(f)).toEqual([]);
    const kyr = SceneLowering.lower([{ file: 'opening.scene', text }], phrases).modules[0]!.kyr;
    expect(Grammars.kyr.match(kyr).failed()).toBe(false);
    expect(kyr).not.toContain('```');
  });
});
