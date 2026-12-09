import type { Module } from 'kyr-lang';

// A choice a rule offers a member (a perk, a feat) by the id the module declares it by: canon__far_seeing where the
// canon is installed beside the region, t__far_seeing in a fragment (OR-8123: perkOpen and featOpen had named the
// catalog's bare id, which no entity has, so that take_perk and take_feat were never grounded and no perk was ever
// chosen in play). And back: the catalog's id of one chosen.
export class DeclaredChoices {
  // Each of the ids asked for, by the id the module declares it by (one it declares none for is no choice). Read only
  // while a member has a choice open, from a level gained until it is taken.
  static of(module: Module, type: string, ids: readonly string[]): string[] {
    if (!ids.length) { return []; }
    const by = new Map(module.entities.filter(e => e.type === type).map(e => [this.bare(e.id), e.id]));
    return ids.flatMap(id => by.get(id) ?? []);
  }
  // The catalog's id of a declared one: what follows its installation's prefix.
  static bare(id: string): string { return id.split('__').at(-1)!; }
}
