import type { Campaign, CampaignEvent } from '../campaign/campaign';
import { ActConsequences, type ActConsequence } from '../campaign/act-consequences';
import { Words } from './words';

// What an act did to the company, told after the act's own words (OR-8131): its typed consequences (ActConsequences,
// from its committed writes) that no line of the engine's has told already (a thing a resolution took, told by its
// gain), in one sentence, in the game's voice: "You now carry a bone comb and a gold ring.", "You gain 14 gold.",
// "Wenna joins you." The author's sentence is the feeling; this is what came of it, the engine's for every client.
// told: the consequences the sentence tells, for the census (scripts/continuity-census.ts) to hold none untold.
export interface ToldLine { text: string; told: ActConsequence[] }
export class ToldConsequences {
  static of(campaign: Campaign, event: CampaignEvent): ToldLine | undefined {
    const left = ActConsequences.untold(event.consequences ?? [], event.combat);
    if (!left.length) { return undefined; }
    const solo = campaign.readout.partyIds.length === 1, parts: string[] = [];
    for (const [kind, verb] of [['gained', 'now carr'], ['lost', 'no longer carr']] as const) {
      const by = new Map<string, { owner: string; names: string[] }>();
      for (const c of left) {
        if (c.kind === kind) { by.set(c.by, { owner: c.owner, names: [...by.get(c.by)?.names ?? [], c.name] }); }
      }
      for (const [who, { owner, names }] of by) {
        const subject = solo || who === campaign.playerActor ? 'you' : owner;
        parts.push(`${subject} ${verb}${subject === 'you' ? 'y' : 'ies'} ${Words.listed(this.counted(names))}`);
      }
    }
    const held = left.filter(c => c.kind === 'quantity');
    const gained = held.filter(c => c.delta > 0).map(c => `${c.delta} ${c.name}`);
    const spent = held.filter(c => c.delta < 0).map(c => `${-c.delta} ${c.name}`);
    if (gained.length) { parts.push(`you gain ${Words.listed(gained)}`); }
    if (spent.length) { parts.push(`you give up ${Words.listed(spent)}`); }
    const joined = left.filter(c => c.kind === 'joined').map(c => c.name);
    const parted = left.filter(c => c.kind === 'parted').map(c => c.name);
    if (joined.length) { parts.push(`${Words.listed(joined)} ${joined.length === 1 ? 'joins' : 'join'} you`); }
    if (parted.length) { parts.push(`${Words.listed(parted)} ${parted.length === 1 ? 'leaves' : 'leave'} you`); }
    const text = parts.join('; ');
    return { text: `${text.charAt(0).toUpperCase()}${text.slice(1)}.`, told: left };
  }
  // As a line of the act's telling, after its own (Narrator.exchange): an event, with what it tells.
  static lines(campaign: Campaign, event: CampaignEvent):
    { text: string; kind: 'event'; consequences: ActConsequence[] }[] {
    const told = this.of(campaign, event);
    return told ? [{ text: told.text, kind: 'event', consequences: told.told }] : [];
  }
  // Things of one name said once with their count ("two bone combs").
  private static counted(names: string[]): string[] {
    const n = new Map<string, number>();
    for (const x of names) { n.set(x, (n.get(x) ?? 0) + 1); }
    return [...n].map(([name, k]) => k === 1 ? name : Words.many(k, Words.bare(name)));
  }
}
