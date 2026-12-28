import { describe, expect, it } from 'bun:test';
import { Tiny } from '../support/tiny';
import type { CreatureStore } from '../../src/creature-store';
import { JourneyLaid } from '../../src/presentation/journey-laid';
import { PlayerView } from '../../src/presentation/player-view';

// The one way home, or to a light, past a band the company reckons could end it, which it has met there (WayPast,
// OR-11001). On s0 a monk of two hit points, the long gallery's dwellers between him and the stair, was led back down
// through every room he had done, and then nowhere; and a warrior of talirawe, her light gone, was led in gold in
// among the goblins of the adit with no word of them on the row. The same in miniature: Captain Rook in the yard,
// or in the drain, and the company below him.
const rook = (at: string) => `Person rook "Captain Rook, a sell-sword" at ${at} { Role "a sell-sword". Ancestry human.
  Calling warrior. Level 8. Temperament territorial. Lair ${at}. }`;
const cellars = ({ keeper = true, round = false, bed = false, hounds = false } = {}) => `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place yard "the yard" is room outdoors.
  Place cellar "the cellar" is room underground 1 down.
  Place vault "the vault" is room underground 1 down.
  Passage road "the ford road" is road between green and yard taking 10 minutes.
  Passage steps "the stone steps" is path between yard and cellar.
  Passage arch "the low arch" is path between cellar and vault.
  ${bed ? 'Initially Assert restful(cellar).' : ''}
  ${round ? `Place culvert "the culvert" is room underground 1 down.
  Passage grate "the grate" is path between culvert and green.
  Passage gap "the gap" is path between vault and culvert.` : ''}
  ${keeper ? rook('yard') : ''}
  ${hounds ? `Person hounds "the hounds" at cellar { Role "hounds, grey-muzzled". Species wolf. Numbers 3. Level 4.
    Temperament territorial. Lair cellar. }` : ''}
  Company party "You" of 2 at green.
  Initially Set quantity(party, rations) to 6.`;
const workings = `
  Place vale "the vale" is region.
  Place mere "Mere" is settlement within vale.
  Place green "the green" is room within mere outdoors.
  Place adit "the adit" is room within mere underground 1 down.
  Place drain "the old drain" is room within mere underground 1 down.
  Place runs "the rat-runs" is room within mere underground 1 down.
  Place nest "the nest" is room within mere underground 1 down.
  Passage mouth "the adit mouth" is stair between green and adit.
  Passage cut "the cut" is passage between adit and drain.
  Passage gap "the gap" is passage between drain and runs.
  Passage hole "the hole" is passage between runs and nest.
  Initially Assert unlit(adit). Initially Assert unlit(drain). Initially Assert unlit(runs). Initially Assert unlit(nest).
  ${rook('drain')}
  Company party "You" of 2 at green.
  Relation cleared(group).
  Objective rats when not cleared(party) toward nest "Clear the rats out of the nest.".`;
const party = ['Wenna', 'Thea'].map(name =>
  ({ name, raceId: 'human' as const, classId: 'warrior' as const, outfit: 'own' as const }));
