import { Installed } from './installed';

// The setting's generation tables and templates (Kyr's Deem setting: who a creature is drawn as, names, places,
// treasure), as the runtime's content asks of the installation in scope (platform separation's stage 3,
// canon-ports.md). The content had imported them from the generation setting itself; the setting's install gives
// them here at boot (src/canon/setting-install.ts, from src/canon/generation-setting.ts). Asked of with none
// installed, it says so by name.
export interface GenerationDomain {
  tables(): Record<string, unknown>;
  templates(): Record<string, unknown>;
}
export class Generation {
  static get tables(): Record<string, unknown> { return this.installed().tables(); }
  static get templates(): Record<string, unknown> { return this.installed().templates(); }
  private static installed(): GenerationDomain { return Installed.need('generation'); }
}
