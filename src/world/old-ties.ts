import text from '../../data/career/first-aims.kyrt' with { type: 'text' };
import table from '../../data/career/old-ties.json';
import { Overlays } from '../overlays';
import { KyrTemplates } from './kyr-template';
import { SettlementWriter } from './settlement-writer';
import { WrittenModule } from './written-module';
import type { BundleRequest } from '../campaign/module-bundle';
import type { CreatureGenerationContext } from '../content';
import type { Region, Settlement } from './region-writer';

interface Want { want: string; act: string; skill: string; well: string }
// Somebody in the town a life begins in who knew the one who lives it, by what they did before (OR-11387; the owner, 25
// December: "having that difference make a difference in the world"): a background's own old acquaintance, which only a
// company with no origin had been given (WorldAssembler.contacts), and what is wanted of them there. Its words are the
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
  static modules(region: Region, home: Settlement | undefined, at: { member?: CreatureGenerationContext; root: string;
    files: Record<string, string> }): BundleRequest[] {
    const past = at.member?.backgroundId ? Overlays.catalog[at.member.backgroundId] : undefined;
    const want = past && this.wants[past.kind];
    if (!home || !past?.contact || !want) { return []; }
    const role = this.keepers[past.contact.channel]!, dir = `${at.root}/${this.id}`;
    const who = role === 'traveller' && !home.traveller ? 'innkeeper' : role;
    WrittenModule.put(at.files, `${dir}/${this.id}.kyr`, () => this.lines(past.contact!.text, want, this.turns[who]), {
      rules: ['world', 'bonds'], globals: ['party'], imports: ['party', 'keeper', 'room'],
      roles: { party: { type: 'group' }, keeper: { type: 'group' }, room: { type: 'place' } } });
    return [{ id: this.id, bundle: `${dir}/module.json`, imports: { party: 'region.party',
      keeper: `region.${home.id}_${who}`, room: `region.${SettlementWriter.standing(region, home, who)}` } }];
  }
  // Its lines, as values where a file is written of them (ModuleSource.written), and anywhere else their Kyr.
  static lines(contact: string, want: Want, turns = 0): string[] {
    const said = JSON.stringify;
    return KyrTemplates.module(this.template, 'acquaintance', { turns: String(turns), skill: want.skill,
      act: said(want.act), well: said(`${want.well} ${table.thanks}`), ill: said(table.ill),
      met: said(`${this.known(contact)} '${want.want}'`) }, this.id);
  }
  // That line said as something the company's own one has always known: "Alarion sold you a map of a barrow that turned
  // out to be real", under his own words, had been read as a sale just made, and never made (impatient-presser-v3-12,
  // P145; OR-13499).
  static known(line: string): string {
    return this.toYou(line).replace(/^\{keeper\} /, 'You know {keeper} of old, who ');
  }
  // A background's line of its two acquaintances, said to the one of them who has come: of {member}, always the "them"
  // of the line, it is said "you".
  static toYou(line: string): string {
    return line.replace('{contact} and {member}', 'You and {contact}').replaceAll('{member}\'s', 'your')
      .replace(/\{member\} was\b/g, 'you were')
      .replace(/\{member\} does\b/g, 'you do').replace(/\bthem\b/g, 'you').replaceAll('{member}', 'you')
      .replaceAll('{contact}', '{keeper}');
  }
}
