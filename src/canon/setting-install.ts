import reckoning from '../../data/imbar/calendar.json';
import sky from '../../data/imbar/sky.json';
import telegraphs from '../../data/catalog/telegraphs.json';
import emblems from '../../data/paintings/emblems.json';
import fit from '../../data/paintings/fit.json';
import seen from '../../data/paintings/seen.json';
import voiceJoin from '../../data/voice/join.json';
import voicePart from '../../data/voice/part.json';
import voiceGreet from '../../data/voice/greet.json';
import voicePet from '../../data/voice/pet.json';
import voiceTurn from '../../data/voice/turn.json';
import voiceCombat from '../../data/voice/combat.json';
import voiceJourney from '../../data/voice/journey.json';
import voiceAddress from '../../data/voice/address.json';
import voiceFarewell from '../../data/voice/farewell.json';
import voiceFeat from '../../data/voice/feat.json';
import voiceDay from '../../data/voice/day.json';
import voiceAnswer from '../../data/voice/answer.json';
import voiceFightHelp from '../../data/voice/fight-help.json';
import voiceInstruments from '../../data/voice/instruments.json';
import voiceOutmatched from '../../data/voice/outmatched.json';
import voiceConditions from '../../data/voice/conditions.json';
import atlas from '../../data/rules/atlas.mercy' with { type: 'text' };
import proseLint from '../../data/editorial/prose-lint.json';
import quarters from '../../data/generation/town/quarters.json';
import forge from '../../data/structures/forge.json';
import grove from '../../data/structures/grove.json';
import manor from '../../data/structures/manor.json';
import nave from '../../data/structures/nave.json';
import pyramid from '../../data/structures/pyramid.json';
import tide from '../../data/structures/tide.json';
import type { Structure } from 'kyr-cartographer';
import tracts from '../../data/generation/scenes/tracts.json';
import { SettingPort, type SettingTelegraphs } from '../ports/setting-port';
import { PresentationResources, type EmblemTable, type PaintingFitTable, type ProseLintEntry }
  from '../ports/presentation-resources';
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
    SettingPort.install({ reckoning, sky,
      telegraphs: { ...telegraphs as unknown as SettingTelegraphs, type: SettingInstall.type } });
    PresentationResources.provide({
      atlas,
      voiceIds: SettingInstall.tableIds,
      voice: SettingInstall.voice,
      emblems: emblems as unknown as EmblemTable,
      paintingFit: { rules: fit.rules, paintings: seen.paintings } as PaintingFitTable,
      // Its editorial's banned words, a town's quarters, and what open ground takes to cross (a meadow's minutes).
      proseLint: (proseLint as { banned: ProseLintEntry[] }).banned,
      quarters: quarters.quarters,
      structures: [manor, tide, forge, grove, nave, pyramid] as unknown as Structure[],
      openGround: (tracts as { land: Record<string, { minutes: number }> }).land.meadow!.minutes,
    });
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
  private static voice<T>(this: void, id: string): T | undefined {
    return SettingInstall.voices.get(id) as T | undefined;
  }
  private static readonly tableIds = ['join', 'part', 'greet', 'pet', 'turn', 'combat', 'journey', 'address',
    'farewell', 'feat', 'day', 'answer'] as const;
  private static readonly voices = new Map<string, unknown>([
    ['join', voiceJoin], ['part', voicePart], ['greet', voiceGreet], ['pet', voicePet], ['turn', voiceTurn],
    ['combat', voiceCombat], ['journey', voiceJourney], ['address', voiceAddress],
    ['farewell', voiceFarewell], ['feat', voiceFeat], ['day', voiceDay], ['answer', voiceAnswer],
    ['fight-help', voiceFightHelp], ['instruments', voiceInstruments], ['outmatched', voiceOutmatched],
    ['conditions', voiceConditions],
  ]);
  // What kind of creature a body is; a person is none.
  private static type(this: void, raceId: string): string | undefined {
    return Canon.isSpecies(raceId) ? Canon.creature(raceId).type : undefined;
  }
}

