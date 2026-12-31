import reckoning from '../../data/imbar/calendar.json';
import sky from '../../data/imbar/sky.json';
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
import { SettingPort } from '../ports/setting-port';
import { PresentationResources, type EmblemTable, type PaintingFitTable, type ProseLintEntry }
  from '../ports/presentation-resources';

// What Westernesse gives whoever shows it: Imbar's reckoning of days and its sky's signs, and the player its
// presentation: its voices, emblems, how a painting fits, and its Atlas (data/rules/atlas.mercy). None of it reads the
// canon, the generation tables or the world's making, so that a page that only draws what its engine tells it is given
// this and no more (web/page-boot.ts, OR-14085): all the rest had been six megabytes of the page's own script, read
// whole before the title.
export class SettingShown {
  static install(): void {
    SettingPort.install({ reckoning, sky });
    PresentationResources.provide({
      atlas,
      voiceIds: SettingShown.tableIds,
      voice: SettingShown.voice,
      emblems: emblems as unknown as EmblemTable,
      paintingFit: { rules: fit.rules, paintings: seen.paintings } as PaintingFitTable,
      // Its editorial's banned words, a town's quarters, and what open ground takes to cross (a meadow's minutes).
      proseLint: (proseLint as { banned: ProseLintEntry[] }).banned,
      quarters: quarters.quarters,
      structures: [manor, tide, forge, grove, nave, pyramid] as unknown as Structure[],
      openGround: (tracts as { land: Record<string, { minutes: number }> }).land.meadow!.minutes,
    });
  }
  private static voice<T>(this: void, id: string): T | undefined {
    return SettingShown.voices.get(id) as T | undefined;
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
}
