import type { ConditionInstance, ItemInstance } from './creature';
import type { ItemCatalog } from './item-catalog';
import { Materials } from './ports/materials';
import { Breaking } from './rules/breaking';
import { WeaponMagic } from './rules/weapon-magic';

export interface LooseItem { item: ItemInstance; spells: ConditionInstance[] }

// World facts hold the location or keeper. Only state that cannot be recovered from the
// definition needs a record between inventories. Entries are replaced on write for checkpoints.
export class LooseItems {
  private records = new Map<string, LooseItem>();
  constructor(catalog: ItemCatalog, saved: LooseItem[] = []) {
    if (!Array.isArray(saved)) { throw new Error('Invalid loose items'); }
    for (const { item, spells } of saved) {
      const kind = catalog.get(item.definition), limit = kind.charges ?? 0;
      if (typeof item.id !== 'string' || !item.id || item.equipped || this.has(item.id)
        || !Breaking.sound(kind, item) || (item.material && !Materials.known(item.material))
        || (item.charges !== undefined && (!Number.isSafeInteger(item.charges)
          || item.charges < 1 || item.charges > limit))
        || !Array.isArray(spells) || (spells.length && !catalog.get(item.definition).weapon)
        || spells.some(s => !WeaponMagic.on(s, item.id)
          || !Number.isSafeInteger(s.remaining) || s.remaining < 1)) {
        throw new Error('Invalid loose item ' + item.id);
      }
      this.records.set(item.id, structuredClone({ item, spells }));
    }
  }
  copy(catalog: ItemCatalog) {
    const copy = new LooseItems(catalog);
    copy.records = new Map(this.records);
    return copy;
  }
  get snapshot(): LooseItem[] { return structuredClone([...this.records.values()]); }
  get size(): number { return this.records.size; }
  has(id: string): boolean { return this.records.has(id); }
  get ids(): Iterable<string> { return this.records.keys(); }
  get(id: string): LooseItem | undefined {
    const kept = this.records.get(id);
    return kept && structuredClone(kept);
  }
  put(item: ItemInstance, spells: ConditionInstance[]) {
    const bare = { ...item };
    delete bare.equipped;
    if (bare.material || bare.charges !== undefined || bare.hits !== undefined || spells.length) {
      this.records.set(item.id, structuredClone({ item: bare, spells }));
    } else { this.records.delete(item.id); }
  }
  // The ordinary store commit checks all owners. Release the item only for that commit and
  // restore it unchanged on rejection, even when the caller has no campaign checkpoint.
  collect(id: string, commit: () => void) {
    const prior = this.records.get(id);
    if (prior) { this.records.delete(id); }
    try { commit(); } catch (error) {
      if (prior) { this.records.set(id, prior); }
      throw error;
    }
  }
  remake(catalog: ItemCatalog, kinds: ReadonlyMap<string, string>) {
    for (const [id, definition] of kinds) {
      const kept = this.get(id);
      if (!kept) { continue; }
      const { charges, hits, ...item } = kept.item, kind = catalog.get(definition);
      this.put({ ...item, definition, ...Breaking.kept(kind, hits), ...kind.charges && charges !== undefined
        ? { charges: Math.min(charges, kind.charges) } : {} }, kind.weapon ? kept.spells : []);
    }
  }
  advance() {
    for (const { item, spells } of this.records.values()) {
      if (!spells.length) { continue; }
      const left = spells.map(s => {
        if (s.clock === 'until-removed') { return s; }
        const watches = s.clock === 'world-time' ? s.remaining : Math.ceil(s.remaining / 100);
        return { ...s, clock: 'world-time' as const, remaining: watches - 1 };
      });
      this.put(item, left.filter(s => s.remaining > 0));
    }
  }
}
