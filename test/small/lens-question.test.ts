import { describe, expect, it } from 'bun:test';
import { LensQuestion } from '../../src/frame/lens-question';
import { FightHand } from '../../src/frame/fight-hand';
import { HandWalk, type HandPath } from '../../src/frame/hand-walk';
import { WayOut } from '../../src/frame/way-out';
import type { FourAt } from '../../src/frame/four-words';
import type { LensAct, Lensed } from '../../src/presentation/glance-types';
import type { Choice, Section } from '../../src/presentation/choice-list';

// OR-8098's cheap twin of the page census (doc/design/menu-items.md, "How it is held"): a lens over the place at rest
// and a fight's hand are the engine's questions, every page of each at most four rows, More… counted, and
// every row a player can press on them one of those rows (rules 6 and 9). The lens had been the page's own beyond its
// four (LensFocused: a thing gathered by focus, its More… and "Leave it for now"), the hand the page's own at every
// level (FightMoves: seven rows at most, a kind's four moves with More… and Back beside them).
const act = (subject: string, n: number): LensAct => ({ choice: `${subject}/${n}`, label: `Do ${subject} ${n}`,
  command: `do(${subject},${n})`, subject });
const at = (lensed: Lensed): FourAt => ({ glance: { acts: [], lenses: { things: lensed } } as unknown as FourAt['glance'],
  menu: { choices: [], sections: [], scene: { subjects: [{ id: 'chest', name: 'the chest', choices: [] }] } } as unknown as
    FourAt['menu'] });
