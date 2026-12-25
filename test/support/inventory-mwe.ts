import { Tiny } from './tiny';
import type { MemberRow } from '../../src/presentation/screen-types';

// The inventory alone, a minimal working example (OR-8572; the owner, 14 December: "the character page but perhaps
// with a special focus on the inventory system, which it would be nice to be able to test extensively in isolation …
// I really would like us to nail the inventory!"): a company of two on a yard with only the kernel and the rules of
// belongings, its every move the engine's own (the pack's acts, as the page offers them), and what each leaves read
// back as the character page reads it (the body plan, the pack). Cheap: a move and its reading in milliseconds.
export type Move = { command: string; label: string };
export class InventoryMwe {
  static readonly yard = 'Place yard "the yard" is room at 0, 0 outdoors. Company party "You" of 2 at yard.';
  // A warrior with two rings, a light and rope; a mage with an amulet, a cloak and her book.
  static readonly company = [
    { name: 'Averil', raceId: 'human', classId: 'warrior', weapon: 'longsword', armor: 'leather',
      gear: ['ring_of_minor_protection', 'ring_of_minor_strength', 'torch', 'rope'] },
    { name: 'Iseut', raceId: 'human', classId: 'mage', gear: ['amulet_of_health', 'cloak_of_protection'] }];
  private constructor(readonly t: Awaited<ReturnType<typeof Tiny.start>>) {}
  static async start(company: object[] = this.company): Promise<InventoryMwe> {
    return new InventoryMwe(await Tiny.start(this.yard.replace('of 2', `of ${company.length}`), { horizon: ['belongings'], party: company }));
  }
  member(name: string): MemberRow {
    const m = this.t.screen.party.find(p => p.name === name);
    if (!m) { throw new Error(`No ${name} in the company`); }
    return m;
  }
  // The body plan as the page draws it: each cell, and the name of what is worn there.
  worn(name: string): Record<string, string | undefined> {
    return Object.fromEntries((this.member(name).sheet?.worn ?? []).map(w => [w.cell, w.item?.name]));
  }
  // What they carry and do not wear, by name.
  carried(name: string): string[] {
    const id = this.member(name).id;
    return this.t.screen.items.filter(i => i.owner === id && i.stow !== 'worn').map(i => i.name);
  }
  // The moves the page offers on a thing pressed (its row's acts), by whose it is and its name.
  moves(name: string, thing: RegExp): Move[] {
    const id = this.member(name).id;
    return this.t.screen.items.filter(i => i.owner === id && thing.test(i.name))
      .flatMap(i => i.acts.flatMap(a => a.command ? [{ command: a.command, label: a.label }] : []));
  }
  // What the last move came to, as the page tells it.
  told(): string[] { return this.t.leaf.exchange?.lines.map(l => l.text) ?? []; }
  // A move made as the page makes it, and the company read again.
  async make(move: Move | undefined): Promise<void> {
    if (!move) { throw new Error('No such move offered'); }
    await this.t.perform(move.command);
  }
}
