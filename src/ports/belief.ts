import { Installed } from './installed';
import type { Domain } from '../rules/catalog-schema';

// What the gods are of, as the runtime asks of a setting (platform separation's stage 3, canon-ports.md: the fantasy
// rules' own, belief after the bestiary and the materials). A shrine's blessing is its faith's domain's: its name,
// whether it is good, and the favour it gives. The runtime had read the Westernesse canon's domains directly; it asks
// here, of the installation in scope (src/ports/installed.ts), and the fantasy rules answer from the canon. Asked of
// with none installed, it says so by name rather than answering with nothing.
export interface BeliefDomain {
  // A faith's domain by its id (light, life, order), or none where the setting knows no such domain.
  domain(id: string): Domain | undefined;
}
export class Belief {
  static domain(id: string): Domain | undefined { return this.installed().domain(id); }
  private static installed(): BeliefDomain { return Installed.need('belief'); }
}
