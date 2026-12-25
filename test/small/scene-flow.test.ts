import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Glob } from 'bun';
import { DeclaredLines, Grammars, MercyPhrases, ModuleParser, SceneGlossary, SceneLowering, SceneOptions, SceneScript } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The script dialect (OR-8097; doc/design/proposal-2026-12-09-script-dialect.md (archived: docs-prune-2026-12-28)),
// slices 1 to 4: pages named in their
// own words that say where they go (`-> the cave, lit`, `-> next`, `-> back`, `-> again`); choices written under
// their scene (`* label [check; time; once; cost]`, `success:` and `failure:`); conditions said in the script's own
// glossary (each phrase written in place as its definition), or straight in Kyr; a page head that says when it stands,
// which a link to it never makes so: the choice says what it changes (OR-11258);
// what the company carries counted in the front matter and spent by a choice, its row naming what is left. Each
// lowered to ordinary Kyr. The oubliette's pit is written this way (data/openings/oubliette/opening.scene).
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const head = `---
id: cave
title: The Cave
cast: hob (Hob Garth)
carries: 2 candles
---
## Glossary
the cave is dark: dark_cave(mouth)
the cave is lit: not dark_cave(mouth)
you are on the ledge: ledged(you)
Hob has seen you: seen(you)
Hob is with you: travelsWith(hob, you)
---
`;
const body = `SCENE THE CAVE, DARK at mouth when the cave is dark
*Black, and the drip of water.*
* Strike a light [woodcraft against the damp 12, or 6 when Hob is with you; 1 minute; a candle spent either way; press long on the last; about: The tinder is damp.]
    success: *The tinder takes.* (the cave is lit) -> the cave, lit
    failure: *A spark, and nothing.* -> again
* Feel along the wall [once; 5 minutes]
    *Cold stone, and a ledge.* (you are on the ledge) -> back
---
SCENE THE CAVE, LIT at mouth when the cave is lit
* when not Hob has seen you:
    HOB. Who's that? (Hob has seen you)
* Climb to the ledge [when you are on the ledge] -> next
---
SCENE THE LEDGE at mouth
* Look down [10 minutes] -> back
`;
const world = `
  Place mouth "the cave mouth" is room.
  Person hob "Hob Garth" at mouth { Role "a hob". Pronouns he. Peaceable. }
  Relation dark_cave(place). Relation ledged(group). Relation seen(group).
  Initially Assert dark_cave(mouth).
  Company party "You" of 1 at mouth.
  Goal false.`;
