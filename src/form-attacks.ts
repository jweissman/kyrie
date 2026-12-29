import { ItemCatalog } from './item-catalog';
import { Bestiary } from './ports/bestiary';
import { Conditions } from './ports/conditions';
import type { Fighter } from './model';

// Only the fight projection puts the weapon away. The pack still owns the blade and any enchantment
// continues to run against its instance. A fresh projection can recover both from the creature alone.
export class FormAttacks {
  static refresh(f: Fighter, catalog?: ItemCatalog) {
    const breed = Conditions.breed(f.statuses);
    const form = breed && Bestiary.variations[breed];
    if (!form || !form.attacks?.length) {
      if (f.stowed) { f.equipment = f.stowed; delete f.stowed; }
      return;
    }
    // The first kind of blow is primary, including repeats. Keep the subject's own training.
    // Borrow the consequences of a hit, including a wound's delayed dose. Keep the subject's attack bonus.
    const book = catalog ?? ItemCatalog.canon, primary = form.attacks[0];
    const routine = form.attacks.map(id => ({
      ...book.body(id, form), ...id !== primary ? { secondary: true as const } : {},
    }));
    f.stowed ??= f.equipment;
    f.equipment = { ...f.stowed, weapon: routine[0]!, routine, bodied: undefined };
  }
}
