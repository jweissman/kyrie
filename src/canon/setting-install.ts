import telegraphs from '../../data/catalog/telegraphs.json';
import { SettingPort, type SettingTelegraphs } from '../ports/setting-port';
import { SettingShown } from './setting-shown';
import { Canon } from './canon';
import { CanonOntology } from './canon-ontology';
import { EffectsRead } from './effects-read';
import { FantasyFunctions } from './fantasy-functions';
import { Expressions } from '../rules/expressions';
import { Persona } from '../ports/persona';
import { Installed } from '../ports/installed';
import { GenerationSetting } from './generation-setting';
import formulas from '../../data/generation/formulas.generated.json';
import { KeptFormulas, type Formulas } from '../rules/kept-formulas';
import { FantasyCreatures } from './fantasy-creatures';

// Westernesse gives the runtime its parts (MT-16, S6; see SettingPort): Imbar's reckoning of days and its sky's
// signs, and how its creatures and arms look as they come at the company (data/catalog/telegraphs.json); and the
// player its presentation: its voices, emblems, how a painting fits, and its Atlas (data/rules/atlas.mercy). Given by
// the composition root's boot (Kyrie.boot, OR-8326), never as the module loads.
export class SettingInstall {
  static install(): void {
    SettingShown.install();
    SettingPort.install({ reckoning: SettingPort.reckoning, sky: SettingPort.sky,
      telegraphs: { ...telegraphs as unknown as SettingTelegraphs, type: SettingInstall.type } });
    // And the rules what they ask of the setting (OR-7212), and the canon how it reads an effect.
    CanonOntology.give();
    Canon.reader = EffectsRead;
    // And the expressions the fantasy rules' functions: an ability's modifier, and the names of a story's people.
    Expressions.extend(FantasyFunctions.functions);
    // And the generation setting (src/ports/generation.ts), given here, never by the canon as it loads: the scripts
    // that write its generated tables read the canon first (scripts/bootstrap-artifacts.sh). And the persona's scale,
    // read from its tables and its persona template; and its formulas, read ahead (OR-7850).
    KeptFormulas.give(formulas as Formulas);
    Installed.provide('generation', { tables: SettingInstall.generationTables,
      templates: SettingInstall.generationTemplates });
    Persona.give(GenerationSetting.tables, GenerationSetting.templates.persona as Record<string, unknown>);
    // And how the content makes a creature of the fantasy rules (src/ports/creatures.ts: the lead's decision of 15
    // December, OR-8590), given here for the same reason.
    Installed.provide('creatures', FantasyCreatures.domain);
  }
  private static generationTables(this: void): Record<string, unknown> { return GenerationSetting.tables; }
  private static generationTemplates(this: void): Record<string, unknown> { return GenerationSetting.templates; }
  // What kind of creature a body is; a person is none.
  private static type(this: void, raceId: string): string | undefined {
    return Canon.isSpecies(raceId) ? Canon.creature(raceId).type : undefined;
  }
}

