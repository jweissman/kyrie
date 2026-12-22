import type { CampaignView } from '../campaign-view'; import type { CampaignEvent } from '../campaign/campaign';
import { ActConsequences, type ActConsequence, type Held, type Thing } from '../campaign/act-consequences';
import { Words } from './words';
import { ToldBodies } from './told-bodies';

// What an act did to the company, told after the act's own words (OR-8131): its typed consequences (ActConsequences,
// from its committed writes) that no line of the engine's has told already (a thing a resolution took, told by its
// gain), in one sentence, in the game's voice: "You now carry a bone comb and a gold ring.", "You gain 14 gold.",
// "Wenna joins you." The author's sentence is the feeling; this is what came of it, the engine's for every client.
// Several things a resolution took at once (a pile gathered) are told together, the one sentence in place of a line
// each (OR-8133: "You gather a purse of fourteen silver pennies and a bone comb."), their lines folded into it (folds).
// told: the consequences the sentence tells, for the census (scripts/continuity-census.ts) to hold none untold.
// The purse's count got or given up ("You gain 9 coin.", "You give up 50 coin (5 left).") is an engine update, the
// log's and the Book's, never the flow's (the owner, 29 November: ScreenEconomy), so it is a line of its own marked as
// one where it is made (update), still told with the act and carrying what it tells (OR-8822).
export interface ToldLine { text: string; told: ActConsequence[]; folds: string[]; update?: true }
export class ToldConsequences {
  // A command is told by its last part (a fight met after the act or after another fight: Engagement.after), so what
  // the parts before it came to is told with it (its prelude's consequences, OR-10300).
  static of(campaign: CampaignView, event: CampaignEvent): ToldLine[] {
    const all = [...event.prelude?.consequences ?? [], ...event.consequences ?? []];
    const left = ActConsequences.untold(all, event.combat);
    const taken = new Set(event.combat.flatMap(e => e.type === 'gain' && e.item ? [e.item] : []));
    const gathered = all.filter(ActConsequences.thing).filter(c => c.kind === 'acquired' && taken.has(c.item));
    const folded = gathered.length > 1 ? gathered : [];
    if (!left.length && !folded.length) { return []; }
    const solo = campaign.readout.partyIds.length === 1, verb = event.act?.declaration === 'take_pile' ? 'gather' : 'take';
    // What came at once is told together, whichever way it came (a resolution's gain, or the act's own write), each
    // thing once, counted by its name and whose it is: "Ilse takes a lantern and two flasks of lamp oil".
    const things = left.filter(ActConsequences.thing), came = things.filter(c => c.kind === 'acquired');
    const parts = [...folded.length ? this.owned(campaign, [...folded, ...came], [verb, `${verb}s`], solo)
      : this.owned(campaign, came, ['now carry', 'now carries'], solo),
      ...this.owned(campaign, things.filter(c => c.kind === 'spent'), ['no longer carry', 'no longer carries'], solo),
      ...this.people(left), ...this.learned(campaign, left, solo), ...this.ways(left)];
    const counts = left.filter(ActConsequences.held), eaten = ToldConsequences.eaten(campaign, event, counts);
    const held = counts.filter(c => !eaten.includes(c)), bodies = ToldBodies.of(campaign.readout.partyIds, left);
    const rest = left.filter(c => !ActConsequences.held(c) && !ToldBodies.is(c));
    const told = { told: [...folded, ...rest], folds: folded.map(c => c.item) };
    return [...parts.length ? [{ text: this.sentence(parts), ...told }] : [],
      ...eaten.map(c => ({ text: this.sentence([`you eat ${c.quantity === 1 ? 'a ration' : Words.many(c.quantity, 'ration')} (${
        c.left ? `${c.left} left` : 'none left'})`]),
        told: [c], folds: [] })),
      ...bodies.ready, ...held.length ? [{ text: this.sentence(this.held(held)), told: held, folds: [],
        update: true as const }] : [], ...bodies.updates];
  }
  // As lines of the act's telling, after its own (Narrator.exchange): events, with what each tells and folds.
  static lines(campaign: CampaignView, event: CampaignEvent):
    { text: string; kind: 'event'; consequences: ActConsequence[]; folds: string[]; update?: true }[] {
    return this.of(campaign, event).map(({ told, ...l }) => ({ ...l, kind: 'event' as const, consequences: told }));
  }
  private static sentence(parts: readonly string[]): string {
    const text = parts.join('; ');
    return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
  }
  // Things by who has them now (or had them), each said once with its count ("two bone combs").
  private static owned(campaign: CampaignView, things: readonly Thing[], verbs: [string, string], solo: boolean) {
    const by = new Map<string, { owner: string; names: string[] }>();
    for (const c of things) { by.set(c.by, { owner: c.owner, names: [...by.get(c.by)?.names ?? [], c.name] }); }
    return [...by].map(([who, { owner, names }]) => {
      const you = solo || who === campaign.playerActor;
      // Said of one of the company by name, a thing called "your" is "the": "Gytha gathers your shortbow" had mixed
      // the persons (careful-reader-v3-3, P41: OR-10129).
      const named = you ? names : names.map(n => n.replace(/^your /i, 'the '));
      return `${you ? 'you' : owner} ${you ? verbs[0] : verbs[1]} ${Words.listed(this.counted(named))}`;
    });
  }
  private static held(held: readonly Held[]): string[] {
    const gained = held.filter(c => c.kind === 'acquired').map(c => `${c.quantity} ${c.name}`);
    // What is spent is said with what is left of it ("you give up 6 coin (4 left)"): the price was the row's.
    const spent = held.filter(c => c.kind === 'spent').map(c => `${c.quantity} ${c.name} (${c.left} left)`);
    return [...gained.length ? [`you gain ${Words.listed(gained)}`] : [],
      ...spent.length ? [`you give up ${Words.listed(spent)}`] : []];
  }
  private static people(left: readonly ActConsequence[]): string[] {
    const joined = left.flatMap(c => c.kind === 'joined' ? [c.name] : []);
    const parted = left.flatMap(c => c.kind === 'parted' ? [c.name] : []);
    return [...joined.length ? [`${Words.listed(joined)} ${joined.length === 1 ? 'joins' : 'join'} you`] : [],
      ...parted.length ? [`${Words.listed(parted)} ${parted.length === 1 ? 'leaves' : 'leave'} you`] : []];
  }
  // A spell or art no line said was learned, by whoever has it now: "you learn Meteor Swarm" (OR-8575).
  private static learned(campaign: CampaignView, left: readonly ActConsequence[], solo: boolean): string[] {
    const by = new Map<string, { owner: string; names: string[] }>();
    for (const c of left) {
      if (c.kind === 'learned') { by.set(c.who, { owner: c.owner ?? c.who, names: [...by.get(c.who)?.names ?? [], c.name ?? c.what] }); }
    }
    const first = campaign.readout.partyIds[0];
    return [...by].map(([who, { owner, names }]) => {
      const you = solo || campaign.module.entities.find(e => e.id === who)?.creatureId === first;
      return `${you ? 'you learn' : `${owner} learns`} ${Words.listed(names)}`;
    });
  }
  // A ration eaten is the flow's, not the purse's count (the owner's update, ScreenEconomy): it is the company's meal,
  // and the last of them eaten unremarked had left it with nothing for a rest (impatient-presser-v3-1, P68, P134,
  // OR-10184). Eaten: rations gone by anything but their sale or gift.
  static eaten(campaign: CampaignView, event: CampaignEvent, held: readonly Held[]): Held[] {
    const given = ['realize', 'drop', 'transfer_item', 'give'].includes(campaign.operator(event.action)?.resolve?.name ?? '');
    return given ? [] : held.filter(c => c.kind === 'spent' && /(^|__)rations$/.test(c.of));
  }
  private static ways(left: readonly ActConsequence[]): string[] {
    const ways = left.flatMap(c => c.kind === 'opened' ? [c.name] : []);
    return ways.length ? [`${Words.listed(ways)} ${ways.length === 1 ? 'is' : 'are'} open to you now`] : [];
  }
  private static counted(names: string[]): string[] {
    const n = new Map<string, number>();
    for (const x of names) { n.set(x, (n.get(x) ?? 0) + 1); }
    return [...n].map(([name, k]) => k === 1 ? name : Words.many(k, Words.bare(name)));
  }
}
