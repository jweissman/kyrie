import { describe, expect, it } from 'bun:test';
import { DreamOpponents } from '../src/campaign/dream-opponents';
import { CompanyMirror } from '../src/campaign/company-mirror';
import { Canon } from '../src/canon/canon';
import { KyrTemplates } from '../src/world/kyr-template';
import { Village } from '../src/world/village';
import { WorldAssembler } from '../src/world/world-assembler';
import { Foregone } from '../src/ui/foregone';
import { LoopCensus } from '../scripts/census/loop';
import { Tiny } from './support/tiny';

// Behind the village's smithy is a yard with a straw man on a post (DR-546, OR-13516): "You should always be able to
// rehearse a fight" (the owner, 29 December), and a company that had met nobody had nobody to rehearse against.
class StrawYard {
  static start(classId = 'warrior') {
    const [yard] = Village.template.sections.filter(s => s.group === 'yard');
    return Tiny.start(`Place v "Ley" is settlement. Place v_smithy "the smithy" is room within v outdoors.
  Person v_smith "Dunstan" at v_smithy { Role "the smith". Peaceable. Pronouns he. }
  ${KyrTemplates.fill(yard!.lines, { t: 'v', town: 'Ley' }).join('\n  ')}
  Company party "You" of 1 at v_smithy.`, { horizon: ['bonds', 'inhabitants', 'belongings', 'conflict', 'discovery', 'roles'],
      party: [{ name: 'Wren', raceId: 'human', classId }], seed: 'yard' });
  }
  static row(t: Tiny) { return t.campaign.offered().find(o => o.schema === 't__v_exercise'); }
  static you(t: Tiny) { return t.campaign.readout.creatures.find(c => c.id === t.campaign.partyIds[0])!.state; }
}
describe('the yard behind the smithy', () => {
  it('is in each of the four countries the site hands out', () => {
    for (const seed of LoopCensus.site) {
      const region = WorldAssembler.region(seed, [0, 0]);
      expect([seed, Village.lines(region, region.settlements[0]!).some(l => l.includes('_exercise "Fight'))]).toEqual([seed, true]);
    }
  });
  it('gives a first bout that hurts nobody, and teaches a thing and earns a little, once', async () => {
    const t = await StrawYard.start(), was = StrawYard.you(t).hp;
    expect(DreamOpponents.of(t.campaign)).toEqual([]);
    await t.perform(StrawYard.row(t)!.id);
    const { hp, experience } = StrawYard.you(t), told = t.leaf.exchange!.lines.map(l => l.text).join(' ');
    expect([hp, experience > 0 && experience < 50]).toEqual([was, true]);
    expect(told).toContain('Some of the straw man is on the roof');
    // What a bout did is nobody's loss: "It cost you 5 HP (5 left)", it had said, of one unhurt.
    expect(told).not.toContain('It cost');
    // Straw is no golem's stone: "It will be long: your weapons barely bite it", its first page had said to an axe.
    expect(Canon.creature('golem/straw').traits).not.toContain('construct');
    expect(t.journey.holds('knows', 'party', 't__v_straw_known')).toBe(true);
    expect(StrawYard.row(t)).toBeUndefined();
    // And the straw man, by himself, can be rehearsed against ever after.
    expect(DreamOpponents.of(t.campaign).map(f => [f.id, f.name, f.source])).toEqual([['band:t__v_straw', 'the straw man', 'Faced']]);
  });
  // A thief's turn at it and a mage's are not told as one.
  it('is told over by the smith as each calling fought it', async () => {
    const said = new Set<string>();
    for (const calling of ['warrior', 'thief', 'mage', 'cleric']) {
      const t = await StrawYard.start(calling);
      for (let n = 0; n < 5 && StrawYard.row(t); n++) { await t.perform(StrawYard.row(t)!.id); }
      said.add(t.leaf.exchange!.lines[0]!.text);
    }
    expect(said.size).toBe(4);
  });
  // It is there to be learnt from: easily won, it is still a page of turns, and it draws back its arm as a great foe
  // does.
  it('is fought by its turns, however easily it is won, and shows a heavy blow coming', async () => {
    const t = await StrawYard.start(), seen: boolean[] = [];
    for (let n = 0; n < 12; n++) {
      const battle = CompanyMirror.bout(t.campaign, { kind: 'call', name: 'exercise', args: ['t__v_straw'] }, `bout-${n}`);
      expect(new Foregone(t.screen, StrawYard.row(t)!.id, () => t.campaign).through(battle, false)).toBe(false);
      while (!battle.state.outcome) {
        battle.act();
        seen.push(battle.state.combatants.some(f => f.windup));
      }
    }
    expect(seen.some(Boolean)).toBe(true);
  });
});
