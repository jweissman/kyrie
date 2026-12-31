import { describe, expect, it } from 'bun:test';
import { Tiny } from './support/tiny';
import { AuthorLint } from '../src/cli/author-lint';
import { CampaignLint } from '../src/cli/campaign-lint';
import { ClaimLint } from '../src/cli/claim-lint';
import { CompanionAudit } from '../src/cli/companion-audit';
import { CrossingLint } from '../src/cli/crossing-lint';
import { FateChainLint } from '../src/cli/fate-chain-lint';
import { WorldAudit } from '../src/world/world-audit';

// A lint reads a condition by its shape, and a condition its author had given a name (a Query) was judged by the name
// (OR-11557, OR-13927): some lints gave advice that was wrong of it, others were silent where they should speak. Each
// is asked here of one condition written out and named, and hears the same; `said`: how many findings are true of it.
interface Case { kyr: (when: string) => string; when: string; run: (lint: CampaignLint) => void; of: 'actor' | '';
  said: number }
class Named {
  static readonly land = `
    Place region "the Reedlands" is region.
    Place t0 "the near fen" is wilderness within region. Place t1 "the far fen" is wilderness within region.
    Place quay "the quay" is room within t0 outdoors. Place shed "the shed" is room within t0 indoors.
    Place bank "the far bank" is room within t1 outdoors. Place pit "the pit" is room within t0 indoors.
    Passage quay_shed "the shed door" is door between quay and shed.
    Company party "You" of 1 at quay.
    Person sal "Sal" at shed { Role "a teacher". Ancestry human. Peaceable. Pronouns she. Joins "Sal comes.". }
    Thing lamp "the lamp" at shed { State unlamped "A lamp.". }
    Entity knot_known: fact "A bowline is tied with the rabbit and the tree.".
    Relation rung(place). Relation lit(entity). Relation knotTaught(group). Measure oil(entity).
    Relation heard(group). Relation hallowed(group). Relation brave(group).
    Relation fatedSpring(group). Relation fatedOsric(group). Relation fated(group).`;
  static async said(c: Case, named: boolean): Promise<string[]> {
    const [query, asked] = c.of ? ['Query named(a: group) means ' + c.when.replaceAll('actor', 'a') + '.', 'named(actor)']
      : [`Query named() means ${c.when}.`, 'named()'];
    const t = await Tiny.start(`${this.land} ${named ? query : ''} ${c.kyr(named ? asked : c.when)}`,
      { horizon: ['inhabitants', 'services', 'probing'], chart: { width: 2, height: 1, cover: '..', rivers: [], roads: {}, parts: {},
        places: { t0: 0, t1: 1 } } });
    const lint = new CampaignLint('fen', t.session);
    c.run(lint);
    return lint.findings.map(f => `${f.check}: ${f.message}`);
  }
  static readonly fates = (when: string) => `
    Rule spring_brave when rung(quay) and not fatedSpring(party) and brave(party) says "B." { Assert fatedSpring(party). }
    Rule spring_cold when rung(quay) and not fatedSpring(party) and not brave(party) says "C." { Assert fatedSpring(party). }
    Rule osric_heard when rung(quay) and fatedSpring(party) and not fatedOsric(party) and ${when} says "H." {
      Assert fatedOsric(party). }
    Rule osric_unheard when rung(quay) and fatedSpring(party) and not fatedOsric(party) and not heard(party) says "N." {
      Assert fatedOsric(party). }
    Rule all when rung(quay) and fatedOsric(party) and not fated(party) { Assert fated(party). }
    Ending warm "Warm" when fated(party) "Warm.". Goal false.`;
  static readonly cases: Record<string, Case> = {
    'a measure lowered': { when: 'oil(lamp) >= 1', of: '', said: 0, run: l => { AuthorLint.lowered(l); }, kyr: when =>
      `Action pour "Pour the oil" at shed { Requires ${when}. On success { Decrease oil(lamp) by 1. } } Goal false.` },
    'a purse that may be short': { when: 'quantity(sal, gold) >= 8', of: '', said: 0, run: l => { AuthorLint.unpaid(l); },
      kyr: when => `Topic muster with sal "Ask Sal how the muster went" when ${when} once { Says "'Paid.'".
        On discuss { Decrease quantity(sal, gold) by 8. } } Goal false.` },
    'words heard everywhere': { when: 'at(party, quay) and rung(shed)', of: '', said: 0,
      run: l => { AuthorLint.everywhere(l); }, kyr: when => `Rule hum when ${when} once says "Someone hums." { } Goal false.` },
    'a lesson': { when: 'knotTaught(party) and not brave(party)', of: '', said: 0, run: l => { ClaimLint.run(l); },
      kyr: when => `Action hitch "Learn the hitch from Sal" at shed { Result "You tie it.". On success { Assert knotTaught(actor). } }
        Rule seen when ${when} says "A knot comes to your hands." teaches knot_known { } Goal false.` },
    'a fate with a case for every state': { when: 'heard(party)', of: '', said: 0, run: l => { FateChainLint.run(l); },
      kyr: Named.fates },
    'a fate with a state no case holds in': { when: 'heard(party) and hallowed(party)', of: '', said: 1,
      run: l => { FateChainLint.run(l); }, kyr: Named.fates },
    'words of what happens in one room': { when: 'at(sal, shed) and rung(shed)', of: '', said: 1,
      run: l => { AuthorLint.unheard(l); }, kyr: when => `Rule sews when ${when} says "Sal takes up her sewing." { }
        Goal false.` },
    'an ending shadowed': { when: 'rung(quay) and lit(lamp)', of: '', said: 1, run: l => { l.endings(); }, kyr: when =>
      `Ending plain "Plain" when rung(quay) "It rang.". Ending bright "Bright" when ${when} "It shone.". Goal false.` },
    'an act that crosses into another hex': { when: 'at(actor, quay) and not lit(lamp)', of: 'actor', said: 1,
      run: l => { CrossingLint.run(l); }, kyr: when => `Action ferry(actor: group, site: place) "Take the ferry over" {
        Requires at(actor, site) and ${when}. On success { Retract at(actor, quay). Assert at(actor, bank). }
        Result "Over.". } Goal false.` },
    'an act that cannot be taken back, and can': { when: 'at(actor, pit) and lit(lamp)', of: 'actor', said: 0,
      run: l => { l.commitments(); }, kyr: when => `Action drop(actor: group, site: place) "Drop into the pit" {
        Requires at(actor, site) and at(actor, quay). On success { Retract at(actor, quay). Assert at(actor, pit). } }
        Action climb(actor: group) "Climb out" { Requires ${when}. On success { Retract at(actor, pit). Assert at(actor, quay). } }
        Goal false.` },
    'a companion with a turn': { when: 'travelsWith(sal, actor) and not lit(lamp)', of: 'actor', said: 1,
      run: l => { CompanionAudit.run(l); }, kyr: when => `Topic turn with sal "Ask Sal what she thinks now" when ${when} once {
        Says "'Well,' says Sal.". } Goal false.` },
    'a goal nothing brings about': { when: 'rung(quay) and not lit(lamp)', of: '', said: 1, run: l => {
      WorldAudit.audit(l.session.campaign).filter(f => f.kind === 'outcome').forEach(f => { l.add('error', 'goal', f.text); });
    }, kyr: when => `Goal ${when}.` },
  };
}

describe('a lint asked of a condition written out and named', () => {
  it('says the same of it, and what is true of it', async () => {
    for (const [what, c] of Object.entries(Named.cases)) {
      const written = await Named.said(c, false);
      expect(written, `${what}, written out`).toHaveLength(c.said);
      expect(await Named.said(c, true), `${what}, named`).toEqual(written);
      if (what.startsWith('a companion')) { expect(written[0]).not.toContain('a turn in their arc'); }
    }
  }, 60000);
});