const lowered = (text: string) => SceneLowering.lower([{ file: 'cave.scene', text: `${head}${text}` }], phrases);
describe('a script\'s pages, flowing by links, their choices under them, its conditions in words', () => {
  it('lowers a choice to an Action named by its label: its check, time, once, cost, and each branch', () => {
    // Its head's values read as the Kyr they stand for (DeclaredLines), each a line of its own.
    const kyr = DeclaredLines.text(lowered(body).modules[0]!.kyr);
    expect(kyr).toContain('Measure candles(group).\n  Initially Set candles(party) to 2.');
    expect(kyr).toContain('Entity dc_damp: difficulty "against the damp".\n  Initially Set toBeat(dc_damp) to 12.');
    expect(kyr).toContain('Rule dc_damp_eased when (travelsWith(hob, party)) and (toBeat(dc_damp) > 6)');
    // A candle spent either way: a row a count, naming what is left, the last its long press.
    expect(kyr).toContain('Action strike_a_light_two_left(actor: group) "Strike a light, two left" {');
    expect(kyr).toMatch(/"Strike a light, one left" \{\n {4}Description "The tinder is damp\."\.\n {4}Press long\./);
    expect(kyr).toContain('Requires able(actor) and at(actor, mouth) and (dark_cave(mouth)) and candles(actor) == 2.');
    // The choice says the cave is lit; -> again changes nothing but the candle.
    expect(kyr).toContain('On success { Decrease candles(actor) by 1. Retract dark_cave(mouth). }');
    expect(kyr).toContain('On failure { Decrease candles(actor) by 1. }');
    expect(kyr).toContain('Action feel_along_the_wall(actor: group) "Feel along the wall" once {');
    expect(kyr).toContain('On success { Assert ledged(actor). }');
    // A beat the page plays itself is an Event said by who speaks in it; a page without a condition is opened.
    expect(kyr).toContain(`when (not dark_cave(mouth)) and not (seen(party)) "'Who's that?'" said by hob`);
    expect(kyr).toContain('On success { Assert ledge_open(actor). }');
    expect(Grammars.kyr.match(kyr).failed()).toBe(false);
  });
  it('plays a check failed and offered again, then the page it leads to', async () => {
    const kyr = lowered(body).modules[0]!.kyr;
    const t = await Tiny.start(`${kyr.trimEnd().slice(0, -1)}${world}\n}\n`, { pages: true, horizon: [] });
    t.campaign.forced = 'fail';
    await t.play('Strike a light, two left');
    expect(t.journey.offers('Strike a light, one left')).toBe(true);
    t.campaign.forced = 'pass';
    await t.play('Feel along the wall', 'Strike a light, one left');
    expect(t.journey.offers('Feel along the wall')).toBe(false);
    expect(t.journey.holds('cave__seen', 'party')).toBe(true);
    await t.play('Climb to the ledge');
    expect(t.journey.offers('Look down')).toBe(true);
  });
  // OR-11494: a choice had to be at a place, so one a companion waits on an answer to could be made in one room alone.
  it('stands with somebody named, where they are or wherever they go with the company, at no place of its own', async () => {
    const page = (where: string) => `SCENE THE ANSWER ${where}\n* Give Hob your hand [when not Hob has seen you]\n    *He takes it.* (Hob has seen you)\n`;
    expect(() => lowered(page('when the cave is dark'))).toThrow('its choices are at no place, and with nobody');
    const kyr = lowered(page('with hob')).modules[0]!.kyr, along = world.replace('Goal false.', `
      Place moor "the moor" is room at 1, 0 outdoors. Passage moor_path "the moor path" is path between mouth and moor taking 5 minutes.
      Action come(actor: group) "Ask Hob along" { Requires able(actor) and at(actor, moor) and at(hob, mouth).
        On success { Retract at(hob, mouth). Assert travelsWith(hob, actor). } }
      Goal false.`);
    const t = await Tiny.start(`${kyr.trimEnd().slice(0, -1)}${along}\n}\n`, { pages: true, horizon: ['people'] });
    const there = () => t.journey.offers('Give Hob your hand');
    expect(there()).toBe(true);
    await t.play('To the moor');
    expect(there()).toBe(false);
    await t.play('Ask Hob along');
    expect(there()).toBe(true);
    await t.play('Give Hob your hand');
    expect([there(), t.journey.holds('cave__seen', 'party')]).toEqual([false, true]);
  });
  // DR-410, OR-11258: `-> the cave, lit` had written whatever the page's condition took to be true.
  it('writes nothing for a link to a page that says when it stands, and names the page a choice may leave shut', () => {
    const mute = body.replace(' (the cave is lit) ->', ' ->'), more = (text: string, also: string) =>
      SceneLowering.lower([{ file: 'cave.scene', text: head.replace('not dark_cave(mouth)', `not dark_cave(mouth)${also}`) + text }], phrases);
    expect(DeclaredLines.text(lowered(mute).modules[0]!.kyr)).toContain('On success { Decrease candles(actor) by 1. }');
    // Said once, at its branch's line, whichever candle it is.
    const shut = { file: 'cave.scene', line: 17, to: 'the cave, lit', when: 'the cave is lit' };
    expect(lowered(mute).shut).toEqual([{ ...shut, missing: ['not dark_cave(mouth)'] }]);
    expect(lowered(body).shut).toEqual([]);
    // More asked of the page: a choice that says the phrase brings on all of it, one that says a part of it not.
    expect(more(body, ' and seen(you)').shut).toEqual([]);
    expect(more(body.replace('(the cave is lit)', '(Hob has seen you)'), ' and seen(you)').shut)
      .toEqual([{ ...shut, missing: ['not dark_cave(mouth)'] }]);
    // What holds where the choice is offered is counted, and what it spends: the last candle leaves none.
    const spent = (when: string) => lowered(`SCENE A at mouth when candles(you) == 1\n* Burn it [a candle spent] -> all burnt\n---
SCENE ALL BURNT at mouth when ${when}\n* Wait [1 minute] -> back\n`).shut.map(s => s.missing);
    expect(spent('candles(you) == 0')).toEqual([]);
    expect(spent('candles(you) >= 1 and not the cave is lit')).toEqual([['candles(actor) >= 1', 'dark_cave(mouth)']]);
  });
  // OR-11273: only a branch's own link had been read, so a page another line led to stayed shut with nothing said.
  it('goes where the last line under a choice says, whichever kind of line it is', () => {
    const kyr = (under: string) => DeclaredLines.text(lowered(`SCENE A at mouth\n* Go [woodcraft against the damp 12]\n${under}---
SCENE THE LEDGE at mouth\n* Wait [1 minute] -> back\n---\nSCENE THE SHAFT at mouth\n* Rest [1 minute] -> back\n`).modules[0]!.kyr);
    const done = (under: string) => ['success', 'failure'].map(b =>
      [...(new RegExp(`On ${b} \\{(.*)\\}`).exec(kyr(under))?.[1] ?? '').matchAll(/Assert (\w+)_open/g)].map(m => m[1]).join());
    expect(done('    success: *Up.*\n        *And over.* -> the ledge\n    failure: *Down.* -> the shaft\n')).toEqual(['ledge', 'shaft']);
    expect(done('    *You go.* -> the ledge\n    failure: *Down.* -> the shaft\n')).toEqual(['ledge', 'shaft']);
    expect(done('    (you are on the ledge) -> the ledge\n')).toEqual(['ledge', 'ledge']);
  });
  it('reads a condition said straight in Kyr as the phrase that names it, in every script with a glossary', () => {
    const bare = body.replace('when the cave is dark\n', 'when dark_cave(mouth)\n').replace('when the cave is lit\n', 'when not dark_cave(mouth)\n')
      .replace('or 6 when Hob is with you', 'or 6 when travelsWith(hob, you)').replace('when not Hob has seen you', 'when not seen(you)')
      .replace('when you are on the ledge', 'when ledged(you)');
    const unnamed = (text: string) => ModuleParser.parse(`${lowered(text).modules[0]!.kyr.trimEnd().slice(0, -1)}${world}\n}\n`);
    expect(unnamed(bare)).toEqual(unnamed(body));
    let read = 0;
    for (const file of new Glob('data/**/*.scene').scanSync(root)) {
      const text = readFileSync(join(root, file), 'utf8');
      if (!text.includes('## Glossary')) { continue; }
      const script = SceneScript.read(text, file), g = SceneGlossary.of(script)!;
      const said = (c: string) => ModuleParser.predicate(g.condition(c, 1).replace(/\{\w+\}/g, 'true'));
      for (const b of script.pages.find(p => p.kind === 'GLOSSARY')!.beats) {
        const [, words = '', condition = ''] = /^(.+?):\s+(.+)$/.exec('text' in b ? b.text : '') ?? [];
        if (!words || /[()]/.test(words)) { continue; }
        expect(said(`(${condition}) and not (${condition})`)).toEqual(said(`${words} and not ${words}`));
        read++;
      }
    }
    expect(read).toBeGreaterThan(300);
  });
  it('refuses what is no condition, words the glossary lacks, and a link to no page; names a page that leads nowhere', () => {
    expect(() => lowered('SCENE A at mouth\n* Go [when ledged(you) and seen(] -> back\n')).toThrow(/"seen\(" is not a condition/);
    expect(() => lowered('SCENE A at mouth\n* Go [when the moon is up] -> back\n')).toThrow(/no phrase of the glossary/);
    expect(() => lowered('SCENE A at mouth\n* Go\n    (Assert ledged(actor).) -> back\n')).toThrow(/said in words/);
    expect(() => lowered('SCENE A at mouth\n* Go [1 minute] -> nowhere\n')).toThrow(/-> nowhere: no page/);
    // A condition defined of whoever it asks of (OR-8434): of you, once, named; else said at its line.
    const glossed = (line: string) => () => SceneLowering.lower([{ file: 'cave.scene',
      text: head.replace('## Glossary\n', `## Glossary\n${line}\n`) + body }], phrases);
    expect(glossed('held(hob): at(hob, mouth)')).toThrow(/cave\.scene:8:1: held\(hob\): a condition defined is of you/);
    expect(glossed('held(you): at(hob, mouth)')).toThrow(/a condition defined is of you/);
    expect(glossed('held(you): at(you, mouth)\nheld(you): seen(you)')).toThrow(/cave\.scene:9:1: held\(you\): said already at cave\.scene:8 /);
    expect(glossed('the cave is (dark): dark_cave(mouth)')).toThrow(/a phrase is words, or <name>\(you\)/);
    expect(glossed('held(you): at(you, mouth)')).not.toThrow();
    // A sighting's condition is said in the glossary's words too (OR-8436).
    const cast = (line: string) => () => SceneLowering.lower([{ file: 'cave.scene', text: `${head}${body}---\n## Cast\n`
      + `HOB GARTH: Hob Garth, a hob (in the mouth)\n    a hob mage; he\n    ${line}\n` }], phrases);
    expect(cast('seen when the moon is up: Hob waits.')).toThrow(/"the moon is up" is no phrase of the glossary/);
    expect(cast('seen when Hob is with you: Hob waits.')).not.toThrow();
    const nowhere = SceneScript.read(`${head}${body}---\nSCENE STUCK at mouth\n* Wait [1 minute]\n`, 'cave.scene');
    expect(SceneOptions.nowhere(nowhere).map(n => n.page)).toEqual(['STUCK']);
  });
  // The second line had taken the first one's meaning with nothing said, whatever its capitals (OR-11257).
  it('refuses a phrase said twice in a glossary at its second line, and names the first', () => {
    const glossed = (second: string) => () => SceneLowering.lower([{ file: 'cave.scene',
      text: head.replace('Hob is with you: travelsWith(hob, you)\n', m => `${m}${second}\n`) + body }], phrases);
    expect(glossed('the  cave is DARK: seen(you)')).toThrow(
      /cave\.scene:13:1: the {2}cave is DARK: said already at cave\.scene:8 \(the cave is dark: dark_cave\(mouth\)\)/);
    expect(glossed('the cave is dark: dark_cave(mouth)')).toThrow(/a phrase has one meaning/);
    expect(glossed('the cave is very dark: dark_cave(mouth)')).not.toThrow();
  });
  // Its pages the mill's eight rooms since it was made good (28 December, DR-390, OR-11019), each named in words.
  it('writes the oubliette as pages named in words, the pit, the cellar and the yard, with no Kyr on any page', () => {
    const text = readFileSync(join(root, 'data/openings/oubliette/opening.scene'), 'utf8');
    const f = SceneScript.read(text, 'opening.scene');
    expect(f.pages.filter(p => p.kind === 'SCENE' && SceneOptions.has(p)).map(p => p.id)).toEqual(['IN THE PIT', 'THE PIT, DARK',
      'THE PIT, LIT', 'THE CELLAR', 'THE WHEEL-PIT', 'THE WET PEN', 'THE GRINDING FLOOR', 'THE SACK LOFT', 'THE SLUICE BANK',
      'THE YARD', 'AS THE DAY GOES ON']);
    expect(SceneOptions.nowhere(f)).toEqual([]);
    const lower = SceneLowering.lower([{ file: 'opening.scene', text }], phrases);
    expect([lower.counts.fences, lower.counts.inline, lower.shut]).toEqual([0, 0, []]);
    // The opening's slots filled as the world fills them for a life with nothing taken (PersonaLint.filled).
    const filled = DeclaredLines.within(lower.modules[0]!.kyr, []).text.replace(/^ *\{held\}\n/m, '').replace(/\{held_lying\}/g, 'false');
    expect(Grammars.kyr.match(filled).failed()).toBe(false);
  });
});
