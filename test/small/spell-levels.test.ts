import { describe, expect, it } from 'bun:test';
import type { Effect } from 'kyr-lang';
import { ContentCycles } from '../../scripts/census/cycles';
import { Canon } from '../../src/canon/canon';
import { SpellFidelity } from '../../src/cli/srd-spell-fidelity';
import { Amounts } from '../../src/rules/amounts';

// Judge the surviving original spells separately from their source-backed classmates.
const spells = Object.values(ContentCycles.file().cycles).filter(c => c.kind === 'spell' && c.axis === 'level')
  .flatMap(c => ContentCycles.members(c).map(([, ids]) => ids[0]!))
  .filter(id => !SpellFidelity.map[id] && !Canon.abilities[id]!.source?.orsino);
const srd = SpellFidelity.spells;
// Local comparisons, not a rule in the SRD. Compare the mean per target before a save at the first
// caster level with the slot. Fireball at seventh level also serves for fourth-level spells. At ninth,
// compare an area with Fire Storm and a single foe with Disintegrate.
const exemplars = ['ray-of-frost', 'magic-missile', 'scorching-ray', 'fireball', 'fireball',
  'flame-strike', 'chain-lightning', 'delayed-blast-fireball', 'fire-storm', 'fire-storm'];
const harm = (e: Effect, caster: number): number => {
  if (e.kind === 'cycle' || e.kind === 'random') { return Math.max(...e.effects.map(x => harm(x, caster))); }
  if (e.kind !== 'damage' && e.kind !== 'drain') { return 0; }
  return e.target === 'self' || e.targetTrait ? 0 : Amounts.mean(e.amount, { level: caster, castingLevel: caster });
};
const leaves = (effects: Effect[]): Effect[] => effects.flatMap(e =>
  e.kind === 'random' || e.kind === 'cycle' ? leaves(e.effects) : [e]);

describe('Kyr spells beside their SRD peers', () => {
  it('uses distinct names for the spells of the cycles', () => {
    const known = new Set(Object.values(srd).map(s => s.name.toLowerCase()));
    for (const [id, a] of Object.entries(Canon.abilities)) {
      if (!spells.includes(id)) { known.add(a.name.toLowerCase()); }
    }
    const lessons = Object.values(Canon.traits).flatMap(t =>
      [...t.spellAccess?.lessons ?? [], ...t.spellAccess?.electives ?? []]);
    const exceptions = ['borrowed_pulse', 'knotted_shadow', 'spellcatchers_knot', 'the_widows_bell', 'the_funeral_levy'];
    expect(spells).toHaveLength(55);
    for (const id of spells) {
      const subject = Canon.abilities[id]!.spell!.subschool!;
      expect(lessons.includes(id) || exceptions.includes(id) || ['light', 'sound', 'dream'].includes(subject), id).toBe(true);
    }
    for (const id of spells) {
      const name = Canon.abilities[id]!.name.toLowerCase();
      expect(known.has(name), id).toBe(false);
      known.add(name);
    }
  });
  it('keeps direct harm within reach of a spell already available at the same slot', () => {
    for (const id of spells) {
      const a = Canon.abilities[id]!, level = a.spell!.level, caster = Math.max(1, 2 * level - 1);
      const effects = a.effects!, direct = effects.reduce((n, e) => n + harm(e, caster), 0);
      if (!direct) { continue; }
      const single = effects.some(e => e.kind === 'damage' && e.target === 'enemy');
      const peer = srd[level === 9 && single ? 'disintegrate' : exemplars[level]!]!;
      expect(Math.min(SpellFidelity.listed(peer, 'arcane') ?? 10, peer.levels.Clr ?? 10), id).toBeLessThanOrEqual(level);
      expect(direct, id).toBeLessThanOrEqual(Number(SpellFidelity.srdMean(peer.damage!, caster)));
    }
  });
  it('gives foes a defence and keeps summoned allies within the first caster’s level', () => {
    for (const id of spells) {
      const a = Canon.abilities[id]!, level = a.spell!.level;
      for (const e of leaves(a.effects!)) {
        if (e.kind === 'summon') { expect(e.level, id).toBeLessThanOrEqual(2 * level - 1); }
        if (e.kind !== 'damage' && e.kind !== 'drain' || e.target === 'self') { continue; }
        // Glass Chime's extra die against a sound hunter follows its touch.
        if (id === 'glass_chime' && e.targetTrait) { expect(a.effects![0]!.touch).toBe('ranged'); continue; }
        expect(!!(e.touch || e.save || a.resist && e.onResist), id).toBe(true);
      }
    }
  });
});
