import { describe, expect, it } from 'bun:test';
import { DeclaredLines } from 'kyr-lang';
import { Canon } from '../src/canon/canon';
import { CreatureVariants } from '../src/creature-variants';
import { Challenge } from '../src/world/challenge';
import { DeepBelow } from '../src/world/deep/deep-below';
import { DeepDanger } from '../src/world/deep/deep-danger';
import { DeepFloors } from '../src/world/deep/deep-floors';
import { DeepGates } from '../src/world/deep/deep-gates';
import { DeepKnown } from '../src/world/deep/deep-known';
import { DeepLayouts } from '../src/world/deep/deep-layout';
import { DeepPlans } from '../src/world/deep/deep-plan';
import { DeepRooms } from '../src/world/deep/deep-rooms';
import { DeepPurposes, type DeepGroup, type DeepPurpose } from '../src/world/deep/deep-purposes';
import { DeepTold } from '../src/world/deep/deep-told';

// Each makers' level's way down is held by a leader of its own (OR-11176; the owner, 24 December: "these dungeons feel
// like 2 levels and maybe 10 (very boring) combats"). None of 40 barrows had anyone of the king's at his door: whoever
// the order of the rooms dealt there stood there, or nobody. Generator functions; no world assembled.
const makers = DeepPurposes.order.map(art => DeepPurposes.of(art)!);
const drawn = (written: DeepPurpose) => Array.from({ length: 24 }, (_, n) => {
  const key = `gates${n}:w8:deep`, purpose = DeepBelow.extend(written, key), layout = DeepLayouts.make(purpose, 'w8', key);
  return { layout, plan: DeepPlans.of({ purpose, layout, key }, { waves: 2, below: true }) };
});
const blows = (g: DeepGroup): string[] => [...g.species ? Canon.creature(g.species)?.abilities ?? [] : [],
  ...(g.variations ?? []).flatMap(v => CreatureVariants.variations[v]?.abilities ?? [])]
  .filter(id => Canon.abilities[id]?.windup);
