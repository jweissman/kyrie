import { describe, expect, it } from 'bun:test';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TalkForms } from '../../scripts/census/talk-forms';

// The census of a talk's forms (scripts/census/talk-forms.ts; DR-523): it reads each form by the words it is written
// in. A yard of one of each.
const yard = `Module y "y" {
  Topic mill with wat "Ask about the mill" when true once { Says "'Burned.'". }
  Topic whence with wat "Hear him out" when addressed(wat, actor) once { Says "'Where are you from?'". }
  Topic north with wat "Say the north" answering whence when true { Says "'Cold up there.'". }
  Topic script with wat "Ask what the stone says" when capable(actor, lore) {
    Resolve check(actor, lore, dc_fair).
    Says "'So it does.'".
  }
  Riddle anvil with wat "Ask for the cart" when true until knows(actor, lent) {
    Asks "'Shift it.'" teaches set.
    Answer lift "Lift it" by check(actor, brawn, dc_fair) "It comes up." otherwise "It stays.".
    Answer ask "Ask him how" "'Your trouble.'".
    Wrong teaches heavy.
    Solved { Assert knows(actor, lent). }
  }
  Action plead(actor: group, site: place) "Plead" {
    Speaker wat.
    Resolve check(actor, persuasion, dc_fair).
  }
  Action nod(actor: group, site: place) "Nod" { Speaker wat. }
}`;
describe('the census of a talk\'s forms', () => {
  it('counts topics, answers, questions put, things a faculty opens, checks, riddles and spoken acts', () => {
    const root = mkdtempSync(join(tmpdir(), 'talk-forms-'));
    mkdirSync(join(root, 'data'));
    writeFileSync(join(root, 'data', 'yard.kyr'), yard);
    expect(TalkForms.read(root)).toEqual({ topics: 4, answers: 1, questions: 1, checked: 1, opened: 1, riddles: 1,
      said: 1, tried: 1, spoken: 2, spokenChecked: 1 });
  });
});
