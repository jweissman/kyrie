import { describe, expect, it } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { ModuleWriter } from 'kyr-lang';
import type { CreatureStore } from '../../src/creature-store';
import { FourWhys } from '../../src/presentation/four-why';
import { Outing } from '../../src/presentation/outing';
import { PlayerFrame } from '../../src/presentation/player-frame';
import { DeepSounds } from '../../src/world/deep/deep-sounds';
import { Sent } from '../support/sent';
import { Tiny } from '../support/tiny';

// One decision that the company should turn back, why, and which row is next for it (Outing, OR-13282), as there is one
// about who is to be asked along (test/small/one-recourse): made once a page, and followed from the row through the
// press to what comes after it (OR-13331). Each reader had worked it out for itself, in nine places.
const row = `
  Place town "Holm" is settlement.
  Place yard "the yard" is room within town outdoors.
  Place inn "the inn" is room within town indoors.
  Place shed "the shed" is room within town indoors.
  Place stair "the stair under the stones" is room within town underground 1 down.
  Place dig "the old workings" is site within town.
  Place mouth "the mouth of the workings" is room within dig underground 1 down.
  Place hall "the troll's hall" is room within dig underground 1 down.
  Place vault "the vault" is room within dig underground 1 down.
  Passage inn_door "the inn's door" is door between inn and yard.
  Passage steps "the steps" is stair between yard and stair.
  Passage adit "the way in" is path between stair and mouth.
  Passage drift "the drift" is path between mouth and shed.
  Passage arch "the arch" is path between mouth and hall.
  Passage grille "the grille" is path between hall and vault.
  Person troll "the troll" at hall { Role "a troll". Species troll. Level 6. Temperament territorial. Lair hall. }
  Initially Assert drawable(troll).
  ${DeepSounds.beside({ id: 'troll', room: 'hall', temperament: 'territorial' }, ['mouth']).join('\n')}
  Person keeper "Branwen" at inn { Profession priest. Peaceable. Offers lodging "a pallet by the fire" for 1 coin. }
  Kind day_tonic "a day tonic" is consumable worth 3
    using "Heal (2d4) health to ally." described "A stoppered bottle of something warm.".
  Item tonic "a day tonic" is day_tonic at yard.
  Objective come when not been(party, vault) toward vault "Come to {vault}.".
  Company party "You" of 2 at yard. Initially Set quantity(party, gold) to 5.
  Goal false.`;