describe('the gate of a makers\' level', () => {
  it('has leaders of the level\'s own for it, each of whom gathers a blow in sight, and warns', () => {
    for (const purpose of makers) {
      for (const [depth, spec] of purpose.levels.entries()) {
        const own = purpose.elites!.find(e => e.depth === depth)!.groups;
        const may = spec.holders!.map(label => own.find(g => g.label === label));
        // More than one to draw from on the levels every life comes to.
        expect([spec.gate, may.length >= (depth < 2 ? 2 : 1)]).toEqual([spec.gate, true]);
        for (const [i, g] of may.entries()) {
          expect([spec.holders![i], g && blows(g).length > 0]).toEqual([spec.holders![i], true]);
          expect(['territorial', 'obedient']).toContain(g!.temperament);
        }
      }
    }
  });
  it('is held by one of them in every deep, always as itself and at its post, with no fight more on the level', () => {
    for (const written of makers) {
      const without = drawn({ ...written, levels: written.levels.map(({ holders: _, ...l }) => l) });
      for (const [n, { layout, plan }] of drawn(written).entries()) {
        for (const [depth, spec] of written.levels.entries()) {
          const level = layout.levels[depth]!, gate = DeepGates.gate(layout, level);
          const { dwellers } = plan.content.find(c => c.room.id === gate)!;
          expect(spec.holders).toContain(dwellers!.group.label);
          expect(dwellers!.aspect).toBeUndefined();
          // Nobody stands with it but those written for it (OR-10327).
          if (dwellers!.beside) { expect(dwellers!.group.beside).toContain(dwellers!.beside.group); }
          expect(plan.bands.find(b => b.id === dwellers!.id)!.keeps).toBe(true);
          const held = (p: typeof plan) => p.content.filter(c => c.room.level === depth && c.dwellers);
          expect(held(plan).filter(c => c.dwellers!.group === dwellers!.group)).toHaveLength(1);
          // A level's only band stays, so that one has two.
          expect(held(plan).length).toBeLessThanOrEqual(Math.max(2, held(without[n]!.plan).length));
        }
      }
    }
  });
  // The barrow's champions stood at two and the king beside them at twelve, the walled-up cantor at one, and five rats
  // of the first level lived on the last floors (OR-13731).
  it('is held by a leader a level or so past the last, the keeper within three of it, and nobody far under', () => {
    for (const { layout, plan } of makers.flatMap(drawn)) {
      const leads = layout.levels.map(level => Math.max(...DeepFloors.leaders(plan, level)
        .map(id => plan.bands.find(b => b.id === id)!.rank)));
      for (const [depth, level] of layout.levels.entries()) {
        const holds = plan.content.find(c => c.room.level === depth && c.dwellers?.holds)?.dwellers;
        const at = holds?.level ?? leads[depth]!;
        expect([level.id, at <= 4 + depth && at >= 3 + depth]).toEqual([level.id, true]);
        // The keeper and a warden are past whoever holds the gate, and by no more than three.
        expect([level.id, leads[depth]! - at <= 3]).toEqual([level.id, true]);
        const all = plan.bands.filter(b => b.level === depth);
        expect(all.filter(b => 4 + depth - b.rank > 3).map(b => [level.id, b.name, b.rank])).toEqual([]);
      }
    }
  });
  // And of no more danger for it: what a floor's leaders come to, as levels of a lone warrior.
  it('is worth no more than its depth allows, whoever holds it', () => {
    for (const purpose of makers) {
      for (const [depth, spec] of purpose.levels.entries()) {
        const { groups } = purpose.elites!.find(e => e.depth === depth)!;
        for (const g of groups.filter(e => spec.holders!.includes(e.label!))) {
          const worth = Challenge.of(g.species ?? g.ancestry!, DeepDanger.led(g, depth)) * g.count;
          expect([g.label, worth <= DeepDanger.most(depth)]).toEqual([g.label, true]);
        }
      }
    }
  });
  // Whoever is at the foot of the first way down is met by a company come down as it stands (the restless dead of s0's
  // halls, two of the second level, felled a warrior and her friend come down unhurt).
  it('leaves at the foot of the first way down no more than two', () => {
    let kept = 0;
    for (const { layout, plan } of makers.flatMap(drawn)) {
      const foot = plan.content.find(c => c.room.id === layout.levels[1]!.rooms[0]!.id)!.dwellers;
      if (!foot || foot.holds) { continue; }
      expect([foot.id, foot.group.count <= 2]).toEqual([foot.id, true]);
      kept++;
    }
    expect(kept).toBeGreaterThan(20);
  });
  it('shuts the known way through its level while who holds it is there', () => {
    let ways = 0;
    for (const { layout } of makers.flatMap(drawn)) {
      for (const level of layout.levels) {
        const t = DeepKnown.through(layout, level), gate = DeepGates.gate(layout, level);
        if (!t || !gate) { continue; }
        const way = DeepKnown.lines({ ...layout, levels: [level] }).map(l => DeclaredLines.text(l))
          .find(l => DeepKnown.crosses(/Passage (\S+)/.exec(l)?.[1] ?? ''))!;
        expect([level.id, way.includes(`not stirs(${gate}, party)`)]).toEqual([level.id, true]);
        ways++;
      }
    }
    expect(ways).toBeGreaterThan(100);
  });
  // The Book said the burned men held the way down, and a company walked on past them and down it (25 December).
  it('lets nobody by who holds it while they stand, on any way down from their room, and on no other', () => {
    let round = 0;
    for (const { layout, plan } of makers.flatMap(drawn)) {
      for (const c of plan.content.filter(x => x.dwellers?.holds)) {
        const downs = DeepGates.downs(layout, layout.levels[c.room.level]!);
        const kyr = DeepRooms.lines(c, { site: 'w8', key: 'gates', purpose: plan.purpose }).map(l => DeclaredLines.text(l))
          .join('\n');
        const guarded = [...kyr.matchAll(/Guards (\w+)\./g)].map(m => m[1]!);
        // Beside a winch the climb over it, and beside a climb the holds cut in it, are held with it.
        expect([c.room.id, guarded.filter(g => !/_(chain|holds)$/.test(g))])
          .toEqual([c.room.id, downs.filter(l => l.a === c.room.id).map(l => l.id)]);
        expect(kyr).toMatch(/State \w+_holding blocking ""\./);
        expect(kyr).toMatch(/ not tolerates\(\w+, party\) ".+ will not have you go down\."/);
        expect(kyr).toMatch(/Warns ".+"\.\s+Comes ".+"\./);
        round += downs.some(l => l.a !== c.room.id) ? 1 : 0;
      }
    }
    expect(round).toBeGreaterThan(0);
  });
  it('is held by any of them, from world to world, and never by one kind at two gates of a deep', () => {
    for (const written of makers) {
      const met = drawn(written).map(({ plan }) => plan.content.filter(c => c.dwellers?.holds)
        .map(c => c.dwellers!.group));
      for (const spec of written.levels) {
        const holders = new Set(met.flat().map(g => g.label).filter(l => spec.holders!.includes(l)));
        expect([...holders].sort()).toEqual([...spec.holders!].sort());
      }
      for (const held of met) {
        const kinds = held.map(g => g.species ?? g.ancestry);
        expect(new Set(kinds).size).toBe(kinds.length);
      }
    }
  });
  // Until OR-13788 the Book named the holder and every way down as the company first came to the level: the unmet is
  // no longer given away (DR-628). Who holds it is declared, and the page says so once they are met (Floors).
  it('is declared to be led by whoever holds it, whom the Book does not name on arrival', () => {
    for (const written of makers) {
      for (const { layout, plan } of drawn(written)) {
        const told = DeepTold.lines(plan).map(l => DeclaredLines.text(l)).join('\n');
        for (const [depth, spec] of written.levels.entries()) {
          const level = layout.levels[depth]!;
          const held = plan.content.find(c => c.dwellers?.holds && c.room.level === depth)!.dwellers!;
          expect(DeepFloors.leaders(plan, level)).toContain(held.id);
          expect(told).toContain(`Discovery ${level.id}_known "Floor ${depth + 1}, `);
          for (const said of [spec.gate, held.group.label!]) { expect(told).not.toContain(`The way down: ${said}`); }
        }
      }
    }
    expect(makers.length).toBeGreaterThan(0);
  });
});
