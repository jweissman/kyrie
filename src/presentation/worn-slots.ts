import { Conditions } from '../ports/conditions';
import { ItemCatalog } from '../item-catalog';
import type { Creature } from '../creature';
import { Burden } from '../rules/burden';
import { FictionalTime } from '../time';

// What a member wears and carries (the character page's section C,
// doc/design/character-page-2026-12-11.md (archived: docs-prune-2026-12-28), slice 4):
// the body plan, every slot a thing is worn in (ItemCatalog.bodyPlan), each a cell in the body's order with what is
// worn in it or nothing; and how much they carry against what they can (Burden), as the rules read it.
export interface WornSlot {
  // The catalog's slot, and the cell it is drawn in: a slot that holds two (the rings) is two cells, ring and ring-2.
  slot: string; cell: string;
  // What is worn in it, where anything is: the thing itself, by its id in the pack, its name and its kind.
  item?: { id: string; name: string; kind: string; stowed?: true };
  // The light cell's flame, where one is borne (a torch lit is spent from the pack, a lantern's oil burns in it): what
  // burns, whether it is lit (somewhere unlit) or put out and carried (in daylight, where a flame is not wanted and
  // does not burn down: FieldUse), what is left of it, and all of that said in words (OR-8008: "Torchlit · 30 min
  // left" had stood on the page in daylight, hours after the torch was lit).
  flame?: { kind: string; name: string; lit: boolean; left?: string; said: string };
}
// How much they carry against what they can, and whether it slows the company (belongings.kyr's laden: half pace).
export interface Load { carried: number; most: number; laden: boolean; said: string }

export class WornSlots {
  // The conditions that are a flame borne, by what burns, the brightest first (CarriedFlame's order).
  static readonly flames: Record<string, string> = { lamplit: 'lantern', torchlit: 'torch', candlelit: 'candle' };
  // Every slot of the body plan, each with the thing worn in it: a slot that holds two takes them in the order worn.
  static of(catalog: ItemCatalog, c: Creature): WornSlot[] {
    const worn = (c.state.inventory ?? []).filter(i => i.equipped), taken = new Set<string>();
    const seen = new Map<string, number>(), changed = Conditions.breed(c.state.conditions);
    return ItemCatalog.bodyPlan.map(slot => {
      const n = (seen.get(slot) ?? 0) + 1;
      const i = worn.find(x => !taken.has(x.id) && catalog.find(x.definition)?.slot === slot);
      seen.set(slot, n);
      if (i) { taken.add(i.id); }
      return { slot, cell: n > 1 ? `${slot}-${n}` : slot,
        ...i ? { item: { id: i.id, name: catalog.get(i.definition).name, kind: i.definition,
          ...changed && catalog.get(i.definition).weapon ? { stowed: true as const } : {} } } : {} };
    });
  }
  // The light cell with the flame they bear, where they bear one: lit where the place is unlit, else put out and
  // carried, or out where they are down, each with what is left of it. Asked per page (where the member
  // stands decides it), not of the record.
  // gone: the minutes of this watch gone by, which a flame that burns has burnt of its last (CarriedFlame.left).
  static lit(worn: WornSlot[], c: Creature, unlit: boolean, gone = 0): WornSlot[] {
    const kind = Object.keys(this.flames).find(k => c.state.conditions.some(s => s.id === k));
    const held = kind && c.state.conditions.find(s => s.id === kind);
    if (!kind || !held) { return worn; }
    const name = this.flames[kind]!, spent = unlit ? gone : 0;
    const left = held.clock !== 'world-time' ? undefined
      : FictionalTime.about(held.remaining * FictionalTime.minutesPerTick - spent);
    const up = c.state.hp > 0;
    const said = `${!unlit ? 'ready for the dark' : up ? 'lit' : 'fallen and out'}${left ? `, with ${left} left` : ''}`;
    const flame = { kind, name: name.replace(/^./, x => x.toUpperCase()), lit: unlit && up,
      ...left ? { left } : {}, said };
    return worn.map(w => w.slot === 'light' ? { ...w, flame } : w);
  }
  // What they carry against what they can: "Carrying 9 of 34, unburdened".
  static load(catalog: ItemCatalog, c: Creature): Load {
    const carried = Burden.load(catalog, c), most = Burden.capacity(catalog, c), laden = carried > most;
    return { carried, most, laden, said: `Carrying ${carried} of ${most}, ${laden
      ? 'laden: the company goes at half its pace' : 'unburdened'}` };
  }
}