class Below {
  // At the mouth of the workings, the inn and the shed seen, the troll met past it, on the aim beyond her.
  static async come(tonic = false): Promise<Tiny> {
    const t = await Tiny.start(row, { horizon: ['services', 'needs', 'inhabitants', 'probing', 'belongings'],
      party: ['Tam', 'Hob'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const })) });
    const take = t.campaign.offered().find(o => o.id.startsWith('take_item(party,t__tonic'))!;
    if (tonic) { await t.perform(take.id); }
    for (const way of ['inn_door,t__inn', 'inn_door,t__yard', 'steps,t__stair', 'adit,t__mouth', 'drift,t__shed',
      'drift,t__mouth', 'arch,t__hall', 'arch,t__mouth']) { await t.perform(`go(t__${way})`); }
    return t.follow('come');
  }
  static to(t: Tiny, who: number, hp: number): Tiny {
    const c = t.campaign, { creatures } = c as unknown as { creatures: CreatureStore };
    const lease = creatures.acquire([c.readout.partyIds[who]!]);
    try { lease.creatures[0]!.state.hp = hp; lease.commit(lease.creatures); } finally { lease.release(); }
    c.refreshProjection();
    return t.look();
  }
  static readonly followed = (t: Tiny) => t.screen.aims?.find(a => a.followed);
}
describe('that the company should turn back', () => {
  it('is one record, whoever reads it: the gold, the need, the reasons, the client; and what is pressed is it', async () => {
    const t = await Below.come();
    expect([t.glance.turn, t.glance.need?.join()]).toEqual([undefined, expect.stringContaining('the troll is there')]);
    const { turn } = Below.to(t, 0, 3).glance, me = t.screen.party[0]!;
    expect(turn).toEqual({ why: 'hurt', who: me.id, said: Outing.hurt, choice: 'travel:t__yard' });
    expect(t.gold.map(a => [a.choice, a.label]))
      .toEqual([[turn!.choice!, 'Out to the yard, toward a bed']]);
    expect(t.glance.need).toContain(turn!.said);
    expect(t.glance.why!.turn).toEqual(turn!);
    expect(FourWhys.lines(t.glance.why!)[0]).toBe(`< turn back [hurt: ${me.id}] travel:t__yard`);
    expect((await Sent.glance(t.session)).turn).toEqual(turn!);
    // Pressed, each is what was offered, its receipt says so, and the page after it has the same reason and the next.
    // The walk out is one press, a receipt for each leg of it.
    const rows: string[] = [];
    while (t.glance.turn?.who === me.id) {
      const lit = t.gold[0]!, act = lit.for ?? lit.command!, offered = PlayerFrame.of(t.campaign).row(act)?.action;
      expect([t.gold.length, lit.choice]).toEqual([1, t.glance.turn.choice!]);
      rows.push(lit.label);
      await t.perform(act);
      expect(t.session.receipts.at(-1)).toMatchObject(offered ? { id: act, outcome: 'success', act: offered.identity }
        : { id: 'go(t__steps,t__yard)', outcome: 'success' });
      expect(Below.followed(t)?.id).toBe('t__come');
    }
    expect(rows).toEqual(['Out to the yard, toward a bed', 'To the inn, for a bed', 'Take a pallet by the fire · 1 coin']);
    // Mended, the aim is there still, and what stands in its way is said as it was.
    expect([t.glance.turn, t.screen.party[0]!.hp]).toEqual([undefined, me.maxHp]);
    expect(Below.followed(t)?.text).toBe('Come to the vault.');
    expect(t.glance.need?.join()).toContain('the troll');
  }, 60000);
  it('changes as a companion is seen to be mended', async () => {
    const t = Below.to(await Below.come(true), 1, 3), hob = () => t.screen.party[1]!, { turn } = t.glance;
    expect(turn).toMatchObject({ who: hob().id, choice: `mend:${hob().id}`,
      said: expect.stringMatching(/^Hob is hurt: see to it/) });
    expect(t.gold.map(a => a.choice)).toEqual([turn!.choice!]);
    await t.perform(t.gold[0]!.command!);
    expect([hob().hp > 3, t.glance.turn?.choice]).toEqual([true, undefined]);
  }, 60000);
  // The keeper gone to the shed, a step off, with nobody to tell it: the bed is where the company saw it, and the way
  // to it is the one that was led by.
  it('never changes by what nobody has seen', async () => {
    const t = Below.to(await Below.come(), 0, 3), { turn } = t.glance;
    const c = t.campaign as unknown as { world: { apply(x: unknown[]): unknown }; commit(x: unknown): void };
    c.commit(c.world.apply([{ kind: 'retract', call: ModuleWriter.call('at', 't__keeper', 't__inn') },
      { kind: 'assert', call: ModuleWriter.call('at', 't__keeper', 't__shed') }]));
    expect(t.look().glance.turn).toEqual(turn!);
    expect(turn!.choice).toBe('travel:t__yard');
  }, 60000);
  // Its two halves are read where they are made and nowhere else: whose hurt is one, and the search for what mends it.
  // (The glance's own share of hit points is how a friend looks, the fight's are its foes', and a meter's is what is
  // drawn of anyone.)
  it('is decided in one file', () => {
    const at = 'src/presentation/', share = /\b\w+\.hp \* \d|\d \* \w+\.hp|\.hp [<>]=? \w+\.maxHp \//;
    const files = readdirSync(at).filter(f => f.endsWith('.ts')).map(f => [f, readFileSync(`${at}${f}`, 'utf8')] as const);
    const reads = (what: RegExp) => files.filter(([, text]) => what.test(text)).map(([f]) => f).sort();
    expect(reads(share)).toEqual(['choice-list.ts', 'fight-pace.ts', 'glance.ts', 'hurt.ts', 'outing.ts']);
    expect(reads(/Homeward\.mend\(/)).toEqual(['outing.ts']);
    expect(reads(/Laden\.home\(/)).toEqual(['outing.ts']);
  });
});
