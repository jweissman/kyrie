import { describe, expect, it } from 'bun:test';
import { Canon } from '../../src/canon/canon';
import { ItemOverlays } from '../../src/canon/item-overlays';
import { ItemCatalog } from '../../src/item-catalog';
import { RestatedWeaponLint } from '../../src/cli/restated-weapon-lint';
import { KyrLint } from '../../src/cli/kyr-lint';

// A thing is its base with what varies it laid over it, never a kind of its own (the owner, 29 November, night:
// "they're all just 'dagger' with different effects"; OR-2620): data/catalog/item-variations.json.
describe('items as a base and overlays', () => {
  it('composes a thing from its path: named by the words, its blow a size up, its material and price its own', () => {
    const made = Canon.item('dagger/great/ironglass')!;
    expect(made).toMatchObject({ name: 'great ironglass dagger', category: 'weapon', slot: 'weapon',
      weapon: { damage: '1d6', type: 'piercing', kind: 'blade' }, modifiers: { bonusDamage: '1d2' },
      material: 'ironglass', value: 2 * 2 + 148 });
    // Called in the order of the axes, whatever order the path names them in.
    expect(Canon.item('dagger/ironglass/great')!.name).toBe('great ironglass dagger');
    expect(Canon.item('dagger/plus2/fine')).toMatchObject({ name: '+2 fine dagger', modifiers: { toHit: 3 },
      weapon: { damage: '1d4+2', tags: ['magic'] } });
    expect(Canon.item('chainmail/plus1')!.armor!.ac).toBe(Canon.item('chainmail')!.armor!.ac + 1);
  });
  it('steps a weapon\'s damage up the SRD\'s table of damage by size', () => {
    expect(['1d4', '1d6', '1d8', '1d10', '1d12', '2d4', '2d6', '1d8+2'].map(d => ItemOverlays.stepped(d, 1)))
      .toEqual(['1d6', '1d8', '2d6', '2d8', '3d6', '2d6', '3d6', '2d6+2']);
    expect(ItemOverlays.stepped('1d8', 2)).toBe('3d6');
    expect(Canon.item('club/huge')!.weapon!.damage).toBe('1d8');
  });
  it('refuses what does not fit: an unknown overlay, two of one axis, a weapon\'s on a coat', () => {
    for (const id of ['dagger/gilded', 'dagger/great/huge', 'chainmail/great', 'dagger/silver/cold_iron']) {
      expect(Canon.item(id)).toBeUndefined();
    }
  });
  it('makes the daggers that had been written twice the dagger they are, wherever they are named', () => {
    // The jeweled dagger, a treasure of 300, is a dagger with its gems: worth what it was, with its own plate.
    expect(Canon.item('jeweled_dagger')).toMatchObject({ name: 'jeweled dagger', value: 300,
      weapon: Canon.item('dagger')!.weapon, portrait: 'valuables/jeweled_dagger' });
    // The ironglass dagger: the dagger's blow, 1d2 more, 150, and a rare dealer's to buy.
    expect(Canon.item('ironglass_dagger')).toMatchObject({ value: 150, modifiers: { bonusDamage: '1d2' },
      weapon: Canon.item('dagger')!.weapon });
    expect(Canon.isWonder('ironglass_dagger')).toBe(true);
    expect(Canon.items.jeweled_dagger).toBeUndefined();
    expect(Canon.items.ironglass_dagger).toBeUndefined();
    // The deep's loot names it by its old name, and the catalog every client reads resolves it.
    expect(ItemCatalog.canon.find('jeweled_dagger')!.name).toBe('jeweled dagger');
    expect(ItemCatalog.canon.weapon('dagger/silver').tags).toEqual(['silver']);
  });
  it('makes the masters\' fine wares the fine make laid over their kind: +1 to hit, the SRD\'s masterwork', () => {
    expect(Canon.items.fine_longsword).toMatchObject({ name: 'fine longsword', value: 60, modifiers: { toHit: 1 },
      weapon: Canon.items.longsword!.weapon });
    expect(Canon.items.fine_longsword).toEqual(Canon.item('longsword/fine')!);
  });
  it('refuses a catalog weapon that only restates a base weapon\'s stats, against a baseline that only shrinks', () => {
    expect(RestatedWeaponLint.run(KyrLint.root)).toEqual([]);
    expect(RestatedWeaponLint.findings(['wonders.json ironglass_dagger: dagger'], ['wonders.json wardens_blade: cutlass'])
      .map(f => f.message)).toEqual([
      'wonders.json ironglass_dagger: dagger restates the base weapon\'s stats: name it the base with its overlays'
        + ' laid over it (data/catalog/item-variations.json)',
      'wonders.json wardens_blade: cutlass is in doc/architecture/mission-22/restated-weapons-baseline.json but'
        + ' restates no base any longer: take it out of the baseline']);
  });
});
