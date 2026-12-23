import { describe, expect, it } from 'bun:test';
import { Tiny } from '../../support/tiny';
import { Advancement } from '../../../src/rules/advancement';
import { CombatProjection } from '../../../src/combat-projection';
import { Effects } from '../../../src/effects';
import { Fighting } from '../../../src/rules/fighting';
import { DeclaredChoices } from '../../../src/campaign/declared-choices';
import { PerkText } from '../../../src/presentation/perk-text';
import { Traits } from '../../../src/ports/traits';
import type { CreatureStore } from '../../../src/creature-store';
import type { Creature } from '../../../src/creature';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A perk at rest (OR-8123; the owner, 9
// December: "We don't seem to select perks"): a level gained at a sheltered rest asks its perk as the place's four,
// one row a perk, never more than the four; the perk is taken by the declared id the rule grounds it by (perkOpen had
// named the catalog's bare id, which no entity has, so that take_perk was never offered); and the perk chosen is read
// by the next fight. The experience is given the member outright; the awards that bring it are OR-8261's.
const inn = `Place inn "the inn" is room at 0, 0 indoors.
  Company party "You" of 1 at inn. Initially Assert restful(inn). Initially Set quantity(party, rations) to 3.`;
const life = () => Tiny.start(inn, { horizon: ['care'],
  party: [{ name: 'Averil', raceId: 'human', classId: 'warrior', weapon: 'longsword' }] });
type Life = Awaited<ReturnType<typeof life>>;
const store = (t: Life) => (t.campaign as unknown as { creatures: CreatureStore }).creatures;
const member = (t: Life): Creature => store(t).get(t.campaign.readout.partyIds[0]!);
// Experience to the second level, as a fight's award would leave it.
const earned = (t: Life) => {
  const lease = store(t).acquire([member(t).id]);
  lease.creatures[0]!.state.experience = Advancement.threshold(2);
  lease.commit(lease.creatures); lease.release();
  return t.look();
};
const four = (t: Life) => t.glance.offer!.primary;
const perks = (t: Life) => four(t).filter(o => o.command?.startsWith('take_perk('));

describe('Character › A perk at rest', () => {
  it('asks no perk before the level is taken, and asks it as the four at the sheltered rest past the threshold', async () => {
    const t = earned(await life());
    expect(perks(t)).toEqual([]);
    await t.perform('rest(t__inn)');
    expect(member(t).base.level).toBe(2);
    const asked = perks(t);
    expect(asked.length).toBeGreaterThan(0);
    expect(asked.length).toBeLessThanOrEqual(Advancement.perksAtOnce);
    expect(four(t).slice(0, asked.length)).toEqual(asked);
    expect(four(t).length).toBeLessThanOrEqual(4);
    // Each the perk the rules offer the member, by the id its installation declares it by.
    expect(asked.map(o => DeclaredChoices.bare(/,([^,)]+)\)$/.exec(o.command!)![1]!)).sort())
      .toEqual([...Advancement.perksOffered(member(t))].sort());
  });
  it('takes the perk chosen, the four the place\'s own again, and the next fight reads it', async () => {
    const t = earned(await life());
    await t.perform('rest(t__inn)');
    // Of the four asked, a weapon's focus (a level's perks hold the SRD's save feats beside them now).
    const chosen = perks(t).find(o => /[,_]focus_/.test(o.command!))!.command!;
    const id = DeclaredChoices.bare(/,([^,)]+)\)$/.exec(chosen)![1]!);
    const hits = (c: Creature, kind: string) => {
      const f = CombatProjection.fighter(t.campaign.catalog, c, 'fighters');
      return Fighting.toHit(Effects.combatant({ ...f, equipment: { ...f.equipment,
        weapon: { ...f.equipment.weapon, kind } } }));
    };
    const kind = id.replace(/^focus_/, ''), before = hits(member(t), kind);
    // Its row says what it changes, and its taking what it changed (the cold run of 28 December, P151: OR-10881).
    const row = perks(t).find(o => o.command === chosen)!.label, clause = PerkText.changes(Traits.of(id)!);
    expect(clause).toStartWith('+1 to hit with ');
    expect(row).toEndWith(` · ${clause}`);
    await t.perform(chosen);
    expect((t.leaf.exchange?.lines ?? []).map(l => l.text).join(' ')).toContain(`${Traits.of(id)!.name} (${clause}).`);
    expect(member(t).traits).toContain(id);
    expect(member(t).state.advances?.perks).toBe(0);
    expect(perks(t)).toEqual([]);
    // A weapon's focus: a blow with that kind of weapon lands more often.
    expect(id).toStartWith('focus_');
    expect(hits(member(t), kind)).toBe(before + 1);
  });
});
