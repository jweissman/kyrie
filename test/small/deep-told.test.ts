import { describe, expect, it } from 'bun:test';
import { DeclaredLines } from 'kyr-lang';
import { DeepBelow } from '../../src/world/deep/deep-below';
import { DeepLayouts, type DeepLayout, type DeepRoom, type MeantLevel } from '../../src/world/deep/deep-layout';
import { DeepPurposes } from '../../src/world/deep/deep-purposes';
import { DeepPlans, type DeepPlan } from '../../src/world/deep/deep-plan';
import { DeepTold } from '../../src/world/deep/deep-told';
import { ChoiceList } from '../../src/presentation/choice-list';
import { Tiny } from '../support/tiny';

// Each level of a deep site says what it is (OR-11171, OR-11172; the owner, 24 December: "it doesn't seem to really
// have clear levels or some internal topology that's comprehensible"). Of the ten seeds' 65 levels none had said what
// it was for, and of the 74 places where the ways of the makers' levels part none had told which way goes deeper.
// Generator functions; no world assembled.
const drawn = DeepPurposes.order.flatMap(art => Array.from({ length: 40 }, (_, n) => {
  const key = `told${n}:w8:deep`, purpose = DeepBelow.extend(DeepPurposes.of(art)!, key);
  const layout = DeepLayouts.make(purpose, 'w8', key), plan = DeepPlans.of({ purpose, layout, key }, { waves: 2, below: true });
  return { purpose, layout, plan, lines: DeepTold.lines(plan).map(l => DeclaredLines.text(l)) };
}));
// The rooms a room's ways lead to on its own level, the first of them the way back toward where it was come to from.
const walked = (layout: DeepLayout, rooms: DeepRoom[], from: string): Map<string, string[]> => {
  const ids = new Set(rooms.map(r => r.id)), out = new Map<string, string[]>(), came = new Map([[from, '']]);
  for (const queue = [from]; queue.length;) {
    const here = queue.shift()!, on = [...new Set(layout.links.filter(l => ids.has(l.a) && ids.has(l.b))
      .flatMap(l => l.a === here ? [l.b] : l.b === here && !l.oneWay ? [l.a] : []))].filter(r => r !== came.get(here));
    out.set(here, on);
    for (const r of on.filter(x => !came.has(x))) { came.set(r, here); queue.push(r); }
  }
  return out;
};
describe('what a level of a deep site says of itself', () => {
  it('is written for every level: what it was for, the one thing to be seen there, and what bars the way down', () => {
    for (const { purpose, layout } of drawn) {
      for (const [i, spec] of purpose.levels.entries()) {
        // The thing to be seen is in a room the level always has; and the level's own record holds all three (DR-403).
        const { purpose: use, landmark, gate, rooms } = layout.levels[i]!;
        expect([spec.id, rooms.find(r => r.id === landmark.room)?.role]).toEqual([spec.id, spec.landmark.at]);
        expect([use, landmark.seen, gate]).toEqual([spec.purpose, spec.landmark.seen, spec.gate]);
        expect(spec.purpose.split(' ').length + spec.landmark.seen.split(' ').length).toBeLessThanOrEqual(30);
        expect(spec.gate).toMatch(/^the /);
      }
    }
  });
  it('is told wherever the company comes in to it, and kept in the Book', () => {
    for (const { layout, lines } of drawn) {
      for (const level of layout.levels) {
        const ids = new Set(level.rooms.map(r => r.id));
        const feet = layout.links.filter(l => l.between && ids.has(l.b) && !ids.has(l.a)).map(l => l.b);
        for (const at of level.index ? feet : [level.rooms[0]!.id, ...feet]) {
          expect(lines.some(l => l.includes(`_told_${at} at ${at} as sign`) && l.includes(`teaches ${level.id}_known`))).toBe(true);
        }
        expect(lines.filter(l => l.includes(`Discovery ${level.id}_known "Level ${level.index + 1}, `))).toHaveLength(1);
      }
    }
  });
  it('shows which way goes deeper at every parting of the makers\' levels, and following it comes to the way down', () => {
    let partings = 0;
    for (const { layout, lines } of drawn) {
      const deeper = new Map(lines.flatMap(l => {
        const m = /leadsDeeper\((\w+), (\w+)\)/.exec(l);
        return m ? [[m[1]!, m[2]!] as const] : [];
      }));
      for (const level of layout.levels.filter(l => !l.shape)) {
        const ids = new Set(level.rooms.map(r => r.id)), exit = layout.links.find(l => l.between && ids.has(l.a))!.a;
        const ways = walked(layout, level.rooms, DeepTold.arrivals(layout, level)[0]!);
        for (const [at, on] of ways) {
          if (at === exit || on.length < 2) { continue; }
          partings++;
          expect([at, deeper.has(at)]).toEqual([at, true]);
        }
        // Each mark followed, and from there the one way on or the next mark, never comes back to where it has been.
        const nearer = DeepTold.nearer(layout, level);
        for (const at of deeper.keys()) {
          if (!ids.has(at)) { continue; }
          expect(nearer.get(at)).toBe(deeper.get(at)!);
          const been = new Set<string>();
          for (let here: string | undefined = at; here && here !== exit; here = nearer.get(here)) {
            expect(been.has(here)).toBe(false);
            been.add(here);
          }
        }
      }
    }
    expect(partings).toBeGreaterThan(300);
  });
});
const notes = (t: Tiny) => ChoiceList.explore(t.screen).flatMap(s => s.choices).filter(c => c.tone === 'way')
  .map(c => [c.label, c.note ?? '']);
