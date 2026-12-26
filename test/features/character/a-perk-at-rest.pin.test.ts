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
import { MenuTree } from '../../../src/frame/menu-tree';
import { PlaceQuestion } from '../../../src/frame/place-question';
import { Persona } from '../../../src/ports/persona';
import type { Frame } from '../../../src/creation/protocol';

// Feature pins: see test/features/choice/consequence.pin.test.ts. Character › A perk at rest (OR-8123; the owner, 9
// December: "We don't seem to select perks"): a level gained at a sheltered rest asks its perk as the place's four,
// one row a perk, never more than the four; the perk is taken by the declared id the rule grounds it by (perkOpen had
// named the catalog's bare id, which no entity has, so that take_perk was never offered); and the perk chosen is read
// by the next fight. The experience is given the member outright; the awards that bring it are OR-8261's.
const inn = `Place inn "the inn" is room indoors.
  Company party "You" of 1 at inn. Initially Assert restful(inn). Initially Set quantity(party, rations) to 3.`;
const life = () => Tiny.start(inn, { horizon: ['care'],
  party: [{ name: 'Averil', raceId: 'human', classId: 'warrior', weapon: 'longsword' }] });
type Life = Awaited<ReturnType<typeof life>>;
const store = (t: Life) => (t.campaign as unknown as { creatures: CreatureStore }).creatures;
const member = (t: Life): Creature => store(t).get(t.campaign.readout.partyIds[0]!);
// Experience to the second level (or the one said), as a fight's award would leave it.
const earned = (t: Life, level = 2) => {
  const lease = store(t).acquire([member(t).id]);
  lease.creatures[0]!.state.experience = Advancement.threshold(level);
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
  // Every level, not the second alone (OR-1083; the owner, 26 November: "you want to know feats and perks are chosen
  // at every level as an incentive to level up"): the second level's perk taken, the third level asks another, one of
  // those not yet taken.
  it('asks a perk again at the next level gained, one for every level', async () => {
    const t = earned(await life());
    await t.perform('rest(t__inn)');
    expect(member(t).state.advances?.perks).toBe(1);
    const first = perks(t)[0]!.command!, taken = DeclaredChoices.bare(/,([^,)]+)\)$/.exec(first)![1]!);
    await t.perform(first);
    expect([member(t).state.advances?.perks, perks(t)]).toEqual([0, []]);
    earned(t, 3);
    await t.perform('rest(t__inn)');
    expect(member(t).base.level).toBe(3);
    expect(member(t).state.advances?.perks).toBe(1);
    const again = perks(t).map(o => DeclaredChoices.bare(/,([^,)]+)\)$/.exec(o.command!)![1]!));
    expect(again.length).toBeGreaterThan(0);
    expect(again).not.toContain(taken);
    await t.perform(perks(t)[0]!.command!);
    expect(member(t).traits).toEqual(expect.arrayContaining([taken, again[0]!]));
  });
});

// Character › A trait's perk (OR-11094, DR-394; the
// owner, 28 December: "give a perk for each personality trait in the big eco matrix … would help differentiation"):
// two people of one calling, one crafty and one devout, are offered different perks at the same level; the page says
// the word each comes from and what it lets them do; and the act it opens is theirs to do at once.
// The act opened: a sentry on the stair of the inn, whom only one who moves quietly takes the company past.
const guarded = `Place inn "the inn" is room indoors. Place loft "the loft" is room indoors.
  Passage stair "the loft stair" is path between inn and loft.
  Person sentry "the sentry" at loft { Role "a sentry at the head of the stair". Species human. Peaceable.
    State watching blocking "A sentry leans at the head of the stair.". Guards stair. }
  Company party "You" of 2 at inn. Initially Assert restful(inn). Initially Set quantity(party, rations) to 3.`;
// The one named gains a level at the inn, their words plain but those given.
const rested = async (words: Record<string, number>, who = 0) => {
  const t = await Tiny.start(guarded, { horizon: ['care', 'passages'], party: ['Averil', 'Wenna']
    .map(name => ({ name, raceId: 'human', classId: 'warrior', rolled: { strength: 11, dexterity: 11, constitution: 11,
      intelligence: 11, wisdom: 11, charisma: 11 } })) });
  const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
  const lease = store.acquire([t.campaign.readout.partyIds[who]!]), c = lease.creatures[0]!;
  c.persona = Persona.order.map(w => String(words[w] ?? 2)).join('');
  c.state.experience = Advancement.threshold(2);
  lease.commit(lease.creatures); lease.release();
  await t.look().perform('rest(t__inn)');
  return t;
};
const page = (t: Tiny) => {
  const framed = MenuTree.framed({ screen: t.screen, leaf: t.leaf } as unknown as Frame);
  const q = MenuTree.question(framed, { kind: 'place', page: 0 })!;
  return { rows: PlaceQuestion.drawn(q.place!), asked: q.told!.flatMap(p => p.kind === 'asked' ? [p.text] : []) };
};
const slips = (t: Tiny) => page(t).rows.filter(r => r.command?.startsWith('slip_past('));

describe('Character › A trait\'s perk', () => {
  it('is offered by the word on its taker\'s page, which the page says, first of the level\'s perks', async () => {
    const crafty = page(await rested({ cunning: 5 })), devout = page(await rested({ faith: 5 }));
    const asks = 'You have a perk to choose, one of these. ';
    expect(crafty.asked).toEqual([`${asks}Being crafty, you could take Back Way: you can lead the company quietly past a `
      + 'watcher, with no fight and no bargain.']);
    expect(crafty.rows[0]!.label).toBe('Take Back Way · skilled in stealth');
    expect(devout.asked).toEqual([`${asks}Being devout, you could take Keeps the Hours: you can say the rites that give the `
      + 'dead rest.']);
    expect(devout.rows[0]!.label).toBe('Take Keeps the Hours · skilled in rites');
    // A companion's is said of the company they go with; one of no such word is told only that there is one to choose.
    expect(page(await rested({ cunning: 6 }, 1)).asked[0])
      .toStartWith('Wenna has a perk to choose, one of these. Being manipulative, Wenna could take Back Way. With ');
    expect(page(await rested({})).asked).toEqual([asks.trim()]);
  });
  it('is theirs once taken: what it lets them do is the company\'s to do, and no more is asked', async () => {
    const t = await rested({ cunning: 5 });
    expect(slips(t)).toEqual([]);
    const row = page(t).rows[0]!;
    expect(DeclaredChoices.bare(/,([^,)]+)\)$/.exec(row.command!)![1]!)).toBe('back_way');
    await t.perform(row.command!);
    expect(page(t).asked).toEqual([]);
    // On the page at once: the first act the perk opens.
    expect(slips(t).map(r => r.label)).toEqual(['To the loft — slip past the sentry']);
    await t.perform(slips(t)[0]!.command!);
    expect(t.where()).toBe('t__loft');
  });
});
