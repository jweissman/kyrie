import type { MonoDriver } from './mono-driver';

// A page of the character's own menu (SheetMenu) opened by its row, by as many steps back as the row lies above the
// page shown: the page of aims, where the aim opens the sheet, stands under the rows' second page where there are more
// than four of them.
export class SheetPages {
  static async open(d: MonoDriver, id: 'carries' | 'read'): Promise<void> {
    const offered = async () => (await d.inspect()).choices.some(c => c.id === id);
    for (let i = 0; i < 3 && !await offered(); i++) { await d.pick(c => c.id === 'sheet:back', 'back'); }
    await d.pick(c => c.id === id, `the sheet's page ${id}`);
  }
}
