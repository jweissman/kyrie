import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DeclaredLines, Grammars, MercyPhrases, SceneLowering, SceneScript } from 'kyr-lang';

// The scene script (Scene.ohm; doc/design/direction-2026-12-01-authoring.md (archived: docs-prune-2026-12-28),
// OR-5630): read as a screenplay, lowered
// through Mercy's phrases (data/rules/scene.mercy) to World Kyr that World reads, each idiom to what the engine holds,
// and every line it can only fictionalise reported as a seam (OR-5631).
const root = join(import.meta.dir, '../..');
const phrases = MercyPhrases.library(readFileSync(join(root, 'data/rules/scene.mercy'), 'utf8'), 'scene.mercy');
const cast = `---
id: harbour
title: The Harbour
cast: ama (the harbourmaster)
---
\`\`\`kyr
Place quay "the quay" is room outdoors.
Place loft "the sail-loft" is room indoors.
Person ama "Ama Venn" at quay { Role "the harbourmaster". Pronouns she. Peaceable. }
Relation paid(group).
\`\`\`
`;
const lower = (body: string) => SceneLowering.lower([{ file: 'h.scene', text: `${cast}${body}` }], phrases);
// The lowering as its Kyr, its values each its twin (DeclaredLines.text).
const kyr = (body: string) => DeclaredLines.text(lower(body).modules[0]!.kyr);
// The Kyr the parser reads of it: its head's values parted out (DeclaredLines).
const reads = (text: string) => !Grammars.kyr.match(DeclaredLines.within(text, []).text).failed();
describe('the scene script', () => {
  it('reads front matter, Kyr before any page, comments and pages by their ids', () => {
    const f = SceneScript.read(`${cast}// a note\nSCENE talk with ama\n> "Ask: why?"\nAMA. Because.\n`);
    expect([f.front.id, f.lead.map(b => b.kind), f.pages.map(p => `${p.kind} ${p.id}`)])
      .toEqual(['harbour', ['fence'], ['SCENE talk']]);
    expect(f.pages[0]!.beats[0]).toMatchObject({ kind: 'choice', label: 'Ask: why?' });
  });
  // An author's last page ended on the rule that parts pages, and the file was refused at the line after it (OR-11862).
  it('reads a file that ends on the rule between pages as one that does not', () => {
    const page = 'SCENE talk with ama\n> Ask Ama why\nAMA. Because.\n';
    expect(SceneScript.read(`${cast}${page}---\n\n`).pages).toEqual(SceneScript.read(`${cast}${page}`).pages);
  });
  it('says each line in the prose\'s own convention: tagged at its first sentence, then untagged', () => {
    const text = kyr(`SCENE talk with ama\n> Ask Ama about the tide\nAMA (low). It turns at six. Mind the bar.\n`
      + `*She looks at the water.*\nAMA. It will not wait.\nYOU. Then nor shall I.\n(learn tide_known)\n`);
    expect(text).toContain(`Says "'It turns at six,' says Ama, low. 'Mind the bar.' She looks at the water. 'It will not `
      + `wait.' 'Then nor shall I,' you say.".`);
    expect(text).toContain('On discuss { Assert knows(actor, tide_known). }');
    expect(reads(text)).toBe(true);
  });
  it('keeps a warning on a person page in the voices that gave it', () => {
    const text = kyr(`PERSON guard: The guard, at quay
WARNS:
*The gate swings shut.*
AMA. Stand back.
`);
    expect(text).toContain(`Warns "The gate swings shut.", "'Stand back,' says Ama." said by ama.`);
    expect(reads(text)).toBe(true);
  });
  it('reads a guard said as an author says it, [if …] and [unless …], by the condition phrases', () => {
    const text = kyr('SITUATION berth with ama\n> [if you know tide_known] [unless paid] Ask Ama for a berth\n'
      + 'AMA. Tomorrow, then.\n');
    expect(text).toContain('knows(actor, tide_known) and not (paid(actor))');
    expect(reads(text)).toBe(true);
    expect(() => kyr('SITUATION berth with ama\n> [if the moon is blue] Ask Ama\nAMA. No.\n'))
      .toThrow(/no condition phrase reads it/);
  });
  // Which of the three words took which kind of condition had been learned one refusal at a time (The Long Line's
  // friction, and The Bumping at Fendley's).
  it('reads either kind of condition after when, if and unless alike', () => {
    const ask = (guard: string) => kyr(`SITUATION berth with ama\n> [${guard}] Ask Ama for a berth\nAMA. No.\n`);
    expect(ask('unless paid(party)')).toContain('not (paid(party))');
    expect(ask('if paid(party)')).toBe(ask('when paid(party)'));
    expect(ask('when you know tide_known')).toBe(ask('if you know tide_known'));
    expect(kyr('SITUATION berth with ama when you know tide_known\n> Ask Ama\nAMA. No.\n'))
      .toContain('knows(actor, tide_known)');
    expect(() => ask('when the moon is blue')).toThrow(/\[when the moon is blue\]: no condition phrase reads it, and it is not Kyr/);
    expect(() => ask('if paid(')).toThrow(/\[paid\(\] is not a Kyr condition/);
  });
  it('never reads a condition phrase as an act', () => {
    expect(kyr('SITUATION berth with ama\n> Pay Ama: She takes it. (paid)\n')).toContain('Assert paid(actor).');
  });
  it('lowers a choice\'s cost into what it needs, so that it is never offered unaffordable', () => {
    const text = kyr('SITUATION berth with ama\n> Pay Ama for a berth: She takes it. (-15 gold) (paid)\n');
    expect(text).toContain('Requires able(actor) and company(actor) and at(actor, site) and at(ama, site) and '
      + 'quantity(actor, gold) >= 15.');
    expect(text).toContain('On success { Decrease quantity(actor, gold) by 15. Assert paid(actor). }');
    expect(reads(text)).toBe(true);
  });
  it('reads a check and what a failed one tells and does, and an event, an ending and a person\'s words', () => {
    const text = kyr(['SITUATION haggle with ama', '> Haggle with Ama', '*She laughs.* (check persuasion hard) (paid)',
      'OTHERWISE:', '*She does not.* (Ama disliked that)', '---', 'EVENT bell heard at quay once when paid(party)',
      '*The bell rings.* (Ama to loft)', '---', 'ENDING sailed: Sailed when paid(party)', '*You sail.*', '---',
      'PERSON bo: Bo, at loft', 'Peaceable.', 'BO. Hello.', 'FAREWELL:', 'BO. Go well.'].join('\n'));
    expect(text).toContain('Resolve check(actor, persuasion, dc_hard).');
    expect(text).toContain('Otherwise "She does not.".');
    expect(text).toContain('On failure { Decrease standingWith(ama, actor) by 1 or to nothing. }');
    expect(text).toContain('Rule bell heard at quay when paid(party) once says "The bell rings." { Assert at(ama, loft). }');
    expect(text).toContain('Ending sailed "Sailed" when paid(party) "You sail.".');
    expect(text).toContain(`Person bo "Bo" at loft {\n    Peaceable.\n    Greets "'Hello,' says Bo.".\n    Farewell "'Go well,' says Bo.".`);
    expect(reads(text)).toBe(true);
  });
  it('takes a slugline\'s place and night, and runs the script\'s own turns in order', () => {
    const text = kyr(['SCENE dusk', 'INT. THE SAIL-LOFT — NIGHT', 'AMA. You came.', 'PROTAGONIST. I did.',
      'AMA. Good.', '(Ama liked that)'].join('\n'));
    expect(text).toContain('Rule dusk heard at loft when at(party, loft) and dark() and dusk_beat() == 0 says '
      + `"'You came,' says Ama." { Set dusk_beat() to 1.  }`);
    expect(text).toContain('Topic dusk_1 with ama "I did." when at(party, loft) and dark() and dusk_beat() == 1 {');
    expect(reads(text)).toBe(true);
  });
  it('opens a linked page only once its link is taken, and waits on a page played', () => {
    const text = kyr(['SITUATION gate at quay once', '> Knock -> inside', '---', 'SCENE inside with ama',
      '> Ask Ama in', 'AMA. Come.', '---', 'EVENT after when after harbour.inside', '*Done.*'].join('\n'));
    expect(text).toContain('On success { Assert inside_open(actor). Assert gate_taken(actor). }');
    expect(text).toContain('Topic inside_1 with ama "Ask Ama in" when inside_open(party) {');
    expect(text).toContain('Rule after when inside_done(party) says "Done." {  }');
    expect(reads(text)).toBe(true);
    expect(() => kyr('SITUATION gate at quay\n> Knock -> nowhere\n')).toThrow(/-> nowhere: no page of this module/);
  });
  it('reports every line the engine can only fictionalise, with what it asks for', () => {
    const { seams } = lower(['SCENE seams at quay', 'EXT. QUAY — DUSK', 'AMA (O.S.). Who is there?', 'CLOSE ON the bell.',
      'MONTAGE — the tide, the bell, the boats.', '*AMA heads to the far reef.*', 'AMA. Hello, {{Protagonist.nickname}}.',
      '(the tide rises)'].join('\n'));
    expect(seams.map(s => `${s.line} ${s.kind}${s.error ? '!' : ''}`)).toEqual(['13 time', '14 heard', '17 direction',
      '18 name', '19 interstitial!', '15 camera', '16 montage']);
    expect(seams.find(s => s.kind === 'interstitial')?.wants).toMatch(/a phrase that reads it/);
    expect(() => SceneLowering.texts([{ file: 'h.scene', text: `${cast}SCENE x at quay\n(the tide rises)\n` }], phrases))
      .toThrow(/h\.scene:13: \(the tide rises\) is no act/);
  });
  it('says where a line names no one, guards nothing, or acts on nothing', () => {
    expect(() => kyr('SCENE x with ama\n> Hi\nBORIS. Hello.\n')).toThrow(/BORIS is no one the cast names/);
    expect(() => kyr('SITUATION x at quay\n> [when paid(] Pay\n')).toThrow(/\[paid\(\] is not a Kyr condition/);
    expect(() => kyr('SITUATION x at quay\n> [soon] Pay\n')).toThrow(/\[soon\] is no guard/);
    expect(() => kyr('SITUATION x at quay\n> Pay ()\n')).toThrow(/an empty \(\) is no act\. Name one: \(\+1 Clue/);
  });
  // Its scripts, Ysmay Dreel's own file among them (ysmay.persona, OR-7445).
  it('lowers the Mild Intention, ported whole, with no line it cannot lower', () => {
    const dir = join(root, 'data/adventures/leaven'), files = readdirSync(dir).filter(f => /\.(scene|persona)$/.test(f));
    const lowered = SceneLowering.lower(files.map(f => ({ file: f, text: readFileSync(join(dir, f), 'utf8') })), phrases);
    expect(lowered.seams.filter(s => s.error)).toEqual([]);
    expect(lowered.modules.every(m => reads(m.kyr))).toBe(true);
  });
  // OR-5634: the corpus tags speech by pronoun where its speaker is in view, mid-sentence, and after a lead-in.
  it('tags a line by its speaker\'s pronoun where the narration just named them, and by name after another speaker', () => {
    const said = (lines: string[]) => /Says "(.*)"\.\n/.exec(kyr(['SCENE talk with ama', '```kyr',
      'Person bo "Bo Teal" at quay { Pronouns he. Peaceable. }', '```', '> Ask Ama', ...lines].join('\n')))![1];
    expect(said(['*Ama looks at the water.*', 'AMA. It turns at six. Mind the bar.', 'BO. It will not wait.',
      'AMA. Nor will I.'])).toBe("Ama looks at the water. 'It turns at six,' she says. 'Mind the bar.' 'It will not "
      + "wait,' says Bo. 'Nor will I,' says Ama.");
    // Talk that runs on after a direction is untagged; (CONT'D) leaves any line so; a tag written is the tag.
    expect(said(['AMA. Six.', '*She sniffs.*', 'AMA. Mind the bar.', "BO (CONT'D). Yes.",
      'AMA (the woman on the quay says). Go.'])).toBe("'Six,' says Ama. She sniffs. 'Mind the bar.' 'Yes.' "
      + "'Go,' the woman on the quay says.");
    // A tag in the middle of a sentence is a (beat); narration that leads in with a comma is the line's tag.
    expect(said(['*Bo sits.*', 'BO. Passengers, (beat) pay.', '*Then Ama says,*', 'AMA. Thank you.']))
      .toBe("Bo sits. 'Passengers,' he says, 'pay.' Then Ama says, 'Thank you.'");
    // Between two sentences the beat's tag closes the first (it had read "'A spoon.' says Bo, 'It is not for you.'").
    expect(said(['BO. A spoon. (beat) It is not for you.', 'AMA. Is it not? (beat) No.']))
      .toBe("'A spoon,' says Bo. 'It is not for you.' 'Is it not?' says Ama. 'No.'");
  });
  // OR-11086: the sluice wound shut had left the company on the page it wound it from, its `-> back` dropped unsaid.
  it('keeps where a direction goes on to', () => {
    const beats = SceneScript.read('SCENE THE BANK at bank\n* Wind it shut\n    *The sluice drops.* (it is shut) -> back\n')
      .pages.flatMap(p => p.beats);
    expect(beats.find(b => b.kind === 'narration')).toMatchObject({ text: 'The sluice drops.', link: 'back' });
  });
  // OR-5633: a thing and its states written as a page, each state a line of prose under its name.
  it('writes a thing\'s states as lines of prose under their names, and its other parts as its Kyr', () => {
    const text = kyr(['THING plank: the gangway, at quay', 'DOWN. The gangway lies from the quay to the deck.',
      'UP (blocking). The gangway is in.', 'Change stow "Stow the gangway" from down to up.', '---',
      'SITUATION stowing at quay', '> Stow it (plank is up)'].join('\n'));
    expect(text).toContain(['Thing plank "the gangway" at quay {', '    State down "The gangway lies from the quay to the deck.".',
      '    State up blocking "The gangway is in.".', '    Change stow "Stow the gangway" from down to up.', '  }'].join('\n'));
    expect(reads(text)).toBe(true);
  });
});
