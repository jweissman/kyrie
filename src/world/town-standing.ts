import text from '../../data/generation/town/bond.kyrt' with { type: 'text' };
import table from '../../data/generation/town/standing.json';
import { KyrTemplates } from './kyr-template';
import { RegionKey } from './region-key';
import { SettlementWriter } from './settlement-writer';
import { TownNatures, type Nature } from './town-natures';
import { PersonWords } from '../ports/person-words';
import type { Founding } from './founding';
import type { Cult } from './region-faith';
import type { Region, Settlement } from './region-writer';

type Voice = Record<string, string>;
interface Said { voices: Record<string, Voice>; asks: Record<string, Voice>; unheard: string; sold: string;
  dealt: string; trader: Voice; dealer: Record<string, Voice> }
type Three = Record<(typeof TownStanding.people)[number], Nature>;
// What a town's path is written for: its id and name, what its shrine keeps and its faith, the keeper's pronoun and
// Trader 2's, and the three as drawn.
export interface StandingTown { t: string; town: string; called: string; faith: string; pronoun?: string;
  dealerPronoun?: string; natures: Three }
// A path to companionship with the people of the reference game's first town (OR-2520; the owner, 29 November: "I
// wish I could invest in her temple, or build up a social relationship"), as data/generation/town/bond.kyrt's town
// groups say, proved on its shrine's keeper; Trader 1's lighter bond beside it. Each of the town's three is drawn a
// nature, a role and graded features (TownNatures), keyed by their own id; the keeper's voice and the question they
// ask unasked are read from theirs, the words of each in standing.json. Trader 2's own path beside it (OR-2521), in
// Trader 2's voice by their own grades.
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
    const pronoun = this.pronoun(s, 'priest', f), dealerPronoun = this.pronoun(s, 'innkeeper', f);
    return this.write({ t: s.id, town: s.name, called: `the ${cult.called} of ${cult.name}`,
      faith: `faith_${cult.domain}`, natures: this.natures(region, s), ...pronoun ? { pronoun } : {},
      ...dealerPronoun ? { dealerPronoun } : {} });
  }
  static write(at: StandingTown): string[] {
    const { t, natures } = at, keeper = natures.priest;
    const forms = this.forms(at.pronoun), dealer = this.forms(at.dealerPronoun)[0]!;
    const names: Record<string, string> = { P: `{${t}_priest}`, D: `{${t}_innkeeper}`, M: `{${t}_merchant}`,
      town: at.town, called: at.called, aword: this.article(PersonWords.said(keeper.grades)), they: forms[0]!,
      them: forms[1]!, their: forms[2]!, They: forms[0]!.charAt(0).toUpperCase() + forms[0]!.slice(1),
      recipient: '{recipient}' };
    const values: Record<string, string> = { t, town: at.town, called: at.called, faith: at.faith,
      dealer: `${t}_innkeeper`, they: forms[0]!, dthey: dealer,
      ...this.spoken(this.said.voices[TownNatures.voice(keeper)]!, names),
      ...this.spoken(this.said.asks[keeper.nature]!, names), unheard: this.say(this.said.unheard, names),
      sold: this.say(this.said.sold, names), dealt: this.say(this.said.dealt, names),
      ...this.spoken(this.said.trader, names),
      ...this.spoken(this.said.dealer[TownNatures.voice(natures.innkeeper)]!, names) };
    return [...this.people.flatMap(p => TownNatures.lines(`${t}_${p}`, natures[p])),
      `  Initially Set quantity(${t}_priest, gold) to 3.`,
      ...['shrine', 'bell', 'steps', 'asks', 'trader', 'dealer'].flatMap(g => KyrTemplates.group(this.template, g, values,
        'town standing'))];
  }
  // The pronoun one of the three is said by, where the town says one.
  private static pronoun(s: Settlement, who: 'priest' | 'innkeeper', f: Founding): string | undefined {
    return / Pronouns (\w+)\./.exec(SettlementWriter.pronoun(s, who, f))?.[1];
  }
  // A pronoun's three forms: as a subject, an object and a possessive; they, where none is said.
  private static forms(pronoun?: string): string[] {
    return ({ she: ['she', 'her', 'her'], he: ['he', 'him', 'his'] } as Record<string, string[]>)[pronoun ?? '']
      ?? ['they', 'them', 'their'];
  }
  // A line of the table as Kyr says it, its names put in.
  private static say(line: string, names: Record<string, string>): string {
    return JSON.stringify(line.replace(/\{(\w+)\}/g, (all, k: string) => names[k] ?? all));
  }
  private static spoken(words: Voice, names: Record<string, string>): Record<string, string> {
    return Object.fromEntries(Object.entries(words).map(([k, v]) => [k, this.say(v, names)]));
  }
  private static article(word: string): string { return `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`; }
}