describe('a lens\'s question', () => {
  it('is one page of every act where they fit the four', () => {
    const asked = LensQuestion.of(at({ promoted: [], rest: [act('chest', 1), act('chest', 2)], aspects: [] }),
      'things')!;
    expect(Object.keys(asked.levels)).toEqual([LensQuestion.first]);
    expect(asked.levels[LensQuestion.first]!.rows.map(r => r.id)).toEqual(['chest/1', 'chest/2']);
  });
  it('is four at most on every page, a thing gathered by focus and More… among them, each turning to a page of it', () => {
    const rest = [...[1, 2, 3, 4, 5, 6].map(n => act('chest', n)), ...[1, 2, 3, 4, 5].map(n => act(`stone${n}`, 1))];
    const asked = LensQuestion.of(at({ promoted: [], rest, aspects: [] }), 'things')!;
    const levels = Object.values(asked.levels);
    expect(levels.every(l => l.rows.length <= 4)).toBe(true);
    // Every row that turns names a page there is; every other row is an act, done by its command.
    for (const l of levels) {
      for (const r of l.rows) {
        if (l.to[r.id]) { expect(asked.levels[l.to[r.id]!]).toBeDefined(); } else { expect(r.command).toBeTruthy(); }
      }
    }
    // Every act of the lens reached on some page of it.
    const reached = new Set(levels.flatMap(l => l.rows.map(r => r.id)));
    expect(rest.filter(a => !reached.has(a.choice))).toEqual([]);
    // The chest's six acts gathered as one row, focused to its own pages, Leave it or More… counted among them.
    const first = asked.levels[LensQuestion.first]!;
    const chest = first.rows.find(r => r.id === LensQuestion.unitId('things', 'thing:chest'));
    expect(chest?.label).toBe('The chest…');
    expect(first.rows.at(-1)?.id).toBe(LensQuestion.moreId('things'));
    const focused = asked.levels[first.to[chest!.id]!]!;
    expect(focused.focused).toEqual(['thing:chest']);
    expect(focused.rows).toHaveLength(4);
    // Out of it (Leave it for now, or Escape), the page the chest stands on.
    expect(focused.back).toBe(LensQuestion.first);
  });
});
// The census over every page of a lens (OR-9020) found a thing focused beside the place's kept rows (the goblins, the
// adit's coins) drawn five: the kept two, the coins' two acts and Leave it for now. Leave it and More… are counted, and
// kept rows that fill the first page leave it to the turn alone.
describe('a lens focused beside the rows it keeps', () => {
  it('is four at most on every page, Leave it and More… counted', () => {
    const rest = [...[1, 2, 3].map(n => act('coins', n)), ...[1, 2, 3, 4, 5].map(n => act(`stone${n}`, 1))];
    const kept = [act('goblins', 1), act('goblins', 2)];
    const asked = LensQuestion.of(at({ promoted: [], rest, aspects: [], kept } as unknown as Lensed), 'things')!;
    const levels = Object.values(asked.levels);
    expect(levels.some(l => l.focused.length && l.rows.some(r => r.label === LensQuestion.leave))).toBe(true);
    expect(levels.filter(l => l.rows.length > 4).map(l => l.rows.map(r => r.label))).toEqual([]);
    const reached = new Set(levels.flatMap(l => l.rows.map(r => r.id)));
    expect(rest.filter(a => !reached.has(a.choice))).toEqual([]);
  });
  // "Press down the stamp of the…" at the shaft's strong-box gave the page back as it had been, two ways kept and the
  // turn, with no stamp on it (OR-14236): a list opened is shown, and what is kept stands beside it where it fits.
  it('shows what a row opens on the page it turns to, as much as there is room for', () => {
    const stamps = ['hammer', 'pick', 'star']
      .map((s, n) => ({ ...act('box', n), label: `Press down the stamp of the ${s}` }));
    const rest = [...stamps, { ...act('box', 3), label: 'Prise it open' }, { ...act('box', 4), label: 'Prod it' },
      ...[1, 2].map(n => act('ore', n)), act('chain', 1)];
    for (const n of [0, 1, 2, 3]) {
      const kept = [1, 2, 3].slice(0, n).map(k => ({ ...act('way', k), ...k === n ? { exit: `way/${k}` } : {} }));
      const { levels } = LensQuestion.of(at({ promoted: [], rest, aspects: [], kept } as unknown as Lensed), 'things')!;
      const opened = (key: string) => Object.values(levels).flatMap(l => l.rows
        .filter(r => r.id === LensQuestion.unitId('things', key))
        .map(r => levels[l.to[r.id]!]!.rows.map(x => x.label)))[0]!;
      expect(opened('thing:box|Press down the stamp of the')).toEqual([...stamps.map(x => x.label), LensQuestion.leave]);
      expect(opened('thing:box'))
        .toEqual(['Press down the stamp of the…', 'Prise it open', 'Prod it', LensQuestion.leave]);
      // Beside a list of two there is room for one row of what is kept, the way out.
      expect(opened('thing:ore')).toEqual([...n ? [`Do way ${n}`] : [], 'Do ore 1', 'Do ore 2', LensQuestion.leave]);
    }
  });
  // Three kept since a lens keeps the way out too (OR-10270, LensKept), a thing focused beside them with Leave it and
  // More…: the census over s4's mage found five in the pit. The lens keeps the room's worth, the way out the last; the
  // thing focused is shown in their place (OR-14236).
  it('keeps three, the way out last, no more than the four with Leave it and More…', () => {
    const rest = [...[1, 2, 3].map(n => act('coins', n)), ...[1, 2, 3, 4, 5].map(n => act(`stone${n}`, 1))];
    const kept = [act('match', 1), act('wenna', 1), act('out', 1)];
    const asked = LensQuestion.of(at({ promoted: [], rest, aspects: [], kept } as unknown as Lensed), 'things')!;
    const levels = Object.values(asked.levels);
    expect(levels.filter(l => l.rows.length > 4).map(l => l.rows.map(r => r.label))).toEqual([]);
    const focused = levels.find(l => l.focused.length && l.page?.at === 0)!;
    expect(focused.rows.map(r => r.id)).toEqual(['coins/1', 'coins/2', 'coins/3', LensQuestion.leaveId('things')]);
  });
  // And so a lens just turned on: three kept and the turn had been all its first page (OR-9020), a press that showed
  // nothing of what was pressed for. The gold is on it, the lens's own or what is kept; then the way out.
  it('shows a row of its own on its first page, and the aim\'s gold, whatever is kept', () => {
    const gold = <T extends LensAct>(a: T): T => ({ ...a, continues: true });
    const first = (rest: LensAct[], kept: LensAct[]) => LensQuestion.of(at({ promoted: [], rest, aspects: [], kept } as
      unknown as Lensed), 'things')!.levels[LensQuestion.first]!.rows.map(r => r.id.replace('lens:things:', ''));
    const own = [1, 2, 3, 4, 5].map(n => act(`stone${n}`, 1)), [dark, aim] = ['dark', 'aim'].map(k => act(k, 1));
    const out = { ...act('out', 1), exit: 'out/1' };
    expect(first(own, [dark!, aim!, out])).toEqual(['dark/1', 'out/1', 'stone1/1', 'more']);
    expect(first(own, [dark!, gold(aim!), out])).toEqual(['aim/1', 'out/1', 'stone1/1', 'more']);
    expect(first([...own.slice(0, 4), gold(own[4]!)], [dark!, aim!, out])).toEqual(['dark/1', 'out/1', 'stone5/1', 'more']);
    // The way out where the four led with it, and whatever there was no place for first on the page after. On no page
    // of the mill's cellar had a way out of it stood (the careful reader's third run).
    expect(first(own, [out, dark!, aim!])).toEqual(['out/1', 'dark/1', 'stone1/1', 'more']);
    const { levels } = LensQuestion.of(at({ promoted: [], rest: own, aspects: [], kept: [out, dark, aim] } as unknown as
      Lensed), 'things')!;
    expect(levels[LensQuestion.key([], 1)]!.rows.map(r => r.id)).toEqual(['aim/1', 'stone2/1', 'stone3/1', 'lens:things:more']);
    expect(first(own.slice(0, 1), [dark!, aim!, out])).toEqual(['dark/1', 'aim/1', 'out/1', 'stone1/1']);
  });
});
const move = (id: string, label = id): Choice => ({ id, label, tone: 'ability', command: id });
const section = (id: string, choices: Choice[]): Section => ({ id, title: id, tone: 'ability', glyph: '', choices });
describe('a fight\'s hand', () => {
  it('is four at most on every level, More… the fourth where a page follows, the way back no row of it (OR-13469)', () => {
    const sections = [section('strike', [move('strike'), move('shoot')]), section('away', [move('flee')]),
      section('abilities', [1, 2, 3, 4, 5].map(n => move(`a${n}`))), section('spells', [move('bolt')]),
      section('other', [move('defend'), move('wait')]), section('pace', [move('fight:auto')])];
    const hand = FightHand.of(sections), pages = Object.values(hand.levels).flat();
    expect(pages.every(p => p.rows.length <= 4)).toBe(true);
    const top = hand.levels[FightHand.top]![0]!;
    expect(top.rows.map(r => r.id)).toEqual(['strike', 'a1', 'a2', FightHand.more]);
    // More… holds the rest, and every kind opens on a level of its own.
    expect(hand.levels[FightHand.rest]!.map(p => p.rows.map(r => r.id))).toEqual([[FightHand.kindId('abilities'),
      FightHand.kindId('spells'), 'flee', FightHand.more], [FightHand.kindId('other'), 'fight:auto']]);
    expect(hand.levels.other![0]!.rows.map(r => r.id)).toEqual(['shoot', 'defend', 'wait']);
    // Five abilities: three and More…, then the last two.
    expect(hand.levels.abilities!.map(p => p.rows.map(r => r.label)))
      .toEqual([['a1', 'a2', 'a3', 'More abilities…'], ['a4', 'a5']]);
    // Every page turned to is left by its own way out, and the hand's first rows have none (WayOut.hand).
    const outs = (node: string) => hand.levels[node]!.map(p => WayOut.hand(p)?.label);
    expect([outs(FightHand.top), outs(FightHand.rest), outs('abilities')])
      .toEqual([[undefined], ['Back', 'Back'], ['Back', 'Back']]);
    // Gone back from a page at a time, each to the page before it as it stood.
    const kind = (id: string) => ({ id: FightHand.kindId(id), label: id, tone: 'ability' as const });
    const more = { ...kind(''), id: FightHand.more };
    const path = [more, more, kind('other')].reduce<HandPath>((at, row) => HandWalk.turned(hand, at, row)!, HandWalk.first);
    const back = [0, 1, 2, 3].map(n => HandWalk.at(hand, path.slice(0, path.length - n)).page);
    const rest = hand.levels[FightHand.rest]!;
    expect(back).toEqual([hand.levels.other![0]!, rest[1]!, rest[0]!, top]);
    // Every move of the hand reached on some level.
    const reached = new Set(pages.flatMap(p => p.rows.map(r => r.id)));
    expect(sections.flatMap(s => s.choices).filter(c => !reached.has(c.id))).toEqual([]);
  });
  it('is the blow, the kinds and the pace as they are where they fit', () => {
    const hand = FightHand.of([section('strike', [move('strike')]), section('abilities', [move('a1')]),
      section('pace', [move('fight:auto')])]);
    expect(hand.levels[FightHand.top]![0]!.rows.map(r => r.id)).toEqual(['strike', 'a1', 'fight:auto']);
  });
  // Whom a move is aimed at is a page of the hand too, four at a time; the page it was chosen on is what Not now goes
  // back to.
  it('asks whom as it asks the rest, and one alone is not asked', () => {
    const at = (n: number): Choice => ({ id: 'strike', label: 'Strike', tone: 'ability',
      children: Array.from({ length: n }, (_, i) => move(`strike/${i}`)) });
    const pages = (n: number) => FightHand.aimed(at(n)).map(p => [p.rows.length, p.back!.label]);
    expect([pages(4), pages(6)]).toEqual([[[4, 'Not now']], [[4, 'Not now'], [3, 'Back']]]);
    const hand = FightHand.of([section('strike', [at(2)])]), aimed = HandWalk.turned(hand, HandWalk.first, at(2))!;
    expect(HandWalk.at(hand, aimed).aim?.id).toBe('strike');
    expect([HandWalk.back(aimed), HandWalk.turned(hand, HandWalk.first, at(1))]).toEqual([HandWalk.first, undefined]);
    expect(HandWalk.act(at(1)).id).toBe('strike/0');
  });
  // The way back is a row where the page has nothing else to press, and there alone (DR-540).
  it('has Back for a row only on a page where nothing can be done', () => {
    const shut = (n: number) => Array.from({ length: n }, (_, i): Choice => ({ id: `s${i}`, label: `s${i}`, tone: 'ability', disabled: 'no slot' }));
    const rows = (spells: Choice[]) => FightHand.of([section('strike', [move('strike')]), section('spells', spells)]).levels.spells!
      .map(p => p.rows.map(r => r.id));
    expect(rows(shut(3))).toEqual([['s0', 's1', 's2', FightHand.back.id]]);
    // Nor another page of it, where nothing could be done either (OR-14284).
    expect(rows(shut(4))).toEqual([['s0', 's1', 's2', FightHand.back.id]]);
    expect(rows([...shut(3), move('light')])).toEqual([['s0', 's1', 's2', 'light']]);
  });
});
