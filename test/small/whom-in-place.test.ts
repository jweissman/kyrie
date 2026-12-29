import { describe, expect, it } from 'bun:test';
// The language loaded whole before the page's modules (OR-542: Kyr's entry loaded first is half-made).
import '../support/tiny';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FightMoves } from '../../web/reader/stage/fight-moves';
import type { Choice } from '../../src/presentation/choice-list';
import { FightHand } from '../../src/frame/fight-hand';
import { HandWalk, type HandPath } from '../../src/frame/hand-walk';
import type { ReaderApp } from '../../web/reader/reader-app';

// Whom to strike, asked in place of the hand's rows (the owner's playtest, 26 November, OR-1296: choosing a target had
// extended a copy of the menu beneath it): while aiming, the targets are the rows and the hand's are gone; put aside
// or chosen, the hand's rows come back. A target chosen is the engine's own choice, done by its command; a move aimed
// from a kind opened (a spell from Spells) comes back to that kind when the aim is put aside, at the page it was on
// (OR-1561: Not now had dropped the kind for the hand's first rows). The targets stand where the hand's rows stood, in
// its menu, never in a column of their own (OR-1563), and the aim is put aside by the page's × (OR-13469).
const rat = (n: string, verb = 'Strike'): Choice => ({ id: `${verb.toLowerCase()}>t__${n}`, label: `${verb} the ${n} rat`,
  tone: 'creature', command: `${verb.toLowerCase()}(${n})`, note: 'an even chance' });
const attack: Choice = { id: 'strike', label: 'Strike', tone: 'creature', children: [rat('first'), rat('second')] };
const bolt: Choice = { id: 'bolt', label: 'Fire bolt', tone: 'ability', children: [rat('first', 'Bolt'), rat('second', 'Bolt')] };
const spells = ['Light', 'Mend', 'Guidance', 'Shield', 'Sleep'].map(l => ({ id: l.toLowerCase(), label: l,
  tone: 'ability', command: l.toLowerCase() }) as Choice);
const chosen: Choice[] = [];
const app = { menu: { sections: [{ id: 'strike', title: 'Strike', tone: 'creature', glyph: '', choices: [attack] },
  { id: 'spells', title: 'Spells', tone: 'ability', glyph: '', choices: [bolt, ...spells] }],
choices: [attack] }, state: {}, props: {}, choose: (c: Choice) => { chosen.push(c); } } as unknown as ReaderApp;
const drawn = (path: HandPath = HandWalk.first) => renderToStaticMarkup(createElement(FightMoves.View,
  { app, path, go: () => undefined }));
// Where the hand is walked to when a move is taken (FightMoves.take).
const taken = (c: Choice, path: HandPath = HandWalk.first) => {
  let to = path;
  FightMoves.take(app, c, { path, go: p => { to = p; } });
  return to;
};
// The mark a page is left by, by what it says; and the rows of the hand's menu, by the choice each does.
const away = (html: string) => /<button[^>]*data-control="page-away"[^>]*aria-label="([^"]*)"/.exec(html)?.[1];
const rows = (html: string) => [...html.matchAll(/<button[^>]*data-control="row"[^>]*data-choice="([^"]*)"/g)]
  .map(m => m[1]!.replace(/&gt;/g, '>'));
describe('whom to strike', () => {
  it('is asked in place of the hand\'s rows, which come back without it', () => {
    const asked = drawn(taken(attack));
    expect(asked.startsWith('<div class="hand aiming">')).toBe(true);
    expect(rows(asked)).toEqual(attack.children!.map(c => c.id));
    expect(asked.match(/data-action="whom"/g)).toHaveLength(2);
    // One menu of whom, and no other: the hand's rows and its kinds are gone while it is asked. The targets are the
    // hand's menu, where its rows stood (OR-1563: they had been drawn in the details column, at a wide screen's left).
    expect(asked.match(/role="toolbar"/g)).toHaveLength(1);
    expect(asked).not.toContain('aria-label="What you can do"');
    // The hand's height kept: room for its four rows (Strike, two spells and More…), whatever the number of targets.
    expect(asked).toContain('<div class="hand-menu whom" role="toolbar" aria-label="Attack: whom?" '
      + 'style="grid-template-rows:repeat(4, var(--choice-h))"');
    // No question said over them (the owner's playtest, 5 December: the form implies it), and Not now no row of them.
    expect([asked.includes('hand-say'), away(asked)]).toEqual([false, 'Not now']);
    const back = drawn();
    expect(back).toContain('aria-label="What you can do"');
    expect([back.includes('data-action="whom"'), away(back)]).toEqual([false, undefined]);
  });
  it('does what the engine offered when a target is chosen, each lit on its card while it is asked', () => {
    expect([...FightMoves.aiming(app, taken(attack))!.targets.values()]).toEqual(attack.children!);
    chosen.length = 0;
    (FightMoves.Whom({ app, target: attack.children![1]! }).props as { onClick: () => void }).onClick();
    expect(chosen).toEqual([attack.children![1]!]);
  });
  // A move of the fighter's own among the hand's first rows, with more than one to choose from: pressed, the painted
  // page had done nothing, its row drawn as a scene's act, which unfolds where a fight has nothing to unfold.
  it('is asked of a move named among the hand\'s first rows as of the blow', () => {
    const first = drawn(), html = first.slice(first.lastIndexOf('<button', first.indexOf('data-choice="bolt"')));
    expect(/^<button[^>]*data-action="([^"]*)"/.exec(html)?.[1]).toBe('move');
    expect(rows(drawn(taken(bolt)))).toEqual(bolt.children!.map(c => c.id));
  });
  it('comes back to the kind it was aimed from, at its page, once put aside', () => {
    // Aimed from Spells: the kind is kept open beneath the aim (nothing closes it), the aim asked in its place.
    const spells: HandPath = [...HandWalk.first, { node: 'spells', page: 0 }], aimed = taken(bolt, spells), asked = drawn(aimed);
    expect([asked.startsWith('<div class="hand aiming">'), asked.includes('aria-label="Spells"')]).toEqual([true, false]);
    // Put aside: Spells again, not the hand's first rows.
    const back = drawn(HandWalk.back(aimed));
    expect(back).toContain('aria-label="Spells"');
    expect(back).toContain('data-choice="bolt"');
    expect(back).not.toContain('aria-label="What you can do"');
    // Each page of the kind the engine's (FightHand, rule 9): six spells, three and More…, then the rest.
    expect([rows(back), rows(drawn(taken({ id: FightHand.more, label: 'More spells…', tone: 'ability' }, spells)))])
      .toEqual([['bolt', 'light', 'mend', FightHand.more], ['guidance', 'shield', 'sleep']]);
    // A move done at once, or at the one target there is, puts the kind away as it is done.
    expect(taken(app.menu.sections[1]!.choices[1]!, spells)).toEqual(HandWalk.first);
  });
});
