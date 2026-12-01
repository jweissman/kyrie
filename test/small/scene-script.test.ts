import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Grammars, MercyPhrases, SceneLowering, SceneScript } from 'kyr-lang';

// The scene script (Scene.ohm; doc/design/direction-2026-12-01-authoring.md, OR-5630): read as a screenplay, lowered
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
Place quay "the quay" is room at 0, 0 outdoors.
Place loft "the sail-loft" is room at 1, 0 indoors.
Person ama "Ama Venn" at quay { Role "the harbourmaster". Pronouns she. Peaceable. }
Relation paid(group).
\`\`\`
`;
const lower = (body: string) => SceneLowering.lower([{ file: 'h.scene', text: `${cast}${body}` }], phrases);
const kyr = (body: string) => lower(body).modules[0]!.kyr;
const reads = (text: string) => !Grammars.kyr.match(text).failed();
describe('the scene script', () => {
  it('reads front matter, Kyr before any page, comments and pages by their ids', () => {
    const f = SceneScript.read(`${cast}// a note\nSCENE talk with ama\n> "Ask: why?"\nAMA. Because.\n`);
    expect([f.front.id, f.lead.map(b => b.kind), f.pages.map(p => `${p.kind} ${p.id}`)])
      .toEqual(['harbour', ['fence'], ['SCENE talk']]);
    expect(f.pages[0]!.beats[0]).toMatchObject({ kind: 'choice', label: 'Ask: why?' });
  });
  it('says each line in the prose\'s own convention: tagged at its first sentence, then untagged', () => {
    const text = kyr(`SCENE talk with ama\n> Ask Ama about the tide\nAMA (low). It turns at six. Mind the bar.\n`
      + `*She looks at the water.*\nAMA. It will not wait.\nYOU. Then nor shall I.\n(learn tide_known)\n`);
    expect(text).toContain(`Says "'It turns at six,' says Ama, low. 'Mind the bar.' She looks at the water. 'It will not `
      + `wait.' 'Then nor shall I,' you say.".`);
    expect(text).toContain('On discuss { Assert knows(actor, tide_known). }');
    expect(reads(text)).toBe(true);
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
  it('lowers the Mild Intention, ported whole, with no line it cannot lower', () => {
    const dir = join(root, 'data/adventures/leaven'), files = readdirSync(dir).filter(f => f.endsWith('.scene'));
    const lowered = SceneLowering.lower(files.map(f => ({ file: f, text: readFileSync(join(dir, f), 'utf8') })), phrases);
    expect(lowered.seams.filter(s => s.error)).toEqual([]);
    expect(lowered.modules.every(m => reads(m.kyr))).toBe(true);
  });
  // The rubric's second data point (scene3-1201): a town of long talk and a pour, not a crossing.
  it('lowers A Voice for Hexworth, ported whole, its guards mostly conditions', () => {
    const dir = join(root, 'data/adventures/hexworth'), files = readdirSync(dir).filter(f => f.endsWith('.scene'));
    const lowered = SceneLowering.lower(files.map(f => ({ file: f, text: readFileSync(join(dir, f), 'utf8') })), phrases);
    expect(lowered.seams.filter(s => s.error)).toEqual([]);
    expect(lowered.modules.every(m => reads(m.kyr))).toBe(true);
    const guarded = Object.values(lowered.counts.guards);
    expect(guarded.filter(kyr => !kyr).length).toBeGreaterThan(guarded.length / 2);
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
  it('writes a set as a page: its place, its ways out and what is seen there', () => {
    const text = kyr(['SET yard: "the yard, behind", room at 2, 0 outdoors', 'EXIT yard_gate: the yard gate, gate to quay',
      'EXIT lane: the back lane, path to loft taking 5 minutes', '[always] *Nets dry on poles.*',
      '[when paid] [as sound] *Gulls.*', '---', 'SITUATION nets at quay', '> Take a net to the yard (net to the yard)'].join('\n'));
    expect(text).toContain('Place yard "the yard, behind" is room at 2, 0 outdoors.');
    expect(text).toContain('Passage yard_gate "the yard gate" is gate between yard and quay.');
    expect(text).toContain('Passage lane "the back lane" is path between yard and loft taking 5 minutes.');
    expect(text).toContain('Observe yard_scene_1 at yard when true "Nets dry on poles.".');
    expect(text).toContain('Observe yard_scene_2 at yard as sound when paid(party) "Gulls.".');
    expect(text).toContain('Assert at(net, yard).');
    expect(reads(text)).toBe(true);
    expect(() => kyr('SET yard: the yard, room\nEXIT gate: the gate, gate to nowhere-at-all\n')).toThrow(/EXIT gate to nowhere-at-all/);
  });
});
