import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DeclaredLines, MercyPhrases, SceneCast, SceneLowering, SceneScript, SceneTraps } from 'kyr-lang';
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
    // The cast's list is the rules' own: each temper_<word> of data/rules/{core,inhabitants}.kyr, and no other.
    const rules = ['core', 'inhabitants'].map(m => readFileSync(join(root, `data/rules/${m}.kyr`), 'utf8')).join('\n');
    const held = [...rules.matchAll(/Entity temper_(\w+): temperament/g)].map(m => m[1]!).sort();
    expect([...SceneCast.tempers].sort()).toEqual(held);
  });
  it('warns of a wait for a band to have yielded, where nobody of the cast pleads', () => {
    const at = (said: string, cast = '') => SceneTraps.of(SceneScript.read(['---', 'id: trap', 'cast: man (the man)', '---',
      '## Glossary', `he is beaten: ${said}`, '---', '## Cast', 'MAN: the man (nowhere)', '    a human; he; yields', cast, '---',
      'SCENE THE ROAD at road', '* Wait [1 minute]', '    *Nothing.*'].join('\n'), 'trap.scene')).map(t => [t.line, t.check]);
    expect(at('yielded(man, you)')).toEqual([[6, 'script beaten']]);
    expect([at('routed(man)'), at('yielded(you, man)'), at('yielded(man, you)', '    pleads: Enough.')]).toEqual([[], [], []]);
  });
  // Two words apart are a breed and its kind (midden rats); a beast's own two are joined by a hyphen (OR-12483).
  it('casts a beast of two words by its hyphen, and a breed before its kind', () => {
    const cast = (who: string) => SceneLowering.lower([{ file: 'trap.scene', text: [...head, '## Cast',
      'MOLL: Moll (in the cell)', `    ${who}; it`, '---', 'SCENE THE CELL at cell', '* Wait [1 minute]', '    *Nothing.*']
      .join('\n') }], phrases).modules.map(m => DeclaredLines.text(m.kyr)).join('\n');
    expect(cast('a hook-claw of the first level')).toContain('Species hook_claw.');
    expect(cast('two midden rats')).toMatch(/Species rat\.\s+Variant midden\./);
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
      .toMatch(/^trap\.scene:15:\d+: Moll turns her back\.: a guarded line of moll_talk is told whatever holds/);
    expect(talk('> [when the cell is dark] Ask Moll her name', 'MOLL. Moll.', '*Moll turns her back.*')).toBe('lowered');
  });
  // The same on every other page, where the line was told whatever the season (OR-11510, OR-11750).
  it('refuses a guarded line under a choice and on an EVENT page', () => {
    const page = (...lines: string[]) => lower([...head, ...lines].join('\n'));
    const told = ['*The straw is dry.*', '[when the cell is dark] *Something moves in it.*'];
    expect(page('SITUATION the-straw at cell', '> Turn the straw over', ...told))
      .toMatch(/^trap\.scene:15:\d+: Something moves in it\.: a guarded line of the_straw is told whatever holds/);
    expect(page('SCENE THE STRAW at cell', '* Turn the straw over [1 minute]', ...told)).toMatch(/^trap\.scene:15:\d+: Something moves/);
    expect(page('EVENT straw-stirs at cell when the cell is dark', ...told)).toMatch(/^trap\.scene:14:\d+: Something moves/);
    expect(page('SITUATION the-straw at cell', '> Turn the straw over', told[0]!, '> [when the cell is dark] Listen to it',
      '*Something moves in it.*')).toBe('lowered');
  });
  // An ending's line that is so only of some who come to it (five adventures' authors wrote an ending for each:
  // OR-12860) is told after its words, where its guard holds, and is written after them.
  it('tells an ending\'s guarded lines besides its words, and refuses one written before them', () => {
    const page = (...lines: string[]) => lower([...head, 'ENDING out: Out when at(party, cell)', ...lines].join('\n'));
    const guarded = ['[when the cell is dark] *You felt for the door.*', '[unless the cell is dark] MOLL. Mind the step.'];
    expect(SceneLowering.texts([{ file: 'trap.scene', text: [...head, 'ENDING out: Out when at(party, cell)', '*You are out.*',
      ...guarded].join('\n') }], phrases)[0]!.kyr)
      .toContain('"You are out." also when (unlit(cell)) "You felt for the door." also when not ((unlit(cell))) "');
    expect(page(guarded[0]!, '*You are out.*'))
      .toMatch(/^trap\.scene:13:\d+: You felt for the door\.: a guarded line of an ending is told after the rest/);
  });
  // A word set apart within a told line ended it, and the page printed the asterisks (OR-12861: seven lines of three
  // adventures, five of them endings).
  it('reads a word set apart within a told line as a stress of it, and two lines side by side as two', () => {
    const told = (line: string) => SceneScript.read(['---', 'id: x', '---', 'ENDING a: A when over()', line].join('\n'))
      .pages[0]!.beats.flatMap(b => b.kind === 'narration' ? [b.text] : [`${b.kind}!`]);
    expect(told('*He says *not* so. *I will come down,* she says, \'and *meant.*\'*'))
      .toEqual(['He says *not* so. *I will come down,* she says, \'and *meant.*\'']);
    expect(told('*The bell rings.* *The door opens.*')).toEqual(['The bell rings. The door opens.']);
    expect(told('*It is dark.* (learn dark)')).toEqual(['It is dark.']);
  });
  // Two choices of a page whose bare labels are cut alike at their colon were one row, the second never to be pressed
  // (OR-12776: `> Proclaim: the masks are off` and `> Proclaim: no man pays`, in both villages of the Straw King).
  it('refuses two choices of a page cut alike at a colon, at the second, and says how to write them', () => {
    const page = (...lines: string[]) => lower([...head, 'SITUATION the-straw at cell', ...lines].join('\n'));
    expect(page('> Proclaim: the masks are off', '*They are.*', '> Proclaim: no man pays', '*None does.*'))
      .toMatch(new RegExp('^trap\\.scene:15:\\d+: Proclaim: a second choice of this label \\(the first at line 13\\).*'
        + 'in quotes, > "Proclaim: no man pays"', 's'));
    expect(page('> "Proclaim: the masks are off"', '*They are.*', '> "Proclaim: no man pays"', '*None does.*')).toBe('lowered');
    expect(page('> Proclaim: the masks are off', '*They are.*')).toBe('lowered');
  });
  // A page with both kinds of choice played its `*` choices alone, and its topics were never offered nor missed (What
  // the Bear Left: OR-13235).
  it('refuses a page that writes some of its choices with > and some with *, at the first >', () => {
    const page = (...lines: string[]) => lower([...head, 'SCENE moll-talk with moll', ...lines].join('\n'));
    const topic = ['> Ask Moll her name', 'MOLL. Moll.'];
    const choice = ['* Pick her pocket [stealth against her wits 12]', '    *You do.*'];
    expect(page(...topic, ...choice))
      .toMatch(/^trap\.scene:13:\d+: > Ask Moll her name: a ">" line and a "\*" choice on one page/);
    expect(page(...choice, ...topic)).toMatch(/^trap\.scene:15:\d+: > Ask Moll her name/);
    expect(page(...topic)).toBe('lowered');
    expect(page(...choice)).toBe('lowered');
  });
  // `his pride 14` in one choice and `his pride 15` in another: refused by both their places, with the way out.
  it('names both choices that give one difficulty two numbers', () => {
    const page = (n: number, whose = 'pride') => lower([...head, 'SCENE moll-talk with moll',
      '* Ask her [persuasion against her pride 14]', '    *She shrugs.*', `* Beg her [persuasion against her ${whose} ${n}]`, '    *She shrugs.*'].join('\n'));
    expect(page(15)).toMatch(/^trap\.scene:15:\d+: \[persuasion against her pride 15\]: .*, at trap\.scene:13: /);
    expect(page(14)).toBe('lowered');
    expect(page(15, 'temper')).toBe('lowered');
  });
  // What takes time in a talk, or does something where its check fails, had to be moved to a SITUATION with them; a
  // talk's choice is that act (OR-12777, refused before: OR-8402, OR-11750).
  it('lowers a talk\'s choice that takes time, or whose failure does something, as an act with them', () => {
    const kyr = (...lines: string[]) => DeclaredLines.text(SceneLowering.lower([{ file: 'trap.scene',
      text: [...head, 'SCENE moll-talk with moll', ...lines].join('\n') }], phrases).modules[0]!.kyr);
    const asked = ['> Ask Moll her name', 'MOLL. Moll.', 'OTHERWISE:', 'MOLL. No.'];
    expect(kyr(...asked)).toMatch(/^\s*Topic moll_talk_1/m);
    const failing = kyr(...asked, '(refused)'), slow = kyr('> [once] Sit with Moll', '*She sews.* (30 minutes)');
    expect(failing).toMatch(/Action moll_talk_1\(actor: group, site: \w+\) "Ask Moll her name"/);
    expect(failing).toMatch(/at\(moll, site\)/);
    expect(slow).toMatch(/"Sit with Moll" once \{[^}]*Time 30 minutes\./);
    expect(lower([...head, 'SCENE moll-talk with moll', '> [asks] Her name', 'MOLL. Well? (an hour)'].join('\n')))
      .toMatch(/^trap\.scene:13:\d+: Her name: a question of theirs, and an answer to it, takes no time/);
  });
  // And an act of a SITUATION said to be done once is done once (OR-11750: it had been offered again and again).
  it('offers a choice of a SITUATION once where it says so', () => {
    const lowered = (line: string) => DeclaredLines.text(SceneLowering.lower([{ file: 'trap.scene',
      text: [...head, 'SITUATION the-straw at cell', line, '*It is dry.*'].join('\n') }], phrases).modules[0]!.kyr);
    expect(lowered('> [once] Turn the straw over')).toMatch(/"Turn the straw over" once \{/);
    expect(lowered('> Turn the straw over')).toMatch(/"Turn the straw over" \{/);
  });
  // What cannot be taken back is asked before it is done, of an act and of a talk's choice (OR-12779): both villages of
  // the Straw King spent one of the player's three decrees on a press.
  it('writes what a choice cannot take back as the question asked before it', () => {
    const kyr = (...lines: string[]) => DeclaredLines.text(SceneLowering.lower([{ file: 'trap.scene',
      text: [...head, ...lines].join('\n') }], phrases).modules[0]!.kyr);
    const grave = '[grave: That is one of your three.]', asked = 'Grave "That is one of your three."';
    expect(kyr('SITUATION the-straw at cell', `> ${grave} Burn the straw`, '*It burns.*')).toContain(asked);
    expect(kyr('SCENE moll-talk with moll', `> ${grave} Tell Moll the king is dead`, 'MOLL. Oh.')).toContain(asked);
  });
  // Seeing is knowing (Perceptions.witness), but a life's first page is shown before any act has perceived it: what
  // it shows teaches at the first act, which had told the line again with what came of it (TaughtSigns).
  it('tells a line that teaches once, though the page it was shown on taught nothing until the first act', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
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
  // Nor after the talk a life began with, that asked it from the same page (OR-12915); what came to be seen in the talk
  // is told once it is over.
  it('tells no line of a life\'s first page again once the talk it began with is left', async () => {
    const t = await Tiny.start(`Place yard "the yard" is room. Company party "You" of 1 at yard.
      Entity poisoned: fact "The well in the yard is poisoned.". Entity warned: fact "The reeve has been warned.".
      Relation rang(group). Person moll "Moll" at yard { Role "a brewer". Ancestry human. Peaceable. Pronouns she. }
      Observe notice at yard as sign when true "A notice is nailed to the well-post: the water is bad." teaches poisoned.
      Observe bell at yard as sign when rang(party) "A boy runs off toward the reeve's house." teaches warned.
      Topic ring with moll "Ask Moll to ring the bell" when true once { Says "'There,' says Moll.". On discuss { Assert rang(actor). } }`,
    { pages: true, horizon: ['canon'], unread: true });
    await t.play('Talk to Moll', 'Ask Moll to ring the bell', 'Take your leave');
    const page = t.journey.latest;
    expect(page).toContain('A boy runs off toward the reeve');
    expect(page).not.toContain('A notice is nailed');
  });
});
// Every other description is written between stars. A thing's was taken for a direction there, and dropped, so that
// two lots of a sale were seen as nothing at all (Lot Forty-One's friction, OR-13248).
describe('a thing of a script', () => {
  it('takes what it is seen as between stars, as it does without them', () => {
    const seen = (words: string) => /State lit \\"(.*?)\\"/.exec(SceneLowering.lower([{ file: 'trap.scene',
      text: [...head, 'THING lamp: the lamp, at cell', `LIT. ${words}`].join('\n') }], phrases).modules[0]!.kyr)?.[1];
    expect([seen('*The lamp is lit.*'), seen('The lamp is lit.')]).toEqual(['The lamp is lit.', 'The lamp is lit.']);
  });
});
