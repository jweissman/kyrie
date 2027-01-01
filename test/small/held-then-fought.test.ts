import { describe, expect, it } from 'bun:test';
import world from '../../data/generation/scenes/orsino-world.json';
import type { Battle } from '../../src/battle';
import { ItemCatalog } from '../../src/item-catalog';
import { PartyCapabilities } from '../../src/rules/party-capabilities';
import { PlaySession } from '../../src/session/play-session';
import { CombatTelling } from '../../src/ui/combat-telling';
import { Tiny } from '../support/tiny';

// One of the company whom the world threw down is on their feet again by the next fight (OR-11580): a warrior fell into
// a pit, walked on through two rooms, searched one of them, and then lost every turn of her first fight to the fall,
// four times told "You cannot act" and never why. A snare's fall is over in ten minutes; a fight met before then costs
// the first turn and no more, and the page says to what.
const pit = (lasting: string) => `
  Place mouth "the mouth" is room indoors.
  Place shaft "the air shaft" is room indoors.
  Passage way_in "the way in" is path between mouth and shaft.
  Hazard drop "The ground gives way" means "Apply prone to ally for ${lasting}.".
  Thing boards "the boards" on way_in is scenery {
    State set dangerous "The boards ring hollow.".
    State sprung "The boards are down.".
    Hurts with drop when set then sprung.
  }
  Initially Assert state(boards, set).
  Company party "You" of 2 at mouth.
  Person wolf "a grey wolf" at shaft { Role "a wolf". Species wolf. }
  Goal false.`;
const party = ['Alma', 'Bertil'].map(name => ({ name, raceId: 'human' as const, classId: 'warrior' as const }));

describe('one the world threw down, and then a fight', () => {
  it('loses the first turn of it, told to what, and has the next', async () => {
    const t = await Tiny.start(pit('1 hour'), { party, horizon: ['conflict', 'probing', 'inhabitants'], unread: true });
    await t.perform('risk(t__boards,t__member_party_1)');
    expect(t.campaign.fighters[0]!.statuses.map(s => s.id)).toEqual(['prone']);
    const turns: string[] = [];
    let fought: Battle | undefined;
    await t.session.command({ key: 'attack(t__wolf)' }, battle => {
      fought = battle; turns.push(battle.view.actor!);
      return PlaySession.auto(battle);
    });
    expect(turns).toContain('t__party_1');
    const told = CombatTelling.exchanges(fought!.events, fought!.view).map(x => x.text).join(' ');
    expect(told.match(/You cannot act[^.]*\./g)).toEqual(['You cannot act this turn: prone.']);
    expect(told).toMatch(/You get up\./);
  });
  it('is up again ten minutes after a snare\'s fall', async () => {
    expect(world.traps.pit_opening.effect).toMatch(/Apply prone to ally for 1 turn/);
    const t = await Tiny.start(pit('1 turn'), { party, horizon: ['conflict', 'probing', 'inhabitants'], unread: true });
    await t.perform('risk(t__boards,t__member_party_1)');
    await t.play('=1');
    expect(t.campaign.fighters[0]!.statuses).toEqual([]);
  });
  // P30, "It is pitch dark" with the torch lit at the mouth still burning in his hand an hour later (OR-11588).
  it('has their light with them where they lie', async () => {
    const t = await Tiny.start(`${pit('1 hour')}
      Initially Assert unlit(shaft).`, { party, horizon: ['conflict', 'probing', 'inhabitants', 'services'], unread: true });
    await t.play('Pack › A torch › Light');
    await t.perform('risk(t__boards,t__member_party_1)');
    const [alma] = t.campaign.fighters;
    expect(alma!.statuses.map(s => s.id).sort()).toEqual(['prone', 'torchlit']);
    expect(t.world.test({ kind: 'call', name: 'capable', args: ['party', 'light'] })).toBe(true);
    expect(t.journey.latest).not.toMatch(/pitch dark/);
    // Fallen, their torch falls with them (test/mage-play holds the conjured light's half).
    const [one] = t.campaign.readout.creatures, fallen = { ...one!, state: { ...one!.state, hp: 0 } };
    expect([one!, fallen].map(c => PartyCapabilities.has(ItemCatalog.canon, 'light', [c]))).toEqual([true, false]);
  });
});
