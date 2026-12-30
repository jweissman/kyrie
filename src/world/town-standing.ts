import text from '../../data/generation/town/bond.kyrt' with { type: 'text' };
import { ModuleSource } from './kyr-values';
import table from '../../data/generation/town/standing.json';
import { KyrTemplates } from './kyr-template';
import { RegionKey } from './region-key';
import { SettlementWriter } from './settlement-writer';
import { TownNatures, type Nature } from './town-natures';
import type { Founding } from './founding';
import type { Cult } from './region-faith';
import type { Region, Settlement } from './region-writer';

type Voice = Record<string, string>;
interface Said { voices: Record<string, Voice>; asks: Record<string, Voice>; tells: string[]; told: Voice;
  unheard: string; sold: string; trader: Voice }
type Three = Record<(typeof TownStanding.people)[number], Nature>;
// What a town's path is written for: its id and name, its shrine's faith, the keeper's pronoun, and the three as
// drawn; whether it has a traveller at its fire; and who had promised to go with the last keeper, where somebody had
// (the village's smith: village.kyrt's promise).
export interface StandingTown { t: string; town: string; faith: string; pronoun?: string; natures: Three;
  traveller?: boolean; friend?: string }
// A path to companionship with the people of the reference game's first town (OR-2520; the owner, 29 November: "I
// wish I could invest in her temple, or build up a social relationship"), as data/generation/town/bond.kyrt's town
// groups say, proved on its shrine's keeper; Trader 1's lighter bond beside it. Each of the town's three is drawn a
// nature, a role and graded features (TownNatures), keyed by their own id; the keeper's voice and the question they
// ask unasked are read from theirs, the words of each in standing.json.
export class TownStanding {
  static readonly template = KyrTemplates.parse(text);
  static readonly said = table as unknown as Said;
  static readonly people = ['priest', 'merchant', 'innkeeper'] as const;
  // Each of the three as drawn for this world: by the country and their own id.
  static natures(region: Region, s: Settlement): Three {
    const key = RegionKey.of(region);
    return Object.fromEntries(this.people.map(p => [p, TownNatures.of(`${key}:${s.id}_${p}:nature`, p)])) as Three;
  }
  static lines(region: Region, s: Settlement, f: Founding, cult: Cult): string[] {
    const pronoun = SettlementWriter.pronoun(s, 'priest', f)[0]?.[1] as string | undefined;
    return this.write({ t: s.id, town: s.name, faith: `faith_${cult.domain}`, natures: this.natures(region, s),
      ...pronoun ? { pronoun } : {}, traveller: !!s.traveller, friend: `${s.id}_smith` });
  }
  static write(at: StandingTown): string[] {
    const { t, natures } = at, keeper = natures.priest;
    const forms = ({ she: ['she', 'her', 'her'], he: ['he', 'him', 'his'] } as Record<string, string[]>)[at.pronoun ?? '']
      ?? ['they', 'them', 'their'];
    const names: Record<string, string> = { P: `{${t}_priest}`, D: `{${t}_innkeeper}`, M: `{${t}_merchant}`,
      town: at.town, they: forms[0]!, them: forms[1]!, their: forms[2]!,
      They: forms[0]!.charAt(0).toUpperCase() + forms[0]!.slice(1),
      recipient: '{recipient}' };
    const values: Record<string, string> = { t, town: at.town, faith: at.faith,
      dealer: `${t}_innkeeper`, they: forms[0]!, ...this.spoken(this.said.voices[TownNatures.voice(keeper)]!, names),
      ...this.spoken(this.said.asks[keeper.nature]!, names),
      ...this.said.tells.includes(keeper.nature) ? this.spoken(this.said.told, names) : {},
      unheard: this.say(this.said.unheard, names),
      sold: this.say(this.said.sold, names), friend: at.friend ? ` friend bound to ${at.friend}.` : '',
      ...this.spoken(this.said.trader, names) };
    return [...this.people.flatMap(p => TownNatures.lines(`${t}_${p}`, natures[p])),
      ModuleSource.sharing([{ initial: ModuleSource.set('quantity', [`${t}_priest`, 'gold'], 3),
        provenance: { generator: 'town-standing', construct: 'Initially' } }]),
      ...['shrine', 'bell', 'steps', 'asks', 'mother', ...at.traveller ? ['overheard'] : [], 'trader']
        .flatMap(g => KyrTemplates.declaredWhere(this.template, g, values, 'town standing'))];
  }
  // A line of the table as Kyr says it, its names put in.
  private static say(line: string, names: Record<string, string>): string {
    return JSON.stringify(line.replace(/\{(\w+)\}/g, (all, k: string) => names[k] ?? all));
  }
  private static spoken(words: Voice, names: Record<string, string>): Record<string, string> {
    return Object.fromEntries(Object.entries(words).map(([k, v]) => [k, this.say(v, names)]));
  }
}
