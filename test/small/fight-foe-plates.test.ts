import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { FightStage } from '../../web/reader/stage/fight-stage';
import type { CombatantRow } from '../../src/presentation/screen-types';

// A foe with a painting is drawn by it on its card (the owner's play, 2 December: "the portraits/images on the foe
// cards were removed … These are very important"; OR-7163). The field's layout (bcbcc48d9) had kept the plate in the
// card and hidden it by a rule of the stylesheet, so nothing but a look at the page could tell: the card draws the
// plate where the registry gives a face, and no rule of the fight's stylesheet hides a face, a plate or its picture.
const foe: CombatantRow = { id: 'b1', name: 'The first banshee', line: 'banshee', hp: 9, maxHp: 9, mana: 0, maxMana: 0,
  statuses: [], acting: false, down: false, intent: 'Rapid strike → Naivara',
  face: { id: 'spirit', src: 'assets/monsters/spirit.png', medium: 'assets/monsters/spirit.png' } };
describe('a foe\'s plate on its card', () => {
  it('is drawn where the registry gives it a face, and lettered where it gives none', () => {
    const painted = renderToStaticMarkup(createElement(FightStage.Card, { fighter: foe, took: 0, foe: true }));
    expect(painted).toContain('class="face whole"');
    expect(painted).toContain('src="assets/monsters/spirit.png"');
    const bare: CombatantRow = { ...foe };
    delete bare.face;
    expect(renderToStaticMarkup(createElement(FightStage.Card, { fighter: bare, took: 0, foe: true }))).not.toContain('class="face');
  });
  it('is hidden by no rule of the fight\'s stylesheet', () => {
    const css = readFileSync(join(import.meta.dir, '../../web/reader/fight.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const hiding = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, sel, body]) => /\.face\b/.test(sel!)
        && /display:\s*none|visibility:\s*hidden|opacity:\s*0\b/.test(body!))
      .map(([, sel]) => sel!.trim());
    expect(hiding).toEqual([]);
  });
});
