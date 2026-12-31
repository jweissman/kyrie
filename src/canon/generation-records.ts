import featTables from '../../data/generation/tables/feats.generated.json';
import featTemplates from '../../data/generation/templates/feats.json';
import spellTables from '../../data/generation/tables/spells.generated.json';
import spellTemplates from '../../data/generation/templates/spells.json';
import { Installed } from '../ports/installed';
import { GenerationSetting } from './generation-setting';

// Every feat and spell of the SRD and of the setting, by family, school and grade, as an author draws one by Deem
// (bin/kyrie deem; scripts/generation-spells.ts, scripts/generation-feats.ts). Nothing a world is made of draws from
// them, and they are given to whoever asks for them by this alone: in the generation setting itself they had been a
// megabyte and a half of the script every player's engine is read from (OR-14085).
export class GenerationRecords {
  static readonly tables = GenerationSetting.merge<Record<string, unknown>>(GenerationSetting.tables, featTables,
    spellTables);
  static readonly templates = GenerationSetting.merge<Record<string, unknown>>(GenerationSetting.templates,
    featTemplates, spellTemplates);
  private static drawnFrom(this: void): Record<string, unknown> { return GenerationRecords.tables; }
  private static drawnBy(this: void): Record<string, unknown> { return GenerationRecords.templates; }
  // Something drawn with them in scope.
  static within<T>(run: () => T): T {
    const domain = Installed.current();
    return Installed.within({ ...domain, id: `${domain.id}, with its records`,
      generation: { tables: this.drawnFrom, templates: this.drawnBy } }, run);
  }
}
