import { expect } from 'bun:test';
import { CreatureStore } from '../../src/creature-store';
import { Spellcasting } from '../../src/rules/spellcasting';
import { Tiny } from './tiny';
import { offered } from './mint';
import { lookup } from './spell-trial';

export const owner = 't__party_1';
export const storeOf = (t: Tiny) => (t.campaign as unknown as { creatures: CreatureStore }).creatures;
export const prepare = (t: Tiny, ...ids: string[]) => prepareFor(t, owner, ...ids);
export const prepareFor = async (t: Tiny, member: string, ...ids: string[]) => {
  const lease = storeOf(t).acquire([member]);
  try {
    const c = lease.creatures[0]!, s = c.state;
    for (const id of ids) {
      if (![...s.learnedAbilities, ...c.base.abilities].includes(id)) { s.learnedAbilities.push(id); }
      const slot = lookup(id).spell!.level - 1;
      if (slot >= 0) { s.slots![slot] = 1; s.ready![slot] = [id]; s.prepared![slot] = [id]; }
    }
    // Keep the full preparation list a reload expects, with only the requested slots ready.
    Spellcasting.equip(c);
    lease.commit(lease.creatures);
  } finally { lease.release(); }
  await t.perform('wait');
};
export const press = async (t: Tiny, id: string) => {
  const cmd = offered(t, id);
  expect(cmd, id + ' among ' + t.journey.choices().map(c => c.command).join(' ')).toBeDefined();
  await t.perform(cmd!);
};
export const road = (divine = false, n = 2, level = 13, peer = false) => Tiny.start(`
  Place vale "the valley" is region within imbar.
  Place home "Larch" is settlement within vale.
  Place green "the green" is room within home outdoors.
  Place shrine "the shrine" is room within home indoors.
  Place square "the square" is room within home outdoors.
  Place terrace "a lost terrace" is room within home outdoors.
  Person nell "Nell" at terrace { Role "a sculptor". Peaceable. }
  Initially Assert acquainted(nell, party). Initially Assert trusts(nell, party).
  Place shut "the shuttered market" is room within home outdoors.
  Place cave "the cave" is site within vale.
  Place beyond "the other world" is plane.
  Place county "the far county" is region within beyond.
  Place outpost "the outpost" is settlement within county.
  Place hillside "the hillside" is room within outpost outdoors.
  Initially Assert been(party, hillside).
  Place summit "the summit" is room within outpost outdoors.
  Place barred "the barred tower" is room within outpost indoors.
  Initially Assert been(party, barred).
  Initially Assert closed(barred).
  Passage path "the path" is path between green and cave.
  Company party "You" of ${n} at green.
  Initially Assert been(party, shrine).
  Initially Assert been(party, square).
  Initially Assert been(party, shut).
  Initially Assert closed(shut).
  Goal false.`, { horizon: ['conflict', 'canon', 'elements'], canon: ['imbar', 'inner_fire_threshold'],
  party: [{ name: 'Jen', raceId: 'human', classId: divine ? 'cleric' : 'mage', level,
    traits: [divine ? 'oceanist' : 'conjurer'] }, ...Array.from({ length: n - 1 }, (_, i) => ({
    name: 'Ed' + i, raceId: 'human', classId: peer ? 'mage' : 'warrior', level: peer ? level : 1 }))] });