describe('a level come to for the first time', () => {
  const room = (id: string, level: number, name: string): DeepRoom => ({ id, level, role: id, x: 0, y: 0, name, scene: '',
    lit: true });
  const layout: DeepLayout<MeantLevel> = { site: 'pit', levels: [
    { id: 'top', index: 0, name: 'the workings', flooded: false, purpose: 'They brought the ore out here.',
      landmark: { room: 'shaft', seen: 'A great wheel stands over the shaft.' }, gate: 'the winding wheel',
      rooms: [room('mouth', 0, 'the mouth'), room('crossing', 0, 'the crossing'), room('side', 0, 'the side gallery'),
        room('shaft', 0, 'the shaft head')] },
    { id: 'low', index: 1, name: 'the deep', flooded: false, purpose: 'They dug the ore here.',
      landmark: { room: 'foot', seen: 'The vein is as thick as an arm.' }, gate: 'the crack',
      rooms: [room('foot', 1, 'the shaft foot')] }],
  links: [['mouth', 'crossing'], ['crossing', 'side'], ['crossing', 'shaft']].map(([a, b]) => ({ id: `${a}_${b}`, a: a!, b: b!,
    kind: 'path', name: 'the gallery', minutes: 2 })).concat([{ id: 'down', a: 'shaft', b: 'foot', kind: 'ladder',
    name: 'the ladder', minutes: 2, between: true } as never]) };
  const plan = { layout, content: [], bands: [], purpose: { deeper: 'A star cut in the rock points to {to}.' } } as unknown as
    DeepPlan;
  const kyr = `
    Place hill "the hillside" is room at 0, 0 outdoors.
    Place pit "the Pit" is site at 1, 0.
    Place top "the workings" is level within pit. Place low "the deep" is level within pit.
    ${layout.levels.flatMap(l => l.rooms.map((r, i) => `Place ${r.id} "${r.name}" is room within ${l.id} at ${i}, 0 underground.
    Observe ${r.id}_scene at ${r.id} when true "Bare rock.".`)).join('\n    ')}
    Passage way_in "the way in" is path between hill and mouth.
    ${layout.links.map(l => `Passage ${l.id} "${l.name}" is ${l.kind} between ${l.a} and ${l.b}.`).join('\n    ')}
    ${DeepTold.lines(plan).map(l => DeclaredLines.text(l)).join('\n    ')}
    Company party "You" of 1 at hill.
    Goal false.`;
  it('shows no sign of the way deeper to a company in the dark', async () => {
    const t = await Tiny.start(`${kyr}\n    Initially Assert unlit(crossing).`, { horizon: ['probing', 'belongings'] });
    for (const [way, place] of [['way_in', 'mouth'], ['mouth_crossing', 'crossing']]) { await t.perform(`go(t__${way},t__${place})`); }
    expect(notes(t).map(([, note]) => note)).toEqual(['', '', '']);
    expect(t.leaf.situation.join(' ')).not.toContain('A star cut in the rock');
  });
  it('says what it was for and what is there, once, and marks the way deeper where the ways part', async () => {
    const t = await Tiny.start(kyr, { horizon: ['probing', 'belongings'] });
    const go = async (way: string, place: string) => { await t.perform(`go(t__${way},t__${place})`); return (t.leaf.gone ?? []).join(' '); };
    expect(await go('way_in', 'mouth')).toBe('They brought the ore out here. A great wheel stands over the shaft.');
    expect(await go('mouth_crossing', 'crossing')).toBe('');
    expect(notes(t)).toEqual([['To the mouth', ''], ['To the shaft head', 'the way deeper'], ['To the side gallery', '']]);
    expect(t.leaf.situation.join(' ')).toContain('A star cut in the rock points to the shaft head and the way down.');
    await go('crossing_shaft', 'shaft');
    expect(await go('down', 'foot')).toBe('They dug the ore here. The vein is as thick as an arm.');
    await go('down', 'shaft');
    expect(await go('down', 'foot')).toBe('');
  });
});
