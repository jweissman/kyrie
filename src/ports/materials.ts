import { Installed } from './installed';
import type { Material } from '../rules/catalog-schema';

// The stuff things are made of, as the runtime asks of a setting (platform separation's stage 3, canon-ports.md: the
// fantasy rules' own, materials after the bestiary). The runtime had read the Westernesse canon's materials directly:
// whether an item's stuff is known, and what a weapon of it passes (a guard that silver or cold iron passes). It asks
// here, of the installation in scope (src/ports/installed.ts), and the fantasy rules answer from the canon. Asked of
// with none installed, it says so by name rather than answering with nothing.
export interface MaterialsDomain {
  // A material by its id, or none where the setting knows no such stuff.
  material(id: string): Material | undefined;
}
export class Materials {
  static of(id: string): Material | undefined { return this.installed().material(id); }
  static known(id: string): boolean { return this.of(id) !== undefined; }
  private static installed(): MaterialsDomain { return Installed.need('materials'); }
}
