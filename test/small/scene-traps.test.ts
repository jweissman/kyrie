import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MercyPhrases, SceneCast, SceneLowering, SceneScript, SceneTraps } from 'kyr-lang';
import { Tiny } from '../support/tiny';

// The scene dialect's traps (the oubliette's rebuild, 9 December: a debugging loop lost to each), each said at the
// author's own line, from a script in memory and no world: a line spoken unheard on a page shown only in the dark; a
// temperament the rules do not hold; a `;` inside a cost's words. And the one that was the engine's, not the
// dialect's: a line that teaches, shown on a life's first page, told again with the first act.
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const lower = (text: string): string => {
  try { SceneLowering.lower([{ file: 'trap.scene', text }], phrases); } catch (e) { return (e as Error).message; }
  return 'lowered';
};
const head = ['---', 'id: trap', 'cast: moll (Moll)', '---', '## Glossary', 'the cell is dark: unlit(cell)',
  'the cell is lit: not unlit(cell)', '---', '## Places', 'THE CELL: The cell', '---'];
const traps = (lines: string[]) => SceneTraps.of(SceneScript.read([...head, ...lines].join('\n'), 'trap.scene'));
describe('the scene dialect\'s traps, at the author\'s line', () => {
  it('warns of a line spoken unheard on a page shown only in the dark', () => {
    const found = traps(['SCENE THE CELL, DARK at cell when the cell is dark', 'MOLL. Who\'s there?',
      'MOLL (through the wall). Who\'s there?', '[as sound] MOLL. Who\'s there?',
      '* Wait [1 minute]', '    MOLL. Under a choice, it is told with the act.']);
    expect(found.map(t => [t.line, t.level, t.check])).toEqual([[13, 'warning', 'script dark']]);
    expect(found[0]!.message).toContain('unlit(cell)');
    // A line's own guard makes it so on a page that is not, and so does a night's slugline.
    expect(traps(['SCENE THE CELL at cell', '[when the cell is dark] MOLL. Who\'s there?', '* Wait [1 minute]'])
      .map(t => t.line)).toEqual([13]);
    expect(traps(['SCENE THE CELL at cell', 'INT. THE CELL - NIGHT', 'MOLL. Who\'s there?', '* Wait [1 minute]'])
      .map(t => t.line)).toEqual([14]);
    expect(traps(['SCENE THE CELL at cell when the cell is lit', 'MOLL. Ah, you.', '* Wait [1 minute]'])).toEqual([]);
  });
  it('fails at the line a temperament the rules do not hold, and holds the rules\' own', () => {
    const cast = ['## Cast', 'MOLL: Moll, a prisoner (in the cell)', '    a human warrior; she; aggressive', '---',
      'SCENE THE CELL at cell', '* Wait [1 minute]', '    *Nothing.*'];
    expect(lower([...head, ...cast].join('\n'))).toMatch(/^trap\.scene:14:27: aggressive: no temperament the rules hold \(say savage or territorial;/);
    expect(lower([...head, ...cast].join('\n').replace('aggressive', 'wary'))).toBe('lowered');
    // The cast's list is the rules' own: each temper_<word> of data/rules/inhabitants.kyr, and no other.
    const rules = readFileSync(join(root, 'data/rules/inhabitants.kyr'), 'utf8');
    const held = [...rules.matchAll(/Entity temper_(\w+): temperament/g)].map(m => m[1]!).sort();
    expect([...SceneCast.tempers].sort()).toEqual(held);
  });
  it('says a ";" inside a cost\'s words is what cut it', () => {
    const page = ['SCENE THE CELL at cell', '* Work the bar loose [1 minute; cost: It rings; the guard looks down.]',
      '    *It gives.*'];
    expect(lower([...head, ...page].join('\n')))
      .toMatch(/^trap\.scene:13:\d+: \[the guard looks down\.\] is not read: a ";" inside the cost: text ends it/);
    expect(lower([...head, ...page].join('\n').replace('rings; the', 'rings. The'))).toBe('lowered');
  });
  // A talk page's line outside any answer, or guarded within one, is refused at its line (OR-9181: the store-keeper's
  // refusal, `[when …] *…*` above his talk's one choice, had been lowered to nothing and said nowhere).
  it('refuses a talk page\'s line told nowhere, or guarded inside an answer that tells it whatever holds', () => {
    const talk = (...lines: string[]) => lower([...head, 'SCENE moll-talk with moll', ...lines].join('\n'));
    expect(talk('[when the cell is dark] *Moll turns her back.*', '> Ask Moll her name', 'MOLL. Moll.'))
      .toMatch(/^trap\.scene:13:\d+: Moll turns her back\.: a line of the talk moll-talk before its first choice/);
    expect(talk('MOLL. Who asks?', '> Ask Moll her name', 'MOLL. Moll.')).toMatch(/^trap\.scene:13:\d+: Who asks\?: a line/);
    expect(talk('> Ask Moll her name', 'MOLL. Moll.', '[when the cell is dark] *Moll turns her back.*'))
      .toMatch(/^trap\.scene:15:\d+: Moll turns her back\.: a guarded line in the talk moll-talk's answer/);
    expect(talk('> [when the cell is dark] Ask Moll her name', 'MOLL. Moll.', '*Moll turns her back.*')).toBe('lowered');
  });
  // Seeing is knowing (Perceptions.witness), but a life's first page is shown before any act has perceived it: what
  // it shows teaches at the first act, which had told the line again with what came of it (TaughtSigns).
  it('tells a line that teaches once, though the page it was shown on taught nothing until the first act', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room at 0, 0. Company party "You" of 1 at yard.
      Entity poisoned: fact "The well in the yard is poisoned.". Entity warned: fact "The reeve has been warned.".
      Relation rang(group).
      Observe notice at yard when true "A notice is nailed to the well-post: the water is bad." teaches poisoned.
      Observe bell at yard when rang(party) "A boy runs off toward the reeve's house." teaches warned.
      Action ring(actor: group) "Ring the bell" { Requires able(actor) and at(actor, yard) and not rang(actor).
        On success { Assert rang(actor). } Result "The bell clangs.". }`, { pages: true, horizon: [] });
    expect(t.screen.observed.map(o => o.text).join(' ')).toContain('A notice is nailed');
    await t.play('Ring the bell');
    const page = t.journey.latest;
    expect(page).toContain('The bell clangs.');
    expect(page).not.toContain('A notice is nailed');
    // What the act brings to be seen is still told as it teaches.
    expect(page).toContain('A boy runs off toward the reeve');
    expect(t.journey.holds('knows', 'party', 't__poisoned')).toBe(true);
  });
});
