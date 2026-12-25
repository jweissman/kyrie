import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { FightCard } from '../../web/reader/stage/fight-card';
import type { CombatantRow } from '../../src/presentation/screen-types';

// A foe with a painting is drawn by it on its card (the owner's play, 2 December: "the portraits/images on the foe
// cards were removed … These are very important"; OR-7163). The field's layout (bcbcc48d9) had kept the plate in the
// card and hidden it by a rule of the stylesheet, so nothing but a look at the page could tell: the card draws the
// plate where the registry gives a face, a letter where it gives none, and no rule of the fight's stylesheets hides a
// face, a plate or its picture.
const foe: CombatantRow = { id: 'b1', name: 'The first banshee', line: 'banshee', hp: 9, maxHp: 9, mana: 0, maxMana: 0,
  statuses: [], acting: false, down: false, intent: 'Rapid strike → Naivara',
  face: { id: 'spirit', src: 'assets/monsters/spirit.png', medium: 'assets/monsters/spirit.png' } };
describe('a foe\'s plate on its card', () => {
  it('is drawn where the registry gives it a face, and lettered where it gives none', () => {
    const painted = renderToStaticMarkup(createElement(FightCard.View, { fighter: foe, foe: true }));
    expect(painted).toContain('class="face whole"');
    expect(painted).toContain('src="assets/monsters/spirit.png"');
    const bare: CombatantRow = { ...foe };
    delete bare.face;
    expect(renderToStaticMarkup(createElement(FightCard.View, { fighter: bare, foe: true })))
      .toContain('<span class="face plate" aria-hidden="true"><b>F</b></span>');
  });
  it('is hidden by no rule of the fight\'s stylesheets', () => {
    const css = ['fight.css', 'fight-card.css'].map(f => readFileSync(join(import.meta.dir, '../../web/reader', f), 'utf8'))
      .join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
    const hiding = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .filter(([, sel, body]) => /\.face\b/.test(sel!)
        && /display:\s*none|visibility:\s*hidden|opacity:\s*0\b/.test(body!))
      .map(([, sel]) => sel!.trim());
    expect(hiding).toEqual([]);
  });
});
