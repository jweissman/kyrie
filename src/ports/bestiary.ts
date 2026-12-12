import { Installed } from './installed';
import type { Habitat, Overlay, Species } from '../rules/catalog-schema';

// The bestiary a setting installs, as the runtime asks of it (platform separation's stage 3, canon-ports.md: the
// fantasy rules' own, bodies and creatures first). The runtime had read the creatures, their temperaments and the
// kinds of country they live in from the Westernesse canon directly (its creature, catalogued, temperament,
// habitats, species and variations); it asks here, of the installation in scope (src/ports/installed.ts), and the
// fantasy rules answer from the canon (src/canon/canon.ts). Asked of with none installed, it says so by name rather
// than answering with nothing.
export interface BestiaryDomain {
  // A body's record by its id, an old name for it, or a base and what varies it (golem/glass); unknown, refused.
  creature(id: string, seen?: string[]): Species;
  // The bestiary's own kinds, what generation draws from: never a module's own.
  catalogued(): string[];
  // How a kind meets a company (tame, wary, hostile), or none.
  temperament(id: string): string | undefined;
  // The kinds of country life is met in, by id.
  habitats(): Record<string, Habitat>;
  // The base kinds, by id, and what may vary them (a variation's overlay, by id).
  species(): Record<string, Species>;
  variations(): Record<string, Overlay>;
}
export class Bestiary {
  static creature(id: string, seen?: string[]): Species { return this.installed().creature(id, seen); }
  static get catalogued(): string[] { return this.installed().catalogued(); }
  static temperament(id: string): string | undefined { return this.installed().temperament(id); }
  static get habitats(): Record<string, Habitat> { return this.installed().habitats(); }
  static get species(): Record<string, Species> { return this.installed().species(); }
  static get variations(): Record<string, Overlay> { return this.installed().variations(); }
  private static installed(): BestiaryDomain { return Installed.need('bestiary'); }
}
