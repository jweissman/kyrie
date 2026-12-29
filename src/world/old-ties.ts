import text from '../../data/career/first-aims.kyrt' with { type: 'text' };
import table from '../../data/career/old-ties.json';
import { Overlays } from '../overlays';
import { KyrTemplates } from './kyr-template';
import { PersonWords } from '../ports/person-words';
import { Draw } from './land/draw';
import { SettlementWriter } from './settlement-writer';
import { WrittenModule } from './written-module';
import type { BundleRequest } from '../campaign/module-bundle';
import type { CreatureGenerationContext } from '../content';
import type { Region, Settlement } from './region-writer';

interface Want { want: string; act: string; skill: string; well: string }
// Somebody in the town a life begins in who knew the one who lives it, by what they did before (OR-11387; the owner, 25
// December: "having that difference make a difference in the world"): a background's own old acquaintance, which only a
// company with no origin had been given (WorldAssembler.contacts), and what is wanted of them there. How they knew each
// other is an act of the past, kept as a fact with who, whom and when (OR-13581, DR-585). Its words are the
// background's and data/career/old-ties.json's, its Kyr data/career/first-aims.kyrt's.
export class OldTies {
  static readonly id = 'acquaintance';
  private static readonly template = KyrTemplates.parse(text);
  static readonly wants: Record<string, Want> = table.wants;
  // Who of a town hears what comes by each channel: the traveller at the fire, where it has one, for the road's.
  private static readonly keepers: Record<string, 'innkeeper' | 'merchant' | 'priest' | 'traveller'> = {
    tavern: 'innkeeper', market: 'merchant', temple: 'priest', road: 'traveller' };
  // How many turns of their talk each has first for whoever comes: an innkeeper's two questions of a stranger, the
  // letter the shrine's keeper waits for (tie_wait).
  private static readonly turns: Record<string, number> = { innkeeper: 2, priest: 1 };
  // Somebody else of the town who saw it, and how many days ago it was, two to six years: the life's own (DR-013).
  static drawn(key: string, home: Settlement, who: string, alone?: boolean): { ago: number; saw?: string } {
    const draw = new Draw(`${key}:past`), ago = 730 + draw.int(1825);
    const others = ['innkeeper', 'merchant', 'priest', ...home.traveller ? ['traveller'] : []].filter(r => r !== who);
    return { ago, ...alone ? {} : { saw: draw.pick(others) } };
  }
  static modules(region: Region, home: Settlement | undefined, at: { member?: CreatureGenerationContext; root: string;
    files: Record<string, string>; seed: string }): BundleRequest[] {
    const past = at.member?.backgroundId ? Overlays.catalog[at.member.backgroundId] : undefined;
    const want = past && this.wants[past.kind];
    if (!home || !past?.contact || !want) { return []; }
    const role = this.keepers[past.contact.channel]!, dir = `${at.root}/${this.id}`;
    const who = role === 'traveller' && !home.traveller ? 'innkeeper' : role;
    const { ago, saw } = this.drawn(`${at.seed}:${home.id}:${at.member!.name}`, home, who, past.contact.alone);
    WrittenModule.put(at.files, `${dir}/${this.id}.kyr`, () => this.lines(past.contact!.text, want,
      { turns: this.turns[who] ?? 0, ago, seen: !!saw }), {
      rules: ['world', 'bonds'], globals: ['party'], imports: ['party', 'keeper', 'room', ...saw ? ['saw'] : []],
      roles: { party: { type: 'group' }, keeper: { type: 'group' }, room: { type: 'place' },
        ...saw ? { saw: { type: 'group' } } : {} } });
    return [{ id: this.id, bundle: `${dir}/module.json`, imports: { party: 'region.party',
      keeper: `region.${home.id}_${who}`, room: `region.${SettlementWriter.standing(region, home, who)}`,
      ...saw ? { saw: `region.${home.id}_${saw}` } : {} } }];
  }
  // Its lines, as values where a file is written of them (ModuleSource.written), and anywhere else their Kyr.
  static lines(contact: string, want: Want,
    { turns, ago, seen }: { turns: number; ago: number; seen: boolean }): string[] {
    const said = JSON.stringify;
    return KyrTemplates.module(this.template, 'acquaintance', { turns: String(turns), ago: String(ago),
      skill: want.skill, ...seen ? { saw: 'yes' } : {}, deed: said(this.toYou(contact)),
      seen: said("'I know you,' says {saw}. '{old_act}. I remember it.'"),
      act: said(want.act), well: said(`${want.well} ${table.thanks}`), ill: said(table.ill),
      met: said(`${PersonWords.ago(ago)}, {old_act}. '${want.want}'`) }, this.id);
  }
  // What the old acquaintance did, as a background has it, said to the one who has come: of {member}, always the "them"
  // of the line, it is said "you". It is said with when it was: "Alarion sold you a map of a barrow that turned out to
  // be real", under his own words, had been read as a sale just made (impatient-presser-v3-12, P145; OR-13499).
  static toYou(line: string): string {
    return line.replaceAll('{member}\'s', 'your').replace(/\bthem\b/g, 'you').replaceAll('{member}', 'you')
      .replaceAll('{contact}', '{keeper}');
  }
}
