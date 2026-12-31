import type { CampaignView } from '../campaign-view';
import type { Promoted } from './glance-types';
import { Knowing } from './knowing';
import { Promotion, type Candidate } from './promotion';

// A pile leads in place of its finds (OR-1870, the cold-play review's Wave 2: "collect an unambiguous pile in one act
// and say who carries it"): where two or more of what the page leads with would each take up one thing of what lies
// loose here, the one act that gathers it all up stands where the first stood, what it is to the company theirs
// together (each find's aspects and marks), and the others give way to what else the place leads with, none of the
// pile's finds filling the four beside it (held: each stays among the rest). A take the followed aim goes by is its own
// step, gold, and keeps its row.
// So among the leads, and not among the four alone, as it was: the page put the gathering first while the lead under
// it was the prize by itself, and whoever followed the lead took five finds of a vault by five presses (OR-13261).
// And where one of the company asks what is to be done here, one find led is enough: their answers had taken the places
// of the others among the leads, and the founder's cloak was led by itself with his silver lying round it (OR-14044).
export class PileLead {
  private static readonly take = /^take_item\(([^,)]+)/;
  static led(acts: Promoted[], cands: readonly Candidate[], campaign: CampaignView): Promoted[] {
    const pile = cands.find(c => c.does === 'take_pile' && !c.barred);
    const takes = pile ? acts.filter(a => !a.continues && this.loose(campaign, a.command)) : [];
    const asked = acts.some(a => a.whys?.includes('favour') && a.whys.includes('ends'));
    if (!pile || takes.length < (asked ? 1 : 2)) { return acts; }
    // And why: what each find's aspects stand on, so that the pile's are grounded as theirs were (the barrow's loose
    // finds, gathered after its rats, had drawn the pile green on no ground: OR-2321).
    const whys = [...takes.flatMap(t => t.whys ?? [t.why]), ...pile.whys];
    const own = Promotion.ledFor(pile, takes[0]!.why, [...new Set(whys)]);
    const led: Promoted = { ...own, aspects: [...new Set([...own.aspects, ...takes.flatMap(t => t.aspects)])],
      ...takes.some(t => t.weighs) ? { weighs: true as const } : {},
      marks: [...own.marks, ...takes.flatMap(t => t.marks)].filter((m, i, all) =>
        all.findIndex(x => JSON.stringify(x) === JSON.stringify(m)) === i) };
    return acts.flatMap(a => a === takes[0] ? [led] : takes.includes(a) ? [] : [a]);
  }
  // The finds of a pile that is led with, by their commands.
  static held(acts: readonly Promoted[], live: readonly Candidate[], campaign?: CampaignView): string[] {
    const pile = live.find(c => c.does === 'take_pile');
    return campaign && pile && acts.some(a => a.choice === pile.choice)
      ? live.flatMap(c => c.command && this.loose(campaign, c.command) ? [c.command] : []) : [];
  }
  // Whether an offered row takes up one thing lying loose where the company stands (data/rules/belongings.kyr).
  private static loose(campaign: CampaignView, command?: string): boolean {
    const find = this.take.exec(command ?? '')?.[1];
    return !!find && Knowing.loose(campaign, find);
  }
}
