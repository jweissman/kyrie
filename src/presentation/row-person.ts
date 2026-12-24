import { EntityIndex, type Operator, SecondPerson } from 'kyr-lang';
import type { CampaignView } from '../campaign-view';
import { ActIndex } from './act-index';

interface Company { party: readonly { id: string }[] }
// How a row is said of the one who plays (OR-10997, by the means of DR-383): the act's own words are read with their
// places still unfilled, and which of them the player stands in is known by id, so that no name is looked for in words
// already written, and nobody else of that name is taken for them. An act of the player's own leaves them out ("Collect
// the bell", "Light a candle"), one a companion does or is given names the companion ("Collect the bell for Gareth"),
// and the player is "you" or "yourself" where they cannot be left out. A row's id and command are made of the row's
// words before this (PublicChoice.keyed, ActTree.insert), so that they are the same whoever plays.
export class RowPerson {
  // Who plays, by the member they are in the world, not the company that acts.
  static you(campaign: Pick<CampaignView, 'module' | 'readout'>): string | undefined {
    const first = campaign.readout.partyIds[0];
    return first === undefined ? undefined : EntityIndex.of(campaign.module.entities).bodied(first)?.id;
  }
  static of(campaign: Pick<CampaignView, 'module' | 'readout'>): { you?: string } {
    const you = this.you(campaign);
    return you === undefined ? {} : { you };
  }
  // A row's words where the one who plays stands in it; nothing where they do not.
  static name(campaign: CampaignView, action: Operator, you: string | undefined): string | undefined {
    const b = action.bindings, schema = b && ActIndex.of(campaign.schemaList).get(action.schema);
    if (!b || !schema || you === undefined || !Object.values(b).includes(you)) { return undefined; }
    const called = action.called?.findIndex(c => c.text === action.name) ?? -1;
    const words = this.words(schema.called?.[called]?.text ?? schema.name, b,
      { you, lone: campaign.readout.partyIds.length === 1 });
    return campaign.operators.reworded(schema, words, b, you);
  }
  // A rule's words with the one who plays marked where they stand in them (SecondPerson.worded says them).
  static part(text: string, b: Record<string, string>, you: string): string {
    return text.replace(/\{(\w+)\}/g, (slot, name: string) => b[name] === you ? SecondPerson.mark : slot);
  }
  // An act's words, its other places still unfilled, said of the one who plays.
  static words(template: string, b: Record<string, string>, { you, lone }: { you: string; lone: boolean }): string {
    const mark = SecondPerson.mark;
    const said = this.part(template, b, you);
    if (said === template) { return template; }
    // What a companion has is taken from them, and what one of them does to the player is done to "you".
    const taken = said.replace(new RegExp(`^Give (\\{\\w+\\}) to ${mark}$`), b.carrier ? 'Take $1 from {carrier}' : '$&');
    const own = this.led(taken), other = own === taken && (b.caster ?? b.carrier ?? you) !== you;
    const left = this.dropped(own, lone).replace(new RegExp(`^(Use|use|Have) (.*) on ${mark}$`),
      `$1 $2 on ${other ? 'you' : 'yourself'}`);
    return this.upper(SecondPerson.worded(left));
  }
  // The one who does it is the one who plays: said as what is done ("Have Sibyl read the page", "Sibyl: make a salve").
  private static led(text: string): string {
    const mark = SecondPerson.mark;
    return text.replace(new RegExp(`^(?:Have|Let) ${mark} |^${mark}: `), '').replace(`, and let ${mark} `, ', and ')
      .replace(new RegExp(`^Tell ${mark} that `), 'Agree that ')
      .replace(new RegExp(`, ${mark} (\\w+ing\\b[^,;]*?)\\btheir\\b`), ', $1your');
  }
  // What only says that it is the player's own is left out; and of one who has come alone, who takes the weight of a
  // thing, goes first or is mended by it.
  private static dropped(text: string, lone: boolean): string {
    const mark = SecondPerson.mark, own = text.replace(new RegExp(`,? (?:for|with) ${mark}(?=$|[,;]| until )`), '')
      .replace(new RegExp(`^(Equip .*) on ${mark}$`), '$1').replace(new RegExp(`^Train ${mark} in `), 'Train in ');
    return lone ? own.replace(new RegExp(` on ${mark}$|; ${mark} [^;]*$`), '') : own;
  }
  private static upper(text: string): string { return text.charAt(0).toUpperCase() + text.slice(1); }
  // Who of a drawn screen's company is the one who plays.
  static is(screen: Company, member: string): boolean { return screen.party[0]?.id === member; }
  // Whom a blow or a spell of a fight is aimed at, where it is the one who plays: themselves on their own turn.
  static aimed(fight: { you?: string; actor: string }, id: string): string | undefined {
    return id !== fight.you ? undefined : fight.actor === id ? 'yourself' : 'you';
  }
  // What one of the company does, said by them ("Gareth: light a candle"), or as it is ("Light a candle") of the
  // player's own.
  static does(screen: Company, member: { id: string; name: string }, what: string): string {
    return this.is(screen, member.id) ? this.upper(what) : `${member.name}: ${what}`;
  }
}
