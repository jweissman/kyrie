import { Tiny } from './tiny';
import type { Frame } from '../../src/creation/protocol';
import { MenuTree } from '../../src/frame/menu-tree';

// The same find among the four and after More, as many acts as two pages hold (Gathering). Give the fragment the
// things lens alone so the engine offers page turns, as it does without the folded lenses.
const hall = `
  Place hall "the hall" is room.
  Company party "You" of 1 at hall.
  ${['elm', 'ash', 'pine'].map(n => `
  Thing ${n} "the ${n} chest" at hall {
    State shut "The ${n} lid is shut.". State up "The lid stands open.".
    Change open_${n} "Lift the ${n} lid" from shut to up.
    ${n === 'ash' ? '' : `Change tap_${n} "Knock on the ${n} lid" from shut to shut.`} }`).join('\n')}
  Goal false.`;

export class Chests {
  static begin() { return Tiny.start(hall, { horizon: ['probing'], pages: true }); }
  static frame(t: Tiny) {
    const glance = t.leaf.glance!;
    const lenses = { things: glance.lenses.things } as typeof glance.lenses;
    const frame = { screen: t.screen, leaf: { ...t.leaf, glance: { ...glance, lenses } } } as unknown as Frame;
    return MenuTree.framed(frame, t.session.focus);
  }
  static async press(t: Tiny, id: string) {
    const q = this.frame(t).question.place!;
    const row = [...q.rows, ...q.controls].find(c => (c.drawnAs ?? c.id) === id);
    if (!row?.command) { throw new Error(`No command for ${id} on page ${q.page.at}`); }
    await t.perform(row.command);
    return this.frame(t);
  }
}