class Below {
  static async under(kyr: string, ...to: string[]): Promise<Tiny> {
    const t = await Tiny.start(kyr, { party, seed: 'shock0',
      horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants'] });
    for (const place of to) { await this.go(t, place); }
    return t;
  }
  static async go(t: Tiny, place: string): Promise<void> {
    const way = this.way(t, place);
    await t.perform(way!.command!);
    expect(t.where()).toBe(`t__${place}`);
  }
  // The act of going there, as the page's rows have it.
  static way(t: Tiny, place: string) {
    return t.screen.exits.find(e => e.destination.id === `t__${place}`)?.acts.find(a => a.does === 'go');
  }
  static hurt(t: Tiny): Tiny {
    const store = (t.campaign as unknown as { creatures: CreatureStore }).creatures;
    const lease = store.acquire([...t.campaign.readout.partyIds]);
    try {
      for (const c of lease.creatures) { c.state.hp = 2; }
      lease.commit(lease.creatures);
    } finally { lease.release(); }
    t.campaign.refreshProjection();
    return t.look();
  }
  static led(t: Tiny): string[] { return t.glance.acts.map(a => a.label); }
}
const out = 'The way out is by the yard, where Captain Rook is.';
describe('the one way home past a band the company met there', () => {
  it('is led still, plain, its row marked with who is there, and the need names it', async () => {
    const t = Below.hurt(await Below.under(cellars(), 'yard', 'cellar', 'vault'));
    await Below.go(t, 'cellar');
    expect(Below.led(t)).toEqual(['Up to the yard']);
    expect(t.gold).toEqual([]);
    expect(t.glance.need).toContain(out);
    expect(t.glance.acts[0]!.marks).toContainEqual(expect.objectContaining({ kind: 'fight', ask: true,
      said: expect.stringContaining('Captain Rook is in there.') as string }));
  });
  // Between two bands, the ways back in are no way out (OR-11106: on thorn, hounds at the foot of the barrow's stair
  // and robbers at its head, one of the company down, the page had led round the rooms behind for good).
  it('is led still where whoever is here warns the company off too', async () => {
    const t = Below.hurt(await Below.under(cellars({ hounds: true }), 'yard', 'cellar', 'vault'));
    await Below.go(t, 'cellar');
    expect(t.screen.warned).toBeTruthy();
    expect(Below.led(t)[0]).toBe('Up to the yard');
    expect(t.glance.need).toContain(out);
  });
  it('is led toward from further in, and said there too', async () => {
    const t = Below.hurt(await Below.under(cellars(), 'yard', 'cellar', 'vault'));
    expect(Below.led(t)).toEqual(['To the cellar']);
    expect(t.glance.need).toContain(out);
  });
  it('never leads before a room not yet tried', async () => {
    const t = await Below.under(cellars(), 'yard', 'cellar');
    expect(Below.led(t)[0]).toBe('To the vault');
    expect(t.glance.need ?? []).not.toContain(out);
  });
  it('is not said where a clear way goes round, and his door is marked', async () => {
    const t = Below.hurt(await Below.under(cellars({ round: true }), 'culvert', 'vault', 'culvert', 'green', 'yard',
      'cellar'));
    expect(Below.led(t)[0]).toBe('To the vault');
    expect(t.glance.need).not.toContain(out);
    expect(Below.way(t, 'yard')?.reckoned?.text).toContain('Captain Rook is in there.');
  });
  it('comes after a rest, where one can be had, and leads once rested', async () => {
    const t = Below.hurt(await Below.under(cellars({ bed: true }), 'yard', 'cellar', 'vault', 'cellar'));
    expect(t.glance.acts[0]).toMatchObject({ label: expect.stringMatching(/^Rest/) as string, why: 'hurt' });
    await t.perform(t.glance.acts[0]!.command!);
    expect(t.screen.party.every(m => m.hp === m.maxHp)).toBe(true);
    expect(Below.led(t)[0]).toBe('Up to the yard');
    expect(t.glance.need).toContain(out);
  });
  // Never beside a danger: hurt on s4, the bear between her and the way out, a thief was led to lie down again by the
  // mud elementals that had broken her first rest, and never got up (OR-13287).
  it('comes before no rest beside whoever could end the company', async () => {
    const crow = `Person crow "the crow-master" at vault { Role "a reaver". Ancestry human. Calling warrior. Level 8. }
      Initially Assert restful(vault).`;
    const t = Below.hurt(await Below.under(`${cellars({ keeper: false })}\n  ${rook('cellar')}\n  ${crow}`,
      'yard', 'cellar', 'vault'));
    expect(PlayerView.choices(t.campaign).some(r => r.choice.id.startsWith('rest('))).toBe(true);
    expect(t.glance.need).toContain('The way out is by the cellar, where Captain Rook is.');
    expect(Below.led(t)).toEqual(['To the cellar']);
  });
  // Nor does a second band that warns the company off where it stands leave it nowhere to go: between the beetles of
  // the long haulage and what had come to the hall behind them, a cleric had been led to look at coins, and then
  // nothing (OR-11102, s4).
  it('is led where another band warns the company off, its own answer spent', async () => {
    const pike = `Person pike "Captain Pike" at cellar { Role "a reaver". Ancestry human. Calling warrior. Level 8.
      Temperament territorial. Lair cellar. Warns "Captain Pike looks at you, and at the steps.". }
      Initially Assert drawable(rook).`;
    const works = cellars().replace('  Place cellar', '  Place works "the works" is site.\n  Place cellar')
      .replaceAll('is room underground', 'is room within works underground');
    const t = Below.hurt(await Below.under(`${works} ${pike}`, 'yard', 'cellar', 'vault', 'cellar'));
    expect(t.screen.warned?.by).toBe('Captain Pike');
    expect(Below.led(t)).toEqual(['Out to the yard']);
    expect(t.glance.need).toContain(out);
  });
  // Led out to him once, and back from him, it is said and led no more while nothing has changed (OR-12212: in the
  // dark of the halls, hounds on one side of her and ghouls on the other, a thief was led to and fro for good).
  it('is said and not led again once the page has led there and back', async () => {
    const bars = `Guards road. State barring blocking "He stands across the road.". Warns "He looks at you.".`;
    const later = `${cellars().replace('at yard {', 'at den {').replace('Lair yard.', `Lair yard. ${bars}`)}
      Place den "the den" is room underground 3 down.
      Rule comes when at(party, vault) once { Retract at(rook, den). Assert at(rook, yard). }`;
    const t = Below.hurt(await Below.under(later, 'yard', 'cellar', 'vault', 'cellar'));
    const led: string[] = [];
    for (let n = 0; n < 2; n++) {
      led.push(Below.led(t)[0]!);
      await t.perform(t.glance.acts[0]!.command!);
    }
    expect(led).toEqual(['Up to the yard', 'Down to the cellar']);
    expect(t.glance.need).toContain(out);
    expect(Below.led(t)).not.toContain('Up to the yard');
  });
  it('is as it was with nobody there', async () => {
    const t = Below.hurt(await Below.under(cellars({ keeper: false }), 'yard', 'cellar', 'vault', 'cellar'));
    expect(Below.led(t)).toEqual(['Up to the yard']);
    expect(t.glance.acts[0]!.marks).toEqual([]);
    expect(t.glance.need).not.toContain(out);
  });
  // An aim for the town, its one way held: never the first way in the list instead, in among another band met there. On
  // s4 a warrior bringing Osbert Tolley up, the rats in the drift between her and the town, was led to the ore pass,
  // where the goblins were, and from there back, round and round (AimContinuity.guarded, OR-10852).
  it('is what leads where the aim is home and the only other way been by goes in among another band', async () => {
    const pass = `${rook('cellar')}
      Place pass "the ore pass" is room underground 1 down.
      Passage chute "a chute" is path between pass and vault.
      Person crow "the crow-master" at pass { Role "a reaver". Ancestry human. Calling warrior. Level 8.
        Temperament territorial. Lair pass. }
      Objective home when not at(party, green) toward green "Get home.".`;
    const t = Below.hurt(await Below.under(cellars({ keeper: false }).replace('Passage road', `${pass}\n  Passage road`),
      'yard', 'cellar', 'vault', 'pass', 'vault'));
    await t.follow('home');
    expect(Below.led(t)).toEqual(['To the cellar']);
    expect(t.gold).toEqual([]);
    expect(t.glance.need).toContain('The way out is by the cellar, where Captain Rook is.');
  });
});
describe('the one way to a light past such a band', () => {
  it('is led plain where the aim\'s gold would go in, marked, and said', async () => {
    const t = await Below.under(workings, 'adit', 'drain', 'runs');
    t.follow('rats');
    expect(t.glance.acts[0]).toMatchObject({ label: 'To the old drain' });
    expect(t.gold).toEqual([]);
    expect(t.glance.need).toContain('The way to a light is by the old drain, where Captain Rook is.');
    expect(t.glance.acts[0]!.marks).toContainEqual(expect.objectContaining({ kind: 'fight', ask: true }));
  });
});

// At the head of an ore pass, a grey render come into the room behind and mud elementals heard at the pass's foot:
// talirawe's cleric was led home by the pass, the nearer way, feet first in among what was beyond the four of them, and
// none got up; and before that by a journey that would not set out down it, five times over (OR-13053).
const pass = (stope: boolean) => `
  Place town "Hythe" is settlement.
  Place green "the green" is room within town outdoors.
  Place stope "the old stope" is room underground 1 down.
  Place head "the shaft head" is room underground 1 down.
  Place top "the head of the pass" is room underground 1 down.
  Place bin "the ore bin" is room underground 2 down.
  Place far "the far side" is room underground 2 down.
  Passage adit "the adit" is stair between green and stope taking 30 minutes.
  Passage drive "the drive" is path between stope and head taking 30 minutes.
  Passage gap "the gap" is path between head and top taking 10 minutes.
  Passage chute "the ore pass" is shaft between top and bin taking 1 minutes one way.
  Passage drift "the drift" is stair between bin and green taking 5 minutes.
  Person render "the grey render" at head { Role "a beast". Species wolf. Numbers 1. Level 6. Temperament territorial.
    Lair head. }
  Person mud "the mud elementals" at far { Role "what lies in the bin". Species ghoul. Numbers 5. Level 6.
    Temperament territorial. Lair bin. }
  Person dead "the restless dead" at far { Role "what walks the stope". Species ghoul. Numbers 5. Level 6.
    Temperament territorial. Lair stope. }
  Rule in_the_bin when at(party, top) and at(mud, far) { Retract at(mud, far). Assert at(mud, bin). }
  ${stope ? 'Rule in_the_stope when at(party, top) and at(dead, far) { Retract at(dead, far). Assert at(dead, stope). }' : ''}
  Company party "You" of 4 at bin.
  Initially Set quantity(party, rations) to 6.
  Goal false.`;
describe('two ways home, each past a band', () => {
  const top = async (stope: boolean): Promise<Tiny> => {
    const t = await Tiny.start(pass(stope), { party: ['Wenna', 'Thea', 'Tam', 'Rook'].map(name => ({ ...party[0]!, name })), seed: 'shock0',
      horizon: ['care', 'needs', 'services', 'belongings', 'inhabitants'] });
    for (const place of ['green', 'stope', 'head', 'top']) { await Below.go(t, place); }
    return t;
  };
  it('is led by the one that one of them could fall to, not the nearer among what is beyond them all', async () => {
    const t = await top(false);
    expect(Below.led(t)).toEqual(['To the shaft head']);
    expect(t.glance.need).toEqual(['The way out is by the shaft head, where the grey render is.']);
  });
  it('is led down no drop in among them, where the other way is beyond them further on', async () => {
    const t = await top(true);
    expect(Below.led(t)).toEqual(['To the shaft head']);
    expect(t.glance.need?.join(' ')).toContain('The way out is by the ore bin, where something waits');
    expect(JourneyLaid.halts(t, 't__green')).toBe(true);
  });
});
